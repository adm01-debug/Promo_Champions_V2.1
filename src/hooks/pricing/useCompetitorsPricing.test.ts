import { describe, expect, it, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({}) } }));

import { montarPayloadDePreco } from './useCompetitorsPricing';

const base = { competitorId: 'c1', productId: 'p1', preco: '100' };

describe('montarPayloadDePreco', () => {
  it('aceita preço em pt-BR com separador de milhar e vírgula decimal', () => {
    expect(montarPayloadDePreco({ ...base, preco: '1.234,56' })).toEqual({
      competitor_id: 'c1',
      product_id: 'p1',
      price: 1234.56,
      source_url: null,
      is_promotion: false,
    });
  });

  it('aceita preço com ponto decimal', () => {
    expect(montarPayloadDePreco({ ...base, preco: '1234.56' })?.price).toBe(1234.56);
  });

  it('arredonda para os dois decimais que numeric(12,2) guarda', () => {
    expect(montarPayloadDePreco({ ...base, preco: '10,999' })?.price).toBe(11);
  });

  it('guarda a fonte quando informada e null quando vazia', () => {
    expect(
      montarPayloadDePreco({ ...base, sourceUrl: ' https://x.com/p ' })?.source_url
    ).toBe('https://x.com/p');
    expect(montarPayloadDePreco({ ...base, sourceUrl: '   ' })?.source_url).toBeNull();
  });

  it('marca promoção quando pedido', () => {
    expect(montarPayloadDePreco({ ...base, isPromotion: true })?.is_promotion).toBe(true);
  });

  it('recusa preço zerado, negativo ou não numérico', () => {
    expect(montarPayloadDePreco({ ...base, preco: '0' })).toBeNull();
    expect(montarPayloadDePreco({ ...base, preco: '-5' })).toBeNull();
    expect(montarPayloadDePreco({ ...base, preco: 'grátis' })).toBeNull();
    expect(montarPayloadDePreco({ ...base, preco: '  ' })).toBeNull();
  });

  it('recusa quando falta concorrente ou produto', () => {
    expect(montarPayloadDePreco({ ...base, competitorId: '' })).toBeNull();
    expect(montarPayloadDePreco({ ...base, productId: '' })).toBeNull();
  });
});
