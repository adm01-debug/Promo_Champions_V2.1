import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  admin: true,
  dominios: [] as Record<string, unknown>[],
}));

vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ isAdmin: estado.admin }),
}));

vi.mock('@/hooks/webhooks/useWebhookAllowedDomains', () => ({
  useWebhookAllowedDomains: () => ({
    data: estado.dominios,
    isLoading: false,
    error: null,
  }),
  useCreateWebhookAllowedDomain: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteWebhookAllowedDomain: () => ({ mutate: vi.fn(), isPending: false }),
  validarPadrao: (v: string) => (v.includes('/') ? 'sem https://' : null),
  mensagemDeErro: () => 'erro',
}));

const { DominiosLiberadosPanel } = await import('./DominiosLiberadosPanel');

describe('DominiosLiberadosPanel', () => {
  it('avisa que lista vazia bloqueia toda entrega de webhook', () => {
    estado.admin = true;
    estado.dominios = [];
    render(<DominiosLiberadosPanel />);

    expect(screen.getByText('Nenhum domínio liberado')).toBeTruthy();
    expect(screen.getByText(/nenhum webhook de saída é entregue/i)).toBeTruthy();
    expect(screen.getByLabelText('Domínio')).toBeTruthy();
  });

  it('mostra o domínio cadastrado e marca o curinga de subdomínio', () => {
    estado.admin = true;
    estado.dominios = [
      {
        id: 'd1',
        pattern: '*.acme.com',
        description: 'ERP do cliente',
        created_by: null,
        created_at: '2026-12-01T10:00:00.000Z',
        updated_at: '2026-12-01T10:00:00.000Z',
      },
    ];
    render(<DominiosLiberadosPanel />);

    expect(screen.getByText('*.acme.com')).toBeTruthy();
    expect(screen.getByText('subdomínios')).toBeTruthy();
    expect(screen.getByText('ERP do cliente')).toBeTruthy();
  });

  it('esconde o formulário e o remover de quem não é admin', () => {
    estado.admin = false;
    estado.dominios = [
      {
        id: 'd1',
        pattern: 'api.acme.com',
        description: null,
        created_by: null,
        created_at: '2026-12-01T10:00:00.000Z',
        updated_at: '2026-12-01T10:00:00.000Z',
      },
    ];
    render(<DominiosLiberadosPanel />);

    expect(screen.queryByLabelText('Domínio')).toBeNull();
    expect(screen.queryByText('Remover')).toBeNull();
    expect(screen.getByText(/Somente administradores/)).toBeTruthy();
  });
});
