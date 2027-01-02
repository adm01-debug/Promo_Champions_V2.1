import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { describe, expect, it, vi } from 'vitest';
import RegrasDoOrcamento from './RegrasDoOrcamento';

const papel = vi.hoisted(() => ({ gere: false }));
vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({ canManageCommercialPolicy: papel.gere }),
}));
vi.mock('@/components/comercial/FilaDeExcecoesDeFrete', () => ({
  FilaDeExcecoes: ({ tipo }: { tipo: string }) => <p>{`fila:${tipo}`}</p>,
}));
vi.mock('@/components/shared/PageHeader', () => ({ PageHeader: () => null }));
vi.mock('@/hooks/comercial/useParametroOrcamento', () => ({
  useParametroOrcamento: () => ({ data: null, isLoading: false, refetch: vi.fn() }),
  useHistoricoParametroOrcamento: () => ({ data: [] }),
  useDefinirParametroOrcamento: () => ({ mutate: vi.fn() }),
}));

const abre = () =>
  render(
    <HelmetProvider>
      <RegrasDoOrcamento />
    </HelmetProvider>
  );

describe('RegrasDoOrcamento', () => {
  it('Coordenação do Financeiro: só a fila, sem regra nem histórico', () => {
    papel.gere = false;
    abre();
    expect(screen.getByText('fila:pedido_minimo')).toBeInTheDocument();
    expect(screen.queryByText(/Histórico/)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('quem gere a regra continua vendo o histórico junto da fila', () => {
    papel.gere = true;
    abre();
    expect(screen.getByText('fila:pedido_minimo')).toBeInTheDocument();
    expect(screen.getByText(/Histórico/)).toBeInTheDocument();
  });
});
