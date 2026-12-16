import { describe, it, expect } from 'vitest';
import { ehDescontoAcimaDaAlcada } from './useQuotes';

/**
 * A trava de desconto do banco responde 42501 com `desconto_acima_da_alcada`.
 * Se este reconhecimento quebrar, o vendedor volta a ver "Erro ao atualizar
 * status" e o pedido ao Coordenador Comercial deixa de nascer sozinho (DD-158).
 */
describe('ehDescontoAcimaDaAlcada', () => {
  it('reconhece a recusa do gatilho de alcada', () => {
    const err = {
      code: '42501',
      message:
        'desconto_acima_da_alcada: 25.00 > 10.00 (padrao), abra o pedido de aprovacao',
    };
    expect(ehDescontoAcimaDaAlcada(err)).toBe(true);
  });

  it('nao confunde outra negacao de permissao com a alcada', () => {
    expect(ehDescontoAcimaDaAlcada({ code: '42501', message: 'not_authorized' })).toBe(
      false
    );
    expect(
      ehDescontoAcimaDaAlcada({ code: '23505', message: 'desconto_acima_da_alcada' })
    ).toBe(false);
  });

  it('aguenta erro sem codigo, string solta e nulo', () => {
    expect(ehDescontoAcimaDaAlcada(new Error('falha qualquer'))).toBe(false);
    expect(ehDescontoAcimaDaAlcada('desconto_acima_da_alcada')).toBe(false);
    expect(ehDescontoAcimaDaAlcada(null)).toBe(false);
    expect(ehDescontoAcimaDaAlcada(undefined)).toBe(false);
  });
});
