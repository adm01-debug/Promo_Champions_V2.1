/**
 * Adaptador da resposta da edge function `winloss-webhook-replay-batch`
 * (supabase/functions/winloss-webhook-replay-batch/index.ts) para o formato
 * `{ requestId, results[] }` que `useWebhookDeadLetters` já usa.
 *
 * A função processa os IDs em chunks sequenciais no servidor e devolve, por
 * chunk, `results` (por item) ou `error` quando o chunk inteiro nem foi
 * invocado. Para o chunk que falhou em bloco não há resultado por item: aqui
 * cada ID do chunk vira uma falha com o erro do chunk, para a contagem de
 * falhas na tela bater com `aggregate.failed`.
 */
export interface ReplayItemResult {
  id: string;
  succeeded: boolean;
  status: number;
  error: string | null;
}

export interface ReplayBatchResponse {
  requestId: string;
  chunk_size: number;
  aborted: boolean;
  abort_reason: string | null;
  batches: Array<{
    index: number;
    size: number;
    invoked: boolean;
    error: string | null;
    results: ReplayItemResult[];
  }>;
}

/** Mesmo dedupe + fatiamento que a função faz no servidor (ordem preservada). */
export function idsDoChunk(ids: string[], chunkSize: number, index: number): string[] {
  const unicos = Array.from(new Set(ids));
  return unicos.slice(index * chunkSize, (index + 1) * chunkSize);
}

export function achatarRespostaBatch(
  resp: ReplayBatchResponse,
  idsEnviados: string[]
): { requestId: string; results: ReplayItemResult[] } {
  const results: ReplayItemResult[] = [];
  for (const lote of resp.batches) {
    if (lote.results.length > 0) {
      results.push(...lote.results);
      continue;
    }
    const motivo = lote.error ?? 'lote não processado';
    for (const id of idsDoChunk(idsEnviados, resp.chunk_size, lote.index)) {
      results.push({ id, succeeded: false, status: 0, error: motivo });
    }
  }
  return { requestId: resp.requestId, results };
}
