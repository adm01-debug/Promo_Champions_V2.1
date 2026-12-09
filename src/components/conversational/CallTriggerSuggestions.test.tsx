import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const dados = vi.hoisted(() => ({
  respostas: {} as Record<string, { data: unknown; error: { message: string } | null }>,
}));

vi.mock('@/integrations/supabase/client', () => {
  const make = (tabela: string) => {
    const q: Record<string, unknown> = {};
    const chain = () => q;
    Object.assign(q, {
      select: chain,
      eq: chain,
      order: chain,
      maybeSingle: () =>
        Promise.resolve(dados.respostas[tabela] ?? { data: null, error: null }),
      then: (ok: (v: unknown) => unknown) =>
        Promise.resolve(dados.respostas[tabela] ?? { data: [], error: null }).then(ok),
    });
    return q;
  };
  return { supabase: { from: make } };
});

import { CallTriggerSuggestions } from './CallTriggerSuggestions';

function renderCard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <CallTriggerSuggestions recordingId="r1" textoExtra="cliente falou do preço" />
    </QueryClientProvider>
  );
}

describe('CallTriggerSuggestions', () => {
  beforeEach(() => {
    dados.respostas = {};
  });

  it('sugere o material do gatilho cuja palavra aparece na transcrição', async () => {
    dados.respostas.call_transcripts = {
      data: { full_text: 'O PREÇO está alto' },
      error: null,
    };
    dados.respostas.call_intelligence_triggers = {
      data: [
        {
          id: 't1',
          trigger_keyword: 'preco',
          action_type: 'battlecard',
          target_asset_id: 'a1',
          is_active: true,
        },
        {
          id: 't2',
          trigger_keyword: 'garantia',
          action_type: 'material',
          target_asset_id: 'a2',
          is_active: true,
        },
      ],
      error: null,
    };
    dados.respostas.sales_enablement_assets = {
      data: [
        {
          id: 'a1',
          title: 'Battle card de preço',
          description: null,
          file_url: 'https://x.test/a',
          asset_type: 'document',
        },
        {
          id: 'a2',
          title: 'Termo de garantia',
          description: null,
          file_url: null,
          asset_type: 'document',
        },
      ],
      error: null,
    };
    renderCard();
    expect(await screen.findByText('Battle card de preço')).toBeInTheDocument();
    expect(screen.queryByText('Termo de garantia')).not.toBeInTheDocument();
  });

  it('não renderiza nada quando nenhum gatilho dispara', async () => {
    dados.respostas.call_transcripts = {
      data: { full_text: 'conversa sem tema' },
      error: null,
    };
    const { container } = renderCard();
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('mostra aviso quando a leitura falha', async () => {
    dados.respostas.call_intelligence_triggers = {
      data: null,
      error: { message: 'boom' },
    };
    renderCard();
    expect(
      await screen.findByText(/Não foi possível verificar os gatilhos/)
    ).toBeInTheDocument();
  });
});
