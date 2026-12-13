// Etapa 184: calculo de recuo da fila de reenvio, separado do handler para
// poder ser testado sem subir o Deno.serve.

export const MAX_ATTEMPTS = 5;
const BASE_BACKOFF_MS = 60_000;
const MAX_BACKOFF_MS = 30 * 60_000;

export function backoffMs(attempts: number): number {
  const base = BASE_BACKOFF_MS * Math.pow(2, Math.min(attempts, 6));
  const jitter = Math.floor(Math.random() * 15_000);
  return Math.min(base + jitter, MAX_BACKOFF_MS);
}

/** Retry-After pode vir em segundos (`120`) ou como data HTTP (`Wed, 03 Dec 2026 10:00:00 GMT`). */
export function retryAfterMs(header: string | null): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1000, MAX_BACKOFF_MS);
  const when = Date.parse(header);
  if (Number.isFinite(when)) return Math.max(0, Math.min(when - Date.now(), MAX_BACKOFF_MS));
  return null;
}