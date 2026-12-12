import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';

const estado = { isError: false, isErrorAudits: false };

vi.mock('@/hooks/useNotificationPreferences', () => ({
  useNotificationPreferences: () => ({
    data: estado.isError ? undefined : [],
    isLoading: false,
    isError: estado.isError,
    refetch: vi.fn(),
  }),
  useCreateNotificationPreference: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateNotificationPreference: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteNotificationPreference: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock('@/hooks/useSaleNotificationAudits', () => ({
  useSaleNotificationAudits: () => ({
    data: estado.isErrorAudits ? undefined : [],
    isLoading: false,
    isError: estado.isErrorAudits,
    refetch: vi.fn(),
  }),
}));

vi.mock('@/components/settings/SoundSettings', () => ({ SoundSettings: () => null }));
vi.mock('@/components/sdr/SDRAlertHistory', () => ({ SDRAlertHistory: () => null }));
vi.mock('@/components/sdr/TestSDRAlertButton', () => ({
  TestSDRAlertButton: () => null,
}));
vi.mock('@/components/settings/BrowserPushSettings', () => ({
  BrowserPushSettings: () => null,
}));
vi.mock('@/components/settings/PushPreferencesCard', () => ({
  PushPreferencesCard: () => null,
}));
vi.mock('@/components/notifications/NotificationCenter', () => ({
  NotificationCenter: () => null,
}));
vi.mock('@/components/notifications/NotificationPreferenceCard', () => ({
  NotificationPreferenceCard: () => null,
}));

/** Abre a aba pedida: as abas de Tabs so montam o conteudo ativo. */
async function abrirAba(nome: RegExp) {
  await userEvent.click(screen.getByRole('tab', { name: nome }));
}

async function renderPage() {
  const { default: Notificacoes } = await import('./Notificacoes');
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <Notificacoes />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('Notificacoes', () => {
  beforeEach(() => {
    estado.isError = false;
    estado.isErrorAudits = false;
  });

  it('falha nas configuracoes mostra aviso em vez de area em branco', async () => {
    estado.isError = true;
    await renderPage();
    await abrirAba(/Canais & Destinatários/i);

    expect(screen.getByText(/Não foi possível carregar as configurações/i)).toBeTruthy();
    expect(screen.queryByText(/Nenhuma configuração/i)).toBeNull();
  });

  it('falha na trilha de eventos nao vira "nenhum evento registrado"', async () => {
    estado.isErrorAudits = true;
    await renderPage();
    await abrirAba(/Auditoria de Vendas/i);

    expect(screen.getByText(/Não foi possível carregar os eventos/i)).toBeTruthy();
    expect(screen.queryByText(/Nenhum evento registrado/i)).toBeNull();
  });

  it('sem configuracao e sem evento mantem os estados vazios', async () => {
    await renderPage();

    await abrirAba(/Canais & Destinatários/i);
    expect(screen.getByText(/Nenhuma configuração/i)).toBeTruthy();

    await abrirAba(/Auditoria de Vendas/i);
    expect(screen.getByText(/Nenhum evento registrado/i)).toBeTruthy();

    expect(screen.queryByText(/Não foi possível carregar/i)).toBeNull();
  });

  // Etapa 183 (A-107): a tela anunciava "Ativo (onboarding@resend.dev)". Esse
  // remetente so entrega ao email da conta Resend, entao o rotulo de sucesso
  // escondia um canal que nao chegava a ninguem.
  it('nao anuncia o remetente de teste como se o email estivesse ativo', async () => {
    await renderPage();
    await abrirAba(/Canais & Destinatários/i);

    expect(screen.queryByText(/onboarding@resend\.dev/i)).toBeNull();
    expect(screen.getByText('ALERT_FROM_EMAIL')).toBeTruthy();
  });
});
