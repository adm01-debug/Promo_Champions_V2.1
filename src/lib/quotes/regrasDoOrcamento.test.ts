import { format } from 'date-fns';
import { describe, expect, it } from 'vitest';
import {
  avisoDePedidoMinimo,
  dataDaValidade,
  recusaDoOrcamento,
  validadeMaxima,
  type ParametroOrcamento,
} from './regrasDoOrcamento';

const P: ParametroOrcamento = {
  validade_dias: 7,
  pedido_minimo: 3500,
  pedido_minimo_modo: 'avisar',
  alteracao_aprovacao_horas: 4,
  alteracao_aprovacao_modo: 'avisar',
};

describe('regras do orçamento', () => {
  it('validade máxima conta dias corridos, atravessando fim de semana e ano', () => {
    expect(validadeMaxima(7, new Date(2026, 11, 28))).toBe('2027-01-04');
  });

  it('mostra a mesma data que está gravada, sem voltar um dia', () => {
    expect(format(dataDaValidade('2026-12-31'), 'dd/MM/yyyy')).toBe('31/12/2026');
  });

  it('avisa abaixo do mínimo e cala no valor exato, em outra moeda e sem parâmetro', () => {
    expect(avisoDePedidoMinimo(3499.99, 'BRL', P)).toMatch(/3\.500,00/);
    expect(avisoDePedidoMinimo(3500, 'BRL', P)).toBeNull();
    expect(avisoDePedidoMinimo(10, 'USD', P)).toBeNull();
    expect(avisoDePedidoMinimo(1000, 'USD', P, 5.5)).toBeNull();
    expect(avisoDePedidoMinimo(1000, 'USD', P, 3)).toMatch(/3\.500,00/);
    expect(avisoDePedidoMinimo(10, 'BRL', null)).toBeNull();
  });

  it('no modo bloquear diz que o envio não sai', () => {
    expect(
      avisoDePedidoMinimo(10, 'BRL', { ...P, pedido_minimo_modo: 'bloquear' })
    ).toMatch(/só seguem com exceção/);
  });

  it('lê só as recusas do banco que têm texto para o usuário', () => {
    expect(
      recusaDoOrcamento({
        message: '[ABAIXO_DO_PEDIDO_MINIMO] O pedido minimo e de R$ 3500,00.',
      })
    ).toBe('O pedido minimo e de R$ 3500,00.');
    expect(recusaDoOrcamento({ message: 'duplicate key' })).toBeNull();
    expect(recusaDoOrcamento(null)).toBeNull();
  });
});
