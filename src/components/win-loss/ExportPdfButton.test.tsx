/**
 * Botão "Exportar relatório PDF" do Win/Loss.
 *
 * Antes do conserto a function entregava Markdown e o front descartava o
 * arquivo quando o upload ao storage falhava, mostrando "Relatório em fila"
 * para uma fila que não existe. Os dois testes abaixo falham em origin/main.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_WL_FILTERS } from './winLossFiltersHelpers';

const edge = vi.hoisted(() => ({
  resposta: { data: null as unknown, error: null as unknown },
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: vi.fn(async () => edge.resposta) },
  },
}));

const toasts = vi.hoisted(() => ({
  success: [] as string[],
  message: [] as string[],
  error: [] as string[],
}));

vi.mock('sonner', () => ({
  toast: {
    success: (m: string) => toasts.success.push(m),
    message: (m: string) => toasts.message.push(m),
    error: (m: string) => toasts.error.push(m),
  },
}));

import { ExportPdfButton } from './ExportPdfButton';

// PDF mínimo válido: o que importa aqui é o tipo e a assinatura dos bytes.
const PDF_BYTES = new TextEncoder().encode('%PDF-1.7\n1 0 obj\n');
const PDF_BASE64 = btoa(String.fromCharCode(...PDF_BYTES));

describe('ExportPdfButton', () => {
  let blobsCriados: Blob[] = [];
  let downloads: string[] = [];

  beforeEach(() => {
    toasts.success = [];
    toasts.message = [];
    toasts.error = [];
    blobsCriados = [];
    downloads = [];
    edge.resposta = { data: null, error: null };
    // jsdom não implementa object URLs nem navegação de <a download>.
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobsCriados.push(blob);
      return 'blob:winloss';
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      downloads.push(this.download);
    });
    vi.stubGlobal('open', vi.fn());
  });

  it('abre a URL assinada quando o relatório foi para o storage', async () => {
    edge.resposta = {
      data: { url: 'https://exemplo/winloss.pdf', format: 'pdf', inlineBase64: null },
      error: null,
    };
    render(<ExportPdfButton filters={DEFAULT_WL_FILTERS} />);

    await userEvent.click(
      screen.getByRole('button', { name: /exportar relatório pdf/i })
    );

    await waitFor(() => expect(toasts.success).toContain('Relatório PDF gerado'));
    expect(window.open).toHaveBeenCalledWith(
      'https://exemplo/winloss.pdf',
      '_blank',
      'noopener,noreferrer'
    );
  });

  it('baixa o PDF que veio no payload quando não há URL assinada', async () => {
    edge.resposta = {
      data: {
        url: null,
        format: 'pdf',
        fileName: 'winloss-report-2026-12-18-abcd1234.pdf',
        inlineBase64: PDF_BASE64,
      },
      error: null,
    };
    render(<ExportPdfButton filters={DEFAULT_WL_FILTERS} />);

    await userEvent.click(
      screen.getByRole('button', { name: /exportar relatório pdf/i })
    );

    await waitFor(() =>
      expect(downloads).toEqual(['winloss-report-2026-12-18-abcd1234.pdf'])
    );
    expect(blobsCriados).toHaveLength(1);
    const pdfBlob = blobsCriados[0];
    if (!pdfBlob) throw new Error('nenhum Blob de PDF foi criado');
    expect(pdfBlob.type).toBe('application/pdf');
    await expect(pdfBlob.text()).resolves.toContain('%PDF-');
    // A mensagem de fila era falsa: não existe fila, o arquivo já estava no payload.
    expect(toasts.message).toEqual([]);
    expect(toasts.success).toContain('Relatório PDF gerado');
  });

  it('avisa o erro quando a function não devolve nem URL nem arquivo', async () => {
    edge.resposta = { data: { url: null, inlineBase64: null }, error: null };
    render(<ExportPdfButton filters={DEFAULT_WL_FILTERS} />);

    await userEvent.click(
      screen.getByRole('button', { name: /exportar relatório pdf/i })
    );

    await waitFor(() => expect(toasts.error).toHaveLength(1));
    expect(downloads).toEqual([]);
  });
});

describe('contrato da edge function export-winloss-pdf', () => {
  // Deno não roda neste ambiente; esta guarda trava o que o botão depende:
  // o artefato gravado tem de ser PDF, não o Markdown de antes.
  const fonte = readFileSync(
    resolve(__dirname, '../../../supabase/functions/export-winloss-pdf/index.ts'),
    'utf8'
  );

  it('gera PDF com pdf-lib e grava como application/pdf', () => {
    expect(fonte).toMatch(/from 'npm:pdf-lib@1\.17\.1'/);
    expect(fonte).toMatch(/\.pdf`/);
    expect(fonte).toMatch(/contentType: 'application\/pdf'/);
    expect(fonte).toMatch(/format: 'pdf'/);
  });

  it('não grava mais Markdown', () => {
    expect(fonte).not.toMatch(/text\/markdown/);
    expect(fonte).not.toMatch(/format: 'markdown'/);
  });
});
