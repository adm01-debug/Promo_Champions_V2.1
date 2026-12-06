import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const hook = vi.hoisted(() => ({ useWeeklyComparison: vi.fn() }));

vi.mock('@/hooks/useWeeklyComparison', () => hook);

const { WeeklyPerformanceComparison, mensagemDeErro } =
  await import('./WeeklyPerformanceComparison');

const SEMANA_ATUAL = {
  revenue: 1234,
  salesCount: 2,
  conversionRate: 50,
  avgTicket: 617,
  activitiesCount: 9,
  newClients: 1,
};
const SEMANA_ANTERIOR = {
  revenue: 1000,
  salesCount: 1,
  conversionRate: 25,
  avgTicket: 1000,
  activitiesCount: 4,
  newClients: 0,
};

describe('WeeklyPerformanceComparison', () => {
  it('mostra carregando sem inventar número enquanto a consulta não resolve', () => {
    hook.useWeeklyComparison.mockReturnValue({ data: undefined, error: null });
    render(<WeeklyPerformanceComparison />);
    expect(screen.getByText('Comparativo Semanal')).toBeTruthy();
    expect(screen.queryByText(/45\.000/)).toBeNull();
    expect(screen.queryByText(/32,0%|32\.0%/)).toBeNull();
  });

  it('mostra mensagem de erro em vez de números quando a consulta falha', () => {
    hook.useWeeklyComparison.mockReturnValue({
      data: undefined,
      error: new Error('boom'),
    });
    render(<WeeklyPerformanceComparison />);
    expect(
      screen.getByText('Não foi possível carregar o comparativo semanal.')
    ).toBeTruthy();
    expect(screen.queryByText(/45\.000/)).toBeNull();
  });

  it('mostra os números reais quando a consulta responde', () => {
    hook.useWeeklyComparison.mockReturnValue({
      data: { currentWeek: SEMANA_ATUAL, previousWeek: SEMANA_ANTERIOR },
      error: null,
    });
    render(<WeeklyPerformanceComparison />);
    expect(screen.getByText('50.0%')).toBeTruthy();
    expect(screen.queryByText(/45\.000/)).toBeNull();
  });

  it('mostra zero de verdade quando a semana não teve venda', () => {
    const zerado = {
      revenue: 0,
      salesCount: 0,
      conversionRate: 0,
      avgTicket: 0,
      activitiesCount: 0,
      newClients: 0,
    };
    hook.useWeeklyComparison.mockReturnValue({
      data: { currentWeek: zerado, previousWeek: zerado },
      error: null,
    });
    render(<WeeklyPerformanceComparison />);
    expect(screen.getByText('0.0%')).toBeTruthy();
    expect(screen.queryByText(/45\.000/)).toBeNull();
  });
});

describe('mensagemDeErro', () => {
  it('traduz falta de permissão', () => {
    expect(
      mensagemDeErro(new Error('new row violates row-level security policy'))
    ).toMatch(/não tem permissão/i);
  });

  it('cai na mensagem genérica no resto', () => {
    expect(mensagemDeErro({ code: 'XX000' })).toBe(
      'Não foi possível carregar o comparativo semanal.'
    );
  });
});
