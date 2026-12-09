import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  testes: { data: [] as unknown[], isLoading: false, isError: false },
  atribuicoes: { data: [] as unknown[], isLoading: false, isError: false },
}));

vi.mock('@/hooks/cadences/useABTests', () => ({ useABTests: () => estado.testes }));
vi.mock('@/hooks/cadences/useCadenceAbAssignments', () => ({
  useCadenceAbAssignments: () => estado.atribuicoes,
}));

import { CadenceAbAssignmentsPanel } from './CadenceAbAssignmentsPanel';

describe('CadenceAbAssignmentsPanel', () => {
  beforeEach(() => {
    estado.testes = {
      data: [{ id: 't1', name: 'Curto vs longo' }],
      isLoading: false,
      isError: false,
    };
    estado.atribuicoes = { data: [], isLoading: false, isError: false };
  });

  it('lista prospect, cadência e variante recebida', () => {
    estado.atribuicoes.data = [
      {
        id: 'a1',
        ab_test_id: 't1',
        prospect_cadence_id: 'pc1',
        variant: 'b',
        assigned_at: '2026-12-02T10:00:00Z',
        prospect_cadences: {
          status: 'active',
          sale: { client_name: 'Acme Ltda' },
          cadence: { name: 'Cadência longa' },
        },
      },
    ];
    render(<CadenceAbAssignmentsPanel />);
    expect(screen.getByText('Acme Ltda')).toBeTruthy();
    expect(screen.getByText('Cadência longa')).toBeTruthy();
    expect(screen.getByText('B', { selector: 'td *' })).toBeTruthy();
    expect(screen.getByText('B: 1')).toBeTruthy();
  });

  it('estado vazio explica quando a atribuição acontece', () => {
    render(<CadenceAbAssignmentsPanel />);
    expect(
      screen.getByText(/Nenhum prospect recebeu variante neste teste ainda/)
    ).toBeTruthy();
  });

  it('estado de erro das atribuições', () => {
    estado.atribuicoes.isError = true;
    render(<CadenceAbAssignmentsPanel />);
    expect(
      screen.getByText('Não foi possível carregar as atribuições deste teste.')
    ).toBeTruthy();
  });

  it('erro nos testes e ausência de testes', () => {
    estado.testes.isError = true;
    const { unmount } = render(<CadenceAbAssignmentsPanel />);
    expect(screen.getByText('Não foi possível carregar os testes A/B.')).toBeTruthy();
    unmount();
    estado.testes = { data: [], isLoading: false, isError: false };
    const { container } = render(<CadenceAbAssignmentsPanel />);
    expect(container.firstChild).toBeNull();
  });
});
