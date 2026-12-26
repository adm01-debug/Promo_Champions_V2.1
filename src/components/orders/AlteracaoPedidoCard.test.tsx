import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({ lista: [] as unknown[], falha: false, rpc: vi.fn() }));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: estado.rpc } }));
vi.mock('@/components/quotes/RegistrarAprovacaoDialog', () => ({
  RegistrarAprovacaoDialog: ({
    confirmacao,
  }: {
    confirmacao: {
      rotulo: string;
      onConfirmar: (id: string, fechar: () => void) => void;
    };
  }) => (
    <button onClick={() => confirmacao.onConfirmar('prova-1', () => {})}>
      {confirmacao.rotulo}
    </button>
  ),
}));

import { toast } from 'sonner';
import type { OrderRow } from '@/hooks/orders/useOrder';
import { AlteracaoPedidoCard } from './AlteracaoPedidoCard';

const pedido = (extra: Partial<OrderRow> = {}) =>
  ({ id: 'p1', status: 'confirmed', total: 950, quote_id: 'q1', ...extra }) as OrderRow;
const itens = [
  { id: 'i1', order_id: 'p1', product_name: 'Caneta', quantity: 100, unit_price: 5 },
  { id: 'i2', order_id: 'p1', product_name: 'Copo', quantity: 50, unit_price: 10 },
];
const alteracao = (extra: Record<string, unknown> = {}) => ({
  id: 'a1',
  order_id: 'p1',
  quote_id: 'q1',
  numero: 'PED-1',
  itens: [
    {
      item_id: 'i2',
      produto: 'Copo',
      de: { quantidade: 50, preco: 10 },
      para: { quantidade: 0, preco: 10 },
    },
  ],
  prazo_anterior: null,
  prazo_novo: '2027-01-30',
  outras_mudancas: null,
  valor_anterior: 950,
  valor_novo: 450,
  motivo: 'cliente desistiu do copo',
  status: 'em_aprovacao',
  solicitado_em: '2026-12-26T12:00:00Z',
  prazo_em: '2026-12-28T15:00:00Z',
  atrasada: false,
  posso_confirmar: false,
  posso_cancelar: false,
  areas_para_decidir: [],
  decisoes: [
    {
      area: 'compras',
      aprovou: true,
      observacao: null,
      decidido_em: '2026-12-26T13:00:00Z',
    },
  ],
  ...extra,
});
const renderCard = (p = pedido()) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <AlteracaoPedidoCard pedido={p} itens={itens} />
    </QueryClientProvider>
  );

const primeiraQuantidade = () => {
  const [campo] = screen.getAllByLabelText('Quantidade');
  if (!campo) throw new Error('nenhum campo de quantidade na tela');
  return campo;
};

describe('AlteracaoPedidoCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    estado.lista = [];
    estado.falha = false;
    estado.rpc.mockImplementation(async (nome: string) =>
      nome === 'alteracao_pedido_listar'
        ? estado.falha
          ? { data: null, error: { message: 'x' } }
          : { data: estado.lista, error: null }
        : { data: null, error: null }
    );
  });

  it('manda só o que mudou e mostra o total novo antes de enviar', async () => {
    renderCard();
    await userEvent.click(await screen.findByRole('button', { name: 'Pedir alteração' }));
    const qtd = primeiraQuantidade();
    await userEvent.clear(qtd);
    await userEvent.type(qtd, '200');
    expect(screen.getByText(/1\.450,00/)).toBeInTheDocument();
    const enviar = screen.getByRole('button', { name: 'Enviar para aprovação' });
    expect(enviar).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Motivo da alteração'), 'mais canetas');
    await userEvent.click(enviar);
    await waitFor(() =>
      expect(estado.rpc).toHaveBeenCalledWith('alteracao_pedido_solicitar', {
        p_order_id: 'p1',
        p_itens: [{ item_id: 'i1', quantidade: 200, preco: 5 }],
        p_motivo: 'mais canetas',
      })
    );
  });

  it('mostra até quando as áreas decidem e avisa quando passou', async () => {
    estado.lista = [alteracao()];
    const { unmount } = renderCard();
    expect(await screen.findByText(/^Decidir até/)).toBeInTheDocument();
    unmount();
    estado.lista = [alteracao({ atrasada: true })];
    renderCard();
    expect(await screen.findByText(/^Fora do prazo/)).toBeInTheDocument();
  });

  it('sem mudança, ou com quantidade apagada, não envia', async () => {
    renderCard();
    await userEvent.click(await screen.findByRole('button', { name: 'Pedir alteração' }));
    await userEvent.type(screen.getByLabelText('Motivo da alteração'), 'motivo longo');
    const enviar = screen.getByRole('button', { name: 'Enviar para aprovação' });
    expect(enviar).toBeDisabled();
    await userEvent.clear(primeiraQuantidade());
    expect(enviar).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('Confira as quantidades');
  });

  it('mostra as quatro áreas, o item retirado e trava um segundo pedido', async () => {
    estado.lista = [alteracao()];
    renderCard();
    expect(await screen.findByText(/retirado \(eram 50/)).toBeInTheDocument();
    expect(screen.getAllByText('Pendente')).toHaveLength(3);
    expect(screen.getByText('Aprovou')).toBeInTheDocument();
    expect(screen.getByText(/30\/01\/2027/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pedir alteração' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Aprovar' })).toBeNull();
  });

  it('aprovador decide pela área dele; recusar exige observação', async () => {
    estado.lista = [alteracao({ areas_para_decidir: ['financeiro'] })];
    renderCard();
    expect(await screen.findByRole('button', { name: 'Recusar' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }));
    await waitFor(() =>
      expect(estado.rpc).toHaveBeenCalledWith('alteracao_pedido_decidir', {
        p_id: 'a1',
        p_area: 'financeiro',
        p_aprovar: true,
        p_observacao: '',
      })
    );
  });

  it('com o e-mail antigo do cliente, mostra o motivo do banco', async () => {
    estado.lista = [alteracao({ status: 'aguardando_cliente', posso_confirmar: true })];
    renderCard();
    const botao = await screen.findByRole('button', {
      name: 'Registrar novo e-mail do cliente',
    });
    estado.rpc.mockResolvedValueOnce({
      data: null,
      error: { message: '[PROVA_ANTIGA] Anexe o e-mail novo.' },
    });
    await userEvent.click(botao);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Anexe o e-mail novo.'));
  });

  it('pedido sem orçamento, ou já despachado, explica e não oferece o botão', async () => {
    const { unmount } = renderCard(pedido({ quote_id: null }));
    expect(await screen.findByText(/não tem orçamento de origem/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pedir alteração' })).toBeNull();
    unmount();
    renderCard(pedido({ status: 'shipped' }));
    expect(await screen.findByText(/ainda não despachado/)).toBeInTheDocument();
  });

  it('falha de leitura não vira "nenhuma alteração"', async () => {
    estado.falha = true;
    renderCard();
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível');
    expect(screen.queryByText('Nenhuma alteração pedida.')).toBeNull();
  });
});
