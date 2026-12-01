import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProductRecommendation } from '@/hooks/usePricingIntelligence';

const exportToCSV = vi.fn();
vi.mock('@/utils/csvExport', () => ({
  exportToCSV: (...args: unknown[]) => exportToCSV(...args),
}));

import { ProductRecommenderCard } from './ProductRecommenderCard';

function rec(n: number): ProductRecommendation {
  return {
    product_name: `Produto ${n}`,
    deals_count: n,
    avg_price: 1000 + n,
    median_price: 900 + n,
    win_rate: 0.4,
    recommended_price: 1200 + n,
    uplift_pct: 0.15,
  };
}

describe('ProductRecommenderCard — exportar sugestoes de tabela de preco', () => {
  beforeEach(() => exportToCSV.mockClear());

  it('exporta a lista INTEIRA, nao apenas as 5 linhas visiveis na tabela', async () => {
    const recomendacoes = Array.from({ length: 8 }, (_, i) => rec(i + 1));
    render(<ProductRecommenderCard recommendations={recomendacoes} />);

    // a tabela mostra 5
    expect(screen.getByText('Produto 5')).toBeInTheDocument();
    expect(screen.queryByText('Produto 6')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /exportar sugestões/i }));

    expect(exportToCSV).toHaveBeenCalledTimes(1);
    const linhas = exportToCSV.mock.calls[0]?.[0] as Record<string, unknown>[];
    const arquivo = exportToCSV.mock.calls[0]?.[1] as string;
    expect(linhas).toHaveLength(8);
    expect(linhas[0]).toMatchObject({
      Produto: 'Produto 1',
      Deals: 1,
      'Taxa de Ganho (%)': 40,
      'Uplift (%)': 15,
    });
    expect(arquivo).toMatch(/^tabela-preco-sugestoes-\d{4}-\d{2}-\d{2}\.csv$/);
  });

  it('nao oferece exportacao quando nao existe recomendacao', () => {
    render(<ProductRecommenderCard recommendations={[]} />);
    expect(screen.queryByRole('button', { name: /exportar sugestões/i })).toBeNull();
  });
});
