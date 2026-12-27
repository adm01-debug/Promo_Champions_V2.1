import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderComQuery } from '@/test/g3Render';
import { chamadasDe, limparFake, responder } from '@/test/g3SupabaseFake';

vi.mock('@/integrations/supabase/client', async () => {
  const { fakeSupabase } = await import('@/test/g3SupabaseFake');
  return { supabase: fakeSupabase };
});
const demo = vi.hoisted(() => ({ ligada: false }));
vi.mock('@/hooks/admin/useDemonstracao', () => ({ useDemonstracao: () => demo }));
// O gráfico em si (recharts) não mede nada em jsdom: o que importa aqui é o dado e os estados.
vi.mock('recharts', () => {
  const Nulo = ({ children }: { children?: unknown }) => <div>{children as never}</div>;
  return {
    ResponsiveContainer: Nulo,
    ComposedChart: Nulo,
    Bar: Nulo,
    Line: Nulo,
    XAxis: Nulo,
    YAxis: Nulo,
    CartesianGrid: Nulo,
    Tooltip: Nulo,
    Legend: Nulo,
  };
});

import { SalesMonthlySeriesChart } from './SalesMonthlySeriesChart';

describe('SalesMonthlySeriesChart', () => {
  beforeEach(() => {
    limparFake();
    demo.ligada = false;
  });

  it('resume receita, ganhos, perdidos e taxa de ganho da série', async () => {
    responder('from:monthly_sales_summary', {
      data: [
        { month: '2026-11', revenue: 2000, deals: 4, won_deals: 3, lost_deals: 1 },
        { month: '2026-10', revenue: 1000, deals: 2, won_deals: 1, lost_deals: 1 },
      ],
    });
    renderComQuery(<SalesMonthlySeriesChart />);

    expect(
      await screen.findByText(/4 ganhos · 2 perdidos · 66.7% de ganho/)
    ).toBeInTheDocument();
    expect(screen.getByText(/R\$\s?3\.000/)).toBeInTheDocument();
  });

  it('a demonstração só entra na soma com a chave ligada', async () => {
    const mes = {
      month: '2026-11',
      revenue: 2000,
      deals: 4,
      won_deals: 3,
      lost_deals: 1,
      demo_revenue: 5000,
      demo_deals: 2,
      demo_won_deals: 1,
      demo_lost_deals: 1,
    };
    responder('from:monthly_sales_summary', { data: [mes] });
    const { unmount } = renderComQuery(<SalesMonthlySeriesChart />);
    expect(await screen.findByText(/3 ganhos · 1 perdidos/)).toBeInTheDocument();
    expect(screen.getByText(/R\$\s?2\.000/)).toBeInTheDocument();
    unmount();

    demo.ligada = true;
    responder('from:monthly_sales_summary', { data: [mes] });
    renderComQuery(<SalesMonthlySeriesChart />);
    expect(await screen.findByText(/4 ganhos · 2 perdidos/)).toBeInTheDocument();
    expect(screen.getByText(/R\$\s?7\.000/)).toBeInTheDocument();
  });

  it('mostra o estado vazio', async () => {
    responder('from:monthly_sales_summary', { data: [] });
    renderComQuery(<SalesMonthlySeriesChart />);

    expect(await screen.findByText(/Sem meses consolidados/)).toBeInTheDocument();
  });

  it('mostra o erro da consulta', async () => {
    responder('from:monthly_sales_summary', { error: { message: 'sem acesso' } });
    renderComQuery(<SalesMonthlySeriesChart />);

    expect(await screen.findByRole('alert')).toHaveTextContent('sem acesso');
  });

  it('desabilitado não consulta nem renderiza', () => {
    const { container } = renderComQuery(<SalesMonthlySeriesChart habilitado={false} />);

    expect(container).toBeEmptyDOMElement();
    expect(chamadasDe('from:monthly_sales_summary')).toHaveLength(0);
  });
});
