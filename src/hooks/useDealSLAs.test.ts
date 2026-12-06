import { describe, expect, it } from 'vitest';

import { statusesDeSla } from './useDealSLAs';

const AGORA = new Date('2026-12-06T12:00:00Z');

function venda(id: string, status: string, horasAtras: number) {
  return {
    id,
    client_name: `Cliente ${id}`,
    status,
    updated_at: new Date(AGORA.getTime() - horasAtras * 3600_000).toISOString(),
  };
}

describe('statusesDeSla', () => {
  it('nao gera prazo para negocio ganho nem perdido', () => {
    const lista = statusesDeSla(
      [venda('a', 'won', 500), venda('b', 'lost', 500), venda('c', 'completed', 500)],
      [],
      AGORA
    );
    expect(lista).toEqual([]);
  });

  it('marca estourado quando passou do prazo da etapa', () => {
    const [item] = statusesDeSla([venda('a', 'lead', 30)], [], AGORA);
    expect(item?.status).toBe('breached');
    expect(item?.maxHours).toBe(24);
    expect(item?.daysRemaining).toBe(0);
  });

  it('marca atencao entre o prazo de escalonamento e o limite', () => {
    const [item] = statusesDeSla([venda('a', 'lead', 18)], [], AGORA);
    expect(item?.status).toBe('warning');
  });

  it('marca ok antes do escalonamento', () => {
    const [item] = statusesDeSla([venda('a', 'negotiation', 10)], [], AGORA);
    expect(item?.status).toBe('ok');
    expect(item?.maxHours).toBe(96);
  });

  it('conta as horas desde a entrada na etapa, nao desde o updated_at', () => {
    const [item] = statusesDeSla(
      [venda('a', 'proposal', 2)],
      [
        {
          sale_id: 'a',
          stage: 'proposal',
          entered_at: new Date(AGORA.getTime() - 80 * 3600_000).toISOString(),
        },
      ],
      AGORA
    );
    expect(item?.hoursInStage).toBe(80);
    expect(item?.status).toBe('breached');
  });

  it('ignora etapa sem prazo definido em vez de inventar um', () => {
    expect(statusesDeSla([venda('a', 'prospecting', 300)], [], AGORA)).toEqual([]);
  });
});
