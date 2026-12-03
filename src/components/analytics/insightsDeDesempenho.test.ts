import { describe, it, expect } from 'vitest';
import {
  formatarVariacao,
  insightDeCiclo,
  insightDeConversao,
  insightDeFaturamento,
  insightsDeDesempenho,
  variacao,
  type VendaParaInsight,
} from './insightsDeDesempenho';

const AGORA = new Date('2026-12-02T12:00:00.000Z').getTime();
const DIA = 24 * 60 * 60 * 1000;
const dias = (n: number) => new Date(AGORA - n * DIA).toISOString();
const dinheiro = (v: number) => `R$ ${v.toFixed(2)}`;

const venda = (v: Partial<VendaParaInsight>): VendaParaInsight => ({
  status: 'completed',
  valor: 0,
  created_at: dias(10),
  data: dias(5),
  ...v,
});

describe('variacao', () => {
  it('devolve null quando nao ha base anterior', () => {
    expect(variacao(100, 0)).toBeNull();
  });

  it('arredonda o percentual', () => {
    expect(variacao(150, 100)).toBe(50);
    expect(variacao(80, 100)).toBe(-20);
  });
});

describe('formatarVariacao', () => {
  it('nomeia as tres direcoes', () => {
    expect(formatarVariacao(10)).toBe('10% acima');
    expect(formatarVariacao(-10)).toBe('10% abaixo');
    expect(formatarVariacao(0)).toBe('no mesmo nível');
  });
});

describe('insightDeFaturamento', () => {
  it('diz que nao houve venda em vez de mostrar zero como resultado', () => {
    const saida = insightDeFaturamento([], dinheiro, AGORA);
    expect(saida.tipo).toBe('neutral');
    expect(saida.texto).toContain('Nenhuma venda ganha');
  });

  it('avisa quando falta periodo anterior para comparar', () => {
    const saida = insightDeFaturamento(
      [venda({ valor: 1000, data: dias(3) })],
      dinheiro,
      AGORA
    );
    expect(saida.texto).toContain('Sem 30 dias anteriores para comparar');
  });

  it('compara janela atual com a anterior', () => {
    const saida = insightDeFaturamento(
      [venda({ valor: 1500, data: dias(3) }), venda({ valor: 1000, data: dias(40) })],
      dinheiro,
      AGORA
    );
    expect(saida.texto).toContain('50% acima');
    expect(saida.tipo).toBe('growth');
  });

  it('ignora venda perdida', () => {
    const saida = insightDeFaturamento(
      [venda({ status: 'lost', valor: 9999, data: dias(3) })],
      dinheiro,
      AGORA
    );
    expect(saida.texto).toContain('Nenhuma venda ganha');
  });
});

describe('insightDeCiclo', () => {
  it('diz que nao ha fechamento para medir', () => {
    expect(insightDeCiclo([], AGORA).texto).toContain('Nenhuma venda fechada');
  });

  it('trata ciclo maior como alerta', () => {
    const saida = insightDeCiclo(
      [
        // atual: 10 dias de ciclo
        venda({ created_at: dias(13), data: dias(3) }),
        // anterior: 5 dias de ciclo
        venda({ created_at: dias(45), data: dias(40) }),
      ],
      AGORA
    );
    expect(saida.tipo).toBe('warning');
    expect(saida.texto).toContain('10 dia(s) em média, contra 5');
  });
});

describe('insightDeConversao', () => {
  it('diz que nada foi decidido no periodo', () => {
    expect(insightDeConversao([], AGORA).texto).toContain('Nenhum negócio decidido');
  });

  it('mede ganhas sobre decididas', () => {
    const saida = insightDeConversao(
      [
        venda({ status: 'completed', data: dias(2) }),
        venda({ status: 'completed', data: dias(2) }),
        venda({ status: 'lost', data: dias(2) }),
        venda({ status: 'lost', data: dias(2) }),
      ],
      AGORA
    );
    expect(saida.texto).toContain('50% dos 4 negócios decididos');
    expect(saida.tipo).toBe('success');
  });
});

describe('insightsDeDesempenho', () => {
  it('devolve os tres insights, na ordem da tela', () => {
    const saida = insightsDeDesempenho([], dinheiro, AGORA);
    expect(saida.map(i => i.id)).toEqual(['faturamento', 'ciclo', 'conversao']);
  });

  it('nao contem nenhuma das frases fixas que substituiu', () => {
    const texto = insightsDeDesempenho(
      [venda({ valor: 1000, data: dias(3) })],
      dinheiro,
      AGORA
    )
      .map(i => i.texto)
      .join(' ');
    expect(texto).not.toContain('15% acima da projeção');
    expect(texto).not.toContain('aumentou 12%');
    expect(texto).not.toContain('MQL');
  });
});
