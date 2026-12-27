import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mudancaEmAberto, type MudancaPedida } from '@/hooks/quotes/useMudancasPedidas';
import { RegistrarMudancaDialog } from './RegistrarMudancaDialog';

const rpc = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('sonner', () => ({ toast }));

const preenche = async () => {
  const pessoa = userEvent.setup();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RegistrarMudancaDialog quoteId="q1" titulo="Canecas" />
    </QueryClientProvider>
  );
  await pessoa.click(screen.getByRole('button', { name: 'Pediu mudança' }));
  const registrar = screen.getByRole('button', { name: 'Registrar' });
  expect(registrar).toBeDisabled();
  await pessoa.type(screen.getByLabelText('O que o cliente pediu'), 'quer azul');
  expect(registrar).toBeDisabled();
  await pessoa.click(screen.getByRole('combobox', { name: 'Por onde ele respondeu' }));
  await pessoa.click(await screen.findByRole('option', { name: 'WhatsApp' }));
  await pessoa.click(registrar);
};

describe('cliente pediu mudança', () => {
  beforeEach(() => vi.clearAllMocks());

  it('só registra com texto e canal, e fecha depois de gravar', async () => {
    rpc.mockResolvedValue({ data: 'm1', error: null });
    await preenche();
    expect(rpc).toHaveBeenCalledWith('orcamento_registrar_mudanca', {
      p_quote_id: 'q1',
      p_texto: 'quer azul',
      p_canal: 'whatsapp',
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('a recusa do banco chega em frase, e o texto digitado não se perde', async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: '[NAO_ENVIADO] Só orçamento enviado recebe pedido de mudança.' },
    });
    await preenche();
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        'Só orçamento enviado recebe pedido de mudança.'
      )
    );
    expect(screen.getByLabelText('O que o cliente pediu')).toHaveValue('quer azul');
  });

  it('o pedido fica em aberto até o orçamento ser enviado de novo', () => {
    const m = [
      { id: '1', quote_id: 'q1', registrado_em: '2026-12-27T12:00:00Z' },
    ] as unknown as MudancaPedida[];
    expect(mudancaEmAberto(m, { id: 'q1', sent_at: '2026-12-26T12:00:00Z' })?.id).toBe(
      '1'
    );
    expect(mudancaEmAberto(m, { id: 'q1', sent_at: null })?.id).toBe('1');
    expect(mudancaEmAberto(m, { id: 'q1', sent_at: '2026-12-28T12:00:00Z' })).toBeNull();
    expect(mudancaEmAberto(m, { id: 'q2', sent_at: null })).toBeNull();
  });
});
