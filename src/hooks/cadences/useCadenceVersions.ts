import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Json } from '@/integrations/supabase/types';

export type CadenceChangeKind =
  'criacao' | 'edicao' | 'duplicacao' | 'ativacao' | 'desativacao';

/** Uma linha do histórico de versões: só acréscimo, nunca é editada nem apagada. */
export interface CadenceVersion {
  id: string;
  cadence_id: string;
  version: number;
  change_kind: CadenceChangeKind;
  snapshot: Json;
  changed_by: string | null;
  changed_by_name: string | null;
  created_at: string;
}

/** Regras de parada e janela de envio da cadência. */
export interface CadenceRegras {
  stop_on_reply: boolean;
  stop_on_won: boolean;
  stop_on_lost: boolean;
  stop_on_unsubscribe: boolean;
  allowed_start: string;
  allowed_end: string;
  allowed_weekdays: number[];
  timezone: string;
}

const REGRAS_PADRAO: CadenceRegras = {
  stop_on_reply: true,
  stop_on_won: true,
  stop_on_lost: true,
  stop_on_unsubscribe: true,
  allowed_start: '08:00',
  allowed_end: '18:00',
  allowed_weekdays: [1, 2, 3, 4, 5],
  timezone: 'America/Sao_Paulo',
};

/** Horário vindo do Postgres (`08:00:00`) no formato do `<input type="time">`. */
export function horaParaInput(valor: string | null | undefined, padrao: string): string {
  if (!valor) return padrao;
  return valor.slice(0, 5);
}

export function useCadenceVersions(cadenceId: string | null) {
  return useQuery({
    queryKey: ['cadence-versions', cadenceId],
    enabled: Boolean(cadenceId),
    queryFn: async (): Promise<CadenceVersion[]> => {
      const { data, error } = await supabase
        .from('cadence_versions')
        .select(
          'id, cadence_id, version, change_kind, snapshot, changed_by, changed_by_name, created_at'
        )
        .eq('cadence_id', cadenceId as string)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      return (data ?? []) as CadenceVersion[];
    },
    staleTime: 30_000,
  });
}

/** Cria uma cadência nova com todos os passos da original. A cópia nasce inativa. */
export function useDuplicateCadence() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { cadenceId: string; nome?: string }) => {
      const { data, error } = await supabase.rpc('duplicar_cadencia', {
        _cadence_id: input.cadenceId,
        _nome: input.nome ?? undefined,
      });

      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cadences'] });
      queryClient.invalidateQueries({ queryKey: ['cadence-steps'] });
      toast.success('Cadência duplicada. A cópia nasceu inativa.');
    },
    onError: error => {
      toast.error('Não foi possível duplicar a cadência');
      if (import.meta.env.DEV) console.error(error);
    },
  });
}

/** Grava as condições de parada e a janela de envio. Cada gravação vira uma versão nova. */
export function useUpdateCadenceRegras() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { cadenceId: string } & CadenceRegras) => {
      const { cadenceId, allowed_start, allowed_end, ...resto } = input;
      const { data, error } = await supabase
        .from('cadences')
        .update({
          ...resto,
          allowed_start,
          allowed_end,
        })
        .eq('id', cadenceId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['cadences'] });
      queryClient.invalidateQueries({
        queryKey: ['cadence-versions', variables.cadenceId],
      });
      toast.success('Regras da cadência salvas em uma versão nova');
    },
    onError: error => {
      toast.error('Não foi possível salvar as regras da cadência');
      if (import.meta.env.DEV) console.error(error);
    },
  });
}

export { REGRAS_PADRAO };
