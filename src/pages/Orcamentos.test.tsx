import { render } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/quotes/QuoteDetailDialog', () => ({
  QuoteDetailDialog: ({
    quote,
    open,
  }: {
    quote: { id: string } | null;
    open: boolean;
  }) => (open ? <div data-testid="detalhe-do-orcamento">{quote?.id}</div> : null),
}));
vi.mock('@/components/quotes/QuoteCard', () => ({
  QuoteCard: () => <div data-testid="quote-card" />,
}));

const refetch = vi.fn();
const estadoDaConsulta: { isError: boolean; lista: Array<{ id: string }> } = {
  isError: true,
  lista: [],
};

vi.mock('@/hooks/useQuotes', () => ({
  useQuotes: () => ({
    data: estadoDaConsulta.isError ? undefined : estadoDaConsulta.lista,
    isLoading: false,
    isError: estadoDaConsulta.isError,
    refetch,
  }),
  useQuoteSummary: () => ({ data: undefined }),
  useCreateQuote: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }),
  useUpdateQuoteStatus: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteQuote: () => ({ mutate: vi.fn(), isPending: false }),
  useDealsForQuotes: () => ({ data: [] }),
  QUOTE_STATUSES: [
    { value: 'draft', label: 'Rascunho', color: 'bg-muted' },
    { value: 'sent', label: 'Enviada', color: 'bg-primary' },
  ],
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ salesperson: { id: 'sp-1' }, user: { id: 'u-1' } }),
}));

vi.mock('@/hooks/pricing/useRegrasDoOrcamento', () => ({
  useRegrasDoOrcamento: () => ({ data: { escalonamento: [], protecao: [] } }),
  buscarProdutoPorNomeOuSku: vi.fn().mockResolvedValue(null),
}));

vi.mock('@/hooks/useFormDraft', () => ({
  useFormDraft: () => ({ clearDraft: vi.fn() }),
}));

const { default: Orcamentos } = await import('./Orcamentos');

function renderizar(rota = '/orcamentos') {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[rota]}>
        <Orcamentos />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('Orcamentos', () => {
  it('mostra erro com nova tentativa, nao "Nenhuma Proposta Ativa", quando a consulta falha', () => {
    estadoDaConsulta.isError = true;
    estadoDaConsulta.lista = [];
    renderizar();

    expect(screen.getByText('Não foi possível carregar as propostas')).toBeTruthy();
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeTruthy();
    expect(screen.queryByText('Nenhuma Proposta Ativa')).toBeNull();
  });

  it('mantem "Nenhuma Proposta Ativa" quando a consulta deu certo e veio vazia', () => {
    estadoDaConsulta.isError = false;
    estadoDaConsulta.lista = [];
    renderizar();

    expect(screen.getByText('Nenhuma Proposta Ativa')).toBeTruthy();
    expect(screen.queryByText('Não foi possível carregar as propostas')).toBeNull();
  });

  // O aviso "pode fechar" (supabase/functions/receive-pode-fechar) manda o
  // vendedor para /orcamentos?orcamento=<id>; sem isto ele cairia só na lista.
  it('abre o detalhe do orcamento citado em ?orcamento=<id>', () => {
    estadoDaConsulta.isError = false;
    estadoDaConsulta.lista = [{ id: 'orc-1' }, { id: 'orc-2' }];
    renderizar('/orcamentos?orcamento=orc-2');

    expect(screen.getByTestId('detalhe-do-orcamento').textContent).toBe('orc-2');
  });

  it('nao abre detalhe quando o id da URL nao esta na lista', () => {
    estadoDaConsulta.isError = false;
    estadoDaConsulta.lista = [{ id: 'orc-1' }];
    renderizar('/orcamentos?orcamento=nao-existe');

    expect(screen.queryByTestId('detalhe-do-orcamento')).toBeNull();
  });
});
