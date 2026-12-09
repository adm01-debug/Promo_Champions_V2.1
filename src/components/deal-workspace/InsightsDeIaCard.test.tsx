import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderComQuery } from '@/test/g3Render';
import { limparFake, responder } from '@/test/g3SupabaseFake';

vi.mock('@/integrations/supabase/client', async () => {
  const { fakeSupabase } = await import('@/test/g3SupabaseFake');
  return { supabase: fakeSupabase };
});

import { InsightsDeIaCard } from './InsightsDeIaCard';

describe('InsightsDeIaCard', () => {
  beforeEach(() => limparFake());

  it('mostra tipo, texto, detalhes e confiança', async () => {
    responder('from:ai_sales_insights', {
      data: [
        {
          id: 'i1',
          sale_id: 's1',
          insight_type: 'next_best_action',
          insight_content: {
            title: 'Retomar contato',
            summary: 'Ligue hoje',
            canal: 'telefone',
          },
          confidence_score: 0.82,
          created_at: '2026-12-08T10:00:00Z',
        },
      ],
    });
    renderComQuery(<InsightsDeIaCard saleId="s1" />);

    expect(await screen.findByText('Retomar contato')).toBeInTheDocument();
    expect(screen.getByText('Ligue hoje')).toBeInTheDocument();
    expect(screen.getByText('Next best action')).toBeInTheDocument();
    expect(screen.getByText('82% confiança')).toBeInTheDocument();
    expect(screen.getByText('telefone')).toBeInTheDocument();
  });

  it('mostra o estado vazio', async () => {
    responder('from:ai_sales_insights', { data: [] });
    renderComQuery(<InsightsDeIaCard saleId="s1" />);

    expect(await screen.findByText(/Nenhum insight de IA/)).toBeInTheDocument();
  });

  it('mostra o erro da consulta', async () => {
    responder('from:ai_sales_insights', { error: { message: 'rls' } });
    renderComQuery(<InsightsDeIaCard saleId="s1" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('rls');
  });
});
