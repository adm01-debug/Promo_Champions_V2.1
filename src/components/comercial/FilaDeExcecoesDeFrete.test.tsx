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
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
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
  });

  it('fila vazia avisa que ninguém pediu exceção', async () => {
    renderFila();
    expect(await screen.findByText('Nenhuma exceção pedida.')).toBeInTheDocument();
  });

  it('pedido mínimo: mostra o orçamento e o valor aprovado, e lê só esse tipo', async () => {
    estado.leitura = {
      data: [
        excecao({ tipo: 'pedido_minimo', referencia_id: 'q1', valor_referencia: 2000 }),
      ],
      error: null,
    };
    renderFila(<FilaDeExcecoes tipo="pedido_minimo" />);
    expect(await screen.findByRole('link', { name: 'Abrir orçamento' })).toHaveAttribute(
      'href',
      '/orcamentos?orcamento=q1'
    );
    expect(screen.getByText(/2\.000,00/)).toBeInTheDocument();
    expect(estado.filtros).toContainEqual(['tipo', 'pedido_minimo']);
    expect(estado.colunas).toContain('valor_referencia');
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
    estado.leitura = { data: [excecao({ tipo: 'pedido_minimo' })], error: null };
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
