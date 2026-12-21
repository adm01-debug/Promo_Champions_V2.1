import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  configsEfetivas,
  idsPorMetrica,
  METRICAS_DE_ALERTA,
  type ConfigDeAlerta,
  type LinhaDeAlertaSDR,
  type MetricaDeAlertaSDR,
} from './sdrAlertConfigsHelpers';

const KEY = ['sdr-alert-configs'] as const;

/**
 * Lê e grava os limiares de alerta do próprio usuário em `sdr_alert_configs`.
 * A gravação atualiza a linha existente pelo id (mesmo caminho de
 * `useSDRPerformanceSettings`): a tabela não tem índice único em
 * (user_id, metric_type), então `upsert` com onConflict falharia com 42P10.
 */
export function useSDRAlertConfigs() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return { userId: null, linhas: [] as LinhaDeAlertaSDR[] };
      const { data, error } = await supabase
        .from('sdr_alert_configs')
        .select('id, metric_type, threshold_value, is_active')
        .eq('user_id', auth.user.id)
        .limit(50);
      if (error) throw error;
      return {
        userId: auth.user.id,
        linhas: (data ?? []) as LinhaDeAlertaSDR[],
      };
    },
    staleTime: 60_000,
  });

  const salvar = useMutation({
    mutationFn: async (configs: Record<MetricaDeAlertaSDR, ConfigDeAlerta>) => {
      const userId = query.data?.userId;
      if (!userId) throw new Error('Não autenticado');
      const ids = idsPorMetrica(query.data?.linhas);

      for (const metrica of METRICAS_DE_ALERTA) {
        const config = configs[metrica];
        const idExistente = ids[metrica];
        const { error } = idExistente
          ? await supabase
              .from('sdr_alert_configs')
              .update({
                threshold_value: config.threshold,
                is_active: config.active,
              })
              .eq('id', idExistente)
          : await supabase.from('sdr_alert_configs').insert({
              user_id: userId,
              metric_type: metrica,
              threshold_value: config.threshold,
              is_active: config.active,
            });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
    },
  });

  return {
    configs: configsEfetivas(query.data?.linhas),
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    salvar,
  };
}
