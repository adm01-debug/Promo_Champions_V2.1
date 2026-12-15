import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export type InviteRole = 'salesperson' | 'manager' | 'admin';

export interface InviteUserInput {
  email: string;
  fullName?: string;
  role?: InviteRole;
}

export interface InviteUserResult {
  invited: boolean;
  userId: string | null;
  email: string;
  role: InviteRole;
  roleWarning?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  email_invalido: 'E-mail inválido.',
  email_ja_cadastrado: 'Este e-mail já tem conta no sistema.',
  forbidden: 'Apenas administradores podem convidar.',
  unauthorized: 'Sessão expirada — entre novamente.',
  invite_unavailable:
    'Envio de convite indisponível: falta a credencial de serviço no ambiente.',
  falha_no_envio_do_convite: 'O Supabase recusou o convite. Tente novamente.',
};

/**
 * Convida um e-mail para o sistema via `admin-invite-user`.
 *
 * Existe porque o cadastro público do Supabase Auth é fechado (etapa 001 do
 * plano de QA) — sem um caminho de convite, a empresa perderia a forma de
 * admitir gente nova.
 */
export function useInviteUser() {
  return useMutation({
    mutationFn: async (input: InviteUserInput): Promise<InviteUserResult> => {
      const { data, error } = await supabase.functions.invoke('admin-invite-user', {
        body: {
          email: input.email.trim(),
          fullName: input.fullName?.trim() || undefined,
          role: input.role ?? 'salesperson',
        },
      });

      if (error) {
        // FunctionsHttpError: o corpo útil (código do erro) vem na Response.
        const context = (error as { context?: Response }).context;
        if (context && typeof context.json === 'function') {
          try {
            const payload = (await context.json()) as { error?: string };
            const mapped = payload?.error ? ERROR_MESSAGES[payload.error] : undefined;
            if (mapped) throw new Error(mapped);
          } catch (parseError) {
            if (parseError instanceof Error && parseError.message !== error.message) {
              throw parseError;
            }
          }
        }
        throw new Error(error.message);
      }

      const result = data as InviteUserResult | null;
      if (!result?.invited) {
        throw new Error('O convite não foi confirmado pelo servidor.');
      }
      return result;
    },
    onSuccess: result => {
      toast({
        title: 'Convite enviado',
        description: result.roleWarning
          ? `${result.email} recebeu o convite como vendedor; o papel solicitado não foi aplicado.`
          : `${result.email} recebeu o link para definir a senha.`,
      });
    },
    onError: (e: Error) =>
      toast({
        title: 'Convite não enviado',
        description: e.message,
        variant: 'destructive',
      }),
  });
}
