import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { OrderRow } from '@/hooks/orders/useOrder';
import { CondicoesDoFinanceiroCard } from './CondicoesDoFinanceiroCard';

const mostra = (pedido: Partial<OrderRow>) =>
  render(<CondicoesDoFinanceiroCard pedido={pedido as OrderRow} />);

describe('condições definidas pelo Financeiro', () => {
  it('mostra sinal, modo fiscal e por que mudou', () => {
    mostra({
      credit_status: 'aprovado',
      sinal_percentual: 50,
      sinal_valor: 500,
      modo_fiscal: 'venda_na_saida',
      modo_fiscal_em: '2026-12-27T18:00:00Z',
      modo_fiscal_motivo: 'cliente pediu nota única',
    });
    expect(screen.getByText(/50% · R\$\s500,00/)).toBeInTheDocument();
    expect(screen.getByText('Nota de venda na saída')).toBeInTheDocument();
    expect(screen.getByText(/cliente pediu nota única/)).toBeInTheDocument();
  });

  it('modo fiscal desconhecido aparece como a conferir', () => {
    mostra({
      credit_status: 'aprovado',
      sinal_percentual: 30,
      modo_fiscal_a_conferir: 'x9',
    });
    expect(
      screen.getByText(/a conferir com o Financeiro: veio como "x9"/)
    ).toBeInTheDocument();
  });

  it('pedido reprovado mostra o motivo', () => {
    mostra({ credit_status: 'reprovado', credit_refusal_reason: 'margem' });
    expect(screen.getByText('Crédito reprovado')).toBeInTheDocument();
    expect(screen.getByText('Margem')).toBeInTheDocument();
  });

  it('aprovado no formato antigo diz que faltam as condições', () => {
    mostra({ credit_status: 'aprovado' });
    expect(screen.getByText(/sem informar sinal nem modo fiscal/)).toBeInTheDocument();
  });

  it('pedido sem análise de crédito não mostra o cartão', () => {
    const { container } = mostra({ credit_status: 'nao_aplicavel' });
    expect(container).toBeEmptyDOMElement();
  });
});
