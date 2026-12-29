<<<<<<< HEAD
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useUserRoles } from '@/hooks/useUserRoles';
import {
  definirDemonstracao,
  donoDaDemonstracao,
  ouvirDemonstracao,
} from '@/lib/demonstracao';

/**
 * Chave "mostrar demonstração", só do administrador e só nesta aba. Quem decide o que aparece é o banco
=======
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUserRoles } from '@/hooks/useUserRoles';

const CHAVE = 'demonstracao-ligada';

/**
 * Chave "mostrar demonstração", por pessoa e só do administrador. Quem decide o que aparece é o banco
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
 * (public.ve_demonstracao, na regra de acesso das tabelas); aqui só se liga, desliga e avisa.
 */
export function useDemonstracao() {
  const { user } = useAuth();
  const { isAdmin } = useUserRoles();
  const queryClient = useQueryClient();
<<<<<<< HEAD
  const dono = useSyncExternalStore(ouvirDemonstracao, donoDaDemonstracao);
  const userId = user?.id ?? null;

  // Saiu da conta ou entrou outra pessoa na mesma aba: a chave não passa adiante.
  useEffect(() => {
    if (dono && dono !== userId) definirDemonstracao(null);
  }, [dono, userId]);

  const definir = useCallback(
    (ligar: boolean) => {
      definirDemonstracao(ligar && isAdmin ? userId : null);
      // Tudo o que está na tela foi lido com a chave no estado anterior.
      return queryClient.resetQueries();
    },
    [isAdmin, queryClient, userId]
  );

  return {
    podeLigar: isAdmin,
    ligada: isAdmin && dono !== null && dono === userId,
    definir,
  };
=======
  const queryKey = [CHAVE, user?.id];

  const { data } = useQuery({
    queryKey,
    enabled: Boolean(user?.id) && isAdmin,
    staleTime: 30_000,
    // A chave pode ter sido mudada em outra aba: o selo não pode ficar atrasado.
    refetchOnWindowFocus: 'always',
    queryFn: async () => {
      const { data: ligada, error } = await supabase.rpc('ve_demonstracao');
      if (error) throw error;
      return ligada === true;
    },
  });

  const definir = useMutation({
    mutationFn: async (ligar: boolean) => {
      const { data: ligada, error } = await supabase.rpc('demonstracao_definir', {
        p_ligada: ligar,
      });
      if (error) throw error;
      return ligada === true;
    },
    onSuccess: async ligada => {
      queryClient.setQueryData(queryKey, ligada);
      // Tudo o que está na tela foi lido com a chave no estado anterior.
      await queryClient.invalidateQueries({ predicate: q => q.queryKey[0] !== CHAVE });
      toast.success(ligada ? 'Mostrando a demonstração' : 'Mostrando só dados reais');
    },
    onError: () => toast.error('Não foi possível mudar. Tente de novo.'),
  });

  return { podeLigar: isAdmin, ligada: isAdmin && data === true, definir };
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
}
