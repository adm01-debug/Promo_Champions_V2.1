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
  status: 'draft',
  client_name: 'Empresa',
  total_value: 4000,
  created_at: '2026-12-27T12:00:00Z',
} as unknown as Props['quote'];

describe('envio do orçamento pelo cartão', () => {
  it('manda só por e-mail; o WhatsApp aparece desligado, com o motivo à vista', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <QuoteCard
          quote={quote}
          onView={vi.fn()}
          onUpdateStatus={vi.fn()}
          onDelete={vi.fn()}
        />
      </QueryClientProvider>
    );
    expect(screen.getByRole('button', { name: 'Enviar por WhatsApp' })).toBeDisabled();
    expect(
      screen.getByText('Disponível quando o Zapp estiver ligado')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Enviar por e-mail' }));
    await waitFor(() =>
      expect(invoke).toHaveBeenCalledWith('send-quote-to-client', {
        body: { quote_id: 'q1', channels: ['email'] },
      })
    );
  });
});
