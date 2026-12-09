import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { getLocalISODate } from '@/utils/dateHelpers';
import {
  linhasDoSnapshot,
  type EntradaDoPlacar,
  type SnapshotDaArena,
} from './snapshotHelpers';

/** Snapshots diários da temporada (leitura liberada a todo authenticated). */
export function useSnapshotsDaArena(seasonId: string | undefined) {
  return useQuery({
    queryKey: ['race-daily-snapshots', seasonId],
    enabled: !!seasonId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<SnapshotDaArena[]> => {
      const { data, error } = await supabase
        .from('race_daily_snapshots')
        .select(
          'snapshot_date, salesperson_id, rank, progress, total_sales, deals_count, score'
        )
        .eq('season_id', seasonId!)
        .order('snapshot_date', { ascending: true })
        .limit(5000);
      if (error) throw error;
      return (data ?? []).map(r => ({ ...r, progress: Number(r.progress) }));
    },
  });
}

/**
 * Captura manual do snapshot de hoje (só admin: a policy ALL de
 * race_daily_snapshots é restrita a has_role admin). O produtor automático é
 * o check-in diário; este botão cobre dias sem nenhum check-in.
 */
export function useCapturarSnapshotDaArena(seasonId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (placar: EntradaDoPlacar[]) => {
      if (!seasonId) throw new Error('Sem temporada ativa');
      if (placar.length === 0) throw new Error('Placar vazio: nada para capturar');
      const linhas = linhasDoSnapshot(placar, seasonId, getLocalISODate());
      const { error } = await supabase
        .from('race_daily_snapshots')
        .upsert(linhas, { onConflict: 'season_id,salesperson_id,snapshot_date' });
      if (error) throw error;
      return linhas.length;
    },
    onSuccess: n => {
      qc.invalidateQueries({ queryKey: ['race-daily-snapshots', seasonId] });
      toast.success(`Snapshot de hoje capturado (${n} pilotos)`);
    },
    onError: e =>
      toast.error(e instanceof Error ? e.message : 'Erro ao capturar o snapshot'),
  });
}
