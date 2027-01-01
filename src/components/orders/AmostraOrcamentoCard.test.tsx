import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  leitura: { data: [] as unknown, error: null as { message: string } | null },
  rpc: vi.fn(),
  gestao: false,
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({ isAdmin: estado.gestao, isAdminOrManager: estado.gestao }),
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ order: async () => estado.leitura }) }),
    }),
    rpc: estado.rpc,
  },
}));

import { toast } from 'sonner';
import { AmostraOrcamentoCard } from './AmostraOrcamentoCard';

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
const amostra = (status: string, extras: Record<string, unknown> = {}) => ({
  id: 'a1',
  order_id: 'p1',
  tipo: 'enviada',
  itens: [{ item_id: 'i1', quantidade: 10 }],
  enderecos: 1,
  motivo: 'Cliente pediu para ver a cor',
  status,
  solicitado_por: 'u2',
  solicitado_em: '2026-12-26T12:00:00Z',
  aprovado_por: null,
  aprovado_em: null,
  recusado_por: null,
  recusado_em: null,
  motivo_recusa: null,
  aviso_limite: null,
  cobranca_status: 'pendente_regra',
  cobranca_id: null,
  observacao: null,
  ...extras,
});
const renderCard = (status = 'pending') =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <AmostraOrcamentoCard pedidoId="p1" statusDoPedido={status} itens={itens} />
    </QueryClientProvider>
  );

describe('AmostraOrcamentoCard (E463)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    estado.leitura = { data: [], error: null };
    estado.gestao = false;
    estado.rpc.mockResolvedValue({ error: null });
  });

  it('registra a amostra por foto com item, quantidade, enderecos e motivo', async () => {
    renderCard();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Registrar amostra' })
    );
    await userEvent.selectOptions(screen.getByLabelText('Tipo da amostra'), 'foto');
    await userEvent.type(screen.getByLabelText(/Caneta/), '10');
    await userEvent.type(
      screen.getByLabelText('Motivo da amostra'),
      'Cliente quer ver a cor'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enviar para aprovacao' }));
    await waitFor(() =>
      expect(estado.rpc).toHaveBeenCalledWith('orcamento_amostra_registrar', {
        p_order_id: 'p1',
        p_tipo: 'foto',
        p_itens: [{ item_id: 'i1', quantidade: 10 }],
        p_motivo: 'Cliente quer ver a cor',
        p_enderecos: 1,
      })
    );
  });

  it('frete nao e peca: nao aparece na amostra', async () => {
    renderCard();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Registrar amostra' })
    );
    expect(screen.getByLabelText(/Caneta/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Frete/)).not.toBeInTheDocument();
  });

  it('bloqueia o envio sem motivo, sem item ou com quantidade acima do orcamento', async () => {
    renderCard();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Registrar amostra' })
    );
    const enviar = screen.getByRole('button', { name: 'Enviar para aprovacao' });
    expect(enviar).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/Caneta/), '101');
    await userEvent.type(
      screen.getByLabelText('Motivo da amostra'),
      'Cliente quer ver a cor'
    );
    expect(screen.getByRole('alert')).toHaveTextContent('numeros inteiros');
    expect(enviar).toBeDisabled();
    expect(estado.rpc).not.toHaveBeenCalled();
  });

  it('mostra o texto que o banco devolve quando a RPC recusa' /*ENVIO*/, async () => {
    estado.rpc.mockResolvedValue({
      error: { message: '[JA_ENCAMINHADA] Esta amostra nao esta pronta para envio.' },
    });
    estado.leitura = { data: [amostra('aprovada')], error: null };
    renderCard();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Marcar como enviada' })
    );
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Esta amostra nao esta pronta para envio.')
    );
  });

  it('vendedor ve a amostra e o aviso de limite, mas nao aprova', async () => {
    estado.leitura = {
      data: [
        amostra('aguardando_aprovacao', {
          aviso_limite: 'Acima de 10 unidades (limite a confirmar com o dono).',
        }),
      ],
      error: null,
    };
    renderCard();
    expect(
      await screen.findByText('Aguardando aprovacao do Diretor')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Acima de 10 unidades (limite a confirmar com o dono).')
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aprovar amostra' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Recusar amostra' })).toBeNull();
  });

  it('Diretor aprova amostra de outro vendedor', async () => {
    estado.gestao = true;
    estado.leitura = { data: [amostra('aguardando_aprovacao')], error: null };
    renderCard();
    await userEvent.click(await screen.findByRole('button', { name: 'Aprovar amostra' }));
    await waitFor(() =>
      expect(estado.rpc).toHaveBeenCalledWith('orcamento_amostra_decidir', {
        p_id: 'a1',
        p_aprovar: true,
        p_motivo_recusa: undefined,
      })
    );
  });

  it('nao deixa quem registrou aprovar a propria amostra', async () => {
    estado.gestao = true;
    estado.leitura = {
      data: [amostra('aguardando_aprovacao', { solicitado_por: 'u1' })],
      error: null,
    };
    renderCard();
    expect(
      await screen.findByText('Aguardando aprovacao do Diretor')
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aprovar amostra' })).toBeNull();
  });

  it('recusa exige motivo antes de confirmar', async () => {
    estado.gestao = true;
    estado.leitura = { data: [amostra('aguardando_aprovacao')], error: null };
    renderCard();
    await userEvent.click(await screen.findByRole('button', { name: 'Recusar amostra' }));
    const confirmar = screen.getByRole('button', { name: 'Confirmar recusa' });
    expect(confirmar).toBeDisabled();
    await userEvent.type(
      screen.getByLabelText('Motivo da recusa'),
      'cliente ja tem a peca'
    );
    await userEvent.click(confirmar);
    await waitFor(() =>
      expect(estado.rpc).toHaveBeenCalledWith('orcamento_amostra_decidir', {
        p_id: 'a1',
        p_aprovar: false,
        p_motivo_recusa: 'cliente ja tem a peca',
      })
    );
  });

  it('amostra aprovada mostra data e cobranca pendente da regra', async () => {
    estado.leitura = {
      data: [amostra('aprovada', { aprovado_em: '2026-12-26T13:00:00Z' })],
      error: null,
    };
    renderCard();
    expect(await screen.findByText(/Aprovada em/)).toBeInTheDocument();
    expect(screen.getByText('Cobranca: pendente da regra do dono')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Marcar como enviada' })
    ).toBeInTheDocument();
  });

  it('pedido cancelado nao oferece registrar amostra', async () => {
    renderCard('cancelled');
    expect(
      await screen.findByText('Orcamento encerrado nao recebe amostra.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Registrar amostra' })).toBeNull();
  });

  it('falha de leitura aparece como erro, nao como lista vazia', async () => {
    estado.leitura = { data: null, error: { message: 'x' } };
    renderCard();
    expect(await screen.findByRole('alert')).toHaveTextContent('Nao foi possivel');
    expect(screen.queryByText('Nenhuma amostra registrada.')).toBeNull();
  });
});
