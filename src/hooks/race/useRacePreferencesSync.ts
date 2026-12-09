import { useEffect, useRef } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  EVENTO_DE_PREFERENCIA,
  aplicarPreferenciasLocais,
  lerPreferenciasLocais,
  normalizarModoDeVisao,
  type RacePrefs,
} from './racePreferences';

/**
 * Liga as preferências da Race Arena ao banco (race_user_preferences):
 * 1) ao montar, traz a linha do usuário e aplica no cache local, avisando os
 *    hooks que releem o localStorage (evento `storage`);
 * 2) a cada mudança emitida pelos hooks da arena, grava no banco (upsert por
 *    user_id) com o conjunto completo de preferências.
 * Sem usuário logado ou com falha de rede, o localStorage continua valendo.
 */
export function useRacePreferencesSync() {
  const userIdRef = useRef<string | null>(null);

  const query = useQuery({
    queryKey: ['race-user-preferences'],
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async (): Promise<RacePrefs | null> => {
      const { data: auth } = await supabase.auth.getUser();
      userIdRef.current = auth.user?.id ?? null;
      if (!auth.user) return null;
      const { data, error } = await supabase
        .from('race_user_preferences')
        .select('view_mode, calm_mode, audio_muted, tour_completed')
        .eq('user_id', auth.user.id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        view_mode: normalizarModoDeVisao(data.view_mode),
        calm_mode: data.calm_mode,
        audio_muted: data.audio_muted,
        tour_completed: data.tour_completed,
      };
    },
  });

  const gravar = useMutation({
    mutationFn: async (prefs: RacePrefs) => {
      if (!userIdRef.current) return;
      const { error } = await supabase
        .from('race_user_preferences')
        .upsert({ user_id: userIdRef.current, ...prefs }, { onConflict: 'user_id' });
      if (error) throw error;
    },
    onError: e => console.warn('[race-preferences] falha ao gravar', e),
  });

  // 1) banco -> cache local + hooks
  useEffect(() => {
    if (!query.data) return;
    const mudancas = aplicarPreferenciasLocais(window.localStorage, query.data);
    for (const m of mudancas) {
      window.dispatchEvent(
        new StorageEvent('storage', { key: m.chave, newValue: m.valor })
      );
    }
  }, [query.data]);

  // 2) mudança do usuário -> banco
  const { mutate } = gravar;
  useEffect(() => {
    const ouvir = () => mutate(lerPreferenciasLocais(window.localStorage));
    window.addEventListener(EVENTO_DE_PREFERENCIA, ouvir);
    return () => window.removeEventListener(EVENTO_DE_PREFERENCIA, ouvir);
  }, [mutate]);

  return { isLoading: query.isLoading, isError: query.isError };
}
