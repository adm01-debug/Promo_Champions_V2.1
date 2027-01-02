import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  leitura: { data: [] as unknown, error: null as { message: string } | null },
  inseridos: [] as Record<string, unknown>[],
  erroDoInsert: null as { message: string } | null,
  usuario: { id: 'user-1' } as { id: string } | null,
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: estado.usuario } }) },
    from: () => {
      const q: Record<string, unknown> = {};
      const chain = () => q;
      Object.assign(q, {
        select: chain,
        eq: chain,
        order: chain,
        limit: chain,
        insert: (linha: Record<string, unknown>) => {
          estado.inseridos.push(linha);
          return Promise.resolve({ data: null, error: estado.erroDoInsert });
        },
        then: (ok: (v: unknown) => unknown) => Promise.resolve(estado.leitura).then(ok),
      });
      return q;
    },
  },
}));

import { PedirExcecaoComercial } from './PedirExcecaoComercial';

const renderCard = (tipo: 'prazo' | 'frete' | 'pedido_minimo' = 'prazo') =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PedirExcecaoComercial tipo={tipo} pedidoId="pedido-1" numeroDoPedido="2026-0042" />
    </QueryClientProvider>
  );

const excecao = (extra: Record<string, unknown> = {}) => ({
  id: 'e1',
  motivo: 'Cliente aceitou duas remessas',
  decisao: null,
  observacao: null,
  decidido_em: null,
  created_at: '2026-12-15T12:00:00Z',
  ...extra,
});

describe('PedirExcecaoComercial', () => {
  beforeEach(() => {
    estado.leitura = { data: [], error: null };
    estado.inseridos = [];
    estado.erroDoInsert = null;
    estado.usuario = { id: 'user-1' };
  });

  it('pedido sem exceção mostra que não há nada pedido', async () => {
    renderCard();
    expect(
      await screen.findByText('Nenhuma exceção pedida para este pedido.')
    ).toBeInTheDocument();
  });

  it('pedido mínimo fala em orçamento, não em pedido', async () => {
    renderCard('pedido_minimo');
    expect(
      await screen.findByText('Nenhuma exceção pedida para este orçamento.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Pedir exceção de pedido mínimo' })
    ).toBeEnabled();
  });

  it('grava o pedido como exceção de prazo deste pedido, pendente e no nome do usuário', async () => {
    renderCard();
    const usuario = userEvent.setup();

    await usuario.click(
      await screen.findByRole('button', { name: 'Pedir exceção de prazo' })
    );
    await usuario.type(
      await screen.findByLabelText(/Por que este pedido precisa sair da política/),
      'Evento antecipado pelo cliente'
    );
    await usuario.click(screen.getByRole('button', { name: 'Enviar pedido' }));

    await waitFor(() => expect(estado.inseridos).toHaveLength(1));
    expect(estado.inseridos[0]).toEqual({
      tipo: 'prazo',
      referencia_id: 'pedido-1',
      motivo: 'Evento antecipado pelo cliente',
      solicitado_por: 'user-1',
    });
    // Sem `decisao` no insert: a policy comercial_excecao_insert só aceita pendente.
    expect(estado.inseridos[0]).not.toHaveProperty('decisao');
  });

  it('exceção sem decisão aparece como pendente e bloqueia um segundo pedido', async () => {
    estado.leitura = { data: [excecao()], error: null };
    renderCard();

    expect(await screen.findByText('Aguardando a gestão comercial')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pedir exceção de prazo' })).toBeDisabled();
    expect(
      screen.getByText(/Já existe um pedido aguardando decisão/)
    ).toBeInTheDocument();
  });

  it('mostra a decisão e a resposta da gestão, e libera pedir de novo', async () => {
    estado.leitura = {
      data: [
        excecao({
          decisao: 'recusada',
          observacao: 'Fornecedor não confirmou a antecipação',
          decidido_em: '2026-12-16T09:00:00Z',
        }),
      ],
      error: null,
    };
    renderCard();

    expect(await screen.findByText('Recusada')).toBeInTheDocument();
    expect(
      screen.getByText('Resposta da gestão: Fornecedor não confirmou a antecipação')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pedir exceção de prazo' })).toBeEnabled();
  });

  it('erro de leitura vira alerta com nova tentativa', async () => {
    estado.leitura = { data: null, error: { message: 'boom' } };
    renderCard();

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(/Não foi possível carregar os pedidos de exceção/);
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });

  it('motivo em branco não envia nada', async () => {
    renderCard();
    const usuario = userEvent.setup();

    await usuario.click(
      await screen.findByRole('button', { name: 'Pedir exceção de prazo' })
    );
    await usuario.type(
      await screen.findByLabelText(/Por que este pedido precisa sair da política/),
      '   '
    );

    expect(screen.getByRole('button', { name: 'Enviar pedido' })).toBeDisabled();
    expect(estado.inseridos).toHaveLength(0);
  });
  it('no modo frete grava tipo frete e troca os rótulos da tela', async () => {
    renderCard('frete');
    const usuario = userEvent.setup();

    expect(await screen.findByText('Exceção de frete')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Pedir exceção de frete' }));
    await usuario.type(
      await screen.findByLabelText(/sair da política de frete/),
      'Cliente recorrente; assumimos o frete'
    );
    await usuario.click(screen.getByRole('button', { name: 'Enviar pedido' }));

    await waitFor(() => expect(estado.inseridos).toHaveLength(1));
    expect(estado.inseridos[0]).toEqual({
      tipo: 'frete',
      referencia_id: 'pedido-1',
      motivo: 'Cliente recorrente; assumimos o frete',
      solicitado_por: 'user-1',
    });
  });

  it('pedido mínimo sem decisão diz quem pode autorizar', async () => {
    estado.leitura = { data: [excecao()], error: null };
    renderCard('pedido_minimo');
    expect(
      await screen.findByText(
        'Esperando autorização do Coordenador Comercial ou da Coordenação do Financeiro'
      )
    ).toBeInTheDocument();
  });
});
