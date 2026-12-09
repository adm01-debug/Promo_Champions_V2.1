import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getLocalISODate } from '@/utils/dateHelpers';
import { somarDias } from '@/hooks/race/checkinStreak';

const estado = vi.hoisted(() => ({
  respostas: {} as Record<string, { data: unknown; error: { message: string } | null }>,
}));
vi.mock('@/integrations/supabase/client', async () => {
  const { criarClienteMock } = await import('@/test/supabaseTabelasMock');
  return {
    supabase: { from: (t: string) => criarClienteMock(estado.respostas).from(t) },
  };
});

import { CheckinStreakStrip } from './CheckinStreakStrip';

const renderStrip = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <CheckinStreakStrip seasonId="s1" />
    </QueryClientProvider>
  );

describe('CheckinStreakStrip', () => {
  beforeEach(() => {
    estado.respostas = {};
  });

  it('sem check-ins convida a começar', async () => {
    renderStrip();
    expect(
      await screen.findByText(/primeiro check-in começa a sequência/)
    ).toBeInTheDocument();
  });

  it('mostra quanto falta para o próximo marco de XP', async () => {
    const hoje = getLocalISODate();
    estado.respostas.race_user_daily_checkins = {
      data: [{ checkin_date: hoje }, { checkin_date: somarDias(hoje, -1) }],
      error: null,
    };
    renderStrip();
    expect(await screen.findByText(/Faltam 1 dia para \+10 XP/)).toBeInTheDocument();
  });

  it('erro de leitura aparece', async () => {
    estado.respostas.race_user_daily_checkins = {
      data: null,
      error: { message: 'boom' },
    };
    renderStrip();
    expect(
      await screen.findByText(/Não foi possível carregar seu histórico/)
    ).toBeInTheDocument();
  });
});
