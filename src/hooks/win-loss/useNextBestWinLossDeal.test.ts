import { describe, expect, it } from 'vitest';

import {
  STATUS_ELEGIVEIS_PARA_PROXIMO_MELHOR,
  montarProximoMelhorNegocio,
  type SaleRow,
} from './useNextBestWinLossDeal';

const AGORA = new Date('2026-12-06T12:00:00Z');

const venda = (over: Partial<SaleRow> = {}): SaleRow => ({
  id: 's1',
  account_id: 'acc-1',
  client_name: 'Cliente Alfa',
  amount: 10000,
  status: 'negotiation',
  category: 'Brindes',
  updated_at: '2026-11-26T12:00:00Z',
  salesperson_id: 'sp-1',
  ...over,
});

describe('STATUS_ELEGIVEIS_PARA_PROXIMO_MELHOR', () => {
  it('nao recomenda negocio fechado nem cancelado', () => {
    for (const fechado of ['won', 'lost', 'completed', 'closed', 'cancelled']) {
      expect(STATUS_ELEGIVEIS_PARA_PROXIMO_MELHOR).not.toContain(fechado);
    }
  });

  it('mantem as etapas abertas elegiveis', () => {
    expect(STATUS_ELEGIVEIS_PARA_PROXIMO_MELHOR).toContain('negotiation');
    expect(STATUS_ELEGIVEIS_PARA_PROXIMO_MELHOR).toContain('proposal');
    expect(STATUS_ELEGIVEIS_PARA_PROXIMO_MELHOR).toContain('lead');
  });
});

describe('montarProximoMelhorNegocio', () => {
  it('devolve null sem venda elegivel', () => {
    expect(montarProximoMelhorNegocio(null, AGORA)).toBeNull();
  });

  it('conta os dias parados a partir do updated_at', () => {
    const cartao = montarProximoMelhorNegocio(venda(), AGORA);
    expect(cartao?.reason).toBe('Maior ticket parado há 10 dias (Brindes).');
    expect(cartao?.amount).toBe(10000);
    expect(cartao?.saleId).toBe('s1');
  });

  it('usa zero dia e rotulo neutro quando faltam updated_at e categoria', () => {
    const cartao = montarProximoMelhorNegocio(
      venda({ updated_at: null, category: null, client_name: null }),
      AGORA
    );
    expect(cartao?.reason).toBe('Maior ticket parado há 0 dias (sem categoria).');
    expect(cartao?.clientName).toBe('Cliente');
  });
});
