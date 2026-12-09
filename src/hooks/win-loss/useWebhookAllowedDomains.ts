import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * Allowlist de hosts para webhook de saída.
 *
 * `20261117050000_webhook_ssrf_e_rate_limit.sql:32-36` é fail-CLOSED de propósito:
 * allowlist vazia bloqueia TODO envio. A tabela nasceu sem nenhuma tela, então o
 * subsistema ficava desligado e só ligava por SQL manual (achado A-119 / etapa 095).
 *
 * Formato exigido pelo CHECK `webhook_allowed_domains_pattern_formato` no banco:
 * minúsculas, sem espaço, `dominio.com` ou `*.dominio.com`.
 */
export interface WebhookAllowedDomain {
  id: string;
  pattern: string;
  description: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const WEBHOOK_DOMAIN_PATTERN_REGEX = /^(\*\.)?[a-z0-9.-]+$/;

/**
 * Normaliza o que o operador digitou para o formato aceito pelo banco.
 * Aceita `https://api.acme.com/hook` e devolve `api.acme.com`; quem quiser o
 * domínio e os subdomínios digita `*.acme.com` ou marca a opção na tela.
 */
export function normalizarPadraoDeDominio(bruto: string): string {
  return bruto
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');
}

/** Valida antes de chamar o banco: mensagem clara em vez de erro de constraint. */
export function validarPadraoDeDominio(bruto: string): string | null {
  const padrao = normalizarPadraoDeDominio(bruto);
  if (!padrao) return 'Informe o domínio (ex.: api.acme.com).';
  if (!WEBHOOK_DOMAIN_PATTERN_REGEX.test(padrao)) {
    return 'Use apenas letras, números, ponto e hífen. Curinga só no começo: *.acme.com';
  }
  if (!padrao.replace(/^\*\./, '').includes('.')) {
    return 'Informe o domínio completo, com ponto (ex.: acme.com).';
  }
  return null;
}

export function useWebhookAllowedDomains() {
  return useQuery<WebhookAllowedDomain[]>({
    queryKey: ['webhook-allowed-domains'],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('webhook_allowed_domains')
        .select('id, pattern, description, created_by, created_at, updated_at')
        .order('pattern', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []) as WebhookAllowedDomain[];
    },
  });
}

export function useAddWebhookAllowedDomain() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { pattern: string; description?: string }) => {
      const invalido = validarPadraoDeDominio(input.pattern);
      if (invalido) throw new Error(invalido);

      const { data: sessao } = await supabase.auth.getUser();
      const { error } = await supabase.from('webhook_allowed_domains').insert({
        pattern: normalizarPadraoDeDominio(input.pattern),
        description: input.description?.trim() || null,
        created_by: sessao?.user?.id ?? null,
      });
      if (error) {
        throw new Error(
          /duplicate key|ux_webhook_allowed_domains_pattern/i.test(error.message)
            ? 'Este domínio já está na lista.'
            : error.message
        );
      }
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['webhook-allowed-domains'] }),
  });
}

export function useRemoveWebhookAllowedDomain() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('webhook_allowed_domains')
        .delete()
        .eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['webhook-allowed-domains'] }),
  });
}
