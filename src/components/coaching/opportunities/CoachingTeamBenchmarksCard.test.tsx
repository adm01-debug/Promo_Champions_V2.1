import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * O que estes testes protegem
 *
 * A edge `detect-coaching-opportunities` calcula média do time, top 25% e
 * tamanho da amostra por métrica e grava em `coaching_skill_benchmarks`
 * (index.ts:193), mas nenhuma tela lia a tabela: o top 25% e a amostra não
 * existiam em lugar nenhum da UI, e as oportunidades só carregam a média das
 * três piores métricas de cada vendedor. Os testes garantem que a aba de
 * oportunidades lê essa tabela de verdade e distingue falha de leitura de
 * régua ainda não calculada.
 */

const estado: { falhar: boolean; linhas: Record<string, unknown>[] } = {
  falhar: false,
  linhas: [],
};
/** Tabelas consultadas, para provar de onde o número vem. */
const tabelasLidas: string[] = [];

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      tabelasLidas.push(tabela);
      const resultado = () =>
        estado.falhar
          ? { data: null, error: { message: 'rls' } }
          : { data: estado.linhas, error: null };
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.order = () => chain;
      chain.limit = () => chain;
      chain.eq = () => chain;
      chain.then = (fn: (v: unknown) => unknown) => Promise.resolve(resultado()).then(fn);
      return chain;
    },
  },
}));

const renderizar = (node: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
};

describe('CoachingTeamBenchmarksCard', () => {
  beforeEach(() => {
    estado.falhar = false;
    estado.linhas = [];
    tabelasLidas.length = 0;
  });

  it('mostra média, top 25% e amostra vindos de coaching_skill_benchmarks', async () => {
    estado.linhas = [
      {
        metric_key: 'win_rate',
        team_avg: 32.5,
        top_quartile: 61.4,
        sample_size: 7,
        computed_at: new Date().toISOString(),
      },
    ];
    const { CoachingTeamBenchmarksCard } = await import('./CoachingTeamBenchmarksCard');
    renderizar(<CoachingTeamBenchmarksCard />);

    expect(await screen.findByText('Win Rate')).toBeInTheDocument();
    expect(screen.getByText('32.5%')).toBeInTheDocument();
    expect(screen.getByText('61.4%')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(tabelasLidas).toContain('coaching_skill_benchmarks');
  });

  it('falha de leitura avisa em vez de dizer que a régua não foi calculada', async () => {
    estado.falhar = true;
    const { CoachingTeamBenchmarksCard } = await import('./CoachingTeamBenchmarksCard');
    renderizar(<CoachingTeamBenchmarksCard />);

    expect(
      await screen.findByText(/Não foi possível carregar a régua do time/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/ainda não calculada/i)).not.toBeInTheDocument();
  });

  it('sem linha nenhuma mostra o estado vazio de verdade', async () => {
    const { CoachingTeamBenchmarksCard } = await import('./CoachingTeamBenchmarksCard');
    renderizar(<CoachingTeamBenchmarksCard />);

    expect(await screen.findByText(/ainda não calculada/i)).toBeInTheDocument();
  });
});

describe('CoachingOpportunityPanel', () => {
  beforeEach(() => {
    estado.falhar = false;
    estado.linhas = [];
    tabelasLidas.length = 0;
  });

  it('a aba de oportunidades monta a régua do time', async () => {
    const { CoachingOpportunityPanel } = await import('./CoachingOpportunityPanel');
    renderizar(<CoachingOpportunityPanel />);

    expect(await screen.findByText('Régua do time por métrica')).toBeInTheDocument();
  });
});
