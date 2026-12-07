import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { EscuderiaValores } from '@/components/race/admin/escuderias';

export interface RaceSeasonOption {
  id: string;
  name: string;
  status: string;
}

export interface RaceCarOption {
  id: string;
  car_number: number;
  nickname: string | null;
  /** Nome do vendedor dono do carro (null se não achado). */
  seller_name: string | null;
}

/** Temporadas para o seletor do admin, da mais recente para a mais antiga. */
export function useRaceSeasonOptions() {
  return useQuery({
    queryKey: ['admin-race-season-options'],
    queryFn: async (): Promise<RaceSeasonOption[]> => {
      const { data, error } = await supabase
        .from('race_seasons')
        .select('id, name, status')
        .order('start_date', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

/** Todos os carros da garagem, com o nome do vendedor, para montar as equipes. */
export function useRaceCarOptions() {
  return useQuery({
    queryKey: ['admin-race-car-options'],
    queryFn: async (): Promise<RaceCarOption[]> => {
      const { data: cars, error } = await supabase
        .from('race_cars')
        .select('id, car_number, nickname, salesperson_id')
        .order('car_number');
      if (error) throw error;

      const { data: sellers, error: sErr } = await supabase
        .from('salespeople')
        .select('id, name');
      if (sErr) throw sErr;
      const nomes = new Map((sellers ?? []).map(s => [s.id, s.name]));

      return (cars ?? []).map(c => ({
        id: c.id,
        car_number: c.car_number,
        nickname: c.nickname,
        seller_name: nomes.get(c.salesperson_id) ?? null,
      }));
    },
    staleTime: 60_000,
  });
}

function useInvalidarEscuderias() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['race-teams'] });
}

export function useCreateRaceTeam() {
  const invalidar = useInvalidarEscuderias();
  return useMutation({
    mutationFn: async ({
      seasonId,
      valores,
    }: {
      seasonId: string;
      valores: EscuderiaValores;
    }) => {
      const { error } = await supabase
        .from('race_teams')
        .insert({ season_id: seasonId, ...valores });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useUpdateRaceTeam() {
  const invalidar = useInvalidarEscuderias();
  return useMutation({
    mutationFn: async ({ id, valores }: { id: string; valores: EscuderiaValores }) => {
      // A RLS recusa em silêncio (0 linhas, sem erro): confere o retorno.
      const { data, error } = await supabase
        .from('race_teams')
        .update(valores)
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data?.length) {
        throw Object.assign(new Error('Sem permissão para editar esta escuderia.'), {
          code: '42501',
        });
      }
    },
    onSuccess: invalidar,
  });
}

export function useDeleteRaceTeam() {
  const invalidar = useInvalidarEscuderias();
  return useMutation({
    mutationFn: async (id: string) => {
      // Apaga também os vínculos de membros (ON DELETE CASCADE); os carros ficam.
      const { data, error } = await supabase
        .from('race_teams')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data?.length) {
        throw Object.assign(new Error('Sem permissão para apagar esta escuderia.'), {
          code: '42501',
        });
      }
    },
    onSuccess: invalidar,
  });
}

export function useAddRaceTeamMember() {
  const invalidar = useInvalidarEscuderias();
  return useMutation({
    mutationFn: async ({ teamId, carId }: { teamId: string; carId: string }) => {
      const { error } = await supabase
        .from('race_team_members')
        .insert({ team_id: teamId, car_id: carId });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useRemoveRaceTeamMember() {
  const invalidar = useInvalidarEscuderias();
  return useMutation({
    mutationFn: async ({ teamId, carId }: { teamId: string; carId: string }) => {
      const { data, error } = await supabase
        .from('race_team_members')
        .delete()
        .eq('team_id', teamId)
        .eq('car_id', carId)
        .select('id');
      if (error) throw error;
      if (!data?.length) {
        throw Object.assign(new Error('Sem permissão para remover este membro.'), {
          code: '42501',
        });
      }
    },
    onSuccess: invalidar,
  });
}
