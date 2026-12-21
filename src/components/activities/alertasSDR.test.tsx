import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  linhas: [] as unknown[],
  erro: null as { message: string } | null,
  update: vi.fn(),
  insert: vi.fn(),
}));

const estatisticas = vi.hoisted(() => ({ data: undefined as unknown }));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u1' } } }) },
    from: () => ({
      select: () => ({
        eq: () => ({
          limit: () => Promise.resolve({ data: db.linhas, error: db.erro }),
        }),
      }),
      update: (v: unknown) => {
        db.update(v);
        return { eq: () => Promise.resolve({ error: null }) };
      },
      insert: (v: unknown) => {
        db.insert(v);
        return Promise.resolve({ error: null });
      },
    }),
  },
}));
vi.mock('@/hooks/activities/useActivities', () => ({
  useActivityStats: () => ({
    data: estatisticas.data,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useActivityGoals: () => ({ data: null, isLoading: false }),
}));

const envolver = (children: ReactNode) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

/** 10 atividades: 5 descartes (rejeição 50%) e 4 sem atendimento (ghost 40%). */
const estatisticasComRejeicaoAlta = {
  total: 10,
  totalToday: 0,
  callsToday: 0,
  emailsToday: 0,
  meetingsToday: 0,
  linkedinToday: 0,
  whatsappToday: 0,
  notesToday: 0,
  connectedToday: 0,
  scheduledToday: 0,
  avgDuration: 0,
  byType: {},
  byOutcome: {
    bad_timing: 3,
    wrong_person: 1,
    unsubscribed: 1,
    no_answer: 3,
    voicemail: 1,
    connected: 1,
  },
  byTypeOutcome: {},
};

describe('limiares de alerta do SDR saem da tela e chegam no painel', () => {
  beforeEach(() => {
    db.linhas = [];
    db.erro = null;
    db.update.mockReset();
    db.insert.mockReset();
    estatisticas.data = undefined;
  });

  it('a tela de alertas carrega o limiar salvo em vez do literal de fábrica', async () => {
    db.linhas = [
      {
        id: 'cfg-1',
        metric_type: 'rejection_rate',
        threshold_value: 55,
        is_active: true,
      },
    ];

    const { SDRAlertSettings } = await import('./SDRAlertSettings');
    render(envolver(<SDRAlertSettings />));

    await waitFor(() => expect(screen.getByDisplayValue('55')).toBeTruthy());
    expect(screen.queryByDisplayValue('40')).toBeNull();
  });

  it('salvar atualiza a linha existente pelo id, sem duplicar a métrica', async () => {
    db.linhas = [
      {
        id: 'cfg-1',
        metric_type: 'rejection_rate',
        threshold_value: 55,
        is_active: true,
      },
    ];

    const { SDRAlertSettings } = await import('./SDRAlertSettings');
    const { default: userEvent } = await import('@testing-library/user-event');
    render(envolver(<SDRAlertSettings />));

    await waitFor(() => expect(screen.getByDisplayValue('55')).toBeTruthy());
    await userEvent.click(screen.getByRole('button', { name: /Salvar Configurações/ }));

    await waitFor(() =>
      expect(db.update).toHaveBeenCalledWith({ threshold_value: 55, is_active: true })
    );
    // As métricas sem linha ainda precisam nascer.
    expect(db.insert).toHaveBeenCalledWith(
      expect.objectContaining({ metric_type: 'no_answer_rate', user_id: 'u1' })
    );
  });

  it('falha de leitura não mostra limiar de fábrica como se fosse o salvo', async () => {
    db.erro = { message: 'boom' };

    const { SDRAlertSettings } = await import('./SDRAlertSettings');
    render(envolver(<SDRAlertSettings />));

    await waitFor(() =>
      expect(
        screen.getByText('Não foi possível carregar seus limiares de alerta')
      ).toBeTruthy()
    );
    expect(screen.queryByDisplayValue('40')).toBeNull();
  });

  it('o painel de efetividade marca a taxa acima do limiar salvo', async () => {
    estatisticas.data = estatisticasComRejeicaoAlta;
    db.linhas = [
      {
        id: 'cfg-1',
        metric_type: 'rejection_rate',
        threshold_value: 30,
        is_active: true,
      },
      {
        id: 'cfg-2',
        metric_type: 'no_answer_rate',
        threshold_value: 25,
        is_active: true,
      },
    ];

    const { ActivityEffectiveness } = await import('./ActivityEffectiveness');
    render(envolver(<ActivityEffectiveness />));

    // Rejeição 50% > 30% e ghost 40% > 25%.
    await waitFor(() => expect(screen.getByText('Acima do limite de 30%')).toBeTruthy());
    expect(screen.getByText('Acima de 25%')).toBeTruthy();
  });

  it('métrica desligada não é marcada, mesmo com a taxa acima do limiar', async () => {
    estatisticas.data = estatisticasComRejeicaoAlta;
    db.linhas = [
      // Rejeição 50% passaria dos 30%, mas o gestor desligou o alerta.
      {
        id: 'cfg-1',
        metric_type: 'rejection_rate',
        threshold_value: 30,
        is_active: false,
      },
      // Ghost 40% acima de 25%: prova que os limiares do usuário foram lidos.
      {
        id: 'cfg-2',
        metric_type: 'no_answer_rate',
        threshold_value: 25,
        is_active: true,
      },
    ];

    const { ActivityEffectiveness } = await import('./ActivityEffectiveness');
    render(envolver(<ActivityEffectiveness />));

    await waitFor(() => expect(screen.getByText('Acima de 25%')).toBeTruthy());
    expect(screen.queryByText(/Acima do limite/)).toBeNull();
  });
});
