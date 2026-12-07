import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import Papa from 'papaparse';
import { format } from 'date-fns';
import { sanitizeCsvCell } from '@/utils/csvExport';
import { CS360Filters } from './CS360Filters';

type Conta = {
  name?: string | null;
  tier?: string | null;
  health_v2?: number | null;
  annual_revenue?: number | null;
  next_renewal?: string | null;
};

interface CS360FiltersBarProps {
  accounts: Conta[];
  period: string;
  setPeriod: (p: string) => void;
  startDate: string;
  endDate: string;
  handleDateChange: (type: 'start' | 'end', value: string) => void;
  resetFilters: () => void;
}

/**
 * Barra de filtros do CS 360 com os dois exportadores. Ficam aqui porque
 * dependem só da lista de contas recebida — antes viviam no corpo do Hub e
 * eram recriados/serializados junto com toda a árvore de abas.
 */
export function CS360FiltersBar({
  accounts,
  period,
  setPeriod,
  startDate,
  endDate,
  handleDateChange,
  resetFilters,
}: CS360FiltersBarProps) {
  const exportPDF = () => {
    type JsPDFWithAutoTable = jsPDF & {
      autoTable: (opts: {
        head: (string | number)[][];
        body: (string | number | null)[][];
        startY?: number;
        foot?: (string | number)[][];
        margin?: { top?: number; right?: number; bottom?: number; left?: number };
        styles?: Record<string, unknown>;
        headStyles?: Record<string, unknown>;
        footStyles?: Record<string, unknown>;
        alternateRowStyles?: Record<string, unknown>;
        columnStyles?: Record<string, unknown>;
      }) => void;
    };
    const doc = new jsPDF() as JsPDFWithAutoTable;
    doc.setFontSize(16);
    doc.text('Relatório Customer Success 360', 14, 15);

    // A coluna traz accounts.annual_revenue, que o formulario de conta
    // chama de "Receita Anual (R$)" (AccountBasedSelling.tsx:348) — e
    // faturamento informado da conta, nao ARR de contrato.
    const tableData = accounts.map(a => [
      a.name ?? '',
      a.tier ?? '',
      a.health_v2 ?? '',
      a.annual_revenue ?? '',
      a.next_renewal ?? '',
    ]);
    doc.autoTable({
      head: [['Conta', 'Tier', 'Health', 'Receita anual', 'Renovação']],
      body: tableData,
      startY: 20,
    });
    doc.save(`cs360-report-${format(new Date(), 'ddMMyy')}.pdf`);
  };

  const exportCSV = () => {
    const sanitizedAccounts = accounts.map(acc => {
      const safe: Record<string, unknown> = {};
      // eslint-disable-next-line no-restricted-syntax
      for (const [k, v] of Object.entries(acc as unknown as Record<string, unknown>)) {
        safe[k] = typeof v === 'string' ? sanitizeCsvCell(v) : v;
      }
      return safe;
    });
    const csv = Papa.unparse(sanitizedAccounts);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `cs360-data-${format(new Date(), 'ddMMyy')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <CS360Filters
      period={period}
      setPeriod={setPeriod}
      startDate={startDate}
      endDate={endDate}
      handleDateChange={handleDateChange}
      resetFilters={resetFilters}
      exportPDF={exportPDF}
      exportCSV={exportCSV}
    />
  );
}
