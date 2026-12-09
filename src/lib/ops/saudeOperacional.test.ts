import { describe, expect, it } from 'vitest';
import {
  LIMIARES,
  calcularSerieTransacoes,
  calcularUsoRateLimit,
  classificarMigracao,
  classificarTransacoes,
  classificarUltimaExecucao,
  dataCorte,
  diffVersoes,
  ehUuid,
  entidadeRestauravel,
  entregaSaidaFalhou,
  piorSeveridade,
  resumirEntrada,
  resumirFalhasCron,
  resumirReplay,
  resumirSaida,
  resumirTransacoes,
  validarDias,
  validarNomeFuncaoEdge,
} from './saudeOperacional';

const AGORA = new Date('2026-12-09T12:00:00.000Z');
const horasAtras = (h: number) => new Date(AGORA.getTime() - h * 3_600_000).toISOString();

describe('piorSeveridade', () => {
  it('devolve a pior severidade e ok quando vazio', () => {
    expect(piorSeveridade('ok', 'atencao', 'critico')).toBe('critico');
    expect(piorSeveridade('ok', 'atencao')).toBe('atencao');
    expect(piorSeveridade()).toBe('ok');
  });
});

describe('resumirFalhasCron', () => {
  const alerta = (jobid: number, horas: number, notificados = 2) => ({
    jobid,
    jobname: `job-${jobid}`,
    start_time: horasAtras(horas),
    notified_admin_count: notificados,
  });

  it('3 falhas do mesmo job em 24h = crítico', () => {
    const r = resumirFalhasCron([alerta(1, 1), alerta(1, 5), alerta(1, 23)], AGORA)[0]!;
    expect(r.severidade).toBe('critico');
    expect(r.falhasJanela).toBe(3);
  });

  it('2 falhas em 24h = atenção; a 3ª fora da janela não conta', () => {
    const r = resumirFalhasCron([alerta(1, 1), alerta(1, 5), alerta(1, 30)], AGORA)[0]!;
    expect(r.severidade).toBe('atencao');
    expect(r.falhasJanela).toBe(2);
    expect(r.falhasTotal).toBe(3);
  });

  it('só falha antiga = ok (histórico)', () => {
    const r = resumirFalhasCron([alerta(1, 48)], AGORA)[0]!;
    expect(r.severidade).toBe('ok');
  });

  it('alerta sem admin notificado sobe para atenção', () => {
    const r = resumirFalhasCron([alerta(1, 2, 0)], AGORA)[0]!;
    expect(r.semDestinatario).toBe(true);
    expect(r.severidade).toBe('atencao');
  });

  it('ordena crítico antes de atenção e separa jobs', () => {
    const r = resumirFalhasCron(
      [alerta(2, 1), alerta(1, 1), alerta(1, 2), alerta(1, 3)],
      AGORA
    );
    expect(r.map(x => x.jobid)).toEqual([1, 2]);
  });

  it('usa jobid como nome quando o alerta não traz jobname', () => {
    const r = resumirFalhasCron(
      [{ jobid: 9, jobname: null, start_time: horasAtras(1), notified_admin_count: 1 }],
      AGORA
    )[0]!;
    expect(r.jobname).toBe('job 9');
  });
});

describe('classificarUltimaExecucao', () => {
  it('atenção só depois de 7 dias', () => {
    expect(classificarUltimaExecucao(horasAtras(24 * 6), AGORA)).toBe('ok');
    expect(classificarUltimaExecucao(horasAtras(24 * 8), AGORA)).toBe('atencao');
  });
});

describe('calcularSerieTransacoes', () => {
  const snap = (min: number, commit: number, rollback: number, deadlocks = 0) => ({
    captured_at: new Date(Date.UTC(2026, 11, 9, 10, min)).toISOString(),
    xact_commit: commit,
    xact_rollback: rollback,
    deadlocks,
    temp_files: 0,
    temp_bytes: 0,
  });

  it('calcula taxas por minuto e % de rollback entre snapshots', () => {
    const p = calcularSerieTransacoes([snap(0, 1000, 10), snap(5, 1900, 110)])[0]!;
    expect(p.commitsPorMin).toBe(180);
    expect(p.rollbacksPorMin).toBe(20);
    expect(p.rollbackPct).toBe(10);
    expect(p.severidade).toBe('atencao');
  });

  it('ordena por data e o primeiro snapshot não gera ponto', () => {
    const serie = calcularSerieTransacoes([
      snap(10, 2000, 20),
      snap(0, 1000, 10),
      snap(5, 1500, 15),
    ]);
    expect(serie).toHaveLength(2);
    expect(serie[0]!.captured_at < serie[1]!.captured_at).toBe(true);
  });

  it('contador que diminui = restart, taxa zerada e sem alarme', () => {
    const p = calcularSerieTransacoes([snap(0, 5000, 500), snap(5, 100, 5)])[0]!;
    expect(p.contadorReiniciado).toBe(true);
    expect(p.rollbackPct).toBe(0);
    expect(p.severidade).toBe('ok');
  });

  it('deadlocks novos pesam mesmo com poucas transações', () => {
    const p = calcularSerieTransacoes([snap(0, 100, 0, 0), snap(5, 110, 0, 3)])[0]!;
    expect(p.deadlocksNovos).toBe(3);
    expect(p.severidade).toBe('critico');
  });

  it('amostra pequena não dispara alerta de rollback', () => {
    expect(
      classificarTransacoes(50, LIMIARES.transacoes.minTransacoesParaTaxa - 1, 0)
    ).toBe('ok');
    expect(classificarTransacoes(50, LIMIARES.transacoes.minTransacoesParaTaxa, 0)).toBe(
      'critico'
    );
  });

  it('resume a série', () => {
    const serie = calcularSerieTransacoes([
      snap(0, 1000, 0),
      snap(5, 1900, 100),
      snap(10, 2800, 110, 1),
    ]);
    const r = resumirTransacoes(serie);
    expect(r.pontos).toBe(2);
    expect(r.maxRollbackPct).toBe(10);
    expect(r.totalDeadlocks).toBe(1);
    expect(r.severidade).toBe('atencao');
  });
});

describe('webhooks', () => {
  it('entrada: rejected+error contam como falha; duplicate/ignored não', () => {
    const linhas = [
      ...Array(6).fill({ outcome: 'accepted' }),
      ...Array(2).fill({ outcome: 'duplicate' }),
      { outcome: 'rejected' },
      { outcome: 'error' },
    ];
    const r = resumirEntrada(linhas);
    expect(r.total).toBe(10);
    expect(r.falhas).toBe(2);
    expect(r.falhaPct).toBe(20);
    expect(r.severidade).toBe('atencao');
    expect(r.porOutcome.duplicate).toBe(2);
  });

  it('entrada: 25% ou mais = crítico, mas só com amostra mínima', () => {
    const muitos = [
      ...Array(7).fill({ outcome: 'accepted' }),
      ...Array(3).fill({ outcome: 'error' }),
    ];
    expect(resumirEntrada(muitos).severidade).toBe('critico');
    expect(resumirEntrada([{ outcome: 'error' }, { outcome: 'error' }]).severidade).toBe(
      'ok'
    );
  });

  it('saída: HTTP >= 400, status de falha ou mensagem de erro = falha', () => {
    expect(
      entregaSaidaFalhou({ status: 'success', response_status: 200, error_message: null })
    ).toBe(false);
    expect(
      entregaSaidaFalhou({ status: 'success', response_status: 502, error_message: null })
    ).toBe(true);
    expect(
      entregaSaidaFalhou({ status: 'FAILED', response_status: null, error_message: null })
    ).toBe(true);
    expect(
      entregaSaidaFalhou({
        status: 'pending',
        response_status: null,
        error_message: 'timeout',
      })
    ).toBe(true);
  });

  it('saída: classifica pela taxa de falha', () => {
    const linhas = [
      ...Array(8).fill({ status: 'success', response_status: 200, error_message: null }),
      ...Array(2).fill({ status: 'failed', response_status: 500, error_message: 'x' }),
    ];
    const r = resumirSaida(linhas);
    expect(r.falhaPct).toBe(20);
    expect(r.severidade).toBe('atencao');
  });

  it('rate limit: pico por minuto contra o limite da assinatura', () => {
    const base = Date.UTC(2026, 11, 9, 11, 30, 0);
    const disparos = Array.from({ length: 9 }, (_, i) => ({
      subscription_id: 's1',
      dispatched_at: new Date(base + i * 1000).toISOString(),
    }));
    disparos.push({ subscription_id: 's2', dispatched_at: new Date(base).toISOString() });
    const r = calcularUsoRateLimit(
      disparos,
      [{ id: 's1', url: 'https://a.test', rate_limit_per_minute: 10 }],
      AGORA
    );
    expect(r[0]!.subscription_id).toBe('s1');
    expect(r[0]!.picoPorMin).toBe(9);
    expect(r[0]!.usoPct).toBe(90);
    expect(r[0]!.severidade).toBe('atencao');
    const s2 = r.find(x => x.subscription_id === 's2');
    expect(s2?.limitePorMin).toBeNull();
    expect(s2?.severidade).toBe('ok');
  });
});

describe('resumirReplay', () => {
  it('conta por outcome e alerta quando muito skipped_locked', () => {
    const linhas = [
      ...Array(6).fill({ outcome: 'replayed' }),
      ...Array(4).fill({ outcome: 'skipped_locked' }),
    ];
    const r = resumirReplay(linhas);
    expect(r.total).toBe(10);
    expect(r.skippedLockedPct).toBe(40);
    expect(r.severidade).toBe('atencao');
  });

  it('vazio não alerta', () => {
    expect(resumirReplay([]).severidade).toBe('ok');
  });
});

describe('classificarMigracao', () => {
  it('lê o status textual', () => {
    expect(classificarMigracao('success')).toBe('ok');
    expect(classificarMigracao('Aplicada')).toBe('ok');
    expect(classificarMigracao('failed')).toBe('falha');
    expect(classificarMigracao('erro ao aplicar')).toBe('falha');
    expect(classificarMigracao('em andamento')).toBe('pendente');
  });
});

describe('validarNomeFuncaoEdge', () => {
  it('normaliza e valida', () => {
    expect(validarNomeFuncaoEdge('  Meu-Job_1 ')).toEqual({
      valido: true,
      nome: 'meu-job_1',
    });
    expect(validarNomeFuncaoEdge('')).toMatchObject({ valido: false });
    expect(validarNomeFuncaoEdge('com espaço')).toMatchObject({ valido: false });
    expect(validarNomeFuncaoEdge('../x')).toMatchObject({ valido: false });
  });
});

describe('versões de entidade', () => {
  it('diff mostra adicionado, removido e alterado, inclusive aninhado', () => {
    const r = diffVersoes(
      { nome: 'A', tel: '1', endereco: { cidade: 'SP', cep: '01' }, tags: ['a'] },
      { nome: 'B', email: 'x@y', endereco: { cidade: 'SP', cep: '02' }, tags: ['a'] }
    );
    expect(r).toEqual([
      { campo: 'email', tipo: 'adicionado', antes: undefined, depois: 'x@y' },
      { campo: 'endereco.cep', tipo: 'alterado', antes: '01', depois: '02' },
      { campo: 'nome', tipo: 'alterado', antes: 'A', depois: 'B' },
      { campo: 'tel', tipo: 'removido', antes: '1', depois: undefined },
    ]);
  });

  it('versões iguais não geram diferença', () => {
    expect(diffVersoes({ a: 1 }, { a: 1 })).toEqual([]);
  });

  it('só as 5 tabelas do guard do banco são restauráveis', () => {
    expect(entidadeRestauravel('clients')).toBe(true);
    expect(entidadeRestauravel('sales')).toBe(false);
  });

  it('valida uuid', () => {
    expect(ehUuid('11111111-1111-4111-8111-111111111111')).toBe(true);
    expect(ehUuid('abc')).toBe(false);
  });
});

describe('manutenção', () => {
  it('valida a quantidade de dias', () => {
    expect(validarDias(90, 30, 3650)).toEqual({ valido: true });
    expect(validarDias(10, 30, 3650)).toMatchObject({ valido: false });
    expect(validarDias(5000, 30, 3650)).toMatchObject({ valido: false });
    expect(validarDias(1.5, 30, 3650)).toMatchObject({ valido: false });
  });

  it('calcula a data de corte', () => {
    expect(dataCorte(10, AGORA)).toBe('2026-11-29T12:00:00.000Z');
  });
});
