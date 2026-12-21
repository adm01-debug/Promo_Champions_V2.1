import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Client360Data } from '@/hooks/crm/useClient360';
import { allowConsoleWarn } from '@/test/consoleGuard';
import { filterOrders } from './Client360ViewHelpers';

vi.mock('@/hooks/crm/useClient360', () => ({
  useClient360: () => ({ data: client360Data, isLoading: false }),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
    from: vi.fn(() => {
      const chain: Record<string, unknown> = {};
      const retorna = () => chain;
      [
        'select',
        'eq',
        'in',
        'gte',
        'lte',
        'order',
        'limit',
        'not',
        'is',
        'filter',
      ].forEach(m => {
        chain[m] = vi.fn(retorna);
      });
      chain.maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
      chain.single = vi.fn().mockResolvedValue({ data: null, error: null });
      chain.then = (resolve: (v: unknown) => unknown) =>
        resolve({ data: [], error: null });
      return chain;
    }),
  },
}));

// jsdom nao implementa IntersectionObserver, exigido pelo whileInView do
// framer-motion na timeline de pedidos.
class IntersectionObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);

/** 18/12/2026 12:00Z — relogio fixo para a janela de 30 dias ser deterministica. */
const AGORA = new Date('2026-12-18T12:00:00Z');

const RECENTE = 'Caneca Recente';
const ANTIGO = 'Caneca Antiga';

const client360Data = {
  ltv: 10000,
  averageTicket: 1000,
  ordersCount: 2,
  orders: [
    {
      id: 'recente',
      // 5 dias atras: dentro da janela.
      created_at: '2026-12-13T12:00:00Z',
      product_name: RECENTE,
      sku: 'SKU-REC',
      status: 'completed',
      amount: 1000,
    },
    {
      id: 'antigo',
      // 120 dias atras: fora da janela.
      created_at: '2026-08-20T12:00:00Z',
      product_name: ANTIGO,
      sku: 'SKU-ANT',
      status: 'pending',
      amount: 1000,
    },
  ],
  topProducts: [],
  spendingHistory: [],
  categoryDistribution: [],
  priceSensitivity: 'medium',
  preferredDayOfWeek: 'Segunda',
  preferredTimeOfDay: 'Manhã',
  purchaseFrequency: 30,
  percentile: 50,
  segmentAverageLtv: 8000,
  segmentAverageTicket: 900,
  nba: { title: 'Follow-up', description: 'Ligar.', script: 'Oi!' },
  predictedNextPurchaseDays: 10,
  churnRisk: 10,
  engagementRatio: 2,
} as Partial<Client360Data> as Client360Data;

// Importado depois dos mocks para que o hook mockado valha.
const { Client360View } = await import('./Client360View');

function renderizar() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <Client360View clientName="ACME" />
    </QueryClientProvider>
  );
}

describe('Client360View — filtro rápido "Últimos 30 dias"', () => {
  beforeEach(() => {
    // recharts avisa que o container nao tem dimensao em jsdom; nao e do filtro.
    allowConsoleWarn(/width\(0\) and height\(0\)/);
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(AGORA);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('recorta o histórico na janela de 30 dias ao clicar no chip', () => {
    renderizar();

    // Antes do clique os dois pedidos aparecem.
    expect(screen.getByText(RECENTE)).toBeInTheDocument();
    expect(screen.getByText(ANTIGO)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Últimos 30 dias/i }));

    expect(screen.getByText(RECENTE)).toBeInTheDocument();
    expect(screen.queryByText(ANTIGO)).not.toBeInTheDocument();
  });

  it('"Limpar Tudo" devolve o histórico completo depois do recorte', () => {
    renderizar();

    fireEvent.click(screen.getByRole('button', { name: /Últimos 30 dias/i }));
    expect(screen.queryByText(ANTIGO)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Limpar Tudo/i }));
    expect(screen.getByText(ANTIGO)).toBeInTheDocument();
  });

  it('outro chip rápido não herda a janela de 30 dias', () => {
    renderizar();

    fireEvent.click(screen.getByRole('button', { name: /Últimos 30 dias/i }));
    expect(screen.queryByText(ANTIGO)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Pendente$/i }));
    // O único pedido "pending" é o antigo: ele tem de voltar, senão o chip
    // herdou a janela de 30 dias do chip anterior.
    expect(screen.getByText(ANTIGO)).toBeInTheDocument();
    expect(screen.queryByText(RECENTE)).not.toBeInTheDocument();
  });
});

describe('filterOrders — recorte por data', () => {
  const pedidos: Client360Data['orders'] = [
    { id: 'a', created_at: '2026-12-13T12:00:00Z', product_name: 'Recente' },
    { id: 'b', created_at: '2026-08-20T12:00:00Z', product_name: 'Antigo' },
    { id: 'c', created_at: '', product_name: 'Sem data' },
  ];

  const base = {
    searchTerm: '',
    statusFilter: 'all',
    categoryFilter: 'all',
    valueRange: [0, 100000] as [number, number],
  };

  it('sem dateFrom não descarta nada', () => {
    expect(filterOrders(pedidos, base).map(o => o.id)).toEqual(['a', 'b', 'c']);
  });

  it('com dateFrom mantém só o que é igual ou mais novo que o corte', () => {
    const corte = new Date('2026-11-18T12:00:00Z');
    expect(filterOrders(pedidos, { ...base, dateFrom: corte }).map(o => o.id)).toEqual([
      'a',
    ]);
  });
});
