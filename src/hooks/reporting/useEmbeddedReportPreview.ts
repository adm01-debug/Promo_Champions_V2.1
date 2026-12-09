import { useQuery } from '@tanstack/react-query';
import type { EmbeddedReportPayload } from '@/components/reporting/embedHelpers';
import { SUPABASE_URL } from '@/integrations/supabase/env';

const FN_URL = `${SUPABASE_URL}/functions/v1/report-embed-public`;

export function useEmbeddedReportPreview(token: string | undefined) {
  return useQuery({
    queryKey: ['embedded-report', token],
    queryFn: async (): Promise<EmbeddedReportPayload> => {
      if (!token) throw new Error('Token ausente');
      // Etapa 032: o token vai so no cabecalho. A query string era compat de
      // uma migracao que terminou (as functions estao deployadas) e vazava o
      // token em logs, historico e Referer. A edge ainda aceita `?token=` por
      // um deploy, para nao quebrar link antigo; some na PR seguinte.
      const res = await fetch(FN_URL, {
        headers: { 'X-Embed-Token': token },
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error ?? 'Falha ao carregar relatório');
      }
      return json as EmbeddedReportPayload;
    },
    enabled: !!token,
    retry: 1,
    staleTime: 60_000,
  });
}
