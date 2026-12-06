import { describe, expect, it } from 'vitest';

import {
  diasAteDecisaoDeCredito,
  textoDaJanelaDeCredito,
  textoDaVariacao,
  variacaoContraMediaDosOutros,
  type PedidoParaDesempenho,
} from './desempenhoDoPedido';

const pedido = (over: Partial<PedidoParaDesempenho> = {}): PedidoParaDesempenho => ({
  id: 'o1',
  total: 1000,
  created_at: '2026-12-01T00:00:00Z',
  credit_decided_at: null,
  ...over,
});

describe('variacaoContraMediaDosOutros', () => {
  it('compara o total do pedido com a media dos demais pedidos do cliente', () => {
    const atual = pedido({ id: 'o1', total: 1500 });
    const variacao = variacaoContraMediaDosOutros(atual, [
      atual,
      pedido({ id: 'o2', total: 1000 }),
      pedido({ id: 'o3', total: 500 }),
    ]);
    expect(variacao).toBeCloseTo(100, 5);
  });

  it('nao devolve o 12.4 da maquete quando o dado e outro', () => {
    const atual = pedido({ id: 'o1', total: 900 });
    const variacao = variacaoContraMediaDosOutros(atual, [
      atual,
      pedido({ id: 'o2', total: 1000 }),
    ]);
    expect(variacao).toBeCloseTo(-10, 5);
    expect(variacao).not.toBeCloseTo(12.4, 1);
  });

  it('devolve null com um pedido so, em vez de inventar comparacao', () => {
    const atual = pedido();
    expect(variacaoContraMediaDosOutros(atual, [atual])).toBeNull();
  });

  it('devolve null quando a media dos outros e zero', () => {
    const atual = pedido({ id: 'o1', total: 1000 });
    expect(
      variacaoContraMediaDosOutros(atual, [atual, pedido({ id: 'o2', total: 0 })])
    ).toBeNull();
  });

  it('ignora total nao numerico dos outros pedidos', () => {
    const atual = pedido({ id: 'o1', total: 1200 });
    expect(
      variacaoContraMediaDosOutros(atual, [
        atual,
        pedido({ id: 'o2', total: null }),
        pedido({ id: 'o3', total: 1000 }),
      ])
    ).toBeCloseTo(20, 5);
  });
});

describe('diasAteDecisaoDeCredito', () => {
  it('conta os dias entre criacao e decisao de credito', () => {
    expect(
      diasAteDecisaoDeCredito(
        pedido({
          created_at: '2026-12-01T00:00:00Z',
          credit_decided_at: '2026-12-04T00:00:00Z',
        })
      )
    ).toBe(3);
  });

  it('devolve null sem decisao registrada, em vez do "4 dias" fixo', () => {
    expect(diasAteDecisaoDeCredito(pedido({ credit_decided_at: null }))).toBeNull();
  });

  it('devolve null quando a decisao e anterior a criacao', () => {
    expect(
      diasAteDecisaoDeCredito(
        pedido({
          created_at: '2026-12-10T00:00:00Z',
          credit_decided_at: '2026-12-01T00:00:00Z',
        })
      )
    ).toBeNull();
  });
});

describe('textos', () => {
  it('mostra o sinal da variacao', () => {
    expect(textoDaVariacao(12.34)).toBe('+12.3% contra a média do cliente');
    expect(textoDaVariacao(-5)).toBe('-5.0% contra a média do cliente');
  });

  it('usa singular, plural e mesmo dia na janela de credito', () => {
    expect(textoDaJanelaDeCredito(0)).toBe('Crédito decidido no mesmo dia');
    expect(textoDaJanelaDeCredito(1)).toBe('Crédito decidido em 1 dia');
    expect(textoDaJanelaDeCredito(5)).toBe('Crédito decidido em 5 dias');
  });
});
