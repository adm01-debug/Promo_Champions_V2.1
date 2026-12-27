import { render } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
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

vi.mock('@/hooks/quotes/useMudancasPedidas', () => ({
  useMudancasPedidas: () => ({ data: [] }),
  mudancaEmAberto: () => null,
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ salesperson: { id: 'sp-1' }, user: { id: 'u-1' } }),
}));

/** Produto devolvido pelo catálogo ao adicionar a linha (null = sem acerto). */
const produtoDoCatalogo: {
  valor: { id: string; custoUnitario: number | null } | null;
} = { valor: null };

vi.mock('@/hooks/pricing/useRegrasDoOrcamento', () => ({
  useRegrasDoOrcamento: () => ({ data: { escalonamento: [], protecao: [] } }),
  buscarProdutoPorNomeOuSku: vi.fn(async () => produtoDoCatalogo.valor),
}));

vi.mock('@/hooks/comercial/useParametroOrcamento', () => ({
  useParametroOrcamento: () => ({
    data: { validade_dias: 7, pedido_minimo: 3500, pedido_minimo_modo: 'avisar' },
  }),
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

  // `sales.markup_pct` é coluna gerada: sem prévia, a faixa crítica (< 20%) só
  // aparece depois de gravar. A conta vive em src/lib/markupHelpers.ts
  // (computeMarkupPct/computeMarginAmount) e precisa estar ligada aqui.
  describe('prévia de markup antes de gravar', () => {
    async function adicionarMais(preco: number, quantidade: number) {
      const user = userEvent.setup();
      await user.type(screen.getByPlaceholderText('Produto ou SKU'), 'Copo');
      const campoQtd = screen.getByPlaceholderText('Qtd');
      await user.clear(campoQtd);
      await user.type(campoQtd, String(quantidade));
      const campoPreco = screen.getByPlaceholderText('Preço');
      await user.clear(campoPreco);
      await user.type(campoPreco, String(preco));
      await user.click(
        screen.getByRole('button', { name: /adicionar item ao orçamento/i })
      );
      await screen.findByText('LINHA #2');
    }

    async function adicionarLinha(
      preco: number,
      quantidade = 1,
      custoUnitario: number | null = null
    ) {
      produtoDoCatalogo.valor =
        custoUnitario === null ? null : { id: 'p-1', custoUnitario };
      const user = userEvent.setup();
      renderizar();
      await user.click(screen.getByRole('button', { name: /novo cpq/i }));
      await user.click(screen.getByRole('tab', { name: /configuração de itens/i }));

      await user.type(screen.getByPlaceholderText('Produto ou SKU'), 'Caneca');
      const campoQtd = screen.getByPlaceholderText('Qtd');
      await user.clear(campoQtd);
      await user.type(campoQtd, String(quantidade));
      const campoPreco = screen.getByPlaceholderText('Preço');
      await user.clear(campoPreco);
      await user.type(campoPreco, String(preco));
      await user.click(
        screen.getByRole('button', { name: /adicionar item ao orçamento/i })
      );
    }

    it('mostra a faixa crítica (< 20%) com o custo do catálogo, antes de gravar', async () => {
      estadoDaConsulta.isError = false;
      estadoDaConsulta.lista = [];
      // 10 un. x R$ 11 = 110 sobre custo 10 x 10 = 100 → markup 10%.
      await adicionarLinha(11, 10, 10);

      const previa = await screen.findByTestId('previa-de-markup');
      expect(previa.textContent).toContain('Crítico');
      expect(previa.textContent).toContain('10,0%');
      expect(previa.textContent).toContain('margem BRL 10,00');
    });

    it('mostra a faixa excelente (>= 40%) quando o preço cobre o custo com folga', async () => {
      estadoDaConsulta.isError = false;
      estadoDaConsulta.lista = [];
      // 2 un. x R$ 150 = 300 sobre custo 2 x 100 = 200 → markup 50%.
      await adicionarLinha(150, 2, 100);

      const previa = await screen.findByTestId('previa-de-markup');
      expect(previa.textContent).toContain('Excelente');
      expect(previa.textContent).toContain('50,0%');
    });

    it('nao inventa markup quando a linha nao tem custo no catalogo', async () => {
      estadoDaConsulta.isError = false;
      estadoDaConsulta.lista = [];
      await adicionarLinha(11, 10, null);

      const previa = await screen.findByTestId('previa-de-markup');
      expect(previa.textContent).toContain('Sem custo');
      expect(previa.textContent).not.toContain('%');
    });

    it('avisa abaixo do pedido mínimo e cala quando o valor atende', async () => {
      estadoDaConsulta.isError = false;
      estadoDaConsulta.lista = [];
      await adicionarLinha(100, 10);
      expect(await screen.findByText(/Abaixo do pedido mínimo/)).toBeInTheDocument();
      await adicionarMais(250, 10);
      expect(screen.queryByText(/Abaixo do pedido mínimo/)).toBeNull();
    });
  });
});
