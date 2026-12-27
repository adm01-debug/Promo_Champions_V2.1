import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () =>
          Object.assign(Promise.resolve({ data: [], error: null }), {
            limit: () => Promise.resolve({ data: [], error: null }),
          }),
      }),
    }),
  },
}));

import { GeoBlockingManager } from './GeoBlockingManager';

function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <GeoBlockingManager />
    </QueryClientProvider>
  );
}

describe('GeoBlockingManager', () => {
  it('diz que é só cadastro e não oferece chave de bloqueio', async () => {
    montar();
    expect(await screen.findByRole('note')).toHaveTextContent(
      /Somente cadastro.*Ninguém é bloqueado nem liberado/
    );
    expect(screen.getByText('Nenhum país cadastrado')).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByText(/whitelist/i)).not.toBeInTheDocument();
  });
});
