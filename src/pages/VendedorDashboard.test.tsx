import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  from: vi.fn(),
  me: { id: 'me-uuid' } as { id: string } | null,
  admin: false,
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (...args: unknown[]) => estado.from(...args) },
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' }, salesperson: estado.me }),
}));
vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({
    isAdminOrManager: estado.admin,
    isLoadingCurrentRole: false,
  }),
}));

import VendedorDashboard from './VendedorDashboard';

const OUTRO = '4f1d2c3b-5a69-4e8f-9a0b-1c2d3e4f5a6b';

function renderPainel(id: string) {
  return render(
    <HelmetProvider>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <MemoryRouter initialEntries={[`/vendedor/${id}`]}>
          <Routes>
            <Route path="/vendedor/:id" element={<VendedorDashboard />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('VendedorDashboard — quem pode ver o painel (etapa 115)', () => {
  beforeEach(() => {
    estado.from.mockReset();
  });

  it('vendedor abrindo o painel de outro recebe acesso negado e oferece o proprio', () => {
    estado.me = { id: 'me-uuid' };
    estado.admin = false;
    renderPainel(OUTRO);

    expect(screen.getByText(/acesso negado a este painel/i)).toBeDefined();
    expect(screen.getByRole('link', { name: /ir para o meu painel/i }).getAttribute('href')).toBe(
      '/vendedor/me-uuid'
    );
    expect(estado.from).not.toHaveBeenCalled();
  });

  it('identificador que nao e UUID e recusado antes de qualquer consulta', () => {
    estado.me = { id: 'me-uuid' };
    estado.admin = false;
    renderPainel('1%20or%201=1');

    expect(screen.getByText(/endereço inválido/i)).toBeDefined();
    expect(estado.from).not.toHaveBeenCalled();
  });

  it('admin nao e bloqueado ao abrir o painel de outra pessoa', () => {
    estado.me = { id: 'me-uuid' };
    estado.admin = true;
    renderPainel(OUTRO);

    expect(screen.queryByText(/acesso negado a este painel/i)).toBeNull();
    expect(screen.queryByText(/endereço inválido/i)).toBeNull();
  });
});