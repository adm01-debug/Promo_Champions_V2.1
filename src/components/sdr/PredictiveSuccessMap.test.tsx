import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  erro: null as Error | null,
  carregando: false,
}));

vi.mock('@/hooks/useSDRMetrics', () => ({
  useHourlySuccessProbability: () => ({
    data: estado.erro
      ? undefined
      : estado.carregando
        ? undefined
        : [
            { hour: '09:00', probability: 80, status: 'critical' as const },
            { hour: '10:00', probability: 40, status: 'medium' as const },
          ],
    isLoading: estado.carregando,
    isError: !!estado.erro,
    error: estado.erro,
  }),
}));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: { getUser: vi.fn(async () => ({ data: { user: null } })) } },
}));
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...rest }: Record<string, unknown>) => (
      <div {...rest}>{children as React.ReactNode}</div>
    ),
  },
}));

import { PredictiveSuccessMap } from './PredictiveSuccessMap';

describe('PredictiveSuccessMap ? falha na consulta (E442)', () => {
  it('mostra mensagem de erro, e n?o 0% nem --:--, quando a consulta falha', async () => {
    estado.erro = new Error('permission denied for table tasks');
    estado.carregando = false;

    render(<PredictiveSuccessMap />);

    expect(await screen.findByText(/n\u00e3o foi poss\u00edvel carregar/i)).toBeTruthy();
    expect(screen.queryByText(/0% de sucesso/)).toBeNull();
    expect(screen.queryByText('--:--')).toBeNull();
  });

  it('mostra o melhor hor?rio real quando a consulta funciona', async () => {
    estado.erro = null;
    estado.carregando = false;

    render(<PredictiveSuccessMap />);

    expect((await screen.findAllByText('09:00')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/80% de sucesso no melhor hor\u00e1rio/)).toBeTruthy();
  });
});
