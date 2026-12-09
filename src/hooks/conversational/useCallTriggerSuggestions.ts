import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  acharGatilhos,
  type GatilhoAcionado,
} from '@/components/conversational/coaching/coachingConfig';
import {
  useAtivosDeEnablement,
  useCallIntelligenceTriggers,
  type AtivoDeEnablement,
} from '@/hooks/coaching/useCoachingConfig';

export interface SugestaoDeMaterial extends GatilhoAcionado {
  ativo: AtivoDeEnablement;
}

/**
 * Cruza o texto da chamada (transcrição + resumo + tópicos) com os gatilhos
 * ativos e devolve os materiais de enablement a sugerir.
 */
export function useCallTriggerSuggestions(
  recordingId: string | null | undefined,
  textoExtra: string
) {
  const gatilhos = useCallIntelligenceTriggers();
  const ativos = useAtivosDeEnablement();
  const transcricao = useQuery({
    queryKey: ['call-transcript-text', recordingId],
    enabled: !!recordingId,
    queryFn: async (): Promise<string> => {
      const { data, error } = await supabase
        .from('call_transcripts')
        .select('full_text')
        .eq('recording_id', recordingId!)
        .maybeSingle();
      if (error) throw error;
      return data?.full_text ?? '';
    },
    staleTime: 5 * 60_000,
  });

  const sugestoes = useMemo<SugestaoDeMaterial[]>(() => {
    const texto = `${transcricao.data ?? ''}\n${textoExtra}`;
    return acharGatilhos(texto, gatilhos.data ?? []).flatMap(a => {
      const ativo = ativos.data?.find(x => x.id === a.gatilho.target_asset_id);
      return ativo ? [{ ...a, ativo }] : [];
    });
  }, [transcricao.data, textoExtra, gatilhos.data, ativos.data]);

  return {
    sugestoes,
    isLoading: gatilhos.isLoading || ativos.isLoading || transcricao.isLoading,
    isError: gatilhos.isError || ativos.isError || transcricao.isError,
  };
}
