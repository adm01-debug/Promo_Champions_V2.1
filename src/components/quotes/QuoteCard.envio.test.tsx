import { render, screen, waitFor } from '@testing-library/react';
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
const minimo = vi.hoisted(() => ({
  modo: 'avisar',
  excecoes: [] as { decisao: string | null }[],
}));
const info = vi.hoisted(() => vi.fn());
vi.mock('sonner', () => ({
  toast: { info, success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));
vi.mock('@/hooks/comercial/useParametroOrcamento', () => ({
  useParametroOrcamento: () => ({
    data: { pedido_minimo: 3500, pedido_minimo_modo: minimo.modo },
  }),
}));
vi.mock('@/integrations/supabase/client', () => {
  const q: Record<string, unknown> = {};
  Object.assign(q, {
    select: () => q,
    eq: () => q,
    order: () => q,
    limit: () => Promise.resolve({ data: minimo.excecoes, error: null }),
  });
  return { supabase: { functions: { invoke }, from: () => q } };
});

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

describe('envio abaixo do pedido mínimo, com o bloqueio ligado', () => {
  const clicaEnviar = async (excecoes: { decisao: string | null }[]) => {
    invoke.mockClear();
    info.mockClear();
    minimo.modo = 'bloquear';
    minimo.excecoes = excecoes;
    const onView = vi.fn();
    const pessoa = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <QuoteCard
          quote={{ ...quote, status: 'sent', total_value: 3499.99 }}
          onView={onView}
          onUpdateStatus={vi.fn()}
          onDelete={vi.fn()}
        />
      </QueryClientProvider>
    );
    await pessoa.click(screen.getByRole('button', { name: 'Reenviar' }));
    await pessoa.click(await screen.findByRole('menuitem', { name: /Por e-mail/ }));
    return onView;
  };

  it('sem solicitação: abre o orçamento para pedir e não envia', async () => {
    const onView = await clicaEnviar([]);
    await waitFor(() => expect(onView).toHaveBeenCalled());
    expect(invoke).not.toHaveBeenCalled();
  });

  it('esperando decisão: diz quem decide e não envia', async () => {
    await clicaEnviar([{ decisao: null }]);
    await waitFor(() =>
      expect(info).toHaveBeenCalledWith(
        'Esperando autorização do Coordenador Comercial ou da Coordenação do Financeiro'
      )
    );
    expect(invoke).not.toHaveBeenCalled();
  });

  it('autorizado: envia', async () => {
    await clicaEnviar([{ decisao: 'aprovada' }]);
    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(1));
  });
});
