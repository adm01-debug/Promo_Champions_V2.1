import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const exportToExcel = vi.fn();
const getClientsForExport = vi.fn();
const logAudit = vi.fn();

vi.mock('@/lib/excelExporter', () => ({
  exportToExcel: (...a: unknown[]) => exportToExcel(...a),
}));
vi.mock('@/services/clientService', () => ({
  clientService: { getClientsForExport: () => getClientsForExport() },
}));
vi.mock('@/hooks/admin/useAuditLogs', () => ({
  useLogAuditEvent: () => ({ mutate: logAudit }),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/components/transitions/PageTransition', () => ({
  PageTransition: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  itemVariants: {},
}));
vi.mock('react-helmet-async', () => ({ Helmet: () => null }));

const { default: ImportExport } = await import('./ImportExport');

const wrap = (ui: React.ReactNode) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {ui}
  </QueryClientProvider>
);

const LINHAS = [
  { name: 'Acme', email: 'a@acme.com', phone: null, company: 'Acme', total_value: 10 },
];

describe('ImportExport - formatos de exportacao', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getClientsForExport.mockResolvedValue(LINHAS);
    URL.createObjectURL = vi.fn(() => 'blob:mock');
    URL.revokeObjectURL = vi.fn();
  });

  it('oferece CSV, XLSX e JSON', () => {
    render(wrap(<ImportExport />));
    expect(screen.getByRole('button', { name: 'CSV' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'XLSX' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'JSON' })).toBeInTheDocument();
  });

  it('XLSX usa o exportador de planilha em vez de montar CSV', async () => {
    render(wrap(<ImportExport />));
    await userEvent.click(screen.getByRole('button', { name: 'XLSX' }));

    await waitFor(() => expect(exportToExcel).toHaveBeenCalledTimes(1));
    expect(exportToExcel.mock.calls[0]?.[2]).toBe('Clientes');
    expect(logAudit).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: expect.objectContaining({ format: 'XLSX' }) })
    );
  });

  it('JSON baixa a base serializada sem passar pelo exportador de planilha', async () => {
    render(wrap(<ImportExport />));
    await userEvent.click(screen.getByRole('button', { name: 'JSON' }));

    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledTimes(1));
    expect(exportToExcel).not.toHaveBeenCalled();
    const createUrl = vi.mocked(URL.createObjectURL);
    const [firstBlob] = createUrl.mock.calls[0] ?? [];
    expect(firstBlob).toBeInstanceOf(Blob);
    const blob = firstBlob as Blob;
    expect(blob.type).toContain('application/json');
    expect(logAudit).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: expect.objectContaining({ format: 'JSON' }) })
    );
  });

  it('aceita planilha XLSX no seletor de arquivo', () => {
    const { container } = render(wrap(<ImportExport />));
    const input = container.querySelector('input[type="file"]');
    expect(input?.getAttribute('accept')).toContain('.xlsx');
  });
});
