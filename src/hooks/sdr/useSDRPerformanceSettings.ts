import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import {
  CHAVE_LOCAL_DO_LIMITE,
  preferenciasEfetivas,
  type PreferenciasDoSDR,
} from './sdrPerformanceSettingsHelpers';

const KEY = ['sdr-performance-settings'] as const;

interface LinhaDePreferencias {
  id: string;
  rejection_rate_threshold: number | null;
  outcome_mix_alert_enabled: boolean | null;
}

/**
 * Preferências do próprio SDR (limite de rejeição e alerta de mix), gravadas em
 * sdr_performance_settings (RLS: cada usuário só vê/edita a sua linha).
 * Enquanto não há linha, vale o limite antigo do localStorage e depois o padrão.
 */
export function useSDRPerformanceSettings() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return { userId: null, linha: null as LinhaDePreferencias | null };
      const { data, error } = await supabase
        .from('sdr_performance_settings')
        .select('id, rejection_rate_threshold, outcome_mix_alert_enabled')
        .eq('user_id', auth.user.id)
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return { userId: auth.user.id, linha: data as LinhaDePreferencias | null };
    },
    staleTime: 60_000,
  });

  const salvar = useMutation({
    mutationFn: async (campos: Partial<PreferenciasDoSDR>) => {
      const userId = query.data?.userId;
      if (!userId) throw new Error('Não autenticado');
      const linha = query.data?.linha;
      const payload = {
        ...(campos.rejectionThreshold !== undefined && {
          rejection_rate_threshold: campos.rejectionThreshold,
        }),
        ...(campos.mixAlertEnabled !== undefined && {
          outcome_mix_alert_enabled: campos.mixAlertEnabled,
        }),
      };
      const { error } = linha
        ? await supabase
            .from('sdr_performance_settings')
            .update(payload)
            .eq('id', linha.id)
        : await supabase.from('sdr_performance_settings').insert({
            user_id: userId,
            // Primeira gravação: leva junto o que já valia, para não perder o outro campo.
            rejection_rate_threshold: preferenciasEfetivas(
              null,
              localStorage.getItem(CHAVE_LOCAL_DO_LIMITE)
            ).rejectionThreshold,
            ...payload,
          });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success('Preferências de performance salvas');
    },
    onError: e =>
      toast.error(e instanceof Error ? e.message : 'Erro ao salvar as preferências'),
  });

  const prefs = preferenciasEfetivas(
    query.data?.linha ?? null,
    typeof window === 'undefined' ? null : localStorage.getItem(CHAVE_LOCAL_DO_LIMITE)
  );

  return {
    ...prefs,
    isLoading: query.isLoading,
    isError: query.isError,
    salvar,
  };
}
