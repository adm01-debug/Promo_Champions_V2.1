import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

/**
 * Atualização manual dos produtores diários (o cron roda de madrugada).
 * As funções recusam quem não é admin/gestor (42501), então o botão só aparece para eles.
 */
function useProdutor(opts: {
  rpc: 'capture_salesperson_telemetry' | 'refresh_cadence_advanced_stats';
  chaveDeCache: string;
  sucesso: (linhas: number) => string;
}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<number> => {
      // as RPCs nascem na migration 20261216100000; types.ts só as conhece depois do types-sync
      const { data, error } = await supabase.rpc(opts.rpc as never);
      if (error) throw error;
      return Number(data ?? 0);
    },
    onSuccess: linhas => {
      toast.success(opts.sucesso(linhas));
      void qc.invalidateQueries({ queryKey: [opts.chaveDeCache] });
    },
    onError: (e: Error) => toast.error(`Não foi possível atualizar: ${e.message}`),
  });
}

export const useCapturarTelemetria = () =>
  useProdutor({
    rpc: 'capture_salesperson_telemetry',
    chaveDeCache: 'salesperson-telemetry',
    sucesso: n =>
      n > 0
        ? `Telemetria capturada (${n} leituras novas).`
        : 'A telemetria de hoje já estava capturada.',
  });

export const useAtualizarStatsDeCadencia = () =>
  useProdutor({
    rpc: 'refresh_cadence_advanced_stats',
    chaveDeCache: 'cadence-advanced-stats',
    sucesso: n => `Estatísticas de ${n} cadência(s) recalculadas.`,
  });
