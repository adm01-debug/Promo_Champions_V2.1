import { describe, it, expect } from 'vitest';
import { proximoPasso, resumirFila, type EventoDaFila } from './useWebhookOutbox';

const AGORA = new Date('2026-12-02T12:00:00.000Z').getTime();

const evento = (over: Partial<EventoDaFila> = {}): EventoDaFila => ({
  id: 'a',
  event: 'deal.won',
  source_table: 'sales',
  source_id: 's1',
  status: 'pending',
  attempts: 0,
  last_error: null,
  next_attempt_at: new Date(AGORA).toISOString(),
  delivered_at: null,
  created_at: new Date(AGORA).toISOString(),
  ...over,
});

describe('resumirFila', () => {
  it('conta por status', () => {
    expect(
      resumirFila([
        evento({ status: 'pending' }),
        evento({ status: 'pending' }),
        evento({ status: 'delivered' }),
        evento({ status: 'dead' }),
      ])
    ).toEqual({ pending: 2, processing: 0, delivered: 1, dead: 1 });
  });

  it('fila vazia devolve zeros', () => {
    expect(resumirFila([])).toEqual({
      pending: 0,
      processing: 0,
      delivered: 0,
      dead: 0,
    });
  });
});

describe('proximoPasso', () => {
  it('entregue', () => {
    expect(proximoPasso(evento({ status: 'delivered' }), AGORA)).toBe('Entregue');
  });

  it('morto diz quantas tentativas', () => {
    expect(proximoPasso(evento({ status: 'dead', attempts: 5 }), AGORA)).toBe(
      'Desistiu após 5 tentativa(s)'
    );
  });

  it('em entrega', () => {
    expect(proximoPasso(evento({ status: 'processing' }), AGORA)).toBe(
      'Entregando agora'
    );
  });

  it('vencido entra na proxima rodada', () => {
    const e = evento({ next_attempt_at: new Date(AGORA - 60_000).toISOString() });
    expect(proximoPasso(e, AGORA)).toBe('Na próxima rodada');
  });

  it('agendado mostra os minutos que faltam', () => {
    const e = evento({ next_attempt_at: new Date(AGORA + 4 * 60_000).toISOString() });
    expect(proximoPasso(e, AGORA)).toBe('Nova tentativa em ~4 min');
  });

  it('data invalida nao quebra a linha', () => {
    expect(proximoPasso(evento({ next_attempt_at: 'nao-e-data' }), AGORA)).toBe(
      'Na próxima rodada'
    );
  });
});
