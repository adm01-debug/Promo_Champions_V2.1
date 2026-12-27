import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface SalespersonMin {
  id: string;
  name: string;
}

/**
 * Com `idDeLogin`, `id` é o do login (`auth_user_id`), o que tarefas, squads e
 * ajuste de XP gravam: o painel do vendedor e a RLS comparam com `auth.uid()`.
 * Essa leitura vem de `salespeople`, que só admin/gestor enxerga por inteiro.
 */
export function useSalespeopleMin({ idDeLogin = false } = {}) {
  return useQuery<SalespersonMin[]>({
    queryKey: ['salespeople-min', idDeLogin],
    queryFn: async () => {
      if (idDeLogin) {
        const { data, error } = await supabase
          .from('salespeople')
          .select('auth_user_id, name')
          .eq('is_active', true)
          .not('auth_user_id', 'is', null)
          .order('name');
        if (error) throw error;
        return (data ?? []).flatMap(v =>
          v.auth_user_id ? [{ id: v.auth_user_id, name: v.name }] : []
        );
      }
      const { data, error } = await supabase
        .from('salespeople_public')
        .select('id, name')
        .order('name');
      if (error) throw error;
      return (data || []).filter((s): s is SalespersonMin => !!s.id && !!s.name);
    },
    staleTime: 10 * 60 * 1000,
  });
}
