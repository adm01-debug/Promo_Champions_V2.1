import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CriticalAlertsFeed } from './CriticalAlertsFeed';
import { abaDoModulo, type PulseAlert } from './pulseHelpers';

function alerta(over: Partial<PulseAlert> = {}): PulseAlert {
  return {
    id: 'a1',
    module: 'health',
    severity: 'critical',
    title: 'Deal travado há 30 dias',
    description: 'Sem interação desde a proposta',
    suggested_action: 'Ligar para o decisor',
    ...over,
  };
}

describe('abaDoModulo', () => {
  it('mapeia os cinco modulos de alerta para abas que existem no Revenue Intelligence', () => {
    // As abas vivem em RevenueIntelligenceHub.tsx:160-164.
    expect(abaDoModulo('health')).toBe('deal-health');
    expect(abaDoModulo('winloss')).toBe('win-loss');
    expect(abaDoModulo('forecast')).toBe('ai-forecast');
    expect(abaDoModulo('routing')).toBe('lead-routing');
    expect(abaDoModulo('conversation')).toBe('conversations');
  });
});

describe('CriticalAlertsFeed — a seta leva o alerta ao modulo', () => {
  it('chama onNavigate com a aba do modulo do alerta clicado', async () => {
    const onNavigate = vi.fn();
    render(
      <CriticalAlertsFeed
        alerts={[
          alerta({ id: 'a1', module: 'winloss', title: 'Perda para concorrente' }),
          alerta({ id: 'a2', module: 'forecast', title: 'Forecast abaixo da meta' }),
        ]}
        onNavigate={onNavigate}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Abrir Win/Loss' }));
    expect(onNavigate).toHaveBeenCalledWith('win-loss');

    await userEvent.click(screen.getByRole('button', { name: 'Abrir Forecast' }));
    expect(onNavigate).toHaveBeenLastCalledWith('ai-forecast');
    expect(onNavigate).toHaveBeenCalledTimes(2);
  });

  it('nao renderiza a seta quando nao ha para onde navegar', () => {
    // Era o estado anterior do componente: a seta existia e nao fazia nada.
    render(<CriticalAlertsFeed alerts={[alerta()]} />);

    expect(screen.getByText('Deal travado há 30 dias')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Abrir / })).not.toBeInTheDocument();
  });

  it('mantem o filtro por modulo funcionando com a seta ligada', async () => {
    const onNavigate = vi.fn();
    render(
      <CriticalAlertsFeed
        alerts={[
          alerta({ id: 'a1', module: 'health', title: 'Alerta de saude' }),
          alerta({ id: 'a2', module: 'routing', title: 'Alerta de roteamento' }),
        ]}
        onNavigate={onNavigate}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Roteamento' }));

    // Nao se afirma a AUSENCIA do alerta de saude: o AnimatePresence mantem o
    // no em DOM durante a animacao de saida, e isso e do framer-motion, nao do
    // filtro. O que importa aqui e que a seta do alerta que ficou visivel
    // navega para a aba certa.
    expect(screen.getByText('Alerta de roteamento')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Abrir Roteamento' }));
    expect(onNavigate).toHaveBeenCalledWith('lead-routing');
    expect(onNavigate).not.toHaveBeenCalledWith('deal-health');
  });
});
