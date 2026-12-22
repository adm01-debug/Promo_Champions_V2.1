// Fixa a regra que faz o "Intervalo de auto-teste" da tela /admin/conexoes
// valer de verdade: o pg_cron dispara de 5 em 5 minutos
// (supabase/migrations/20270130000000_cron_auto_teste_de_integracoes.sql) e
// quem decide se o tick vira execução é esta lógica.
import { describe, it, expect } from 'vitest';
import {
  decidirExecucao,
  normalizarIntervalo,
  INTERVALO_MINIMO_MINUTOS,
  INTERVALO_MAXIMO_MINUTOS,
} from '../../../supabase/functions/run-integration-autotests/agendamento';

const AGORA = new Date('2026-12-18T12:00:00.000Z');

function minutosAtras(minutos: number): Date {
  return new Date(AGORA.getTime() - minutos * 60_000);
}

describe('decidirExecucao', () => {
  it('não roda sem linha de configuração', () => {
    expect(
      decidirExecucao({
        habilitado: null,
        intervaloMinutos: null,
        ultimaExecucao: null,
        agora: AGORA,
      })
    ).toEqual({ devida: false, motivo: 'configuracao_ausente' });
  });

  it('não roda com o auto-teste desligado na tela', () => {
    expect(
      decidirExecucao({
        habilitado: false,
        intervaloMinutos: 60,
        ultimaExecucao: minutosAtras(600),
        agora: AGORA,
      })
    ).toEqual({ devida: false, motivo: 'auto_teste_desligado' });
  });

  it('roda na primeira vez, quando nunca houve execução', () => {
    expect(
      decidirExecucao({
        habilitado: true,
        intervaloMinutos: 60,
        ultimaExecucao: null,
        agora: AGORA,
      })
    ).toEqual({ devida: true, intervaloMinutos: 60 });
  });

  it('respeita o intervalo configurado: 59 min não basta para um intervalo de 60', () => {
    const decisao = decidirExecucao({
      habilitado: true,
      intervaloMinutos: 60,
      ultimaExecucao: minutosAtras(59),
      agora: AGORA,
    });
    expect(decisao.devida).toBe(false);
    expect(decisao).toMatchObject({ motivo: 'intervalo_nao_cumprido' });
  });

  it('roda quando o intervalo configurado se cumpre', () => {
    expect(
      decidirExecucao({
        habilitado: true,
        intervaloMinutos: 60,
        ultimaExecucao: minutosAtras(61),
        agora: AGORA,
      })
    ).toEqual({ devida: true, intervaloMinutos: 60 });
  });

  it('tolera o jitter do agendador: tick 10 s adiantado ainda conta', () => {
    // Intervalo de 5 min contra um cron de 5 em 5 min: sem tolerância, um tick
    // poucos segundos adiantado pularia metade dos ciclos.
    const decisao = decidirExecucao({
      habilitado: true,
      intervaloMinutos: 5,
      ultimaExecucao: new Date(AGORA.getTime() - (5 * 60_000 - 10_000)),
      agora: AGORA,
    });
    expect(decisao.devida).toBe(true);
  });

  it('não transforma intervalo longo em execução a cada tick', () => {
    // 1440 min (teto da tela) e última execução há 1 h: fica parado.
    const decisao = decidirExecucao({
      habilitado: true,
      intervaloMinutos: INTERVALO_MAXIMO_MINUTOS,
      ultimaExecucao: minutosAtras(60),
      agora: AGORA,
    });
    expect(decisao).toMatchObject({ devida: false, motivo: 'intervalo_nao_cumprido' });
  });
});

describe('normalizarIntervalo', () => {
  it('prende o valor na faixa aceita pelo CHECK do banco (5 a 1440)', () => {
    expect(normalizarIntervalo(1)).toBe(INTERVALO_MINIMO_MINUTOS);
    expect(normalizarIntervalo(99_999)).toBe(INTERVALO_MAXIMO_MINUTOS);
    expect(normalizarIntervalo(30)).toBe(30);
  });

  it('trata valor ausente ou inválido como configuração ausente', () => {
    expect(normalizarIntervalo(null)).toBeNull();
    expect(normalizarIntervalo(undefined)).toBeNull();
    expect(normalizarIntervalo(Number.NaN)).toBeNull();
  });
});
