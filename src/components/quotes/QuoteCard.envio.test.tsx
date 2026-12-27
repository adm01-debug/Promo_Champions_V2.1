import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

type Props = ComponentProps<typeof QuoteCard>;
const quote = {
  id: 'q1',
  title: 'Canecas',
  client_name: 'Empresa',
  total_value: 4000,
  created_at: '2026-12-27T12:00:00Z',
} as unknown as Props['quote'];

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
  it('reenvia só por e-mail; o WhatsApp aparece desligado, com o motivo à vista', async () => {
    mostra('sent');
    expect(screen.getByRole('button', { name: 'Reenviar por WhatsApp' })).toBeDisabled();
    expect(
      screen.getByText('Disponível quando o Zapp estiver ligado')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar por e-mail' }));
    await waitFor(() =>
      expect(invoke).toHaveBeenCalledWith('send-quote-to-client', {
        body: { quote_id: 'q1', channels: ['email'] },
      })
    );
  });

  it('rascunho não tem envio: o primeiro envio nasce no Gifts', () => {
    mostra('draft');
    expect(screen.queryByRole('button', { name: /enviar/i })).toBeNull();
  });
});
