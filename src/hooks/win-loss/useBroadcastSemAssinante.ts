/**
 * Detector de falha silenciosa do broadcast de win/loss
 * (`winloss_webhook_dispatch_metrics`).
 *
 * `winloss-webhook-dispatcher` grava uma linha `broadcast_no_subscribers` toda vez que
 * um evento sai e **nenhuma assinatura ativa casa com ele** — o próprio código diz que
 * persiste a métrica "so admins can alert on it without scraping logs"
 * (`supabase/functions/winloss-webhook-dispatcher/index.ts:240-262`). Até esta entrega
 * nenhuma tela lia a tabela, então o evento sumia em silêncio.
 *
 * `reason` distingue os dois casos:
 *  - `no_active_subscriptions`: não existe assinatura ativa nenhuma;
 *  - `no_event_match`: existe assinatura ativa, mas nenhuma escuta esse evento.
 *
 * Leitura é restrita a admin pela policy "Admins can view dispatch metrics".
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { TableRow } from '@/lib/supabase/typed-payloads';

export type MotivoSemAssinante =
  'no_active_subscriptions' | 'no_event_match' | 'desconhecido';

export interface OcorrenciaSemAssinante {
  id: string;
  event: string;
  requestId: string | null;
  assinaturasAtivas: number;
  motivo: MotivoSemAssinante;
  em: string;
}

/** Quantas vezes cada evento ficou sem assinante, do pior para o melhor. */
export interface ResumoPorEvento {
  event: string;
  total: number;
  motivo: MotivoSemAssinante;
  ultimaEm: string;
}

export interface BroadcastSemAssinante {
  ocorrencias: OcorrenciaSemAssinante[];
  porEvento: ResumoPorEvento[];
  total: number;
}

export const SEM_ASSINANTE_KEY = ['winloss-dispatch-metrics', 'sem-assinante'] as const;

function lerMotivo(
  metadata: TableRow<'winloss_webhook_dispatch_metrics'>['metadata']
): MotivoSemAssinante {
  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
    const reason = (metadata as Record<string, unknown>).reason;
    if (reason === 'no_active_subscriptions' || reason === 'no_event_match')
      return reason;
  }
  return 'desconhecido';
}

/**
 * Ocorrências dos últimos `dias` dias, mais o agregado por evento.
 * `dias = 0` traz tudo o que a tabela guarda.
 */
export function useBroadcastSemAssinante(dias = 30) {
  return useQuery({
    queryKey: [...SEM_ASSINANTE_KEY, dias],
    staleTime: 30_000,
    queryFn: async (): Promise<BroadcastSemAssinante> => {
      let consulta = supabase
        .from('winloss_webhook_dispatch_metrics')
        .select('id, event, request_id, active_subscriptions_count, metadata, created_at')
        .eq('metric', 'broadcast_no_subscribers')
        .order('created_at', { ascending: false })
        .limit(500);

      if (dias > 0) {
        const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
        consulta = consulta.gte('created_at', desde);
      }

      const { data, error } = await consulta;
      if (error) throw error;

      const ocorrencias: OcorrenciaSemAssinante[] = (data ?? []).map(linha => ({
        id: linha.id,
        event: linha.event,
        requestId: linha.request_id,
        assinaturasAtivas: linha.active_subscriptions_count,
        motivo: lerMotivo(linha.metadata),
        em: linha.created_at,
      }));

      const mapa = new Map<string, ResumoPorEvento>();
      for (const o of ocorrencias) {
        const atual = mapa.get(o.event);
        if (atual) {
          atual.total += 1;
          // A lista vem do mais recente para o mais antigo, então a primeira ocorrência
          // de cada evento já é a última no tempo.
        } else {
          mapa.set(o.event, {
            event: o.event,
            total: 1,
            motivo: o.motivo,
            ultimaEm: o.em,
          });
        }
      }

      const porEvento = [...mapa.values()].sort((a, b) => b.total - a.total);
      return { ocorrencias, porEvento, total: ocorrencias.length };
    },
  });
}
