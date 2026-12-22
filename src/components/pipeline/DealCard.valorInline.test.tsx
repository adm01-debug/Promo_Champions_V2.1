/**
 * BTN-01: o editor rápido de valor no card do Pipeline fechava sem gravar nada
 * (o botão do visto era `onClick={() => setIsEditing(false)}`). Estes testes
 * cobrem o caminho inteiro: card -> useUpdateOwnSale -> RPC update_own_sale.
 *
 * Em arquivo próprio porque este cenário precisa de QueryClientProvider e dos
 * mocks de supabase/sonner, que o DealCard.test.tsx não monta.
 */
import { render } from '@testing-library/react';
import { fireEvent, screen, waitFor } from '@testing-library/dom';
import { MemoryRouter } from 'react-router-dom';
import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { Deal } from '@/hooks/usePipeline';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  sucesso: vi.fn(),
  erro: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: mocks.rpc },
}));
vi.mock('sonner', () => ({
  toast: { success: mocks.sucesso, error: mocks.erro },
}));
vi.mock('@/hooks/scoring/useLeadScoreExplanation', () => ({
  useLeadScoreExplanation: () => ({ data: undefined }),
}));
vi.mock('@/hooks/usePlaybooks', () => ({
  usePlaybooksByStage: () => ({ data: [] }),
  useDealPlaybookProgress: () => ({ data: [] }),
}));
vi.mock('./QuickActionsMenu', () => ({ QuickActionsMenu: () => null }));
vi.mock('./DealSummaryCard', () => ({ DealSummaryCard: () => null }));
vi.mock('./StagnantDealAlert', () => ({ StagnantDealAlert: () => null }));
vi.mock('./DealPlaybookModal', () => ({ DealPlaybookModal: () => null }));
vi.mock('./SLACountdown', () => ({ SLACountdown: () => null }));
vi.mock('./Sparkline', () => ({ Sparkline: () => null }));

const { DealCard } = await import('./DealCard');

const now = new Date().toISOString();
const deal: Deal = {
  id: 'deal-1',
  client_id: 'client-1',
  client_name: 'Cliente Real',
  product_name: 'Caneta Personalizada',
  amount: 1500,
  status: 'proposal',
  category: 'brindes',
  salesperson_id: 'sp-1',
  sdr_id: null,
  source: null,
  created_at: now,
  updated_at: now,
  health_score: 90,
};

function renderCard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <MemoryRouter initialEntries={['/pipeline']}>
      <QueryClientProvider client={client}>
        <TooltipProvider>
          <DndContext>
            <SortableContext items={[deal.id]}>
              <DealCard deal={deal} />
            </SortableContext>
          </DndContext>
        </TooltipProvider>
      </QueryClientProvider>
    </MemoryRouter>
  );
}

const abrirEditor = () => {
  fireEvent.click(screen.getByLabelText(`Corrigir valor do negócio ${deal.client_name}`));
  return screen.getByLabelText(`Valor do negócio ${deal.client_name}`);
};

describe('DealCard — edição rápida de valor (BTN-01)', () => {
  beforeEach(() => {
    mocks.rpc.mockReset();
    mocks.sucesso.mockReset();
    mocks.erro.mockReset();
  });

  it('grava o valor digitado pela RPC update_own_sale', async () => {
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    renderCard();

    const campo = abrirEditor();
    fireEvent.change(campo, { target: { value: '2.300,50' } });
    fireEvent.click(screen.getByLabelText('Salvar valor do negócio'));

    await waitFor(() =>
      expect(mocks.rpc).toHaveBeenCalledWith('update_own_sale', {
        p_sale_id: 'deal-1',
        p_client_name: undefined,
        p_product_name: undefined,
        p_amount: 2300.5,
      })
    );
    await waitFor(() => expect(mocks.sucesso).toHaveBeenCalledWith('Negócio corrigido'));
  });

  it('avisa e devolve o valor gravado quando a RPC recusa a redução', async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { message: 'valor_abaixo_da_alcada: queda de 60.00 por cento supera' },
    });
    renderCard();

    const campo = abrirEditor();
    fireEvent.change(campo, { target: { value: '600' } });
    fireEvent.click(screen.getByLabelText('Salvar valor do negócio'));

    await waitFor(() =>
      expect(mocks.erro).toHaveBeenCalledWith(
        expect.stringContaining('passa da sua alçada')
      )
    );
    // Editor segue aberto com o valor que o banco aceita, não com o recusado.
    expect(screen.getByLabelText(`Valor do negócio ${deal.client_name}`)).toHaveValue(
      '1500'
    );
  });

  it('não chama a RPC com valor ilegível nem quando o valor não mudou', async () => {
    renderCard();

    const campo = abrirEditor();
    fireEvent.change(campo, { target: { value: 'abc' } });
    expect(screen.getByLabelText('Salvar valor do negócio')).toBeDisabled();

    fireEvent.change(campo, { target: { value: '1500' } });
    fireEvent.click(screen.getByLabelText('Salvar valor do negócio'));

    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(
      screen.queryByLabelText(`Valor do negócio ${deal.client_name}`)
    ).not.toBeInTheDocument();
  });
});
