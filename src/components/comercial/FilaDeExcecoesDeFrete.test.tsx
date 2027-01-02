import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  leitura: { data: [] as unknown, error: null as { message: string } | null },
  colunas: '',
  filtros: [] as [string, unknown][],
  atualizacoes: [] as Record<string, unknown>[],
  funcoes: [] as string[],
  aprovaNoComercial: true,
}));

vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({ canApproveCommercialDiscount: estado.aprovaNoComercial }),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: (nome: string) => {
      estado.funcoes.push(nome);
      return Promise.resolve(estado.leitura);
    },
    from: () => {
      const q: Record<string, unknown> = {};
      const chain = () => q;
      Object.assign(q, {
        select: (colunas: string) => {
          estado.colunas = colunas;
          return q;
        },
        order: chain,
        limit: chain,
        eq: (coluna: string, valor: unknown) => {
          estado.filtros.push([coluna, valor]);
          return q;
        },
        update: (linha: Record<string, unknown>) => {
          estado.atualizacoes.push(linha);
          return q;
        },
        then: (ok: (v: unknown) => unknown) => Promise.resolve(estado.leitura).then(ok),
      });
      return q;
    },
  },
}));

import { FilaDeExcecoes, FilaDeExcecoesDeFrete } from './FilaDeExcecoesDeFrete';

const renderFila = (fila = <FilaDeExcecoesDeFrete />) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>{fila}</MemoryRouter>
    </QueryClientProvider>
  );

const excecao = (extra: Record<string, unknown> = {}) => ({
  id: 'f1',
  tipo: 'frete',
  referencia_id: 'pedido-1',
  motivo: 'Cliente recorrente',
  decisao: null,
  decidido_em: null,
  observacao: null,
  created_at: '2026-12-15T12:00:00Z',
  ...extra,
});

describe('FilaDeExcecoesDeFrete', () => {
  beforeEach(() => {
    estado.leitura = { data: [], error: null };
    estado.filtros = [];
    estado.atualizacoes = [];
    estado.funcoes = [];
    estado.aprovaNoComercial = true;
  });

  it('fila vazia avisa que ninguém pediu exceção', async () => {
    renderFila();
    expect(await screen.findByText('Nenhuma exceção pedida.')).toBeInTheDocument();
  });

  const doMinimo = (extra: Record<string, unknown> = {}) =>
    excecao({
      quote_id: 'q1',
      numero: 'ORC-77',
      cliente: 'Empresa Ficticia',
      valor: 2000,
      pode_decidir: true,
      ...extra,
    });

  it('pedido mínimo: quem decide vê orçamento, cliente, valor, motivo e os dois botões', async () => {
    estado.leitura = { data: [doMinimo()], error: null };
    renderFila(<FilaDeExcecoes tipo="pedido_minimo" />);
    expect(await screen.findByText(/ORC-77 · Empresa Ficticia/)).toHaveTextContent(
      '2.000,00'
    );
    expect(screen.getByText('Cliente recorrente')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Aprovar exceção/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /^Recusar exceção/ })).toBeEnabled();
    expect(screen.getByRole('link', { name: 'Abrir orçamento' })).toHaveAttribute(
      'href',
      '/orcamentos?orcamento=q1'
    );
    expect(estado.funcoes).toContain('pedido_minimo_fila');
  });

  it('pedido mínimo: a Coordenação do Financeiro decide sem link para o que não abre', async () => {
    estado.aprovaNoComercial = false;
    estado.leitura = { data: [doMinimo()], error: null };
    renderFila(<FilaDeExcecoes tipo="pedido_minimo" />);
    expect(
      await screen.findByRole('button', { name: /^Aprovar exceção/ })
    ).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('pedido mínimo: quem não decide vê que está esperando, sem botão', async () => {
    estado.leitura = { data: [doMinimo({ pode_decidir: false })], error: null };
    renderFila(<FilaDeExcecoes tipo="pedido_minimo" />);
    expect(
      await screen.findByText(
        'Esperando autorização do Coordenador Comercial ou da Coordenação do Financeiro'
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('lê só as exceções de frete', async () => {
    estado.leitura = { data: [excecao()], error: null };
    renderFila();
    await screen.findByText('Cliente recorrente');
    expect(estado.filtros).toContainEqual(['tipo', 'frete']);
    // A fila de frete não pode depender de coluna criada para o pedido mínimo.
    expect(estado.colunas).not.toContain('valor_referencia');
  });

  it('aprova com a observação digitada', async () => {
    estado.leitura = { data: [excecao()], error: null };
    renderFila();
    const usuario = userEvent.setup();

    await usuario.type(
      await screen.findByLabelText('Observação da decisão: Cliente recorrente'),
      'Aprovado por ser recompra anual'
    );
    await usuario.click(
      screen.getByRole('button', { name: 'Aprovar exceção: Cliente recorrente' })
    );

    await waitFor(() => expect(estado.atualizacoes).toHaveLength(1));
    expect(estado.atualizacoes[0]).toMatchObject({
      decisao: 'aprovada',
      observacao: 'Aprovado por ser recompra anual',
    });
    expect(estado.atualizacoes[0]?.decidido_em).toEqual(expect.any(String));
  });

  it('recusa sem observação manda observação nula, não string vazia', async () => {
    estado.leitura = { data: [excecao()], error: null };
    renderFila();
    const usuario = userEvent.setup();

    await usuario.click(
      await screen.findByRole('button', { name: 'Recusar exceção: Cliente recorrente' })
    );

    await waitFor(() => expect(estado.atualizacoes).toHaveLength(1));
    expect(estado.atualizacoes[0]).toMatchObject({
      decisao: 'recusada',
      observacao: null,
    });
  });

  it('recusa do banco aparece com o motivo, sem o código', async () => {
    estado.leitura = { data: [doMinimo()], error: null };
    renderFila(<FilaDeExcecoes tipo="pedido_minimo" />);
    const aprovar = await screen.findByRole('button', { name: /^Aprovar exceção/ });
    estado.leitura = {
      data: null,
      error: { message: '[NAO_DECIDE_O_PROPRIO] Quem pediu a excecao nao pode decidir.' },
    };
    await userEvent.click(aprovar);
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Quem pediu a excecao nao pode decidir.')
    );
  });

  it('exceção já decidida mostra a resposta e não oferece decidir de novo', async () => {
    estado.leitura = {
      data: [
        excecao({
          decisao: 'recusada',
          observacao: 'Margem não comporta',
          decidido_em: '2026-12-16T09:00:00Z',
        }),
      ],
      error: null,
    };
    renderFila();

    expect(await screen.findByText('Recusada')).toBeInTheDocument();
    expect(
      screen.getByText('Resposta registrada: Margem não comporta')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Aprovar exceção/ })
    ).not.toBeInTheDocument();
  });

  it('erro de leitura vira alerta com nova tentativa', async () => {
    estado.leitura = { data: null, error: { message: 'boom' } };
    renderFila();

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(/Não foi possível carregar a fila de exceções/);
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});
