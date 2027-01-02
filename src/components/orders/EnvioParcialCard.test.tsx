import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  leitura: { data: [] as unknown, error: null as { message: string } | null },
  rpc: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ order: async () => estado.leitura }) }),
    }),
    rpc: estado.rpc,
  },
}));

import { toast } from 'sonner';
import { mensagemDaRecusa, saldoPorItem } from '@/hooks/orders/useEnvioParcial';
import { EnvioParcialCard } from './EnvioParcialCard';

const itens = [
  { id: 'i1', order_id: 'p1', product_name: 'Caneta', quantity: 100, unit_price: 5 },
  {
    id: 'i2',
    order_id: 'p1',
    product_name: 'Frete',
    quantity: 1,
    unit_price: 30,
    eh_frete: true,
  },
];
const envio = (status: string) => ({
  id: 'e1',
  itens: [{ item_id: 'i1', produto: 'Caneta', quantidade: 60 }],
  motivo: 'evento',
  status,
  solicitado_por: 'u1',
  solicitado_em: '2026-12-26T12:00:00Z',
  observacao: null,
});
const renderCard = (status = 'confirmed') =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <EnvioParcialCard pedidoId="p1" statusDoPedido={status} itens={itens} />
    </QueryClientProvider>
  );

describe('EnvioParcialCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    estado.leitura = { data: [], error: null };
    estado.rpc.mockResolvedValue({ error: null });
  });

  it('só desconta do saldo o que foi autorizado', () => {
    expect(saldoPorItem(itens, [envio('pendente') as never])).toEqual({ i1: 100, i2: 1 });
    expect(saldoPorItem(itens, [envio('autorizado') as never])).toEqual({
      i1: 40,
      i2: 1,
    });
  });

  it('sem a marca "faturar parcial" não envia o pedido', async () => {
    renderCard();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Pedir envio parcial' })
    );
    await userEvent.type(screen.getByLabelText(/Caneta/), '60');
    await userEvent.type(screen.getByLabelText(/Por que/), 'evento no dia 10');
    expect(
      screen.getByRole('button', { name: 'Enviar para autorização' })
    ).toBeDisabled();
    expect(estado.rpc).not.toHaveBeenCalled();
  });

  it('envia os itens escolhidos com o motivo e a marca', async () => {
    renderCard();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Pedir envio parcial' })
    );
    await userEvent.type(screen.getByLabelText(/Caneta/), '60');
    await userEvent.type(screen.getByLabelText(/Por que/), 'evento no dia 10');
    await userEvent.click(screen.getByRole('checkbox', { name: /Faturar parcial/ }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Enviar para autorização' })
    );
    await waitFor(() =>
      expect(estado.rpc).toHaveBeenCalledWith('pedido_envio_parcial_solicitar', {
        p_order_id: 'p1',
        p_itens: [{ item_id: 'i1', quantidade: 60 }],
        p_motivo: 'evento no dia 10',
        p_faturar_parcial: true,
      })
    );
  });

  it('frete não é peça: não aparece na lista do que pode sair', async () => {
    renderCard();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Pedir envio parcial' })
    );
    expect(screen.getByLabelText(/Caneta/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Frete/)).not.toBeInTheDocument();
  });

  it('não deixa enviar quantidade acima do saldo', async () => {
    renderCard();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Pedir envio parcial' })
    );
    await userEvent.type(screen.getByLabelText(/Caneta/), '101');
    await userEvent.type(screen.getByLabelText(/Por que/), 'evento no dia 10');
    expect(
      screen.getByRole('button', { name: 'Enviar para autorização' })
    ).toBeDisabled();
  });

  it('com um pendente, não abre outro e mostra o motivo que o banco devolveu', async () => {
    estado.leitura = { data: [envio('pendente')], error: null };
    estado.rpc.mockResolvedValue({ error: { message: '[JA_DECIDIDO] Ja decidido.' } });
    renderCard();
    expect(
      await screen.findByRole('button', { name: 'Pedir envio parcial' })
    ).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /Cancelar pedido/ }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Ja decidido.'));
  });

  it('pedido já despachado não oferece envio parcial', async () => {
    renderCard('shipped');
    expect(await screen.findByText(/ainda não despachado/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pedir envio parcial' })).toBeNull();
  });

  it('falha de leitura aparece como erro, não como lista vazia', async () => {
    estado.leitura = { data: null, error: { message: 'x' } };
    renderCard();
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível');
    expect(screen.queryByText('Nenhum envio parcial pedido.')).toBeNull();
  });

  it('erro sem código usa a mensagem padrão', () => {
    expect(mensagemDaRecusa({ message: 'JWT expired' }, 'padrão')).toBe('padrão');
  });
});
