// OBS-04 — Envelope HTTP padronizado para edge functions.
//
// Todas as respostas de edge functions DEVEM usar `jsonResponse` (sucesso) ou
// `errorEnvelope` (falha) para garantir:
//   - Header `X-Request-Id` presente em 100% das respostas.
//   - Corpo JSON com `request_id` correlacionável a logs estruturados.
//   - Envelope de erro padronizado `{ ok:false, error:{ code, message, details? }, request_id }`.
//
// Combina com `withRequestId` de `./request-id.ts`: o middleware injeta o id no
// header; estes helpers duplicam no body para consumidores que só olham o JSON.

import { corsHeaders } from "./cors.ts";

const REQ_ID_HEADER = "X-Request-Id";

export interface EnvelopeOptions {
  status?: number;
  requestId: string;
  extraHeaders?: HeadersInit;
}

export function jsonResponse<T>(data: T, opts: EnvelopeOptions): Response {
  const body = JSON.stringify({ ok: true, data, request_id: opts.requestId });
  return new Response(body, {
    status: opts.status ?? 200,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      [REQ_ID_HEADER]: opts.requestId,
      ...(opts.extraHeaders as Record<string, string> | undefined),
    },
  });
}

export type ErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR"
  | "INTERNAL_ERROR";

const DEFAULT_STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION_ERROR: 422,
  RATE_LIMITED: 429,
  UPSTREAM_ERROR: 502,
  INTERNAL_ERROR: 500,
};

export function errorEnvelope(
  code: ErrorCode,
  message: string,
  opts: EnvelopeOptions & { details?: unknown },
): Response {
  const body = JSON.stringify({
    ok: false,
    error: { code, message, ...(opts.details !== undefined ? { details: opts.details } : {}) },
    request_id: opts.requestId,
  });
  return new Response(body, {
    status: opts.status ?? DEFAULT_STATUS[code],
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      [REQ_ID_HEADER]: opts.requestId,
    },
  });
}

// -----------------------------------------------------------------------------
// CT-01 — Formato único de falha de validação (422)
// -----------------------------------------------------------------------------
//
// Antes desta função cada webhook de entrada recusava payload inválido de um
// jeito: `{ error, contract_version }` com 400 em `lead-scoring`, o envelope
// `{ ok:false, error:{ code:"BAD_REQUEST" } }` com status 422 em
// `receive-credit-decision`, e `{ error, code, details, timestamp }` plano no
// `createValidationErrorResponse`. Quem integra não tinha uma forma única para
// ler o motivo nem para saber QUAL campo reprovou.
//
// Forma única, sempre 422:
//   {
//     ok: false,
//     error: { code: "VALIDATION_ERROR", message, fields: [{ field, message, code }] },
//     contract_version?: "1.3.0",
//     details: [{ field, message }],   // espelho da forma antiga (transição)
//     request_id, timestamp
//   }
// Headers: X-Request-Id e, quando houver versão, X-Contract-Version.

/** Um campo reprovado. `code` é o código do issue (zod) ou "invalid". */
export interface ValidationFieldError {
  field: string;
  message: string;
  code?: string;
}

export interface ValidationEnvelopeOptions extends EnvelopeOptions {
  /** Versão do contrato que avaliou o payload (ex.: "1.3.0"). */
  contractVersion?: string;
  /** Mensagem humana; o padrão descreve a falha de forma genérica. */
  message?: string;
}

export function validationErrorEnvelope(
  fields: ValidationFieldError[],
  opts: ValidationEnvelopeOptions,
): Response {
  const message = opts.message ??
    (opts.contractVersion
      ? `Payload não atende ao contrato v${opts.contractVersion}`
      : "Payload não atende ao contrato");
  const body = JSON.stringify({
    ok: false,
    error: {
      code: "VALIDATION_ERROR",
      message,
      fields,
    },
    ...(opts.contractVersion !== undefined ? { contract_version: opts.contractVersion } : {}),
    // Espelho da forma anterior (`createValidationErrorResponse`): quem já lia
    // `details` continua lendo. Novos consumidores devem usar `error.fields`.
    details: fields.map((f) => ({ field: f.field, message: f.message })),
    request_id: opts.requestId,
    timestamp: new Date().toISOString(),
  });
  return new Response(body, {
    status: opts.status ?? DEFAULT_STATUS.VALIDATION_ERROR,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      [REQ_ID_HEADER]: opts.requestId,
      ...(opts.contractVersion !== undefined
        ? { "X-Contract-Version": opts.contractVersion }
        : {}),
      ...(opts.extraHeaders as Record<string, string> | undefined),
    },
  });
}
