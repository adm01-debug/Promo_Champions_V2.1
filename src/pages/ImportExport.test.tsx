import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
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

describe('ImportExport - leitura do CSV (etapa 129 / A-129)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => 'blob:mock');
    URL.revokeObjectURL = vi.fn();
  });

  it('campo com vírgula entre aspas não desloca as colunas seguintes', async () => {
    const { container } = render(wrap(<ImportExport />));
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const csv = 'name,email,phone\n"Acme, Ltda",contato@acme.com,(11) 98765-4321\n';

    await userEvent.upload(input, new File([csv], 'clientes.csv', { type: 'text/csv' }));
    await waitFor(() =>
      expect(screen.getByText(/registros encontrados/)).toBeInTheDocument()
    );
    await userEvent.click(screen.getByRole('button', { name: 'Pré-visualizar' }));

    expect(await screen.findByText('Acme, Ltda')).toBeInTheDocument();
    // Com o split antigo o telefone caía em "phone" só por sorte, e o e-mail
    // em "Ltda" — aqui o valor tem de estar na coluna certa.
    expect(screen.getByText('(11) 98765-4321')).toBeInTheDocument();
    expect(screen.getByText('contato@acme.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Importar 1 registros/ })).toBeEnabled();
  });
});

describe('ImportExport - motivo do descarte na triagem', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => 'blob:mock');
    URL.revokeObjectURL = vi.fn();
  });

  it('separa descarte por falta de nome e por contato invalido', async () => {
    const { container } = render(wrap(<ImportExport />));
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const csv = [
      'name,email',
      'Acme,contato@acme.com',
      ',sem-nome@acme.com',
      'Bob,email-invalido',
    ].join('\n');

    await userEvent.upload(input, new File([csv], 'clientes.csv', { type: 'text/csv' }));
    await waitFor(() =>
      expect(screen.getByText(/registros encontrados/)).toBeInTheDocument()
    );
    await userEvent.click(screen.getByRole('button', { name: 'Pré-visualizar' }));

    // Antes os dois motivos caiam no mesmo numero e o texto chamava todos de "sem nome".
    expect(await screen.findByText(/1 sem nome/)).toBeInTheDocument();
    expect(screen.getByText(/1 com contato inv/i)).toBeInTheDocument();
  });
});

describe('ImportExport - linha com colunas sobrando', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const enviar = async (linhas: string[]) => {
    const { container } = render(wrap(<ImportExport />));
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(
      input,
      new File([linhas.join('\n')], 'clientes.csv', { type: 'text/csv' })
    );
  };

  it('nao importa a linha torta e avisa na previa e na confirmacao', async () => {
    await enviar(['name,company', 'Beta,Beta SA', 'Acme, Ltda,Acme']);
    await waitFor(() =>
      expect(screen.getByText(/registros encontrados/)).toBeInTheDocument()
    );
    await userEvent.click(screen.getByRole('button', { name: 'Pré-visualizar' }));

    const aviso = /1 linha\(s\) com colunas sobrando \(registros 3\)/;
    expect(await screen.findByText(aviso)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Importar 1 registros/ }));
    // O total ja inclui a linha torta: o aviso detalha o total, nao soma a ele.
    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      /1 linha\(s\) serão descartadas.*Entre elas, 1 linha\(s\) com colunas sobrando/
    );
  });

  it('diz o motivo quando todas as linhas sao recusadas', async () => {
    await enviar(['name,company', 'Acme, Ltda,Acme']);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        '1 linha(s) com colunas sobrando (registros 2)'
      )
    );
  });
});
