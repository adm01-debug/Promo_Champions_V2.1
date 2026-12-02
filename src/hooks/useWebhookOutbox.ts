/**
 * Fila de eventos de saída (`webhook_outbox`), para a tela de Webhooks.
 *
 * POR QUE ISSO EXISTE
 *
 * Antes da migration 20261202130000 os nove eventos de negócio oferecidos na
 * tela não tinham produtor: só o "test.ping" do botão de teste chegava a ser
 * entregue. Agora os eventos nascem em triggers e são entregues por
 * `webhook-outbox-drain`. Esta é a visão da fila: o que está esperando, o que
 * já saiu e, principalmente, o que morreu depois de 5 tentativas — sem isso o
 * dono não tem como saber que o destino dele está recusando os eventos.
 *
 * `webhook_outbox` só tem policy de SELECT para admin/gestor
 * (`webhook_outbox_admin_read`); para os outros a RLS devolve zero linhas, não
 * erro, então a tela mostra a lista vazia.
 *
 * `as never` nas chamadas porque a tabela é nova e `types.ts` só a conhece
 * depois do types-sync rodar no merge.
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type StatusDoOutbox = 'pending' | 'processing' | 'delivered' | 'dead';

export interface EventoDaFila {
  id: string;
  event: string;
  source_table: string;
  source_id: string;
  status: StatusDoOutbox;
  attempts: number;
  last_error: string | null;
  next_attempt_at: string;
  delivered_at: string | null;
  created_at: string;
}

export interface ResumoDaFila {
  pending: number;
  processing: number;
  delivered: number;
  dead: number;
}

const COLUNAS =
  'id, event, source_table, source_id, status, attempts, last_error, next_attempt_at, delivered_at, created_at';

/** Últimos eventos da fila, do mais recente para o mais antigo. */
export function useWebhookOutbox(limite = 50) {
  return useQuery<EventoDaFila[]>({
    queryKey: ['webhook-outbox', limite],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('webhook_outbox' as never)
        .select(COLUNAS)
        .order('created_at', { ascending: false })
        .limit(limite)
        .returns<EventoDaFila[]>();
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30_000,
  });
}

/**
 * Contagem por status, para o resumo do topo.
 *
 * Soma a partir das linhas lidas em vez de quatro consultas `head: true`: a
 * fila é curta por desenho (o drain roda a cada 5 minutos) e uma consulta
 * custa menos que quatro.
 */
export function resumirFila(eventos: EventoDaFila[]): ResumoDaFila {
  const resumo: ResumoDaFila = { pending: 0, processing: 0, delivered: 0, dead: 0 };
  for (const e of eventos) {
    if (e.status in resumo) resumo[e.status] += 1;
  }
  return resumo;
}

/** Texto do próximo passo da linha, para a coluna de situação. */
export function proximoPasso(e: EventoDaFila, agora = Date.now()): string {
  if (e.status === 'delivered') return 'Entregue';
  if (e.status === 'dead') return `Desistiu após ${e.attempts} tentativa(s)`;
  if (e.status === 'processing') return 'Entregando agora';
  const faltam = new Date(e.next_attempt_at).getTime() - agora;
  if (!Number.isFinite(faltam) || faltam <= 0) return 'Na próxima rodada';
  const minutos = Math.ceil(faltam / 60_000);
  return `Nova tentativa em ~${minutos} min`;
}
