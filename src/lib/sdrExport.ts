import { toast } from 'sonner';
import { exportToCSV } from '@/lib/csvExporter';
import { exportToExcel } from '@/lib/excelExporter';
import { exportToPDF } from '@/lib/pdfExporter';
import type { PeriodFilter } from '@/hooks/useSDRMetrics';

type SdrMetricsForExport = {
  current: {
    totalLeads: number;
    qualifiedLeads: number;
    meetingsScheduled: number;
    schedulingRate: number;
    hotLeads: number;
    coldLeads: number;
  };
  changes: {
    leads: number;
    qualified: number;
    meetings: number;
    schedulingRate: number;
  };
};

export async function exportSdrReport({
  metrics,
  format,
  period,
  periodLabel,
}: {
  metrics: SdrMetricsForExport | undefined;
  format: 'csv' | 'excel' | 'pdf';
  period: PeriodFilter;
  periodLabel: string;
}): Promise<void> {
  if (!metrics) {
    toast.error('Sem dados para exportar');
    return;
  }

  toast.info(`Preparando exportação em ${format.toUpperCase()}...`);

  const summaryData = [
    {
      Métrica: 'Total de Leads',
      Valor: metrics.current.totalLeads,
      Crescimento: `${metrics.changes.leads.toFixed(1)}%`,
    },
    {
      Métrica: 'Leads Qualificados',
      Valor: metrics.current.qualifiedLeads,
      Crescimento: `${metrics.changes.qualified.toFixed(1)}%`,
    },
    {
      Métrica: 'Reuniões Agendadas',
      Valor: metrics.current.meetingsScheduled,
      Crescimento: `${metrics.changes.meetings.toFixed(1)}%`,
    },
    {
      Métrica: 'Taxa de Agendamento',
      Valor: `${metrics.current.schedulingRate.toFixed(1)}%`,
      Crescimento: `${metrics.changes.schedulingRate.toFixed(1)}%`,
    },
    { Métrica: 'Leads Quentes', Valor: metrics.current.hotLeads },
    { Métrica: 'Leads Frios', Valor: metrics.current.coldLeads },
    {
      Métrica: 'Taxa de Qualificação',
      Valor: `${(metrics.current.totalLeads > 0 ? (metrics.current.qualifiedLeads / metrics.current.totalLeads) * 100 : 0).toFixed(1)}%`,
    },
  ];

  try {
    if (format === 'csv') {
      await exportToCSV(summaryData, `relatorio-sdr-resumo-${period}`);
    } else if (format === 'excel') {
      await exportToExcel(summaryData, `relatorio-sdr-resumo-${period}`, 'Resumo SDR');
    } else {
      await exportToPDF(
        summaryData,
        `relatorio-sdr-completo-${period}`,
        `Relatório de Performance SDR - ${periodLabel}`
      );
    }
    toast.success(`Relatório SDR exportado com sucesso!`);
  } catch (error) {
    console.error('Export error:', error);
    toast.error('Erro ao exportar relatório');
  }
}
