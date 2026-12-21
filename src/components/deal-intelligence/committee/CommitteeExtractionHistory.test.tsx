import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * O que estes testes protegem
 *
 * A edge function extract-committee-from-call grava uma linha de prestação de
 * contas em committee_extraction_runs (index.ts:230) que nenhuma tela lia: quem
 * mandava a IA extrair o comitê não via quantos stakeholders saíram, quantos
 * eram novos nem com que confiança. Aqui fica provado que o histórico aparece,
 * que falha de leitura não vira "nenhuma extração" e que a saída bruta da IA
 * continua acessível para reconferência.
 */

const estado: { falhar: boolean; linhas: unknown[] } = { falhar: false, linhas: [] };
/** Argumentos capturados da consulta, para provar filtro e ordenação. */
const consulta: {
  tabela?: string;
  colunas?: string;
  eq?: [string, unknown];
  order?: [string, unknown];
} = {};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      consulta.tabela = tabela;
      const chain: Record<string, unknown> = {};
      chain.select = (colunas: string) => {
        consulta.colunas = colunas;
        return chain;
      };
      chain.eq = (coluna: string, valor: unknown) => {
        consulta.eq = [coluna, valor];
        return chain;
      };
      chain.order = (coluna: string, opcoes: unknown) => {
        consulta.order = [coluna, opcoes];
        return chain;
      };
      chain.limit = () => chain;
      chain.then = (fn: (v: unknown) => unknown) =>
        Promise.resolve(
          estado.falhar
            ? { data: null, error: { message: 'permission denied' } }
            : { data: estado.linhas, error: null }
        ).then(fn);
      return chain;
    },
  },
}));

const renderizar = async () => {
  const { CommitteeExtractionHistory } = await import('./CommitteeExtractionHistory');
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <CommitteeExtractionHistory saleId="venda-1" />
    </QueryClientProvider>
  );
};

const LINHA = {
  id: 'run-1',
  created_at: '2026-12-10T13:00:00Z',
  extracted_count: 4,
  created_count: 3,
  updated_count: 1,
  confidence: 0.82,
  recording_id: 'rec-1',
  raw_output: {
    stakeholders: [
      {
        name: 'Marina Prado',
        dmu_role: 'economic_buyer',
        confidence: 0.9,
        evidence_quote: 'quem assina o contrato sou eu',
      },
    ],
  },
  call_recordings: { title: 'Call de fechamento', recorded_at: '2026-12-10T12:00:00Z' },
};

describe('CommitteeExtractionHistory', () => {
  beforeEach(() => {
    estado.falhar = false;
    estado.linhas = [];
    Object.keys(consulta).forEach(k => delete (consulta as Record<string, unknown>)[k]);
  });

  it('lê committee_extraction_runs da venda, da mais recente para a mais antiga', async () => {
    estado.linhas = [LINHA];
    await renderizar();

    await waitFor(() => expect(consulta.tabela).toBe('committee_extraction_runs'));
    expect(consulta.eq).toEqual(['sale_id', 'venda-1']);
    // Ordem casa com o índice idx_cer_sale (sale_id, created_at DESC).
    expect(consulta.order).toEqual(['created_at', { ascending: false }]);
  });

  it('mostra extraídos, criados, atualizados, confiança e a gravação de origem', async () => {
    estado.linhas = [LINHA];
    await renderizar();

    expect(await screen.findByText('Call de fechamento')).toBeInTheDocument();
    expect(screen.getByText('4 extraídos')).toBeInTheDocument();
    expect(screen.getByText('3 novos')).toBeInTheDocument();
    expect(screen.getByText('1 atualizado')).toBeInTheDocument();
    expect(screen.getByText('82% de confiança')).toBeInTheDocument();
  });

  it('abre a saída bruta da IA para reconferência', async () => {
    estado.linhas = [LINHA];
    await renderizar();

    const botao = await screen.findByRole('button', { name: /saída da IA/i });
    await userEvent.click(botao);

    expect(await screen.findByText(/Marina Prado/)).toBeInTheDocument();
    expect(screen.getByText(/quem assina o contrato sou eu/)).toBeInTheDocument();
  });

  it('falha de leitura avisa em vez de dizer que nunca houve extração', async () => {
    estado.falhar = true;
    await renderizar();

    expect(
      await screen.findByText(/Não foi possível carregar o histórico de extrações/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Nenhuma extração de comitê/i)).not.toBeInTheDocument();
  });

  it('venda sem extração mostra o estado vazio de verdade', async () => {
    await renderizar();

    expect(await screen.findByText(/Nenhuma extração de comitê/i)).toBeInTheDocument();
  });
});
