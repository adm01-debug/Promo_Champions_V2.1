import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const KEY = ['embedded-report-tokens'] as const;

export interface LinkInternoDeRelatorio {
  id: string;
  report_id: string;
  public_token: string;
  expires_at: string | null;
  allowed_domains: string[] | null;
  view_count: number;
  last_viewed_at: string | null;
  is_active: boolean;
  created_at: string;
}

const erroDe = (e: unknown, padrao: string) => (e instanceof Error ? e.message : padrao);

export function useLinksInternosDeRelatorio() {
  return useQuery({
    queryKey: KEY,
    staleTime: 30_000,
    queryFn: async (): Promise<LinkInternoDeRelatorio[]> => {
      const { data, error } = await supabase
        .from('embedded_report_tokens')
        .select(
          'id, report_id, public_token, expires_at, allowed_domains, view_count, last_viewed_at, is_active, created_at'
        )
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as LinkInternoDeRelatorio[];
    },
  });
}

export function useCriarLinkInterno() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      report_id: string;
      expires_at: string | null;
      allowed_domains: string[];
    }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Não autenticado');
      const { data, error } = await supabase
        .from('embedded_report_tokens')
        .insert({ ...input, created_by: auth.user.id })
        .select('public_token')
        .single();
      if (error) throw error;
      return data.public_token as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success('Link criado');
    },
    onError: e => toast.error(erroDe(e, 'Erro ao criar o link')),
  });
}

export function useRevogarLinkInterno() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('embedded_report_tokens')
        .update({ is_active: false })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success('Link revogado');
    },
    onError: e => toast.error(erroDe(e, 'Erro ao revogar o link')),
  });
}

export interface RelatorioDoLink {
  report_id: string | null;
  report_name: string | null;
  report_entity: string | null;
  report_config: unknown;
  is_valid: boolean;
  reason: string | null;
}

/**
 * Contexto de embutimento da página, que o servidor não tem como ver: o
 * Origin/Referer que chega à RPC é o do próprio app, nunca o do site que embute
 * o relatório em iframe. Só o código desta página enxerga o ancestral — e quem
 * embute não alcança esse código (same-origin policy), por isso a medida vale.
 * A decisão de liberar ou não fica no banco (get_embedded_report_by_token).
 */
export function contextoDeEmbed(): { origem: string | null; emIframe: boolean } {
  if (typeof window === 'undefined') return { origem: null, emIframe: false };
  const emIframe = window.self !== window.top;
  if (!emIframe) return { origem: null, emIframe: false };
  // ancestorOrigins não existe no Firefox; lá o referrer da página embutida é a
  // URL de quem embute.
  const ancestrais = window.location.ancestorOrigins;
  const origem =
    (ancestrais && ancestrais.length > 0 ? ancestrais[0] : null) ||
    document.referrer ||
    null;
  return { origem, emIframe };
}

/**
 * Resolve o token via get_embedded_report_by_token (só authenticated/service_role
 * têm EXECUTE; anon não). A função conta a visualização, então não refaz sozinha.
 * Manda o contexto de embutimento para o banco aplicar allowed_domains.
 */
export function useRelatorioPorToken(token: string | undefined) {
  return useQuery({
    queryKey: ['embedded-report-by-token', token],
    enabled: !!token,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<RelatorioDoLink> => {
      const ctx = contextoDeEmbed();
      const { data, error } = await supabase.rpc('get_embedded_report_by_token', {
        _token: token!,
        _origem: ctx.origem ?? undefined,
        _em_iframe: ctx.emIframe,
      });
      if (error) throw error;
      const linha = (data ?? [])[0] as RelatorioDoLink | undefined;
      if (!linha) throw new Error('Link inválido');
      return linha;
    },
  });
}
