import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SecurityEventsPanel } from './SecurityEventsPanel';

// Radix Select depende de APIs de ponteiro que o jsdom nao implementa.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const lista: { data: unknown; isLoading: boolean; error: unknown } = {
  data: [],
  isLoading: false,
  error: null,
};
const filtrosPedidos: unknown[] = [];

vi.mock('@/hooks/security/useSecurityEvents', async () => {
  const real = await vi.importActual<typeof import('@/hooks/security/useSecurityEvents')>(
    '@/hooks/security/useSecurityEvents'
  );
  return {
    ...real,
    useSecurityEvents: (filtros: unknown) => {
      filtrosPedidos.push(filtros);
      return lista;
    },
  };
});

const EVENTO = {
  id: 'e1',
  event_type: 'hard_delete',
  severity: 'critical',
  description: 'Exclusão definitiva de cliente',
  created_at: '2026-12-03T12:00:00.000Z',
  ip_address: '10.0.0.1',
  user_agent: 'curl/8',
  metadata: { table: 'clients' },
  user_id: 'auth-1',
  actor_name: 'Ana Vendedora',
};

describe('SecurityEventsPanel', () => {
  it('avisa quando não há evento registrado', () => {
    lista.data = [];
    lista.error = null;

    render(<SecurityEventsPanel />);

    expect(
      screen.getByText(/Nenhum evento de segurança registrado/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Crítico: 0')).toBeInTheDocument();
  });

  it('mostra o evento com severidade, pessoa, ip e contagem', () => {
    lista.data = [EVENTO];
    lista.error = null;

    render(<SecurityEventsPanel />);

    expect(screen.getByText('Exclusão definitiva de cliente')).toBeInTheDocument();
    expect(screen.getByText('hard_delete')).toBeInTheDocument();
    expect(screen.getByText('Ana Vendedora')).toBeInTheDocument();
    expect(screen.getByText('10.0.0.1')).toBeInTheDocument();
    expect(screen.getByText('Crítico: 1')).toBeInTheDocument();
  });

  it('filtra pela busca livre sem ir ao banco de novo', async () => {
    lista.data = [EVENTO];
    lista.error = null;

    render(<SecurityEventsPanel />);
    await userEvent.type(screen.getByLabelText(/buscar evento/i), 'inexistente');

    expect(screen.getByText(/Nenhum evento corresponde ao filtro/i)).toBeInTheDocument();
  });

  it('manda a severidade escolhida para o hook', async () => {
    lista.data = [];
    lista.error = null;
    filtrosPedidos.length = 0;

    render(<SecurityEventsPanel />);
    await userEvent.click(screen.getByRole('combobox', { name: /severidade/i }));
    await userEvent.click(screen.getByRole('option', { name: 'Alto' }));

    expect(filtrosPedidos.at(-1)).toEqual({ severity: 'high' });
  });

  it('mostra o erro de carregamento', () => {
    lista.error = new Error('permission denied for table security_events');

    render(<SecurityEventsPanel />);

    expect(screen.getByText(/permission denied/)).toBeInTheDocument();
    lista.error = null;
  });
});
