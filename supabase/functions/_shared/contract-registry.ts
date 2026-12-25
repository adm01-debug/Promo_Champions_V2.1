// CT-01 — Registro dos contratos de entrada das edge functions.
//
// Por que existe: antes disto cada endpoint declarava (ou não) o formato que
// aceita dentro do próprio `index.ts`. Não havia como responder "este endpoint
// tem contrato?" sem abrir arquivo por arquivo, nem como um emissor dizer qual
// versão do contrato está mandando. Três consequências, medidas no HEAD de
// 25/12/2026:
//   - `receive-catalog-sync`, `receive-quote-sync`, `receive-pode-fechar`,
//     `whatsapp-inbound-webhook`, `multichannel-status-webhook`,
//     `twilio-call-status` e `log-web-vitals` aceitavam payload só com
//     checagem manual campo a campo (_shared/validation.ts), sem schema;
//   - a recusa saía em quatro formatos diferentes (ver CT-01 em
//     _shared/http-envelope.ts);
//   - `WebhookContracts.v1/v2` existia em _shared/webhook-validator.ts mas
//     nenhum endpoint resolvia versão: o `v2` não era alcançável por ninguém.
//
// Este arquivo é a fonte única: nome da função -> versões do contrato. O teste
// `contratos-de-entrada_cobertura_contract_test.ts` reprova PR que abre um
// endpoint que lê corpo sem contrato registrado nem motivo escrito.
//
// Regra de camada (`.dependency-cruiser.cjs`, shared-not-to-function): _shared
// NÃO pode importar de uma função específica. Contrato que já mora na pasta da
// função entra por referência (`schema_externo`); o teste de cobertura confere
// que o arquivo existe e exporta o nome declarado.
//
// Sem campo de data: o histórico git deste repositório foi reescrito e todos os
// `index.ts` aparecem criados no mesmo dia, então qualquer "desde" aqui seria
// invenção. `aceita_ate` só é preenchido quando uma versão for de fato
// descontinuada, com a data combinada com o emissor.

import { z } from "npm:zod@3";
import { WebhookContracts, type WebhookValidationError } from "./webhook-validator.ts";
import { validationErrorEnvelope } from "./http-envelope.ts";

export const CABECALHO_VERSAO_DE_CONTRATO = "x-contract-version";

export type EstadoDeVersao = "atual" | "descontinuada";

export interface VersaoDeContrato {
  /** Schema zod da versão; ausente quando o contrato mora fora deste arquivo. */
  schema?: z.ZodTypeAny;
  estado: EstadoDeVersao;
  /** Só para versão descontinuada: até quando o endpoint ainda a aceita. */
  aceita_ate?: string;
  /** O que mudou em relação à versão anterior. */
  nota?: string;
  /**
   * Onde o handler de hoje é mais frouxo que este contrato. Existe para o caso
   * não ficar escondido: o schema diz o que o endpoint deveria aceitar, este
   * campo diz o que ele ainda deixa passar, e o teste de cobertura exige que
   * toda divergência esteja escrita aqui em vez de só no comentário.
   */
  divergencia_conhecida?: string;
}

export interface ContratoDeEntrada {
  /** Pasta em supabase/functions/. */
  funcao: string;
  /** Quem manda o payload (sistema, provedor ou o próprio navegador). */
  emissor: string;
  /** Versão usada quando o emissor não manda `x-contract-version`. */
  versao_padrao: string;
  versoes: Record<string, VersaoDeContrato>;
  /** Contrato que mora fora deste arquivo (regra shared-not-to-function). */
  schema_externo?: { arquivo: string; exporta: string };
  /**
   * Payload cru varia por provedor (Meta, Twilio, Evolution...). O contrato
   * vale para o evento JÁ normalizado pelo handler, não para o corpo cru.
   */
  normalizado?: boolean;
  /** Como o emissor escolhe a versão, quando não é pelo cabeçalho. */
  selecao_de_versao?: string;
}

// -----------------------------------------------------------------------------
// Schemas dos contratos que faltavam.
//
// Cada um reproduz exatamente o que o handler de hoje aceita — não aperta nem
// afrouxa a regra, só a torna declarada e testável. Os limites citados nos
// comentários vêm do próprio handler; o teste de paridade
// (`contratos-de-entrada_paridade_contract_test.ts`) trava essa equivalência.
// -----------------------------------------------------------------------------

const textoObrigatorio = (max: number, campo: string) =>
  z.string().trim().min(1, { message: `${campo} é obrigatório` }).max(max, {
    message: `${campo} excede ${max} caracteres`,
  });

/** Texto opcional: ausente, vazio ou de outro tipo vira `null`, como o handler. */
const textoOpcional = (max: number) =>
  z.unknown().transform((v) =>
    typeof v === "string" && v.trim().length > 0 && v.length <= max ? v : null
  );

/**
 * `receive-quote-sync` — espelho de orçamento do Promo Gifts.
 * Envelope: event (<=120, index.ts:30), correlation_key (<=128, index.ts:31),
 * payload objeto (index.ts:359-368) com quote_id UUID (index.ts:371-378).
 * O resto do payload é copiado com `typeof === "string" ? v : null`
 * (index.ts:416-423), por isso entra opcional e tolerante.
 */
export const ContratoQuoteSyncV1 = z.object({
  event: textoObrigatorio(120, "event"),
  correlation_key: textoObrigatorio(128, "correlation_key"),
  payload: z.object({
    quote_id: z.string().uuid({ message: "payload.quote_id deve ser UUID" }),
    quote_number: textoOpcional(200),
    status: textoOpcional(120),
    client_name: textoOpcional(300),
    total: z.unknown().transform((v) =>
      typeof v === "number" && Number.isFinite(v) ? v : null
    ),
    seller_email: textoOpcional(320),
    updated_at: textoOpcional(64),
  }).passthrough(),
}).passthrough();

/**
 * `receive-catalog-sync` — catálogo de produtos do ERP Gifts.
 * event <=120 obrigatório e payload.products array de no máximo MAX_PRODUCTS
 * (2.000) são o `collectErrors` do handler (index.ts:161-164). Lista vazia
 * PASSA no handler (`validateArray` só recusa ausente), então aqui também
 * passa — apertar isso aqui mudaria produção sem pedido.
 * Por item (index.ts:172-181): sku <=120 obrigatório, name <=500,
 * sale_price >= 0, stock_quantity inteiro >= 0.
 */
export const ContratoCatalogSyncV1 = z.object({
  event: textoObrigatorio(120, "event"),
  payload: z.object({
    products: z.array(
      z.object({
        sku: textoObrigatorio(120, "sku"),
        name: z.string().max(500, { message: "name excede 500 caracteres" }).optional().nullable(),
        sale_price: z.number().min(0, { message: "sale_price deve ser no mínimo 0" })
          .optional().nullable(),
        stock_quantity: z.number().int({ message: "stock_quantity deve ser inteiro" })
          .min(0, { message: "stock_quantity deve ser no mínimo 0" })
          .optional().nullable(),
        description: z.string().optional().nullable(),
        category_name: z.string().optional().nullable(),
        is_deleted: z.boolean().optional().nullable(),
        order_count: z.number().optional().nullable(),
      }).passthrough(),
    ).max(2000, { message: "payload.products excede o limite de 2000 itens" }),
  }).passthrough(),
}).passthrough();

/**
 * `receive-pode-fechar` — sinal do Zapp de que o cliente quer fechar.
 * Campos e limites são o `collectErrors` do handler (index.ts:106-112):
 * evento <=80 e telefone <=40 obrigatórios; texto <=8192 (MAX_BODY_BYTES),
 * nome <=200 e externalId <=200 opcionais.
 */
export const ContratoPodeFecharV1 = z.object({
  evento: textoObrigatorio(80, "evento"),
  telefone: textoObrigatorio(40, "telefone"),
  texto: z.string().max(8192, { message: "texto excede 8192 caracteres" }).optional().nullable(),
  nome: z.string().max(200, { message: "nome excede 200 caracteres" }).optional().nullable(),
  externalId: z.string().max(200, { message: "externalId excede 200 caracteres" })
    .optional().nullable(),
}).passthrough();

/**
 * `whatsapp-inbound-webhook` — contrato do evento NORMALIZADO
 * (`parseInboundMessage`, index.ts:206-218), não do corpo cru da Evolution.
 * Limites do `collectErrors` (index.ts:392-404): providerMessageId <=200
 * obrigatório, fromPhone entre 6 e 40, text <=4096 (MAX_INBOUND_TEXT).
 */
export const ContratoWhatsappInboundV1 = z.object({
  providerMessageId: textoObrigatorio(200, "data.key.id"),
  fromPhone: z.string().trim()
    .min(6, { message: "data.key.remoteJid deve ter pelo menos 6 caracteres" })
    .max(40, { message: "data.key.remoteJid excede 40 caracteres" }),
  text: z.string().max(4096, { message: "data.message excede 4096 caracteres" }).nullable(),
  messageType: z.string().max(60).optional().nullable(),
  messageTimestamp: z.number().int().nullable().optional(),
  pushName: z.string().max(200).optional().nullable(),
}).passthrough();

/**
 * `multichannel-status-webhook` — contrato do evento normalizado
 * (`extractStatusEvent` + `normalizeMessageStatus`, index.ts:36-89). O corpo
 * cru muda por provedor (Meta aninha em entry[].changes[].value.statuses[],
 * Twilio manda form-urlencoded com MessageSid/MessageStatus), então o contrato
 * é do par id-do-provedor + status já traduzido. Handler trata os dois
 * ausentes como "status_ignorado" e responde 200 (index.ts:155-165).
 */
export const ContratoStatusMultichannelV1 = z.object({
  providerMessageId: textoObrigatorio(200, "providerMessageId"),
  status: textoObrigatorio(60, "status"),
}).passthrough();

/**
 * `twilio-call-status` — callback de status de ligação. A Twilio manda
 * `application/x-www-form-urlencoded`; o contrato é dos campos que o handler
 * lê do form (index.ts:54, 143-147). Só CallSid é indispensável: sem ele o
 * handler não acha a ligação.
 */
export const ContratoTwilioCallStatusV1 = z.object({
  CallSid: textoObrigatorio(64, "CallSid"),
  CallStatus: z.string().max(32).optional().nullable(),
  CallDuration: z.string().max(16).optional().nullable(),
  RecordingUrl: z.string().max(1000).optional().nullable(),
  RecordingSid: z.string().max(64).optional().nullable(),
  Price: z.string().max(32).optional().nullable(),
}).passthrough();

/**
 * `log-web-vitals` — telemetria mandada pelo navegador do próprio app.
 * Núcleo obrigatório do `sanitize` (index.ts:25-36): route começando com "/" e
 * <=200, metric na allowlist, value entre 0 e 600000, rating na allowlist.
 * Os opcionais o handler NÃO recusa: valor fora da allowlist vira `null`
 * (index.ts:38-56), e o schema faz o mesmo para não ficar mais rígido que ele.
 */
export const ContratoWebVitalsV1 = z.object({
  route: z.string().trim()
    .min(1, { message: "route é obrigatório" })
    .max(200, { message: "route excede 200 caracteres" })
    .refine((r) => r.startsWith("/"), { message: "route deve começar com /" }),
  metric: z.enum(["LCP", "INP", "CLS", "FCP", "TTFB"], {
    errorMap: () => ({ message: "metric deve ser LCP, INP, CLS, FCP ou TTFB" }),
  }),
  value: z.number().finite({ message: "value deve ser número" })
    .min(0, { message: "value deve ser no mínimo 0" })
    .max(600000, { message: "value deve ser no máximo 600000" }),
  rating: z.enum(["good", "needs-improvement", "poor"], {
    errorMap: () => ({ message: "rating deve ser good, needs-improvement ou poor" }),
  }),
  navigation_type: z.unknown().transform((v) =>
    typeof v === "string" &&
      ["navigate", "reload", "back-forward", "prerender"].includes(v)
      ? v
      : null
  ),
  session_id: z.unknown().transform((v) =>
    typeof v === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(v) ? v : null
  ),
  viewport_width: z.unknown().transform((v) =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 20_000
      ? Math.round(v)
      : null
  ),
  connection_type: z.unknown().transform((v) =>
    typeof v === "string" && ["slow-2g", "2g", "3g", "4g"].includes(v) ? v : null
  ),
}).passthrough();

/**
 * `twilio-call-twiml` — a Twilio pede o TwiML da ligação. O que decide a
 * resposta é `owner_id` na query (validado como UUID, index.ts:63-64); do corpo
 * form o handler lê só o telefone da parte remota, tentando quatro chaves em
 * ordem e caindo no TwiML de fallback quando nenhuma vem (index.ts:138-142).
 * Por isso os campos são todos opcionais: corpo vazio é resposta 200 válida.
 */
export const ContratoTwilioTwimlV1 = z.object({
  Called: z.string().max(40).optional().nullable(),
  To: z.string().max(40).optional().nullable(),
  Caller: z.string().max(40).optional().nullable(),
  From: z.string().max(40).optional().nullable(),
  CallSid: z.string().max(64).optional().nullable(),
}).passthrough();

/**
 * `helpdesk-sync` — sincronização de tickets. `provider` manda no ramo que roda
 * (index.ts:183-198) e `account_id` vira a conta de TODOS os tickets da
 * chamada, por isso é recusado se não for UUID (index.ts:173-176).
 */
export const ContratoHelpdeskSyncV1 = z.object({
  provider: z.enum(["zendesk", "intercom", "freshdesk"], {
    errorMap: () => ({ message: "provider deve ser zendesk, intercom ou freshdesk" }),
  }),
  account_id: z.string().uuid({ message: "account_id deve ser UUID" }).optional(),
  account_email_domain: z.string().max(253).optional(),
}).passthrough();

/**
 * `external-db-bridge` — ponte de leitura/escrita para os bancos irmãos.
 * `operation` decide o ramo (index.ts:306, 373, 416-418; desconhecida = 400 em
 * index.ts:470) e `table`/`rpcName`/`columns` passam por allowlist
 * (index.ts:260, 272, 295). `filters` é a parte sem checagem nenhuma hoje:
 * cada item vira um método do query builder por `f.type` (index.ts:318-327).
 */
export const ContratoExternalDbBridgeV1 = z.object({
  operation: z.enum(["select", "rpc", "insert", "update"], {
    errorMap: () => ({ message: "operation deve ser select, rpc, insert ou update" }),
  }),
  table: z.string().min(1).max(64).optional(),
  rpcName: z.string().min(1).max(120).optional(),
  columns: z.union([z.string(), z.array(z.string())]).optional(),
  filters: z.array(
    z.object({
      type: z.enum([
        "eq",
        "neq",
        "gt",
        "gte",
        "lt",
        "lte",
        "like",
        "ilike",
        "in",
        "order",
      ]),
      column: z.string().min(1).max(64),
      value: z.unknown(),
    }).passthrough(),
  ).optional(),
  data: z.union([z.record(z.unknown()), z.array(z.record(z.unknown()))]).optional(),
  limit: z.number().int().min(1).max(1000).optional(),
  offset: z.number().int().min(0).optional(),
  countMode: z.enum(["none", "exact", "planned", "estimated"]).optional(),
}).passthrough();

/**
 * `push-subscribe` — assinatura de push do navegador. `action` decide o ramo
 * (index.ts:43-50, 65, 96) e os campos de `subscription` têm limite de tamanho
 * (index.ts:97-114). União discriminada: `subscription` só é exigida em
 * `subscribe`, que é o único ramo que grava a inscrição.
 */
export const ContratoPushSubscribeV1 = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("subscribe"),
    user_id: z.string().uuid({ message: "user_id deve ser UUID" }),
    subscription: z.object({
      endpoint: textoObrigatorio(2000, "subscription.endpoint"),
      keys: z.object({
        p256dh: textoObrigatorio(500, "subscription.keys.p256dh"),
        auth: textoObrigatorio(500, "subscription.keys.auth"),
      }),
    }),
  }).passthrough(),
  z.object({
    action: z.literal("unsubscribe"),
    user_id: z.string().uuid({ message: "user_id deve ser UUID" }),
  }).passthrough(),
  z.object({ action: z.literal("get-vapid-key") }).passthrough(),
]);

// -----------------------------------------------------------------------------
// v2 — versionamento de contrato
//
// A v2 do fluxo PromoGifts existe para um pedido concreto: hoje o emissor manda
// `correlation_key` e nada mais para correlacionar ponta a ponta; a malha de
// eventos já cobra `correlacao_id` (PROMO_EVENTOS_ENVELOPE=v2). A v2 alinha os
// webhooks de orçamento com a malha, exigindo `correlacao_id` e a origem do
// evento. A v1 continua sendo a versão padrão e segue aceita enquanto um único
// emissor não tiver migrado — é isso que o teste de retrocompatibilidade trava.
// -----------------------------------------------------------------------------

/** Campos que a v2 acrescenta a qualquer contrato do fluxo PromoGifts. */
export const CamposCorrelacaoV2 = z.object({
  correlacao_id: z.string().uuid({ message: "correlacao_id deve ser UUID (v2)" }),
  origem: textoObrigatorio(80, "origem"),
});

export const ContratoQuoteSyncV2 = ContratoQuoteSyncV1.merge(CamposCorrelacaoV2);
export const ContratoCatalogSyncV2 = ContratoCatalogSyncV1.merge(CamposCorrelacaoV2);

// -----------------------------------------------------------------------------
// Registro
// -----------------------------------------------------------------------------

export const CONTRATOS_DE_ENTRADA: Record<string, ContratoDeEntrada> = {
  "receive-quote-webhook": {
    funcao: "receive-quote-webhook",
    emissor: "Promo Gifts (orçamento vira pedido)",
    versao_padrao: "1.3.0",
    versoes: {
      "1.3.0": { schema: WebhookContracts.quoteSync, estado: "atual" },
    },
  },
  "receive-quote-sync": {
    funcao: "receive-quote-sync",
    emissor: "Promo Gifts V4 / PromoGifts (espelho de orçamento)",
    versao_padrao: "1.0.0",
    versoes: {
      "1.0.0": { schema: ContratoQuoteSyncV1, estado: "atual" },
      "2.0.0": {
        schema: ContratoQuoteSyncV2,
        estado: "atual",
        nota: "exige correlacao_id (UUID) e origem, alinhando com a malha de eventos v2",
      },
    },
  },
  "receive-catalog-sync": {
    funcao: "receive-catalog-sync",
    emissor: "Promo Gifts V4 (catálogo de produtos)",
    versao_padrao: "1.0.0",
    versoes: {
      "1.0.0": { schema: ContratoCatalogSyncV1, estado: "atual" },
      "2.0.0": {
        schema: ContratoCatalogSyncV2,
        estado: "atual",
        nota: "exige correlacao_id (UUID) e origem, alinhando com a malha de eventos v2",
      },
    },
  },
  "receive-design-sync": {
    funcao: "receive-design-sync",
    emissor: "Promo Design (arte aprovada)",
    versao_padrao: "1.0.0",
    versoes: { "1.0.0": { estado: "atual" } },
    schema_externo: {
      arquivo: "supabase/functions/receive-design-sync/mapping.ts",
      exporta: "DesignPayloadSchema",
    },
  },
  "receive-credit-decision": {
    funcao: "receive-credit-decision",
    emissor: "Promo Finance (decisão de crédito)",
    versao_padrao: "1.0.0",
    versoes: { "1.0.0": { estado: "atual" } },
    schema_externo: {
      arquivo: "supabase/functions/receive-credit-decision/contract.ts",
      exporta: "CreditDecisionPayloadSchema",
    },
  },
  "receive-pode-fechar": {
    funcao: "receive-pode-fechar",
    emissor: "Zapp (sinal de intenção de fechamento)",
    versao_padrao: "1.0.0",
    versoes: { "1.0.0": { schema: ContratoPodeFecharV1, estado: "atual" } },
  },
  "inbound-email-webhook": {
    funcao: "inbound-email-webhook",
    emissor: "Resend / SendGrid / genérico",
    versao_padrao: "1.1.0",
    normalizado: true,
    versoes: {
      "1.1.0": { schema: WebhookContracts.inboundEmail, estado: "atual" },
    },
  },
  "whatsapp-inbound-webhook": {
    funcao: "whatsapp-inbound-webhook",
    emissor: "Evolution API (WhatsApp)",
    versao_padrao: "1.0.0",
    normalizado: true,
    versoes: { "1.0.0": { schema: ContratoWhatsappInboundV1, estado: "atual" } },
  },
  "multichannel-status-webhook": {
    funcao: "multichannel-status-webhook",
    emissor: "Twilio / Meta Cloud / Z-API / Evolution",
    versao_padrao: "1.0.0",
    normalizado: true,
    versoes: { "1.0.0": { schema: ContratoStatusMultichannelV1, estado: "atual" } },
  },
  "twilio-call-status": {
    funcao: "twilio-call-status",
    emissor: "Twilio (callback de status de ligação)",
    versao_padrao: "1.0.0",
    normalizado: true,
    versoes: {
      "1.0.0": {
        schema: ContratoTwilioCallStatusV1,
        estado: "atual",
        divergencia_conhecida:
          "o handler só exige CallSid (index.ts:54-57); CallStatus desconhecido e Price/CallDuration não numéricos seguem para o update (parseInt/parseFloat em index.ts:209 e :212 viram NaN) e a resposta é 200",
      },
    },
  },
  "twilio-call-twiml": {
    funcao: "twilio-call-twiml",
    emissor: "Twilio (pedido do TwiML da ligação)",
    versao_padrao: "1.0.0",
    versoes: {
      "1.0.0": {
        schema: ContratoTwilioTwimlV1,
        estado: "atual",
        nota: "o identificador que decide a resposta é owner_id na query (UUID, index.ts:63-64), não um campo do corpo",
      },
    },
  },
  "helpdesk-sync": {
    funcao: "helpdesk-sync",
    emissor: "app autenticado (sincronização de tickets)",
    versao_padrao: "1.0.0",
    versoes: {
      "1.0.0": {
        schema: ContratoHelpdeskSyncV1,
        estado: "atual",
        divergencia_conhecida:
          "o handler só confere presença de provider (index.ts:169), não o enum: provider desconhecido não casa com nenhum ramo e responde 200 ok:true com fetched 0 (index.ts:178-198) em vez de recusar",
      },
    },
  },
  "external-db-bridge": {
    funcao: "external-db-bridge",
    emissor: "app autenticado (ponte para bancos irmãos)",
    versao_padrao: "1.0.0",
    versoes: {
      "1.0.0": {
        schema: ContratoExternalDbBridgeV1,
        estado: "atual",
        divergencia_conhecida:
          "o handler valida table/rpcName/columns por allowlist, mas filters, data, limit, offset e countMode entram sem checagem alguma (index.ts:247-257); JSON quebrado cai no catch e vira 500 com a mensagem da exceção (index.ts:474-479)",
      },
    },
  },
  "push-subscribe": {
    funcao: "push-subscribe",
    emissor: "navegador do próprio app (usuário logado)",
    versao_padrao: "1.0.0",
    versoes: {
      "1.0.0": {
        schema: ContratoPushSubscribeV1,
        estado: "atual",
        divergencia_conhecida:
          "o handler valida action, user_id e os campos de subscription em pontos separados (index.ts:43-50, 83-85, 97-114); nada impede action=unsubscribe acompanhado de subscription inválida, que a união discriminada recusaria",
      },
    },
  },
  "log-web-vitals": {
    funcao: "log-web-vitals",
    emissor: "navegador do próprio app",
    versao_padrao: "1.0.0",
    versoes: { "1.0.0": { schema: ContratoWebVitalsV1, estado: "atual" } },
  },
  "execute-workflow": {
    funcao: "execute-workflow",
    emissor: "app autenticado (automação)",
    versao_padrao: "1.0.0",
    versoes: {
      "1.0.0": { schema: WebhookContracts.workflowExecution, estado: "atual" },
    },
  },
  "lead-scoring": {
    funcao: "lead-scoring",
    emissor: "app autenticado (admin/gestor)",
    versao_padrao: "1.0.0",
    versoes: { "1.0.0": { schema: WebhookContracts.leadScoring, estado: "atual" } },
  },
  "ai-copilot": {
    funcao: "ai-copilot",
    emissor: "app autenticado",
    versao_padrao: "1.0.0",
    versoes: { "1.0.0": { schema: WebhookContracts.aiCopilot, estado: "atual" } },
  },
  "eventos-inbox": {
    funcao: "eventos-inbox",
    emissor: "malha de eventos da Promo (Gifts, Design, Supply, Estoki)",
    versao_padrao: "1",
    selecao_de_versao:
      "variável de ambiente PROMO_EVENTOS_ENVELOPE (v1 padrão, v2 cobra correlacao_id), não cabeçalho",
    versoes: {
      "1": { estado: "atual" },
      "2": { estado: "atual", nota: "cobra correlacao_id no topo ou dentro de ids" },
    },
    schema_externo: {
      arquivo: "supabase/functions/_shared/promo-tarefas/eventos.ts",
      exporta: "EnvelopeSchema",
    },
  },
};

/**
 * Endpoints abertos que leem corpo e NÃO têm contrato de payload registrado.
 * Cada entrada traz o motivo escrito. O teste de cobertura reprova entrada sem
 * motivo e entrada morta (função que ganhou contrato e continua listada aqui).
 *
 * Função NOVA não entra aqui: nasce com contrato no registro acima.
 */
export const SEM_CONTRATO_DE_PAYLOAD: Record<string, string> = {
  "csp-report":
    "coletor de CSP: o corpo é o relatório do próprio navegador, em dois formatos fixados pelo W3C (application/csp-report e application/reports+json). Formato não reconhecido responde 204 de propósito (index.ts:43-47) — declarar schema aqui só repetiria a normalização de _shared/csp-report.ts",
};

// -----------------------------------------------------------------------------
// Resolução de versão
// -----------------------------------------------------------------------------

export interface ContratoResolvido {
  versao: string;
  estado: EstadoDeVersao;
  schema?: z.ZodTypeAny;
  /** Preenchido quando a versão resolvida está descontinuada. */
  aviso?: string;
}

export interface VersaoRecusada {
  erro: WebhookValidationError[];
  mensagem: string;
  versoes_aceitas: string[];
}

/**
 * Resolve a versão pedida pelo emissor (cabeçalho `x-contract-version`).
 *
 * Sem cabeçalho → `versao_padrao`: emissor antigo, que nunca mandou versão,
 * continua caindo na versão que já usava. É o que garante que publicar uma v2
 * não quebra quem ainda fala v1.
 * Versão desconhecida → recusa dizendo o que o endpoint aceita, em vez de
 * aceitar calado na versão errada e gravar dado no formato de outra versão.
 */
export function resolverVersaoDeContrato(
  contrato: ContratoDeEntrada,
  versaoPedida?: string | null,
): ContratoResolvido | VersaoRecusada {
  const pedida = (versaoPedida ?? "").trim();
  const versao = pedida.length > 0 ? pedida : contrato.versao_padrao;
  const registro = contrato.versoes[versao];
  if (!registro) {
    const aceitas = Object.keys(contrato.versoes);
    return {
      erro: [{
        field: CABECALHO_VERSAO_DE_CONTRATO,
        message: `versão ${versao} não existe neste endpoint; aceitas: ${aceitas.join(", ")}`,
        code: "unknown_contract_version",
      }],
      mensagem: `Versão de contrato desconhecida: ${versao}`,
      versoes_aceitas: aceitas,
    };
  }
  return {
    versao,
    estado: registro.estado,
    schema: registro.schema,
    ...(registro.estado === "descontinuada"
      ? {
        aviso: `contrato v${versao} está descontinuado${
          registro.aceita_ate ? ` e deixa de ser aceito em ${registro.aceita_ate}` : ""
        }; migre para v${contrato.versao_padrao}`,
      }
      : {}),
  };
}

/** `true` quando a resolução recusou a versão pedida. */
export function versaoFoiRecusada(
  r: ContratoResolvido | VersaoRecusada,
): r is VersaoRecusada {
  return (r as VersaoRecusada).erro !== undefined;
}

/** Lê a versão pedida no cabeçalho da requisição. */
export function versaoPedidaNoRequest(req: Request): string | null {
  return req.headers.get(CABECALHO_VERSAO_DE_CONTRATO);
}

/**
 * Recusa de versão na MESMA forma das demais falhas de validação (CT-01), para
 * o emissor não ter que tratar dois formatos: um para payload errado e outro
 * para versão errada.
 */
export function respostaDeVersaoRecusada(
  recusa: VersaoRecusada,
  opts: { requestId: string; corsHeaders?: Record<string, string> },
): Response {
  return validationErrorEnvelope(
    recusa.erro.map((e) => ({
      field: e.field,
      message: e.message,
      code: e.code ?? "unknown_contract_version",
    })),
    {
      requestId: opts.requestId,
      message: recusa.mensagem,
      extraHeaders: opts.corsHeaders,
    },
  );
}
