import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TerritoriesBoard } from './TerritoriesBoard';

const terr = {
  data: [] as unknown[],
  isLoading: false,
  isError: false,
};
const hist = {
  data: undefined as unknown[] | undefined,
  isLoading: false,
  isError: false,
};

vi.mock('@/hooks/useTerritories', () => ({
  useTerritories: () => terr,
  useTerritoryHistory: () => hist,
}));

const territorio = {
  id: 't1',
  territory_name: 'Canecas',
  territory_type: 'product',
  current_owner_id: null,
  is_contested: false,
  total_deals: 3,
  total_revenue: 1000,
  conquered_at: null,
  created_at: '2026-12-01T00:00:00Z',
  owner: null,
};

describe('TerritoriesBoard', () => {
  beforeEach(() => {
    terr.data = [territorio];
    terr.isLoading = false;
    terr.isError = false;
    hist.data = undefined;
    hist.isLoading = false;
    hist.isError = false;
  });

  it('mostra erro de carga em vez de "Nenhum território cadastrado"', () => {
    terr.data = [];
    terr.isError = true;
    render(<TerritoriesBoard />);
    expect(
      screen.getByText(/não foi possível carregar os territórios/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/nenhum território cadastrado/i)).not.toBeInTheDocument();
  });

  it('mostra "Nenhum território cadastrado" só quando a carga deu certo e veio vazia', () => {
    terr.data = [];
    render(<TerritoriesBoard />);
    expect(screen.getByText(/nenhum território cadastrado/i)).toBeInTheDocument();
  });

  it('não afirma "sem histórico" enquanto o histórico carrega', () => {
    hist.isLoading = true;
    render(<TerritoriesBoard />);
    fireEvent.click(screen.getByText('Canecas'));
    expect(screen.queryByText(/sem histórico de conquista/i)).not.toBeInTheDocument();
  });

  it('mostra erro do histórico em vez de "sem histórico"', () => {
    hist.isError = true;
    render(<TerritoriesBoard />);
    fireEvent.click(screen.getByText('Canecas'));
    expect(
      screen.getByText(/não foi possível carregar o histórico/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/sem histórico de conquista/i)).not.toBeInTheDocument();
  });

  it('mostra "sem histórico" quando a carga terminou vazia', () => {
    hist.data = [];
    render(<TerritoriesBoard />);
    fireEvent.click(screen.getByText('Canecas'));
    expect(screen.getByText(/sem histórico de conquista/i)).toBeInTheDocument();
  });
});
