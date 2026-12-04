import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { allowConsoleWarn } from '@/test/consoleGuard';
import type { PricingIntelligenceResponse } from '@/hooks/usePricingIntelligence';
import { PricingIntelligenceHub } from './PricingIntelligenceHub';

/**
 * O que este teste protege
 *
 * A PR #217 (commit 9e4b2231a, "refactor: god components...") apagou as sete
 * props que a PR #208 havia ligado, deixando `<PriceElasticityChart />` e
 * `<DiscountOptimizer />` sem nenhuma prop no Hub. Como as duas telas calculam
 * `hasData` a partir das props (PriceElasticityChart.tsx:45 e
 * DiscountOptimizer.tsx:41-46), elas passaram a exibir para sempre "histórico
 * insuficiente" sob o selo "DADOS REAIS", mesmo com o edge devolvendo os dados.
 * Nenhum teste cobria essa ligação — foi por isso que o CI não reclamou.
 *
 * Aqui os dois blocos são checados pelo call site: com payload medido eles têm
 * de acender; com parâmetro não medido (margem 0 por falta de custo cadastrado,
 * ou amostra abaixo do piso) têm de continuar no estado vazio.
 */

vi.mock('@/hooks/usePricingIntelligence', () => ({
  usePricingIntelligence: vi.fn(),
}));

// Stubs de vizinhos que não são o objeto deste teste: o mapa de vazamento anima
// um contador por requestAnimationFrame dentro de `useMemo`
// (RevenueLeakageCard.tsx:42-62) e emite "Can't perform a React state update on
// a component that hasn't mounted yet" no jsdom — defeito herdado, fora deste
// cluster; o card de alertas de margem tem consulta própria e o stub evita rede.
vi.mock('./RevenueLeakageCard', () => ({
  RevenueLeakageCard: () => <div data-testid="stub-revenue-leakage" />,
}));

vi.mock('@/hooks/bi/useCriticalMarkupSales', () => ({
  useCriticalMarkupSales: vi.fn(() => ({
    data: [],
    isLoading: false,
    isError: false,
  })),
}));

import { usePricingIntelligence } from '@/hooks/usePricingIntelligence';

const NOTA_CURVA = /Histórico insuficiente para medir a curva de elasticidade/;
const NOTA_SIMULADOR = /Histórico insuficiente para medir os parâmetros do simulador/;

const resposta = (
  over: Partial<PricingIntelligenceResponse> = {}
): PricingIntelligenceResponse => ({
  days: 90,
  threshold: 0.15,
  health: 'healthy',
  kpis: {
    total_revenue: 48000,
    deals_count: 40,
    avg_ticket: 1200,
    avg_discount_pct: 0.08,
    revenue_lost: 3000,
    alerted_deals: 4,
    alert_ratio: 0.1,
  },
  distribution: [],
  top_discounters: [],
  product_recommendations: [],
  elasticity: {
    product_name: 'Pen Drive Personalizado',
    points: [
      { price: 100, win_rate: 70, volume: 12 },
      { price: 200, win_rate: 40, volume: 9 },
    ],
    optimal_price: 100,
  },
  optimizer: {
    base_win_rate: 0.5,
    discount_elasticity: 0.8,
    avg_deal_value: 1200,
    avg_margin: 0.42,
  },
  ...over,
});

const renderHub = (resp: PricingIntelligenceResponse) => {
  // O ResponsiveContainer do recharts avisa sobre largura/altura 0 no jsdom;
  // é do ambiente de teste, não do componente.
  allowConsoleWarn(/width\(0\) and height\(0\)/);
  vi.mocked(usePricingIntelligence).mockReturnValue({
    data: resp,
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
  } as never);

  return render(
    <MemoryRouter>
      <PricingIntelligenceHub />
    </MemoryRouter>
  );
};

describe('PricingIntelligenceHub: ligação com curva e simulador', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('com histórico medido, acende a curva de elasticidade e o simulador', async () => {
    renderHub(resposta());

    // Os dois blocos entram por lazy() + Suspense: esperar a resolução.
    expect(await screen.findByText(/PREÇO ÓTIMO/)).toBeInTheDocument();
    expect(await screen.findByText('Nível de Desconto Sugerido')).toBeInTheDocument();
    expect(screen.getByText('Win-Rate Previsto')).toBeInTheDocument();
    expect(screen.getByText('Margem de Contribuição')).toBeInTheDocument();

    expect(screen.queryByText(NOTA_CURVA)).not.toBeInTheDocument();
    expect(screen.queryByText(NOTA_SIMULADOR)).not.toBeInTheDocument();
  });

  it('margem média 0 (nenhum custo cadastrado) mantém o simulador no estado vazio', async () => {
    renderHub(
      resposta({
        optimizer: {
          base_win_rate: 0.5,
          discount_elasticity: 0.8,
          avg_deal_value: 1200,
          avg_margin: 0,
        },
      })
    );

    // A curva continua acesa: a guarda de margem é só do simulador.
    expect(await screen.findByText(/PREÇO ÓTIMO/)).toBeInTheDocument();
    expect(await screen.findByText(NOTA_SIMULADOR)).toBeInTheDocument();
    expect(screen.queryByText('Nível de Desconto Sugerido')).not.toBeInTheDocument();
  });

  it('amostra abaixo do piso de 10 vendas ganhas mantém o simulador no estado vazio', async () => {
    renderHub(
      resposta({
        kpis: {
          total_revenue: 3600,
          deals_count: 3,
          avg_ticket: 1200,
          avg_discount_pct: 0,
          revenue_lost: 0,
          alerted_deals: 0,
          alert_ratio: 0,
        },
      })
    );

    expect(await screen.findByText(/PREÇO ÓTIMO/)).toBeInTheDocument();
    expect(await screen.findByText(NOTA_SIMULADOR)).toBeInTheDocument();
    expect(screen.queryByText('Win-Rate Previsto')).not.toBeInTheDocument();
  });

  it('sem pontos medidos, a curva fica vazia sem derrubar o simulador', async () => {
    renderHub(
      resposta({
        elasticity: { product_name: null, points: [], optimal_price: null },
      })
    );

    expect(await screen.findByText(NOTA_CURVA)).toBeInTheDocument();
    expect(await screen.findByText('Nível de Desconto Sugerido')).toBeInTheDocument();
    expect(screen.queryByText(/PREÇO ÓTIMO/)).not.toBeInTheDocument();
  });
});
