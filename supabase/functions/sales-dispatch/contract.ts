/**
 * Contrato de entrega Champions -> Finance.
 *
 * Mesmo desenho do supply-dispatch: envelope `{ event, correlation_key, payload }`,
 * assinatura `sha256=<hex>` e 2xx = entregue.
 */
export interface SalesOutboxRow {
  id: string;
  event: string;
  payload: Record<string, unknown>;
}

export interface SalesEnvelope {
  event: string;
  correlation_key: string;
  payload: Record<string, unknown>;
}

export function buildEnvelope(row: SalesOutboxRow): SalesEnvelope {
  return {
    event: row.event,
    correlation_key: row.id,
    payload: row.payload ?? {},
  };
}

export function signatureFor(secret: string, rawBody: string): Promise<string> {
  const key = new TextEncoder().encode(secret);
  const data = new TextEncoder().encode(rawBody);
  return crypto.subtle
    .importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
    .then((imported) => crypto.subtle.sign("HMAC", imported, data))
    .then((bytes) => {
      const hex = Array.from(new Uint8Array(bytes))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      return `sha256=${hex}`;
    });
}

export function isDelivered(status: number): boolean {
  return status >= 200 && status < 300;
}
