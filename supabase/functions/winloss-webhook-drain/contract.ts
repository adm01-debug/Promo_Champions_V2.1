/**
 * Contrato entre `winloss_webhook_outbox` e `winloss-webhook-dispatcher`.
 *
 * Fica separado do index.ts para poder ser testado sem subir servidor nem
 * banco — o mesmo desenho de supply-dispatch/contract.ts.
 */

export interface WinlossOutboxRow {
  id: string;
  event: string;
  payload: Record<string, unknown> | null;
  attempts: number;
}

/**
 * Corpo aceito por DispatcherPayloadSchema: `event` obrigatorio no topo, o
 * resto repassado (`passthrough`) ao assinante.
 *
 * O payload gravado pelo trigger ja traz `event`; reafirmar aqui garante que
 * uma linha antiga, gravada antes dessa coluna existir, ainda seja despachada
 * com o evento certo da propria linha.
 */
export function buildDispatcherBody(row: WinlossOutboxRow): Record<string, unknown> {
  return { ...(row.payload ?? {}), event: row.event };
}

/** 2xx do dispatcher = evento aceito para fan-out. */
export function isDispatched(status: number): boolean {
  return status >= 200 && status < 300;
}
