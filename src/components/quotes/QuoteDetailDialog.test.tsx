import { render } from '@testing-library/react';
import { screen, fireEvent, waitFor } from '@testing-library/dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QuoteDetailDialog } from './QuoteDetailDialog';
import type { Quote } from '@/hooks/useQuotes';

// `quotes.pdf_url` aceita string gravada por payload externo (edge
// receive-quote-sync), então o botão "PDF Original" não pode abrir o valor cru
// quando o padrão do bucket não casa — era um redirecionamento aberto a partir
// do CRM. Estes testes travam o comportamento do botão.

const createSignedUrl = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    storage: {
      from: () => ({ createSignedUrl: (...a: unknown[]) => createSignedUrl(...a) }),
    },
  },
}));

const toastError = vi.fn();
vi.mock('sonner', () => ({ toast: { error: (...a: unknown[]) => toastError(...a) } }));

// O exporter depende de jsPDF/DOM real; só o caminho "Gerar PDF" o usa.
vi.mock('@/lib/quotePdfExporter', () => ({ generateQuotePDF: vi.fn() }));

const baseQuote = {
  id: 'quote-1',
  sale_id: null,
  client_name: 'Cliente Alfa',
  title: 'Orçamento de brindes',
  description: null,
  total_value: 1000,
  status: 'sent',
  external_reference: null,
  valid_until: null,
  sent_at: null,
  approved_at: null,
  rejected_at: null,
  rejection_reason: null,
  created_by: null,
  notes: null,
  created_at: '2026-11-01T10:00:00Z',
  updated_at: '2026-11-01T10:00:00Z',
  quote_number: 'ORC-001',
  subtotal: 1000,
  discount_amount: 0,
  discount_percent: 0,
  items: [],
  external_quote_id: null,
  sync_status: null,
  pdf_url: null,
} satisfies Quote;

function renderDialog(pdfUrl: string | null) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <QuoteDetailDialog
        quote={{ ...baseQuote, pdf_url: pdfUrl }}
        open
        onOpenChange={() => {}}
      />
    </QueryClientProvider>
  );
}

let openSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  createSignedUrl.mockReset();
  toastError.mockReset();
  openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
});

afterEach(() => {
  openSpy.mockRestore();
});

describe('QuoteDetailDialog — botão PDF Original', () => {
  it('não abre nada quando pdf_url aponta para fora do padrão do bucket', async () => {
    // Endereço de terceiro gravável pelo webhook de ingestão.
    renderDialog('https://evil.example/arquivo-malicioso.pdf');

    fireEvent.click(screen.getByText('PDF Original'));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith('Link do PDF inválido nesta cotação')
    );
    expect(openSpy).not.toHaveBeenCalled();
    expect(createSignedUrl).not.toHaveBeenCalled();
  });

  // O caso DIFÍCIL, que o teste acima não cobria: host de terceiro QUE CONTÉM o
  // caminho do bucket. É o que de fato fecha o redirecionamento aberto — o
  // front nunca abre o endereço recebido, só a URL que ele mesmo assina no
  // storage do projeto.
  it('host de terceiro com o caminho do bucket nunca é aberto: só a URL assinada do projeto', async () => {
    createSignedUrl.mockResolvedValue({
      data: { signedUrl: 'https://assinada.example/x.pdf' },
      error: null,
    });
    renderDialog('https://evil.example/storage/v1/object/public/quote-pdfs/x.pdf');

    fireEvent.click(screen.getByText('PDF Original'));

    await waitFor(() => expect(openSpy).toHaveBeenCalled());

    const abertos = openSpy.mock.calls.map((c: unknown[]) => String(c[0]));
    expect(abertos.some((u: string) => u.includes('evil.example'))).toBe(false);
    expect(abertos.every((u: string) => u.startsWith('https://assinada.example/'))).toBe(
      true
    );
  });

  it('assina o caminho e abre a URL assinada quando o pdf_url é do bucket', async () => {
    createSignedUrl.mockResolvedValue({
      data: { signedUrl: 'https://test.supabase.co/assinada.pdf' },
      error: null,
    });
    renderDialog(
      'https://test.supabase.co/storage/v1/object/public/quote-pdfs/vendedor-1/ORC-001.pdf'
    );

    fireEvent.click(screen.getByText('PDF Original'));

    await waitFor(() =>
      expect(createSignedUrl).toHaveBeenCalledWith('vendedor-1/ORC-001.pdf', 3600)
    );
    expect(openSpy).toHaveBeenCalledWith(
      'https://test.supabase.co/assinada.pdf',
      '_blank',
      'noopener'
    );
    expect(toastError).not.toHaveBeenCalled();
  });

  it('mostra erro e não abre nada quando a assinatura falha', async () => {
    createSignedUrl.mockResolvedValue({
      data: null,
      error: { message: 'sem permissão' },
    });
    renderDialog(
      'https://test.supabase.co/storage/v1/object/public/quote-pdfs/vendedor-1/ORC-001.pdf'
    );

    fireEvent.click(screen.getByText('PDF Original'));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith('Sem acesso ao PDF desta cotação')
    );
    expect(openSpy).not.toHaveBeenCalled();
  });
});
