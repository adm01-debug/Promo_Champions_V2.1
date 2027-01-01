import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

/**
 * E390: o painel "Objeções Críticas" da Biblioteca mostra os 7 motivos da lista
 * do dono (inclusive zerados) e, à parte, as perdas antigas sem motivo, para
 * os totais fecharem na tela.
 */
const perdidas = vi.hoisted(() => ({ atual: [] as unknown[] }));

vi.mock('@/hooks/useObjecoesCriticas', () => ({
  useVendasPerdidas: () => ({ data: perdidas.atual, isLoading: false }),
  useUsoDaBiblioteca: () => ({ data: [], isLoading: false }),
}));

vi.mock('@/components/analytics/ObjectionsLibrary', () => ({
  ObjectionsLibrary: () => <div data-testid="biblioteca" />,
}));
vi.mock('@/components/transitions/PageTransition', () => ({
  PageTransition: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('@/components/shared/PageHeader', () => ({
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));
vi.mock('react-helmet-async', () => ({
  Helmet: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));
vi.mock('framer-motion', async () => {
  const React = await import('react');
  return {
    motion: {
      div: ({ children, ...rest }: { children?: React.ReactNode }) =>
        React.createElement('div', rest, children),
    },
  };
});

import { MOTIVOS_DE_PERDA } from '@/components/pipeline/motivoDePerda';
import ObjectionsLibraryPage from './ObjectionsLibraryPage';

const DIA = 24 * 60 * 60 * 1000;
const agora = Date.now();
const haDias = (n: number) => new Date(agora - n * DIA).toISOString();
const perda = (loss_reason: string | null, dias = 3) => ({
  loss_reason,
  competitor_name: null,
  data: haDias(dias),
});

describe('ObjectionsLibraryPage — motivos de perda (E390)', () => {
  it('mostra os 7 motivos da lista, com zero para os que não tiveram perda', () => {
    perdidas.atual = [perda('Valor'), perda('Valor'), perda('Prazo')];
    render(<ObjectionsLibraryPage />);
    const lista = screen.getByRole('list', { name: /Motivos de perda/ });
    for (const m of MOTIVOS_DE_PERDA) {
      expect(lista.textContent).toContain(m);
    }
    expect(lista.textContent).toContain('67% · 2 perda(s)');
    expect(lista.textContent).toContain('33% · 1 perda(s)');
    expect(lista.textContent).toContain('0% · 0 perda(s)');
    expect(screen.queryByText(/Sem motivo registrado/)).toBeNull();
  });

  it('separa das perdas com motivo as antigas sem motivo, sem diluir o percentual', () => {
    perdidas.atual = [perda('Valor'), perda(null), perda('   '), perda('Valor', 90)];
    render(<ObjectionsLibraryPage />);
    const lista = screen.getByRole('list', { name: /Motivos de perda/ });
    expect(lista.textContent).toContain('100% · 1 perda(s)');
    expect(lista.textContent).toContain('Sem motivo registrado (perdas antigas)');
    expect(lista.textContent).toContain('2 perda(s)');
    expect(
      screen.getByText(/2 de 3 perdas nos últimos 30 dias entraram sem motivo/)
    ).toBeTruthy();
  });

  it('sem nenhuma perda no período avisa e ainda lista os 7 zerados', () => {
    perdidas.atual = [];
    render(<ObjectionsLibraryPage />);
    expect(screen.getByText(/Nenhuma perda nos últimos 30 dias/)).toBeTruthy();
    const lista = screen.getByRole('list', { name: /Motivos de perda/ });
    for (const m of MOTIVOS_DE_PERDA) {
      expect(lista.textContent).toContain(m);
    }
  });
});
