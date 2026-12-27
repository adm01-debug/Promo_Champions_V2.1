import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({ fila: [] as unknown[], decidir: vi.fn() }));

vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({ canApproveCommercialDiscount: true }),
}));
vi.mock('@/hooks/sales/useSalespeople', () => ({
  useSalespeople: () => ({ data: [] }),
}));
vi.mock('@/hooks/comercial/useAlcadaDesconto', () => ({
  useAlcadasVigentes: () => ({ data: [], isLoading: false }),
  useHistoricoAlcada: () => ({ data: [] }),
  useDefinirAlcada: () => ({ mutate: vi.fn(), isPending: false }),
  useEncerrarAlcada: () => ({ mutate: vi.fn(), isPending: false }),
  useFilaDesconto: () => ({ data: estado.fila, isLoading: false }),
  useDecidirDesconto: () => ({ mutate: estado.decidir, isPending: false }),
}));

import AlcadaDesconto from './AlcadaDesconto';

const pedido = (extra: Record<string, unknown> = {}) => ({
  request_id: 'r1',
  orcamento: 'ORC-1',
  cliente: 'Cliente',
  vendedor: 'Vendedor',
  status: 'pending',
  percentual_pedido: 20,
  percentual_concedido: null,
  alcada_percentual: 10,
  valor_original: 1000,
  valor_pedido: 800,
  custo_total: 450,
  margem_valor: 350,
  margem_percentual: 43.75,
  abaixo_de_2x_custo: true,
  justificativa: null,
  solicitado_em: '2026-12-26T12:00:00Z',
  horas_restantes: 2,
  ...extra,
});
const abrirFila = async (linha: unknown) => {
  estado.fila = [linha];
  render(<AlcadaDesconto />);
  await userEvent.click(screen.getByRole('tab', { name: /Fila de aprovacao/ }));
};

describe('fila de desconto: aviso de margem', () => {
  beforeEach(() => vi.clearAllMocks());

  it('refaz a conta com o percentual concedido e registra a margem que foi vista', async () => {
    await abrirFila(pedido());
    expect(screen.getByText('abaixo de 2x o custo')).toBeInTheDocument();

    const concedido = screen.getByLabelText('Percentual concedido');
    await userEvent.clear(concedido);
    await userEvent.type(concedido, '10');
    expect(screen.queryByText('abaixo de 2x o custo')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: /Aprovar/ }));
    await waitFor(() =>
      expect(estado.decidir).toHaveBeenCalledWith(
        expect.objectContaining({ percentualConcedido: 10, margemExibida: 450 })
      )
    );
  });

  it('abaixo de 2x é aviso: aprovar continua liberado', async () => {
    await abrirFila(pedido());
    expect(screen.getByText(/Financeiro ainda pode recusar/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Aprovar/ })).toBeEnabled();
  });

  it('sem custo, diz que a margem não foi conferida em vez de calar', async () => {
    await abrirFila(
      pedido({ custo_total: null, margem_valor: null, abaixo_de_2x_custo: false })
    );
    expect(screen.getByText('margem nao conferida')).toBeInTheDocument();
    expect(screen.queryByText('abaixo de 2x o custo')).toBeNull();
  });
});
