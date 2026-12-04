/**
 * Contrato entre `webhook_outbox` e `dispatch-webhook`.
 *
 * Fica separado do index.ts para ser testado sem subir servidor nem banco — o
 * mesmo desenho de `winloss-webhook-drain/contract.ts` e
 * `supply-dispatch/contract.ts`.
 */

export interface WebhookOutboxRow {
  id: string;
  event: string;
  payload: Record<string, unknown> | null;
  attempts: number;
}

export interface DispatchBody {
  event_type: string;
  payload: Record<string, unknown>;
}

/**
 * Corpo aceito por `dispatch-webhook` (index.ts: exige `event_type` string
 * não vazia e `payload` objeto): `event_type` no topo e o payload do evento
 * dentro de `payload`.
 *
 * `event_type` sai de `row.event`, não do payload: a coluna é a fonte da
 * verdade do evento daquela linha, e uma linha gravada antes de o payload
 * passar a carregar `event` ainda é despachada com o evento certo.
 */
export function buildDispatchBody(row: WebhookOutboxRow): DispatchBody {
  return {
    event_type: row.event,
    payload: { ...(row.payload ?? {}), event: row.event },
  };
}

/** 2xx do dispatch-webhook = evento aceito para fan-out. */
export function isDispatched(status: number): boolean {
  return status >= 200 && status < 300;
}

/**
 * Mensagem de erro guardada em `webhook_outbox.last_error`.
 *
 * Trunca o corpo porque o destino pode responder uma página de erro inteira, e
 * a coluna guarda 1000 caracteres (a RPC `finish_webhook_outbox` corta no
 * `left(...)`, mas cortar aqui evita trafegar o HTML todo).
 */
export function mensagemDeErro(status: number, corpo: string): string {
  return `HTTP ${status}: ${corpo.slice(0, 300)}`;
}
