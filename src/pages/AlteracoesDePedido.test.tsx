import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelmetProvider } from 'react-helmet-async';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AlteracoesDePedido from './AlteracoesDePedido';

const definir = vi.hoisted(() => vi.fn());
const lista = vi.hoisted(() => ({ data: [] as unknown[] }));
vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => ({ isAdmin: true }) }));
vi.mock('@/hooks/orders/useAlteracaoPedido', async original => ({
  ...(await original<typeof import('@/hooks/orders/useAlteracaoPedido')>()),
  useAlteracoesPedido: () => ({ data: [], isLoading: false, isError: false }),
  useAprovadoresDeAlteracao: () => ({
    data: lista.data,
    isLoading: false,
    isError: false,
  }),
  useDefinirAprovador: () => ({ mutate: definir, isPending: false }),
}));
vi.mock('@/hooks/orders/useCancelamentoPedido', async original => ({
  ...(await original<typeof import('@/hooks/orders/useCancelamentoPedido')>()),
  useCancelamentos: () => ({ data: [], isLoading: false, isError: false }),
  useDirecao: () => ({ data: [], isLoading: false, isError: false }),
  useDefinirDirecao: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const abre = () => {
  render(
    <HelmetProvider>
      <AlteracoesDePedido />
    </HelmetProvider>
  );
  return userEvent.setup();
};
const area = (nome: string) => screen.getByText(nome).parentElement as HTMLElement;

describe('quem aprova alteração de pedido', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    lista.data = [
      { area: 'compras', user_id: null, email: 'nova@empresa.com', nome: null },
      { area: 'arte_final', user_id: 'u1', email: 'arte@empresa.com', nome: 'Arte' },
    ];
  });

  it('mostra quem ainda não tem conta e que a área segue parada até ela chegar', async () => {
    const pessoa = abre();
    const compras = area('Coordenador de Compras');
    expect(within(compras).getByText(/ainda sem conta/)).toBeInTheDocument();
    expect(within(compras).getByText(/À espera da conta/)).toBeInTheDocument();
    expect(
      within(area('Arte-final (fechamento)')).queryByText(/À espera|Ninguém/)
    ).toBeNull();
    expect(
      within(area('Diretora Financeira')).getByText(/Ninguém cadastrado/)
    ).toBeInTheDocument();

    await pessoa.click(within(compras).getByRole('button', { name: 'Tirar' }));
    expect(definir).toHaveBeenCalledWith({
      area: 'compras',
      email: 'nova@empresa.com',
      ativo: false,
    });
  });
});
