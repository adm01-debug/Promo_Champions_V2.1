import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export interface AtualizarPerfilInput {
  nome?: string;
  avatarUrl?: string;
}

export function mensagemDeErro(error: unknown): string {
  const bruto = (error as { message?: unknown } | null)?.message;
  const msg = typeof bruto === 'string' ? bruto : '';
  if (msg.includes('permission denied') || msg.includes('row-level security'))
    return 'Seu usuário não está vinculado a um vendedor, então não há perfil para editar.';
  return msg || 'Falha ao salvar o perfil.';
}

/** Recusa URL que não seja http(s) — evita javascript: e data: no src do avatar. */
export function urlDeAvatarValida(valor: string): boolean {
  const limpo = valor.trim();
  if (limpo === '') return true;
  try {
    const url = new URL(limpo);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function nomeValido(valor: string): boolean {
  const limpo = valor.trim();
  return limpo.length >= 2 && limpo.length <= 120;
}

/**
 * Único caminho de escrita do próprio perfil: a policy de UPDATE em
 * `salespeople` é só de admin/gestor desde
 * supabase/migrations/20260317230752_59f7cd10-885e-4b37-8df8-d05cf8731a58.sql:25-27,
 * e a RPC `update_own_profile` existe justamente para o vendedor editar o seu.
 * Campo em branco não é enviado — a RPC usa COALESCE e mantém o valor atual.
 */
export function useUpdateOwnProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: AtualizarPerfilInput) => {
      const { error } = await supabase.rpc('update_own_profile', {
        p_name: input.nome?.trim() ? input.nome.trim() : undefined,
        p_avatar_url: input.avatarUrl?.trim() ? input.avatarUrl.trim() : undefined,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gamified-profile'] });
      qc.invalidateQueries({ queryKey: ['salespeople'] });
      toast.success('Perfil atualizado.');
    },
    onError: (e: unknown) => toast.error(mensagemDeErro(e)),
  });
}
