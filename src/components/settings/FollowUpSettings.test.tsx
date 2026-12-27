import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FollowUpSettings } from './FollowUpSettings';

const { update, settings } = vi.hoisted(() => ({
  update: vi.fn(),
  settings: {
    id: 's-1',
    whatsapp_template: '{{client_name}} {{product_name}} {{status}}',
    cadence_days: [3, 5, 15],
    auto_reactivate_class_a: false,
    cadence_alerts_enabled: false,
  },
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => ({
      select: () => ({
        eq: () => ({ order: () => Promise.resolve({ data: [], error: null }) }),
      }),
      update: (valores: unknown) => {
        update(tabela, valores);
        return { eq: () => Promise.resolve({ error: null }) };
      },
    }),
  },
}));
vi.mock('@/hooks/follow-up/useFollowUpData', () => ({
  useFollowUpSettings: () => ({ data: settings, isLoading: false }),
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u-1' } }),
}));
vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({ isAdmin: true }),
}));

const renderizar = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FollowUpSettings />
    </QueryClientProvider>
  );

const salvar = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Salvar Configurações' }));
  await waitFor(() => expect(update).toHaveBeenCalled());
  return update.mock.calls[0] as unknown[];
};

describe('FollowUpSettings — alertas de cadência', () => {
  beforeEach(() => update.mockClear());

  it('nasce desligado e salva desligado', async () => {
    renderizar();

    const chave = screen.getByRole('switch', { name: 'Avisar nos dias de cadência' });
    expect(chave.getAttribute('aria-checked')).toBe('false');

    const [tabela, valores] = await salvar();
    expect(tabela).toBe('follow_up_settings');
    expect(valores).toMatchObject({ cadence_alerts_enabled: false });
  });

  it('ligar grava a opção e descarta dias que não são positivos', async () => {
    renderizar();

    fireEvent.click(screen.getByRole('switch', { name: 'Avisar nos dias de cadência' }));
    fireEvent.change(screen.getByLabelText('Dias de Cadência (separados por vírgula)'), {
      target: { value: '0, -2, 4, x, 7' },
    });

    const [, valores] = await salvar();
    expect(valores).toMatchObject({
      cadence_alerts_enabled: true,
      cadence_days: [4, 7],
    });
  });
});
