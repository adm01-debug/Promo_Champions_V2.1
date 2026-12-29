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
 * (public.ve_demonstracao, na regra de acesso das tabelas); aqui só se liga, desliga e avisa.
 */
export function useDemonstracao() {
  const { user } = useAuth();
  const { isAdmin } = useUserRoles();
  const queryClient = useQueryClient();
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
}
