import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { supabase } from '@/integrations/supabase/client';

export interface Legacy2FAStatus {
  /** Existe registro no 2FA caseiro antigo (`user_2fa`). */
  existe: boolean;
  ativo: boolean;
  criadoEm: string | null;
  atualizadoEm: string | null;
  /** Códigos de recuperação ainda não usados (`user_2fa_backup_codes`). */
  codigosDisponiveis: number;
  /** Falhas de 2FA legado nos últimos 15 minutos (`check_2fa_failed_attempts`). */
  falhasRecentes: number | null;
}

/**
 * Estado do 2FA caseiro legado (`user_2fa` + `user_2fa_backup_codes`).
 *
 * As colunas `secret`, `backup_codes` (jsonb) e `code` NUNCA são selecionadas:
 * só flags, datas e contagens. O app usa MFA nativo do Supabase; este hook
 * existe para o usuário ver (e desligar) o que sobrou do sistema antigo.
 */
export function useLegacy2FA(userId: string | undefined) {
  return useQuery({
    queryKey: ['legacy-2fa', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<Legacy2FAStatus> => {
      const uid = userId as string;
      const [registro, codigos, falhas] = await Promise.all([
        supabase
          .from('user_2fa')
          .select('id, enabled, created_at, updated_at')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
          .limit(1),
        supabase
          .from('user_2fa_backup_codes')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', uid)
          .eq('used', false),
        supabase.rpc('check_2fa_failed_attempts', { p_user_id: uid }),
      ]);
      if (registro.error) throw registro.error;
      if (codigos.error) throw codigos.error;

      const linha = registro.data?.[0];
      return {
        existe: Boolean(linha),
        ativo: linha?.enabled === true,
        criadoEm: linha?.created_at ?? null,
        atualizadoEm: linha?.updated_at ?? null,
        codigosDisponiveis: codigos.count ?? 0,
        // Contador de falhas é informativo: se a RPC falhar a tela segue sem ele.
        falhasRecentes: falhas.error ? null : (falhas.data ?? 0),
      };
    },
  });
}

/**
 * Desativa o 2FA legado: marca `user_2fa.enabled = false` e invalida os
 * códigos de recuperação ainda não usados. Nada é apagado e nenhum segredo
 * trafega. O login não depende dele (usa MFA nativo), então desligar não
 * enfraquece a conta.
 */
export function useDesativarLegacy2FA(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('Usuário não identificado');
      const uid = userId;
      const desligar = await supabase
        .from('user_2fa')
        .update({ enabled: false })
        .eq('user_id', uid);
      if (desligar.error) throw desligar.error;

      const invalidar = await supabase
        .from('user_2fa_backup_codes')
        .update({ used: true, used_at: new Date().toISOString() })
        .eq('user_id', uid)
        .eq('used', false);
      if (invalidar.error) throw invalidar.error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['legacy-2fa', userId] });
      toast.success(
        '2FA antigo desativado e códigos de recuperação antigos invalidados.'
      );
    },
    onError: () => {
      toast.error('Não foi possível desativar o 2FA antigo. Tente novamente.');
    },
  });
}
