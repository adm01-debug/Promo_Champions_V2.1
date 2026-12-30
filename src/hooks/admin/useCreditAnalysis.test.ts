import { describe, expect, it } from 'vitest';
import { contarCreditOutbox } from './useCreditAnalysis';

const ev = (order_id: string, status: string, created_at: string) => ({
  order_id,
  status,
  attempts: 1,
  last_error: null,
  next_attempt_at: null,
  delivered_at: null,
  created_at,
});

describe('contarCreditOutbox (E442)', () => {
  it('conta entregues, falhas e em andamento de pedidos que ja sairam da fila', () => {
    const totais = contarCreditOutbox([
      ev('o1', 'delivered', '2026-11-28T10:00:00Z'),
      ev('o2', 'delivered', '2026-11-28T10:00:00Z'),
      ev('o3', 'dead', '2026-11-28T10:00:00Z'),
      ev('o4', 'processing', '2026-11-28T10:00:00Z'),
    ] as never);

    expect(totais).toEqual({ delivered: 2, failed: 1, inFlight: 1 });
  });

  it('usa o evento mais recente de cada pedido', () => {
    const totais = contarCreditOutbox([
      ev('o1', 'delivered', '2026-11-28T12:00:00Z'),
      ev('o1', 'dead', '2026-11-28T10:00:00Z'),
    ] as never);

    expect(totais).toEqual({ delivered: 1, failed: 0, inFlight: 0 });
  });

  it('sem nenhum evento devolve tudo zerado', () => {
    expect(contarCreditOutbox([])).toEqual({ delivered: 0, failed: 0, inFlight: 0 });
  });
});
