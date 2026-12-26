import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allowConsoleWarn } from '@/test/consoleGuard';

const filtrosPorUsuario: unknown[][] = [];

const linhas = [
  {
    id: 'n-novo',
    user_id: 'login-1',
    title: 'Cliente inativo',
    message: 'm',
    priority: 'high',
    metadata: { level: 'high', client_name: 'Cliente Novo' },
    created_at: new Date().toISOString(),
  },
  {
    id: 'n-antigo',
    user_id: 'sp-1',
    title: 'Cliente inativo',
    message: 'm',
    priority: 'high',
    metadata: { level: 'high', client_name: 'Cliente Antigo' },
    created_at: new Date().toISOString(),
  },
];

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      const data =
        tabela === 'salespeople'
          ? [{ id: 'sp-1', name: 'Ana', auth_user_id: 'login-1' }]
          : linhas;
      const q: Record<string, unknown> = {
        in: (coluna: string, valores: unknown[]) => {
          if (coluna === 'user_id') filtrosPorUsuario.push(valores);
          return q;
        },
        then: (resolve: (v: unknown) => unknown) =>
          resolve({ data, error: null, count: data.length }),
      };
      for (const m of ['select', 'eq', 'gte', 'lte', 'order', 'range', 'limit']) {
        q[m] = () => q;
      }
      return q;
    },
  },
}));
vi.mock('@/hooks/bi/useChurnPeriodPreference', () => ({
  useChurnPeriodPreference: () => ({ days: 30, setDays: vi.fn(), options: [30] }),
}));

const renderizar = async () => {
  const { default: Pagina } = await import('./AdminHistoricoAlertasChurn');
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HelmetProvider>
        <MemoryRouter>
          <Pagina />
        </MemoryRouter>
      </HelmetProvider>
    </QueryClientProvider>
  );
};

describe('AdminHistoricoAlertasChurn', () => {
  beforeEach(() => {
    // O recharts não mede o contêiner no jsdom.
    allowConsoleWarn(/width\(0\) and height\(0\)/);
    filtrosPorUsuario.length = 0;
    window.localStorage.clear();
  });

  it('nomeia o vendedor no alerta novo (login) e no antigo (id de vendedor)', async () => {
    await renderizar();

    await screen.findByText('Cliente Novo');
    await waitFor(() =>
      expect(screen.getAllByRole('cell', { name: 'Ana' })).toHaveLength(2)
    );
    expect(filtrosPorUsuario).toHaveLength(0);
  });

  it('filtrar por vendedor busca os dois ids na tabela e no gráfico', async () => {
    window.localStorage.setItem('churnHistory.salespersonId', 'sp-1');
    await renderizar();

    await waitFor(() => {
      const completos = filtrosPorUsuario.filter(v => v.length === 2);
      expect(completos.length).toBeGreaterThanOrEqual(2);
      expect(completos[0]).toEqual(['sp-1', 'login-1']);
    });
  });
});
