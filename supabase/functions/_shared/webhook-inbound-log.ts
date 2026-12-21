// Produtor de `public.webhook_inbound_log` — a ponta que faltava.
//
// O painel /admin/saude-operacional (aba "Webhooks" → bloco "Entrada") lê essa
// tabela desde a PR #1165 (commit abc98dc9b, 09/12/2026): hook
// `useWebhooksEntrada` (src/hooks/admin/useSaudeOperacional.ts), componente
// `WebhooksTab.tsx` e as regras de `src/lib/ops/saudeOperacional.ts` estão
// prontos — mas NENHUMA edge function gravava na tabela. A tela ficava
// permanentemente vazia. Este módulo é o escritor.
//
// POR QUE UM ENVOLTÓRIO, E NÃO UM `insert` DENTRO DE CADA FUNÇÃO
// As cinco funções de entrada têm dezenas de pontos de saída cada uma (HMAC
// inválido, payload grande demais, evento desconhecido, duplicata, erro ao
// aplicar...). Espalhar `insert` por todos eles seria churn e deixaria buracos.
// Aqui o handler já pronto é envolvido e a linha é derivada do par
// requisição/resposta — o que já é padronizado no repo:
//   • `_shared/http-envelope.ts` fixa o corpo (`{ok,data,...}` / `{ok:false,error}`);
//   • `_shared/request-id.ts` garante o header `X-Request-Id` em 100% das respostas.
//
// REGRA DE OURO: registrar é observabilidade, nunca caminho crítico. Qualquer
// falha de log é engolida (console.error) e a resposta original segue intacta.
// O insert é aguardado ANTES de devolver a resposta de propósito: o isolate
// pode ser encerrado logo após o retorno e um `insert` solto se perderia.
//
// Vocabulário de `outcome` fixado pelo CHECK em
// `supabase/migrations/20260707114709_…sql:23-24`:
//   accepted | duplicate | rejected | error | ignored

import { type SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import { getServiceClient } from "./auth-client.ts";

export const DESFECHOS_ENTRADA = [
  "accepted",
  "duplicate",
  "rejected",
  "error",
  "ignored",
] as const;

export type DesfechoEntrada = (typeof DESFECHOS_ENTRADA)[number];

/** Uma linha de `public.webhook_inbound_log`, nas colunas que o painel lê. */
export interface LinhaEntradaWebhook {
  source: string;
  event: string | null;
  correlation_key: string | null;
  outcome: DesfechoEntrada;
  http_status: number;
  request_id: string | null;
  error_message: string | null;
  payload_size: number | null;
}

/** Só a parte do client que este módulo usa — facilita o teste sem rede. */
export type ClienteDeRegistro = Pick<SupabaseClient, "from">;

/** Corpos maiores que isto não são lidos para log (o maior webhook aceita 64 KiB). */
const LIMITE_LEITURA_CORPO = 1024 * 1024;
const LIMITE_TEXTO = 200;
const LIMITE_MENSAGEM_ERRO = 500;

function objeto(valor: unknown): Record<string, unknown> | null {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? valor as Record<string, unknown>
    : null;
}

function recortar(texto: string, limite: number): string {
  const limpo = texto.trim();
  return limpo.length > limite ? limpo.slice(0, limite) : limpo;
}

function textoCurto(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const limpo = recortar(valor, LIMITE_TEXTO);
  return limpo.length > 0 ? limpo : null;
}

/**
 * Marca de situação declarada pela própria função no corpo da resposta.
 * Cobre as duas formas em uso: `{status:"duplicate_ignored"}` (envelope novo,
 * em `data`) e `{ok:true, ignored:true}` (multichannel-status-webhook).
 */
function marcaDeSituacao(corpo: unknown): string | null {
  const raiz = objeto(corpo);
  if (!raiz) return null;
  const dados = objeto(raiz.data);
  if (raiz.ignored === true || dados?.ignored === true) return "ignored";
  for (const fonte of [raiz, dados]) {
    if (fonte && typeof fonte.status === "string") return fonte.status;
  }
  return null;
}

function corpoRecusado(corpo: unknown): boolean {
  const raiz = objeto(corpo);
  if (!raiz) return false;
  return raiz.ok === false || typeof raiz.error === "string" ||
    objeto(raiz.error) !== null;
}

/**
 * Desfecho a partir do que a função respondeu de fato. O status HTTP manda; a
 * marca de situação só desempata dentro do 2xx, onde "aceito", "duplicata
 * ignorada" e "ignorado de propósito" compartilham o mesmo código.
 */
export function classificarDesfecho(
  httpStatus: number,
  corpo: unknown,
): DesfechoEntrada {
  if (httpStatus >= 500) return "error";
  if (httpStatus >= 400) return "rejected";
  if (httpStatus >= 300) return "ignored";
  const marca = marcaDeSituacao(corpo);
  if (marca && /duplicat/i.test(marca)) return "duplicate";
  if (marca && /ignor/i.test(marca)) return "ignored";
  if (corpoRecusado(corpo)) return "rejected";
  return "accepted";
}

/** Mensagem de erro legível, nas três formas que o repo produz. */
export function mensagemDeErro(corpo: unknown): string | null {
  const raiz = objeto(corpo);
  if (!raiz) return null;
  if (typeof raiz.error === "string") {
    return recortar(raiz.error, LIMITE_MENSAGEM_ERRO) || null;
  }
  const erro = objeto(raiz.error);
  if (erro) {
    const partes = [erro.code, erro.message].filter((p): p is string =>
      typeof p === "string" && p.length > 0
    );
    if (partes.length > 0) {
      return recortar(partes.join(": "), LIMITE_MENSAGEM_ERRO) || null;
    }
  }
  if (typeof raiz.message === "string") {
    return recortar(raiz.message, LIMITE_MENSAGEM_ERRO) || null;
  }
  return null;
}

/**
 * Evento e chave de correlação, dos headers padrão do repo
 * (`x-webhook-event` / `x-correlation-key`) ou do corpo.
 *
 * LIMITE CONHECIDO: `receive-quote-webhook` e `multichannel-status-webhook`
 * MONTAM a chave de dedupe internamente (`gift_store:<action>:<id>:<ts>`,
 * `multichannel-status:<provedor>:<id>:<status>`). Aqui elas saem como null —
 * reconstruir a chave duplicaria a regra e sairia de sincronia na primeira
 * mudança. A chave inteira continua em `webhook_inbound_dedupe`; o painel de
 * saúde precisa de origem, desfecho e status, que ficam corretos.
 */
export function extrairContextoEntrada(
  headers: Headers,
  corpo: unknown,
): { event: string | null; correlationKey: string | null } {
  const raiz = objeto(corpo) ?? {};
  return {
    event: textoCurto(headers.get("x-webhook-event")) ??
      textoCurto(raiz.event) ?? textoCurto(raiz.action) ??
      textoCurto(raiz.type),
    correlationKey: textoCurto(headers.get("x-correlation-key")) ??
      textoCurto(raiz.correlation_key),
  };
}

function tamanhoDeclarado(headers: Headers): number | null {
  const bruto = headers.get("content-length");
  if (bruto === null) return null;
  const n = Number(bruto);
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : null;
}

function comoJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

/**
 * Lê uma CÓPIA do corpo da requisição. `req.clone()` preserva o corpo original
 * para o handler — sem isso a função receberia um stream já consumido.
 */
async function lerCorpoDaRequisicao(
  req: Request,
): Promise<{ corpo: unknown; payloadSize: number | null }> {
  const declarado = tamanhoDeclarado(req.headers);
  if (!req.body || (declarado !== null && declarado > LIMITE_LEITURA_CORPO)) {
    return { corpo: null, payloadSize: declarado };
  }
  try {
    const bytes = await req.clone().arrayBuffer();
    return {
      corpo: comoJson(new TextDecoder().decode(bytes)),
      payloadSize: bytes.byteLength,
    };
  } catch {
    return { corpo: null, payloadSize: declarado };
  }
}

async function lerCorpoDaResposta(res: Response): Promise<unknown> {
  if (!(res.headers.get("content-type") ?? "").includes("json")) return null;
  try {
    return comoJson(await res.clone().text());
  } catch {
    return null;
  }
}

/** Insere a linha. Nunca lança: devolve `false` quando não conseguiu gravar. */
export async function registrarEntradaWebhook(
  supabase: ClienteDeRegistro | null,
  linha: LinhaEntradaWebhook,
): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from("webhook_inbound_log").insert(linha);
    if (error) {
      console.error("webhook_inbound_log_insert_failed", {
        source: linha.source,
        outcome: linha.outcome,
        error: error.message,
      });
      return false;
    }
    return true;
  } catch (err) {
    console.error("webhook_inbound_log_insert_threw", {
      source: linha.source,
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

let clienteCache: ClienteDeRegistro | null | undefined;

/**
 * Client de service_role, uma vez por isolate. Passa por `getServiceClient`
 * (SEC-08): é o único ponto auditável de bypass de RLS, e a policy
 * `webhook_inbound_log_service_all` só autoriza escrita a service_role.
 */
function clientePadrao(): ClienteDeRegistro | null {
  if (clienteCache !== undefined) return clienteCache;
  try {
    clienteCache = getServiceClient(
      "gravar auditoria de entrada de webhook em webhook_inbound_log",
    );
  } catch (err) {
    console.error("webhook_inbound_log_sem_client", {
      error: err instanceof Error ? err.message : String(err),
    });
    clienteCache = null;
  }
  return clienteCache;
}

export interface OpcoesRegistroEntrada {
  /** Rótulo da integração gravado em `source` (o painel agrupa por ele). */
  source: string | ((req: Request) => string);
  /** Injeção usada só em teste; em produção sai de `getServiceClient`. */
  cliente?: ClienteDeRegistro | null;
}

/**
 * Envolve o handler de um webhook de entrada e registra cada requisição em
 * `public.webhook_inbound_log`. Preflight (OPTIONS) não vira linha: não é
 * evento de negócio.
 *
 * Uso (fora do `withRequestId`, para enxergar a resposta final e o header
 * `X-Request-Id` que ele injeta):
 *
 *   Deno.serve(comRegistroDeEntradaWebhook(
 *     { source: "gift_store" },
 *     withRequestId("minha-function", async (req, ctx) => { … }),
 *   ));
 */
export function comRegistroDeEntradaWebhook(
  opcoes: OpcoesRegistroEntrada,
  handler: (req: Request) => Promise<Response>,
): (req: Request) => Promise<Response> {
  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return await handler(req);

    // Antes do handler: depois ele já terá consumido o corpo.
    const { corpo, payloadSize } = await lerCorpoDaRequisicao(req);
    const res = await handler(req);

    try {
      const corpoResposta = await lerCorpoDaResposta(res);
      const { event, correlationKey } = extrairContextoEntrada(
        req.headers,
        corpo,
      );
      await registrarEntradaWebhook(
        opcoes.cliente !== undefined ? opcoes.cliente : clientePadrao(),
        {
          source: typeof opcoes.source === "function"
            ? opcoes.source(req)
            : opcoes.source,
          event,
          correlation_key: correlationKey,
          outcome: classificarDesfecho(res.status, corpoResposta),
          http_status: res.status,
          request_id: res.headers.get("X-Request-Id"),
          error_message: res.status >= 400
            ? mensagemDeErro(corpoResposta)
            : null,
          payload_size: payloadSize,
        },
      );
    } catch (err) {
      // Nunca derrubar o webhook por causa do log.
      console.error("webhook_inbound_log_wrapper_falhou", {
        error: err instanceof Error ? err.message : String(err),
      });
    }

    return res;
  };
}
