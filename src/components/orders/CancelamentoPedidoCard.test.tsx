import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CancelamentoPedido } from '@/hooks/orders/useCancelamentoPedido';
import type { OrderStatus } from './orderHelpers';
import { CancelamentoPedidoCard } from './CancelamentoPedidoCard';

const rpc = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('sonner', () => ({ toast }));

const base: CancelamentoPedido = {
  id: 'c1',
  order_id: 'o1',
  numero: 'P-1',
  motivo: 'mudou a data do evento',
  mensagem_cliente: 'pode cancelar',
  solicitado_por: 'Vendedora',
  solicitado_em: '2026-12-27T18:00:00Z',
  material_comprado: 'nao',
  material_observacao: null,
  status: 'aguardando_decisao',
  decidido_por: null,
  decidido_em: null,
  observacao: null,
  destino_do_sinal: null,
  posso_responder_compra: false,
  posso_decidir: false,
  posso_desistir: false,
};
const respostas: Record<string, unknown> = {};
const abre = (situacao: OrderStatus = 'confirmed') => {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <CancelamentoPedidoCard pedidoId="o1" situacao={situacao} />
    </QueryClientProvider>
  );
  return userEvent.setup();
};
const lista = (...c: Partial<CancelamentoPedido>[]) => {
  respostas.pedido_cancelamento_listar = {
    data: c.map(x => ({ ...base, ...x })),
    error: null,
  };
};

describe('cancelamento do pedido', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    lista();
    rpc.mockImplementation((nome: string) =>
      Promise.resolve(respostas[nome] ?? { data: null, error: null })
    );
  });

  it('pede com motivo e o que o cliente escreveu', async () => {
    const pessoa = abre();
    await pessoa.click(await screen.findByRole('button', { name: 'Pedir cancelamento' }));
    const janela = await screen.findByRole('dialog');
    const enviar = within(janela).getByRole('button', { name: 'Pedir cancelamento' });
    await pessoa.type(within(janela).getByLabelText('Por que cancelar'), 'mudou a data');
    expect(enviar).toBeDisabled();
    await pessoa.type(
      within(janela).getByLabelText('O que o cliente escreveu'),
      'pode cancelar'
    );
    await pessoa.click(enviar);
    expect(rpc).toHaveBeenCalledWith('pedido_cancelamento_solicitar', {
      p_order_id: 'o1',
      p_motivo: 'mudou a data',
      p_mensagem_cliente: 'pode cancelar',
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('quem decide lê o que acontece com o sinal; recusar exige observação', async () => {
    lista({ posso_decidir: true, material_comprado: 'sim' });
    respostas.pedido_cancelamento_decidir = { data: 'aprovado', error: null };
    const pessoa = abre();
    expect(
      await screen.findByText(/a direção decide, e o sinal vira crédito/)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pedir cancelamento' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Recusar' })).toBeDisabled();
    await pessoa.click(screen.getByRole('button', { name: /Aprovar/ }));
    expect(rpc).toHaveBeenCalledWith('pedido_cancelamento_decidir', {
      p_id: 'c1',
      p_aprovar: true,
    });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        'Pedido cancelado. Os outros setores foram avisados.'
      )
    );
  });

  it('compra feita nesse meio-tempo: diz que nada foi cancelado', async () => {
    lista({ posso_decidir: true });
    respostas.pedido_cancelamento_decidir = {
      data: 'passou_para_a_direcao',
      error: null,
    };
    const pessoa = abre();
    await pessoa.click(await screen.findByRole('button', { name: /Aprovar/ }));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        expect.stringContaining('Nada foi cancelado')
      )
    );
  });

  it('Compras só vê a pergunta dela', async () => {
    lista({
      status: 'aguardando_compras',
      material_comprado: 'nao_confirmado',
      posso_responder_compra: true,
    });
    const pessoa = abre();
    await pessoa.click(await screen.findByRole('button', { name: 'Ainda não comprado' }));
    expect(screen.queryByRole('button', { name: /Aprovar/ })).toBeNull();
    expect(rpc).toHaveBeenCalledWith('pedido_cancelamento_responder_compra', {
      p_id: 'c1',
      p_comprado: false,
    });
  });

  it('pedido despachado sem cancelamento não mostra o cartão', async () => {
    abre('shipped');
    await waitFor(() => expect(screen.queryByText('Cancelamento')).toBeNull());
  });

  it('recusado pode ser pedido de novo; falha ao carregar aparece como falha', async () => {
    lista({
      status: 'recusado',
      decidido_em: '2026-12-27T19:00:00Z',
      observacao: 'voltou',
    });
    abre();
    expect(
      await screen.findByRole('button', { name: 'Pedir cancelamento' })
    ).toBeInTheDocument();
    respostas.pedido_cancelamento_listar = { data: null, error: { message: 'x' } };
    abre();
    expect(
      await screen.findByText('Não foi possível carregar o cancelamento deste pedido.')
    ).toBeInTheDocument();
  });
});
