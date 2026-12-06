import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { insertPayload, type TableRow } from '@/lib/supabase/typed-payloads';

export type DominioLiberado = TableRow<'webhook_allowed_domains'>;

const CHAVE = ['webhook-allowed-domains'] as const;

// Espelha o CHECK webhook_allowed_domains_pattern_formato
// (supabase/migrations/20261117050000_webhook_ssrf_e_rate_limit.sql:49-51):
// host exato ("api.acme.com") ou sufixo de um nível ("*.acme.com").
const HOST_EXATO = /^[a-z0-9.-]+$/;
const SUFIXO_UM_NIVEL = /^\*\.[a-z0-9.-]+$/;

export function normalizarPadrao(bruto: string): string {
  return bruto.trim().toLowerCase().replace(/\.$/, '');
}

/** Devolve a mensagem do erro de formato, ou null quando o padrão serve. */
export function validarPadrao(bruto: string): string | null {
  const padrao = normalizarPadrao(bruto);
  if (!padrao) return 'Informe o domínio.';
  if (/[\s/:@]/.test(padrao)) {
    return 'Informe só o domínio, sem https://, porta ou caminho.';
  }
  if (!HOST_EXATO.test(padrao) && !SUFIXO_UM_NIVEL.test(padrao)) {
    return 'Use um domínio como api.cliente.com ou *.cliente.com.';
  }
  return null;
}

export function mensagemDeErro(error: unknown): string {
  const bruto = error as { code?: unknown; message?: unknown } | null;
  const codigo = typeof bruto?.code === 'string' ? bruto.code : '';
  const texto = typeof bruto?.message === 'string' ? bruto.message : '';

  if (codigo === '23505' || /duplicate key|already exists/i.test(texto)) {
    return 'Esse domínio já está liberado.';
  }
  if (codigo === '23514' || /pattern_formato|violates check/i.test(texto)) {
    return 'Formato recusado pelo banco: use api.cliente.com ou *.cliente.com.';
  }
  if (codigo === '42501' || /permission denied|row-level security/i.test(texto)) {
    return 'Só administradores podem alterar os domínios liberados.';
  }
  return 'Não foi possível concluir a operação nos domínios liberados.';
}

export function useWebhookAllowedDomains() {
  return useQuery<DominioLiberado[]>({
    queryKey: CHAVE,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('webhook_allowed_domains')
        .select('*')
        .order('pattern', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCreateWebhookAllowedDomain() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (entrada: { pattern: string; description?: string }) => {
      const padrao = normalizarPadrao(entrada.pattern);
      const problema = validarPadrao(padrao);
      if (problema) throw new Error(problema);

      const { data: usuario } = await supabase.auth.getUser();
      const descricao = entrada.description?.trim();
      const { error } = await supabase.from('webhook_allowed_domains').insert(
        insertPayload('webhook_allowed_domains', {
          pattern: padrao,
          description: descricao ? descricao : null,
          created_by: usuario.user?.id ?? null,
        })
      );
      if (error) throw error;
      return padrao;
    },
    onSuccess: padrao => {
      qc.invalidateQueries({ queryKey: CHAVE });
      toast.success(`${padrao} liberado para webhook de saída`);
    },
    onError: error => {
      toast.error(
        error instanceof Error && !('code' in error)
          ? error.message
          : mensagemDeErro(error)
      );
    },
  });
}

export function useDeleteWebhookAllowedDomain() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('webhook_allowed_domains')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CHAVE });
      toast.success('Domínio removido da lista');
    },
    onError: error => toast.error(mensagemDeErro(error)),
  });
}
