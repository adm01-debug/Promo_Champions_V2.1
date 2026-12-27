import { render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { DragEndEvent } from '@dnd-kit/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Deal } from '@/hooks/usePipeline';
import { useBoardDrag } from './useBoardDrag';
import { VendedorDaVendaDialog } from './VendedorDaVendaDialog';

// Radix Select usa estas APIs de ponteiro, ausentes no jsdom.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const gravar = vi.hoisted(() => vi.fn());
const update = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('sonner', () => ({ toast }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      update: (v: unknown) => {
        update(v);
        return { eq: () => ({ is: () => ({ select: gravar }) }) };
      },
    }),
  },
}));
vi.mock('@/hooks/sales/useSalespeopleList', () => ({
  useSalespeopleList: () => ({
    data: [{ id: 'v1', name: 'Ana', avatar_url: null, role: 'closer' }],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

const venda = {
  id: 's1',
  client_name: 'Cliente A',
  product_name: 'Caneca',
  status: 'negotiation',
  salesperson_id: null,
  version: 3,
} as Deal;

describe('venda sem vendedor', () => {
  const onDefinido = vi.fn();
  const onFechar = vi.fn();
  const abre = async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <VendedorDaVendaDialog
          negocio={venda}
          onFechar={onFechar}
          onDefinido={onDefinido}
        />
      </QueryClientProvider>
    );
    const pessoa = userEvent.setup();
    expect(screen.getByRole('button', { name: 'Ganhar a venda' })).toBeDisabled();
    await pessoa.click(screen.getByRole('combobox'));
    await pessoa.click(await screen.findByRole('option', { name: 'Ana' }));
    await pessoa.click(screen.getByRole('button', { name: 'Ganhar a venda' }));
  };
  beforeEach(() => vi.clearAllMocks());

  it('grava o vendedor e segue na versão nova da venda', async () => {
    gravar.mockResolvedValue({ data: [{ id: 's1', version: 4 }], error: null });
    await abre();
    await waitFor(() => expect(onDefinido).toHaveBeenCalledWith('s1', 4));
    expect(update).toHaveBeenCalledWith({ salesperson_id: 'v1' });
    expect(onFechar).toHaveBeenCalled();
  });

  it('se o banco não gravou, avisa e não ganha a venda', async () => {
    gravar.mockResolvedValue({ data: [], error: null });
    await abre();
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(onDefinido).not.toHaveBeenCalled();
    expect(onFechar).not.toHaveBeenCalled();
  });
});

describe('arrastar para ganha', () => {
  const solta = (deal: Deal, etapa: string) => {
    const f = { moverDeal: vi.fn(), celebrar: vi.fn(), pedirVendedor: vi.fn() };
    const { result } = renderHook(() =>
      useBoardDrag({
        stages: [{ id: 'won' }, { id: 'proposal' }],
        dealsByStage: undefined,
        encontrarDeal: () => deal,
        setActiveDeal: vi.fn(),
        ...f,
      })
    );
    result.current.onDragEnd({
      active: { id: deal.id },
      over: { id: etapa },
    } as DragEndEvent);
    return f;
  };

  it('sem vendedor: pergunta, não move e não comemora', () => {
    const f = solta(venda, 'won');
    expect(f.pedirVendedor).toHaveBeenCalledWith(venda);
    expect(f.moverDeal).not.toHaveBeenCalled();
    expect(f.celebrar).not.toHaveBeenCalled();
  });

  it('com vendedor, ou para outra etapa, move como sempre', () => {
    const ganha = solta({ ...venda, salesperson_id: 'v1' }, 'won');
    expect(ganha.moverDeal).toHaveBeenCalled();
    expect(ganha.celebrar).toHaveBeenCalled();
    const outra = solta(venda, 'proposal');
    expect(outra.moverDeal).toHaveBeenCalled();
    expect(outra.pedirVendedor).not.toHaveBeenCalled();
  });
});
