import { z } from "npm:zod@3";
import { errorEnvelope, validationErrorEnvelope } from "./http-envelope.ts";

export interface WebhookValidationError {
  field: string;
  message: string;
  /** Código do issue do zod (`invalid_type`, `too_small`, ...) quando houver. */
  code?: string;
}

export interface WebhookValidationResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  details?: WebhookValidationError[];
  statusCode: number;
  contract_version: string;
}

/**
 * CT-01 — Resposta única de falha de validação (422).
 *
 * Delega para `validationErrorEnvelope` (_shared/http-envelope.ts): corpo
 * `{ ok:false, error:{ code:"VALIDATION_ERROR", message, fields[] }, ... }`,
 * com `details` espelhando a forma anterior para quem já lia essa chave.
 */
export function createValidationErrorResponse(
  error: string,
  details: WebhookValidationError[],
  contractVersion: string,
  corsHeaders: Record<string, string>,
  requestId?: string
): Response {
  return validationErrorEnvelope(
    details.map((d) => ({ field: d.field, message: d.message, code: d.code ?? "invalid" })),
    {
      requestId: requestId ?? crypto.randomUUID(),
      contractVersion,
      message: error,
      extraHeaders: corsHeaders,
    }
  );
}

/**
 * CT-01 — Recusa um payload a partir do resultado de `validateWebhookPayload`,
 * sempre na mesma forma, qualquer que seja o motivo.
 *
 * Substitui os `new Response(JSON.stringify({ error, contract_version }))`
 * espalhados pelos handlers: payload que não é objeto (statusCode 400) e
 * payload que não casa com o schema (422) saem na mesma forma, sempre 422 —
 * os dois são o emissor mandando corpo que o contrato não aceita.
 *
 * Falha interna do validador (statusCode 500) NÃO vira 422: 422 diz "conserte
 * o payload", e nesse caso o defeito é do servidor. Sai como INTERNAL_ERROR.
 */
export function validationFailureResponse(
  result: WebhookValidationResult<unknown>,
  opts: { requestId: string; corsHeaders?: Record<string, string> }
): Response {
  if (result.statusCode === 500) {
    return errorEnvelope("INTERNAL_ERROR", result.error ?? "validation_error", {
      requestId: opts.requestId,
    });
  }
  const fields = (result.details ?? []).map((d) => ({
    field: d.field,
    message: d.message,
    code: d.code ?? "invalid",
  }));
  // Sem detalhe por campo (corpo não é objeto): o campo reprovado é a raiz.
  const campos = fields.length > 0
    ? fields
    : [{
      field: "_root",
      message: result.error ?? "Payload inválido",
      code: "invalid_body",
    }];
  return validationErrorEnvelope(campos, {
    requestId: opts.requestId,
    contractVersion: result.contract_version,
    message: result.error ?? "Payload inválido",
    extraHeaders: opts.corsHeaders,
  });
}

/**
 * Robust validator for incoming webhooks supporting contract versioning.
 */
export function validateWebhookPayload<T extends z.ZodTypeAny>(
  schema: T,
  payload: unknown,
  contractVersion = "1.0.0"
): WebhookValidationResult<z.infer<T>> {
  try {
    if (!payload || typeof payload !== "object") {
      return {
        success: false,
        error: "Invalid payload: Must be a non-null object",
        statusCode: 400,
        contract_version: contractVersion,
      };
    }

    const result = schema.safeParse(payload);

    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        // Campo vazio = a raiz do payload reprovou (ex.: refine no objeto todo).
        field: i.path.length > 0 ? i.path.join(".") : "_root",
        message: i.message,
        code: String(i.code),
      }));
      
      const errorMsg = details.map(d => `${d.field}: ${d.message}`).join(", ");
      console.error(`[Webhook Validation Failed][v${contractVersion}] ${errorMsg}`);
      
      return {
        success: false,
        error: `Validation failed for contract v${contractVersion}`,
        details,
        statusCode: 422,
        contract_version: contractVersion,
      };
    }

    return {
      success: true,
      data: result.data,
      statusCode: 200,
      contract_version: contractVersion,
    };
  } catch (err) {
    console.error(`[Webhook Critical Error]`, err);
    return {
      success: false,
      error: "Internal validation error",
      statusCode: 500,
      contract_version: contractVersion,
    };
  }
}

/**
 * Versioned Webhook Contracts (v1/v2)
 */
export const WebhookContracts = {
  v1: {
    crmEvent: z.object({
      event_id: z.string().uuid({ message: "O ID do evento deve ser um UUID válido" }),
      timestamp: z.string().datetime(),
      source: z.enum(["salesforce", "hubspot", "custom"]),
      payload: z.record(z.unknown()),
    }),
    leadUpdate: z.object({
      lead_id: z.string().min(1, { message: "ID do lead é obrigatório" }),
      status: z.string().min(1, { message: "Status é obrigatório" }),
    }),
  },
  
  v2: {
    crmEvent: z.object({
      event_id: z.string().uuid({ message: "O ID do evento deve ser um UUID válido" }),
      timestamp: z.string().datetime({ message: "Timestamp deve ser ISO 8601" }),
      source: z.enum(["salesforce", "hubspot", "custom"]),
      payload: z.record(z.unknown()),
      schema_version: z.literal("2.0.0").default("2.0.0"),
      metadata: z.object({
        environment: z.enum(["prod", "staging", "dev"]).optional(),
        retry_count: z.number().int().nonnegative().optional(),
      }).optional(),
    }),
    leadUpdate: z.object({
      lead_id: z.string().uuid({ message: "Na v2, lead_id deve ser um UUID válido" }),
      status: z.string().min(1, { message: "Status é obrigatório" }),
      previous_status: z.string().optional(),
      changed_at: z.string().datetime(),
    }),
  },

  // Default/Legacy Schema mappings
  crmEvent: z.object({
    event_id: z.string().uuid({ message: "O ID do evento deve ser um UUID válido" }),
    timestamp: z.string().datetime({ message: "O timestamp deve estar no formato ISO 8601" }),
    source: z.enum(["salesforce", "hubspot", "custom"], {
      errorMap: () => ({ message: "Fonte do evento inválida" })
    }),
    payload: z.record(z.unknown()),
    actor: z.object({
      id: z.string().optional(),
      email: z.string().email({ message: "E-mail do ator inválido" }).optional(),
    }).optional(),
  }),
  
  leadUpdate: z.object({
    lead_id: z.string().min(1, { message: "ID do lead é obrigatório" }),
    status: z.string().min(1, { message: "Status é obrigatório" }),
    // Faixa 0-100: veio do registro paralelo `_shared/contracts.ts`, que foi
    // consolidado aqui. Pontuação fora da faixa é erro do emissor, não lead
    // "muito quente" — recusar aqui evita gravar score impossível.
    score: z.number().min(0).max(100).optional(),
    metadata: z.record(z.unknown()).optional(),
  }),

  // Pedido de análise por IA. Estava só no registro paralelo, então
  // `stress-test-contracts` (que procura o contrato pelo NOME dentro deste
  // objeto) nunca conseguia fuzzá-lo; aqui ele passa a ser alcançável.
  aiAnalysis: z.object({
    entity_id: z.string().min(1, { message: "entity_id é obrigatório" }),
    entity_type: z.enum(["deal", "call", "lead", "salesperson"], {
      errorMap: () => ({ message: "entity_type inválido" }),
    }),
    analysis_type: z.string().min(1, { message: "analysis_type é obrigatório" }),
    options: z.object({
      temperature: z.number().min(0).max(1).optional(),
      model: z.string().optional(),
    }).optional(),
  }),

  inboundEmail: z.object({
    provider: z.enum(["resend", "sendgrid", "generic"]),
    eventType: z.enum([
      "reply",
      "bounce",
      "complaint",
      "unsubscribe",
      "open",
      "click",
      "other",
    ]),
    fromEmail: z.string().email({ message: "E-mail inválido" }).nullable(),
    messageId: z.string().nullable(),
    receivedAt: z.string().datetime({ message: "Data inválida" }).optional(),
  }),

  quoteSync: z.object({
    action: z.literal("create_or_update_quote", {
      errorMap: () => ({ message: "action deve ser 'create_or_update_quote'" }),
    }),
    quote: z.object({
      id: z.string().min(1, { message: "quote.id é obrigatório" }),
      quote_number: z.string().min(1, { message: "quote.quote_number é obrigatório" }),
      status: z.string().min(1, { message: "quote.status é obrigatório" }),
      subtotal: z.number().nonnegative().optional(),
      discount_percent: z.number().min(0).max(100).optional(),
      discount_amount: z.number().nonnegative().optional(),
      total: z.number().nonnegative({ message: "quote.total não pode ser negativo" }),
      client_id: z.string().optional().nullable(),
      // Dono do cadastro de cliente é o Singu: o Gifts manda a empresa e o
      // contato escolhidos lá. Sem declarar aqui, o zod descartava os dois e o
      // pedido nascia sem como avisar o ecossistema (contrato pedido.criado).
      singu_empresa_id: z.string().min(1).optional().nullable(),
      singu_contato_id: z.string().min(1).optional().nullable(),
      client_name: z.string().min(1, { message: "quote.client_name é obrigatório" }),
      client_company: z.string().optional().nullable(),
      client_cnpj: z.string().optional().nullable(),
      client_email: z.string().email({ message: "quote.client_email inválido" }).optional().nullable(),
      client_phone: z.string().optional().nullable(),
      seller_id: z.string().optional().nullable(),
      seller_name: z.string().optional().nullable(),
      // E-mail do vendedor no Promo Gifts (vem do JWT dele): liga o orçamento
      // ao vendedor do CRM (receive-quote-webhook/vendedor-gifts.ts).
      seller_email: z.string().optional().nullable(),
      notes: z.string().optional().nullable(),
      valid_until: z.string().optional().nullable(),
      // Cadência de follow-up escolhida pelo vendedor. Id ruim não derruba o orçamento: vira aviso
      // (receive-quote-webhook/cadencia-escolhida.ts).
      champions_cadencia_id: z.string().trim().max(120).optional().nullable(),
      // Dados para os outros setores (contrato pedido.formalizado v2). Opcional: o que não
      // vier, o vendedor completa no pedido. Endereço incompleto entra e aparece como falta.
      pedido: z.object({
        tipo: z.enum(["padrao", "evento", "urgente", "amostra", "reposicao"], {
          errorMap: () => ({
            message: "quote.pedido.tipo deve ser padrao, evento, urgente, amostra ou reposicao",
          }),
        }).optional().nullable(),
        // Data ruim não derruba o orçamento nem o resto do bloco: vira aviso (dados-pedido.ts).
        data_evento: z.string().optional().nullable(),
        entregas: z.array(z.record(z.unknown())).max(20, {
          message: "quote.pedido.entregas aceita até 20 endereços",
        }).optional().nullable(),
        cliente: z.record(z.unknown()).optional().nullable(),
        pagamento: z.record(z.unknown()).optional().nullable(),
      }).optional().nullable(),
      items: z.array(
        z.object({
          product_id: z.string().optional(),
          product_name: z.string().min(1, { message: "item.product_name é obrigatório" }),
          product_sku: z.string().optional(),
          // D097: a RPC sincroniza a cotação inteira numa transação. Um item com
          // quantidade que arredonda para 0 (o RPC faz ROUND) ou subtotal
          // negativo derrubava cliente, cotação, itens e venda de uma vez, por
          // causa dos CHECK de quantity > 0 / total_price >= 0. Recusar aqui
          // devolve 400 com o item apontado, sem gravar nada pela metade.
          quantity: z
            .number()
            .positive({ message: "item.quantity deve ser > 0" })
            .refine((n) => Math.round(n) >= 1, {
              message: "item.quantity precisa arredondar para pelo menos 1",
            }),
          // Item sem valor chega sem preço e marcado "a_confirmar": vale zero, e o pedido espera.
          unit_price: z.number().nonnegative({ message: "item.unit_price não pode ser negativo" }).nullish()
            .transform((v) => v ?? 0),
          valor_situacao: z.string().trim().max(40).optional().nullable(),
          a_confirmar_motivo: z.string().trim().max(60).optional().nullable(),
          a_confirmar_texto: z.string().trim().max(300).optional().nullable(),
          cortesia: z.boolean().optional().nullable(),
          cortesia_motivo: z.string().trim().max(300).optional().nullable(),
          subtotal: z.number().nonnegative({ message: "item.subtotal não pode ser negativo" }).nullish(),
          color_name: z.string().optional(),
          personalizations: z.array(z.record(z.unknown())).optional(),
        }).passthrough()
          .refine((i) => !i.cortesia || (i.unit_price === 0 && (i.cortesia_motivo ?? "").length >= 3), {
            message: "item.cortesia exige preço zero e cortesia_motivo",
          })
      ).min(1, { message: "O orçamento deve conter pelo menos um item" }),
      created_at: z.string().optional(),
    }).refine(
      (q) => (q.client_email && q.client_email.length > 0) || (q.client_phone && q.client_phone.length > 0),
      { message: "É obrigatório fornecer client_email ou client_phone" }
    ),
    pdf_base64: z.string().optional(),
    timestamp: z.string().optional(),
  }),


  workflowExecution: z.object({
    workflow_id: z.string().uuid({ message: "ID do workflow deve ser um UUID válido" }),
    trigger_payload: z.record(z.unknown()).optional().default({}),
  }),

  leadScoring: z.object({
    dealIds: z.array(z.string()).min(1, { message: "Pelo menos um ID de negócio deve ser fornecido" }).max(500),
  }),

  aiCopilot: z.object({
    context: z.object({
      page: z.string().min(1, { message: "Campo 'context.page' é obrigatório" }),
      extra: z.string().optional(),
    }),
    salespersonId: z.string().optional(),
    action: z
      .enum([
        "page_suggestion",
        "smart_tip",
        "auto_fill",
        "quick_answer",
        "forecast_narrative",
        "coaching_plan",
      ])
      .optional(),
    question: z.string().optional(),
    // Skill-specific payloads
    forecast_id: z.string().uuid().optional(),
    recording_id: z.string().uuid().optional(),
  }),
};

export const EnterpriseWebhookSchemas = WebhookContracts;