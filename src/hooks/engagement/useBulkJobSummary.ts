import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ResumoDoLote {
  total: number;
  aprovados: number;
  enviados: number;
  comErro: number;
  pendentes: number;
}

export function mensagemDeErro(error: unknown): string {
  const bruta = (error as { message?: unknown })?.message;
  const texto = typeof bruta === 'string' ? bruta : '';
  if (/permission denied|row-level security/i.test(texto)) {
    return 'Você não tem permissão para ver o resumo deste lote.';
  }
  return texto || 'Não foi possível carregar o resumo do lote.';
}

/**
 * Resumo autoritativo de um lote de e-mails: a RPC conta todos os rascunhos do
 * job no servidor, sem depender de carregar as linhas no front.
 */
export function useBulkJobSummary(jobId: string | undefined, habilitado = true) {
  return useQuery({
    queryKey: ['bulk-job-summary', jobId],
    enabled: !!jobId && habilitado,
    queryFn: async (): Promise<ResumoDoLote | null> => {
      const { data, error } = await supabase.rpc('get_bulk_job_summary', {
        _job_id: jobId!,
      });
      if (error) throw error;
      const linha = Array.isArray(data) ? data[0] : null;
      if (!linha) return null;
      return {
        total: linha.total ?? 0,
        aprovados: linha.approved ?? 0,
        enviados: linha.sent ?? 0,
        comErro: linha.errored ?? 0,
        pendentes: linha.pending ?? 0,
      };
    },
  });
}
