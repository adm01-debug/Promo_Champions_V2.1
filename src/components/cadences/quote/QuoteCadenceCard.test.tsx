import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QuoteCadenceCard } from './QuoteCadenceCard';
import type { QuoteCadenceRow } from '@/hooks/cadences/useQuoteCadences';

/**
 * EXP-11 -- a prioridade do follow-up some da tela.
 *
 * Por que importa: a prioridade escolhe a regua de retornos (Alta 4/24/48 h
 * uteis, Media 24/48 h, Baixa 48 h) e e o servidor que a resolve na matricula
 * (`enroll_quote_in_cadence`, migration 20261230120400). O vendedor nao tinha
 * como saber em qual regua o orcamento entrou, e matricula antiga com
 * `prioridade` nula precisa cair em Media -- a mesma regra do BizProc 4852.
 */
vi.mock('@/hooks/cadences/useQuoteCadenceMutations', () => ({
  usePauseQuoteCadence: () => ({ mutate: vi.fn(), isPending: false }),
  useResumeQuoteCadence: () => ({ mutate: vi.fn(), isPending: false }),
  useCancelQuoteCadence: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('@/hooks/useMediaQuery', () => ({
  usePrefersReducedMotion: () => true,
}));

function linha(over: Partial<QuoteCadenceRow> = {}): QuoteCadenceRow {
  return {
    id: 'pc1',
    quote_id: 'q1',
    cadence_id: 'c1',
    status: 'active',
    current_step: 2,
    next_action_date: '2026-12-19',
    started_at: '2026-12-15T12:00:00.000Z',
    completed_at: null,
    prioridade: 'alta',
    cadence: { name: 'Follow-up 4/24/48', cadence_type: 'quote_followup' },
    quote: {
      id: 'q1',
      client_name: 'Cliente Teste',
      total_value: 1000,
      status: 'sent',
      sent_at: '2026-12-15T12:00:00.000Z',
      seller_name: 'Ana Vendedora',
      quote_number: 'ORC-1',
    },
    ...over,
  };
}

describe('QuoteCadenceCard — prioridade do follow-up', () => {
  it('mostra a prioridade que o servidor gravou na matrícula', () => {
    render(<QuoteCadenceCard row={linha({ prioridade: 'alta' })} />);
    expect(screen.getByLabelText('Prioridade do follow-up: Alta')).toBeInTheDocument();
  });

  it('matrícula sem prioridade cai em Média, como o servidor e o BizProc 4852', () => {
    render(<QuoteCadenceCard row={linha({ prioridade: null })} />);
    expect(screen.getByLabelText('Prioridade do follow-up: Média')).toBeInTheDocument();
  });

  it('valor desconhecido no banco não vaza cru para a tela', () => {
    render(<QuoteCadenceCard row={linha({ prioridade: 'urgente' })} />);
    expect(screen.getByLabelText('Prioridade do follow-up: Média')).toBeInTheDocument();
    expect(screen.queryByText('urgente')).not.toBeInTheDocument();
  });
});
