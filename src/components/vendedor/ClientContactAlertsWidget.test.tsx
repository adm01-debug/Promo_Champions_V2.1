import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

const alerta = {
  clientId: 'cliente-1',
  clientName: 'Acme Brindes',
  phone: '(11) 98765-4321',
  email: null,
  daysSinceLastPurchase: 120,
  averageIntervalDays: 30,
  purchaseCount: 4,
  totalRevenue: 12000,
  lastPurchaseDate: '2026-08-01T00:00:00.000Z',
  churnRisk: 80,
  urgency: 'critical' as const,
  reasons: ['Sem compra há 120 dias'],
};

vi.mock('@/hooks/useClientsNeedingContact', () => ({
  useClientsNeedingContact: () => ({ data: [alerta], isLoading: false }),
}));

import { ClientContactAlertsWidget } from './ClientContactAlertsWidget';

function renderWidget() {
  return render(
    <MemoryRouter>
      <ClientContactAlertsWidget salespersonId="vendedor-1" />
    </MemoryRouter>
  );
}

describe('ClientContactAlertsWidget — contato do cliente pelos sistemas da casa', () => {
  it('abre a conversa de WhatsApp no Zapp Web V2, não no wa.me', () => {
    renderWidget();

    const link = screen.getByRole('link', { name: /WhatsApp para Acme Brindes/ });
    const href = link.getAttribute('href') ?? '';

    expect(href).not.toContain('wa.me');
    expect(href).toContain('app.zappweb.app.br');
    expect(href).toContain('view=inbox');
    expect(href).toContain('telefone=5511987654321');
    expect(href).toContain('origem=champions');
    expect(href).toContain('ref=cliente-1');
  });

  it('mantém a ligação pela central do Hello V3', () => {
    renderWidget();

    const href =
      screen
        .getByRole('link', { name: /Ligar para Acme Brindes/ })
        .getAttribute('href') ?? '';

    expect(href).toContain('hello-v3.vercel.app/calls?');
    expect(href).toContain('tel=5511987654321');
    expect(href).toContain('origem=champions');
  });
});
