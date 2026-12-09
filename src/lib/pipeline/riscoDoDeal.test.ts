import { describe, expect, it } from 'vitest';
import {
  lerResultadoDoRisco,
  ordenarSinais,
  severidadePorImpacto,
  sinaisParaPersistir,
  tipoDoSinalCalculado,
  type SinalDeRisco,
} from './riscoDoDeal';

const bruto = {
  score: 75,
  level: 'high',
  positive_indicators: 1,
  updated_at: '2026-12-09T10:00:00Z',
  signals: [
    {
      type: 'risk',
      message: 'Single-threaded: Apenas um contato mapeado no comitê.',
      impact: 30,
    },
    { type: 'risk', message: 'Falta Decisor: Nenhum tomador de decisão.', impact: 25 },
    { type: 'risk', message: 'Estagnação: Sem atualizações há 14 dias.', impact: 20 },
    {
      type: 'opportunity',
      message: 'Alta Cadência: Atividade recente detectada.',
      impact: -5,
    },
  ],
};

describe('lerResultadoDoRisco', () => {
  it('normaliza o jsonb do RPC', () => {
    const r = lerResultadoDoRisco(bruto);
    expect(r).toMatchObject({ score: 75, level: 'high', positive_indicators: 1 });
    expect(r?.signals).toHaveLength(4);
  });

  it('devolve null para retorno inválido e nível desconhecido vira low', () => {
    expect(lerResultadoDoRisco(null)).toBeNull();
    expect(lerResultadoDoRisco({ score: 'x' })).toBeNull();
    expect(lerResultadoDoRisco({ score: 10, level: '??' })?.level).toBe('low');
  });

  it('limita o score a 0-100', () => {
    expect(lerResultadoDoRisco({ score: 250 })?.score).toBe(100);
    expect(lerResultadoDoRisco({ score: -5 })?.score).toBe(0);
  });
});

describe('tipoDoSinalCalculado / severidadePorImpacto', () => {
  it('mapeia só os sinais com tipo válido na tabela', () => {
    expect(tipoDoSinalCalculado('Single-threaded: x')).toBe('single_threaded');
    expect(tipoDoSinalCalculado('Estagnação: x')).toBe('stagnation');
    expect(tipoDoSinalCalculado('Falta Decisor: x')).toBeNull();
    expect(tipoDoSinalCalculado('High Ticket: x')).toBeNull();
  });

  it('severidade cresce com o impacto', () => {
    expect(severidadePorImpacto(30)).toBe('high');
    expect(severidadePorImpacto(20)).toBe('medium');
    expect(severidadePorImpacto(15)).toBe('low');
  });
});

describe('sinaisParaPersistir', () => {
  const resultado = lerResultadoDoRisco(bruto)!;

  it('persiste apenas riscos mapeáveis', () => {
    const novos = sinaisParaPersistir('s1', resultado, []);
    expect(novos.map(n => n.signal_type)).toEqual(['single_threaded', 'stagnation']);
    expect(novos[0]).toMatchObject({ sale_id: 's1', severity: 'high' });
  });

  it('não duplica sinal do mesmo tipo já aberto, mas recria se foi resolvido', () => {
    const novos = sinaisParaPersistir('s1', resultado, [
      { signal_type: 'single_threaded', resolved_at: null },
      { signal_type: 'stagnation', resolved_at: '2026-12-01' },
    ]);
    expect(novos.map(n => n.signal_type)).toEqual(['stagnation']);
  });
});

describe('ordenarSinais', () => {
  const s = (
    id: string,
    severity: string,
    resolved_at: string | null,
    detected_at: string
  ) => ({ id, severity, resolved_at, detected_at }) as SinalDeRisco;

  it('abertos primeiro, depois severidade e data', () => {
    const ordem = ordenarSinais([
      s('resolvido', 'critical', '2026-12-02', '2026-12-01'),
      s('baixo', 'low', null, '2026-12-05'),
      s('alto-velho', 'high', null, '2026-12-01'),
      s('alto-novo', 'high', null, '2026-12-04'),
    ]).map(x => x.id);
    expect(ordem).toEqual(['alto-novo', 'alto-velho', 'baixo', 'resolvido']);
  });
});
