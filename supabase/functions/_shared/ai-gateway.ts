// Ponto único de configuração dos endpoints de IA (OpenAI-compatíveis).
//
// Chat e embeddings apontam para o OpenRouter (endpoints OpenAI). Para mudar,
// defina o env OPENROUTER_BASE_URL (ex.: "https://openrouter.ai/api/v1").
// Ambos usam o env OPENROUTER_API_KEY (sk-or-...).
import { withRetry, RetryError } from "./retry.ts";
import { withEdgeCircuitBreaker } from "./circuit-breaker.ts";

const CHAT_BASE =
  Deno.env.get('OPENROUTER_BASE_URL')?.replace(/\/+$/, '') ??
  'https://openrouter.ai/api/v1';

// O endpoint /embeddings do OpenRouter é válido e aceita "dimensions".
// EMBED_DIMENSIONS precisa casar com public.semantic_index.embedding vector(768):
// mudar a dimensão exige reindexação completa.
const EMBED_BASE =
  Deno.env.get('OPENROUTER_EMBEDDINGS_BASE_URL')?.replace(/\/+$/, '') ?? CHAT_BASE;

export const AI_EMBEDDING_MODEL =
  Deno.env.get('AI_EMBEDDING_MODEL') ?? 'openai/text-embedding-3-small';

export const AI_EMBEDDING_DIMENSIONS = 768;

export const LOVABLE_AI_CHAT_COMPLETIONS_URL = `${CHAT_BASE}/chat/completions`;
export const LOVABLE_AI_EMBEDDINGS_URL = `${EMBED_BASE}/embeddings`;

/**
 * Wrapper único para chamadas de IA (REL-02 + REL-03).
 *
 * Antes dele cada function chamava `fetch` direto no gateway de IA: uma
 * instabilidade do provedor derrubava a function inteira e uma sequência de
 * falhas virava tempestade de retries. Aqui o retry exponencial (`withRetry`)
 * envolve a chamada e o circuit breaker por modelo (`withEdgeCircuitBreaker`)
 * para de bater no provedor enquanto ele está fora, devolvendo o erro na hora.
 *
 * Devolve a `Response` crua (inclusive 4xx não retriáveis) para que a function
 * decida o que fazer. 5xx, 429 e erro de rede são traduzidos em `AiGatewayError`
 * pelo breaker depois de esgotar as tentativas.
 */
export class AiGatewayError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly body: string | null = null,
  ) {
    super(message);
    this.name = "AiGatewayError";
  }
}

export interface CallAiOptions {
  /** Nome lógico para telemetria/breaker, ex.: "analyze-call". */
  functionName: string;
  /** Corpo já serializado do request (serialize antes para que o retry reenvie). */
  body: string;
  apiKey?: string;
  /** Timeout total do breaker. Default 30s (streaming precisa de folga). */
  timeoutMs?: number;
  maxAttempts?: number;
  signal?: AbortSignal;
  url?: string;
  operation?: string;
}

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

export async function callAi(options: CallAiOptions): Promise<Response> {
  const apiKey = options.apiKey ?? Deno.env.get("OPENROUTER_API_KEY");
  if (!apiKey) {
    throw new AiGatewayError("OPENROUTER_API_KEY is not configured", null);
  }
  const url = options.url ?? LOVABLE_AI_CHAT_COMPLETIONS_URL;
  const operation = options.operation ?? "chat.completions";

  try {
    return await withEdgeCircuitBreaker(
      `ai:${operation}`,
      () =>
        withRetry(
          async (_attempt, signal) => {
            const res = await fetch(url, {
              method: "POST",
              headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
              },
              body: options.body,
              signal,
            });
            if (RETRYABLE_STATUS.has(res.status)) {
              const text = await res.text().catch(() => "");
              throw new AiGatewayError(
                `AI gateway respondeu ${res.status}`,
                res.status,
                text.slice(0, 500),
              );
            }
            return res;
          },
          {
            maxAttempts: options.maxAttempts ?? 3,
            isRetryable: (err) =>
              err instanceof AiGatewayError
                ? err.status === null || RETRYABLE_STATUS.has(err.status)
                : true,
            signal: options.signal,
            telemetry: { functionName: options.functionName, operation },
          },
        ),
      {
        timeoutMs: options.timeoutMs ?? 30_000,
        failureThreshold: 5,
        resetTimeout: 30_000,
      },
    );
  } catch (err) {
    // `withRetry` embrulha a ultima falha em RetryError; o chamador precisa do
    // status do gateway (429, 402, 5xx) para decidir o que devolver ao cliente.
    if (err instanceof RetryError && err.lastError instanceof AiGatewayError) {
      throw err.lastError;
    }
    throw err;
  }
}
