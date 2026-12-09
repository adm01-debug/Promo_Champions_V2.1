import { render } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/quotes/QuoteDetailDialog', () => ({
  QuoteDetailDialog: () => null,
}));
vi.mock('@/components/quotes/QuoteCard', () => ({
  QuoteCard: () => <div data-testid="quote-card" />,
}));

const refetch = vi.fn();
const estadoDaConsulta = { isError: true };

vi.mock('@/hooks/useQuotes', () => ({
  useQuotes: () => ({
    data: estadoDaConsulta.isError ? undefined : [],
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

function renderizar() {
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <Orcamentos />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('Orcamentos', () => {
  it('mostra erro com nova tentativa, nao "Nenhuma Proposta Ativa", quando a consulta falha', () => {
    estadoDaConsulta.isError = true;
    renderizar();

    expect(screen.getByText('Não foi possível carregar as propostas')).toBeTruthy();
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeTruthy();
    expect(screen.queryByText('Nenhuma Proposta Ativa')).toBeNull();
  });

  it('mantem "Nenhuma Proposta Ativa" quando a consulta deu certo e veio vazia', () => {
    estadoDaConsulta.isError = false;
    renderizar();

    expect(screen.getByText('Nenhuma Proposta Ativa')).toBeTruthy();
    expect(screen.queryByText('Não foi possível carregar as propostas')).toBeNull();
  });
});
