/**
 * O disjuntor da cria??o de venda precisa chegar ao `useRetryMutation`.
 *
 * Antes desta liga??o o dashboard de Circuit Breaker estava montado em /admin e
 * em /configuracoes mas nenhum chamador passava a configura??o: o painel s?
 * podia mostrar vazio e `circuit_breaker_events` ficava com zero linhas
 * (medido em produ??o em 31/12/2026). Este teste mede os dois estados da chave.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  chamadas: [] as Array<Record<string, unknown>>,
}));

vi.mock('@/hooks/useRetryMutation', () => ({
  useRetryMutation: (_fn: unknown, opcoes: Record<string, unknown>) => {
    estado.chamadas.push(opcoes);
    return { mutate: vi.fn(), isPending: false };
  },
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useQuery: () => ({ data: [], isLoading: false, isError: false }),
}));

vi.mock('@/hooks/useSystemSoundSettings', () => ({
  useSystemSoundSettings: () => ({ playSoundForCategory: vi.fn() }),
}));

vi.mock('@/hooks/semantic/useIndexEntity', () => ({
  useIndexEntity: () => ({ index: vi.fn() }),
}));

vi.mock('@/services/salesService', () => ({
  salesService: { createSale: vi.fn(), getSalesMarkupSummary: vi.fn() },
}));

vi.mock('@/lib/triggerRaceEvent', () => ({ triggerRaceEvent: vi.fn() }));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { renderHook } from '@testing-library/react';
import { CIRCUITO_CRIACAO_DE_VENDA, useCreateSale } from '@/hooks/sales/useSalesData';

function opcoesDaCriacao(): Record<string, unknown> {
  estado.chamadas.length = 0;
  renderHook(() => useCreateSale());
  expect(estado.chamadas).toHaveLength(1);
  const primeira = estado.chamadas[0];
  if (!primeira) throw new Error('useRetryMutation nao foi chamado');
  return primeira;
}

describe('disjuntor da cria??o de venda', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  it('sem VITE_DISJUNTOR_VENDA a chave fica DESLIGADA', () => {
    vi.stubEnv('VITE_DISJUNTOR_VENDA', '');

    const circuitBreaker = opcoesDaCriacao().circuitBreaker as Record<string, unknown>;

    expect(circuitBreaker.enabled).toBe(false);
    expect(circuitBreaker.name).toBe(CIRCUITO_CRIACAO_DE_VENDA);
  });

  it('com VITE_DISJUNTOR_VENDA=on a chave fica LIGADA', () => {
    vi.stubEnv('VITE_DISJUNTOR_VENDA', 'on');

    const circuitBreaker = opcoesDaCriacao().circuitBreaker as Record<string, unknown>;

    expect(circuitBreaker.enabled).toBe(true);
    expect(circuitBreaker.name).toBe(CIRCUITO_CRIACAO_DE_VENDA);
  });

  it('qualquer outro valor que n?o `on` mant?m desligado', () => {
    vi.stubEnv('VITE_DISJUNTOR_VENDA', 'true');

    const circuitBreaker = opcoesDaCriacao().circuitBreaker as Record<string, unknown>;

    expect(circuitBreaker.enabled).toBe(false);
  });
});
