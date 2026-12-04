import { describe, it, expect, vi, beforeEach } from 'vitest';

const fromMock = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (...args: unknown[]) => fromMock(...args) },
}));

const saveMock = vi.fn();
const writeBufferMock = vi.fn().mockResolvedValue(new ArrayBuffer(8));
const anchorClick = vi.fn();

vi.mock('jspdf', () => ({
  jsPDF: vi.fn(function (this: unknown) {
    return { setFontSize: vi.fn(), text: vi.fn(), save: saveMock };
  }),
}));

vi.mock('jspdf-autotable', () => ({
  default: vi.fn(),
}));

vi.mock('exceljs', () => ({
  default: {
    Workbook: vi.fn(function (this: unknown) {
      return {
        addWorksheet: vi.fn(function (this: unknown) {
          return {
            addRow: vi.fn(),
            getRow: vi.fn(function (this: unknown) {
              return { font: {} };
            }),
            columns: [],
          };
        }),
        xlsx: { writeBuffer: writeBufferMock },
      };
    }),
  },
}));

import {
  downloadSalesReport,
  downloadClientsReport,
  downloadProductsReport,
} from '@/utils/reportDownload';

const salesBuilder = {
  select: vi.fn().mockReturnThis(),
  gte: vi.fn().mockReturnThis(),
  lte: vi.fn().mockReturnThis(),
  order: vi.fn().mockResolvedValue({
    data: [
      {
        client_name: 'Cliente A',
        product_name: 'Produto',
        amount: 100,
        status: 'won',
        category: 'brinde',
        source: null,
        created_at: '2026-01-01T10:00:00Z',
        salespeople: null,
      },
    ],
  }),
};

describe('Exportacao de relatorios em CSV, Excel e PDF', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    anchorClick.mockReset();
    HTMLAnchorElement.prototype.click = anchorClick;
    fromMock.mockImplementation(() => salesBuilder);
  });

  it('gera PDF do relatorio de vendas com jspdf', async () => {
    await downloadSalesReport('30d', 'pdf');
    expect(saveMock).toHaveBeenCalledWith(
      expect.stringMatching(/^relatorio-vendas-.*\.pdf$/)
    );
  });

  it('gera Excel do relatorio de clientes', async () => {
    await downloadClientsReport('xlsx');
    expect(writeBufferMock).toHaveBeenCalled();
    expect(anchorClick).toHaveBeenCalled();
  });

  it('gera PDF do relatorio de produtos', async () => {
    await downloadProductsReport('pdf');
    expect(saveMock).toHaveBeenCalledWith(
      expect.stringMatching(/^relatorio-produtos-.*\.pdf$/)
    );
  });

  it('mantem o CSV como formato padrao', async () => {
    await downloadClientsReport();
    expect(saveMock).not.toHaveBeenCalled();
    expect(writeBufferMock).not.toHaveBeenCalled();
    expect(anchorClick).toHaveBeenCalled();
  });
});
