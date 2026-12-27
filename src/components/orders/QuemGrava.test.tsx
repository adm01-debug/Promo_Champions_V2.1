import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { QuemGravaDoItem } from '@/hooks/orders/useQuemGrava';
import { QuemGrava } from './QuemGrava';

const rpc = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('sonner', () => ({ toast }));

let definir: { data: unknown; error: unknown };
const abre = (item: Partial<QuemGravaDoItem> | null, error: unknown = null) => {
  const data = item
    ? [{ item_id: 'i1', quem: 'nao_informado', pode_definir: true, ...item }]
    : [];
  rpc.mockImplementation((nome: string) =>
    Promise.resolve(
      nome === 'pedido_quem_grava' ? { data: error ? null : data, error } : definir
    )
  );
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <QuemGrava pedidoId="o1" itemId="i1" />
    </QueryClientProvider>
  );
  return userEvent.setup();
};

describe('quem grava o item', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    definir = { data: 'definido', error: null };
  });

  it('não informado: avisa e deixa escolher', async () => {
    const pessoa = abre({});
    expect(await screen.findByText(/não informado/)).toBeInTheDocument();
    await pessoa.click(
      screen.getByRole('button', { name: 'Fornecedor entrega gravado' })
    );
    expect(rpc).toHaveBeenCalledWith('pedido_item_definir_gravacao', {
      p_item_id: 'i1',
      p_externa: true,
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it('Compras já recebeu o item: pede para avisar', async () => {
    definir = { data: 'avisar_compras', error: null };
    const pessoa = abre({ quem: 'fornecedor' });
    await pessoa.click(await screen.findByRole('button', { name: 'A Promo grava' }));
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith(expect.stringContaining('avise'))
    );
  });

  it('depois da compra só mostra, sem botão', async () => {
    abre({ quem: 'fornecedor', pode_definir: false });
    expect(await screen.findByText(/o fornecedor entrega gravado/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('item sem gravação não pede escolha', async () => {
    abre({ quem: 'nenhuma' });
    expect(await screen.findByText('Sem gravação')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('falha ao carregar aparece', async () => {
    abre({}, { message: 'x' });
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
