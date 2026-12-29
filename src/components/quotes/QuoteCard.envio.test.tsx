import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { QuoteCard } from './QuoteCard';

const invoke = vi.hoisted(() =>
  vi.fn(() =>
    Promise.resolve({
      data: { success: true, channels: { email: { ok: true } }, pdf_attached: true },
      error: null,
    })
  )
);
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke } },
}));

// Os outros botoes do cartao tem teste proprio e dependem de sessao e de cadencias.
vi.mock('./RegistrarAprovacaoDialog', () => ({ RegistrarAprovacaoDialog: () => null }));
vi.mock('@/components/cadences/quote/EnrollQuoteCadenceDialog', () => ({
  EnrollQuoteCadenceDialog: () => null,
}));

type Props = ComponentProps<typeof QuoteCard>;
const parcial: Partial<Props['quote']> = {
  id: 'q1',
  title: 'Canecas',
  client_name: 'Empresa',
  total_value: 4000,
  created_at: '2026-12-27T12:00:00Z',
};
const quote = parcial as Props['quote'];

const mostra = (status: string) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <QuoteCard
        quote={{ ...quote, status }}
        onView={vi.fn()}
        onUpdateStatus={vi.fn()}
        onDelete={vi.fn()}
      />
    </QueryClientProvider>
  );

describe('envio do orçamento pelo cartão', () => {
  it('reenvia só por e-mail; o WhatsApp aparece desligado, com o motivo', async () => {
    const pessoa = userEvent.setup();
    mostra('sent');
    await pessoa.click(screen.getByRole('button', { name: 'Reenviar' }));
    expect(
      await screen.findByRole('menuitem', { name: /WhatsApp: disponível quando o Zapp/ })
    ).toHaveAttribute('aria-disabled', 'true');

    await pessoa.click(screen.getByRole('menuitem', { name: /Por e-mail/ }));
    expect(invoke).toHaveBeenCalledWith('send-quote-to-client', {
      body: { quote_id: 'q1', channels: ['email'] },
    });
  });

  it('rascunho não tem envio: o primeiro envio nasce no Gifts', () => {
    mostra('draft');
    expect(screen.queryByRole('button', { name: /enviar/i })).toBeNull();
  });
});
