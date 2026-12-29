import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mudancaEmAberto, type MudancaPedida } from '@/hooks/quotes/useMudancasPedidas';
import { RegistrarMudancaDialog } from './RegistrarMudancaDialog';

const rpc = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => ({ success: vi.fn(), warning: vi.fn(), error: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('sonner', () => ({ toast }));

// Radix Select depende de APIs de ponteiro que o jsdom nao implementa.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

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
    rpc.mockResolvedValue({
      data: { mudanca_id: 'm1', sem_vendedor: false },
      error: null,
    });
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

  it('sem vendedor, não promete tarefa', async () => {
    rpc.mockResolvedValue({
      data: { mudanca_id: 'm1', sem_vendedor: true },
      error: null,
    });
    await preenche();
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith(
        'Pedido registrado, mas o orçamento está sem vendedor. A gestão foi avisada.'
      )
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('o cartão mostra o pedido em aberto daquele orçamento', () => {
    const parcial: Partial<MudancaPedida>[] = [{ id: '1', quote_id: 'q1' }];
    const m = parcial as MudancaPedida[];
    expect(mudancaEmAberto(m, 'q1')?.id).toBe('1');
    expect(mudancaEmAberto(m, 'q2')).toBeNull();
    expect(mudancaEmAberto(undefined, 'q1')).toBeNull();
  });
});
