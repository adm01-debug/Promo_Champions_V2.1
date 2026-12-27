// CT-03 — Validação de entrada dos endpoints internos abertos.
//
// Os endpoints deste módulo não recebem parceiro externo: são chamados pelo
// cron e pela própria UI. Por isso **corpo ausente ou vazio continua válido**
// (cai nos defaults de sempre) e só um corpo PRESENTE e malformado é recusado.
// Quebrar o cron para "validar" seria troca ruim.
//
// Toda recusa sai no envelope único de validação (422) de `http-envelope.ts`,
// o mesmo de `_shared/webhook-validator.ts`, para que front e integrador leiam
// um formato só: { ok:false, error:{ code, message, fields[] }, details[],
// request_id, timestamp }.
//
// Mora em `_shared/` porque `.dependency-cruiser.cjs` proíbe `_shared/`
// importar da pasta de uma função (regra `shared-not-to-function`).

import { z } from "npm:zod@3";
import { validationErrorEnvelope } from "./http-envelope.ts";

export interface OpcoesDeEntrada {
  /** request_id já propagado pelo handler (withRequestId). */
  requestId: string;
  /** Cabeçalhos de CORS do handler; sem eles o browser não lê a recusa. */
  corsHeaders?: Record<string, string>;
}

export type ResultadoDeEntrada<T> =
  | { ok: true; dados: T }
  | { ok: false; resposta: Response };

/**
 * Lê o corpo de um endpoint interno e devolve ou os dados já validados, ou a
 * resposta 422 pronta para o handler dar `return`.
 *
 * Regras, nesta ordem:
 *  1. método diferente de POST, corpo ausente ou só espaço → `{}` validado
 *     pelo schema (que precisa aceitar objeto vazio);
 *  2. JSON inválido → 422 em `_root` com code `invalid_json`;
 *  3. JSON que não é objeto (array, número, string, null) → 422 em `_root`;
 *  4. schema reprova → 422 com um campo por issue, apontando o caminho.
 */
export async function lerEntradaInterna<T>(
  req: Request,
  schema: z.ZodType<T>,
  opcoes: OpcoesDeEntrada,
): Promise<ResultadoDeEntrada<T>> {
  const recusa = (
    campos: { field: string; message: string; code?: string }[],
  ): ResultadoDeEntrada<T> => ({
    ok: false,
    resposta: validationErrorEnvelope(campos, {
      requestId: opcoes.requestId,
      extraHeaders: opcoes.corsHeaders,
    }),
  });

  let cru = "";
  if (req.method === "POST") {
    try {
      cru = await req.text();
    } catch {
      // Corpo ilegível (conexão cortada no meio) não é payload inválido.
      return recusa([
        {
          field: "_root",
          message: "Não foi possível ler o corpo da requisição",
          code: "unreadable_body",
        },
      ]);
    }
  }

  if (cru.trim() === "") {
    const vazio = schema.safeParse({});
    if (vazio.success) return { ok: true, dados: vazio.data };
    return recusa(issuesParaCampos(vazio.error.issues));
  }

  let bruto: unknown;
  try {
    bruto = JSON.parse(cru);
  } catch {
    return recusa([
      {
        field: "_root",
        message: "Corpo não é JSON válido",
        code: "invalid_json",
      },
    ]);
  }

  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) {
    return recusa([
      {
        field: "_root",
        message: "Corpo precisa ser um objeto JSON",
        code: "invalid_body",
      },
    ]);
  }

  const parsed = schema.safeParse(bruto);
  if (!parsed.success) return recusa(issuesParaCampos(parsed.error.issues));
  return { ok: true, dados: parsed.data };
}

function issuesParaCampos(
  issues: z.ZodIssue[],
): { field: string; message: string; code?: string }[] {
  return issues.map((i) => ({
    field: i.path.length > 0 ? i.path.join(".") : "_root",
    message: i.message,
    code: String(i.code),
  }));
}

// ---------------------------------------------------------------------------
// Schemas. Cada um descreve o corpo que o handler de hoje realmente consome:
// nenhum campo novo foi inventado e nenhum default foi mudado, para que cron e
// UI sigam funcionando igual. O que muda é só a recusa do corpo malformado.
// ---------------------------------------------------------------------------

const uuid = z.string().uuid("Precisa ser um UUID");
const idsDeVenda = z
  .array(uuid, { invalid_type_error: "Precisa ser uma lista de UUIDs" })
  .max(500, "No máximo 500 ids por chamada");

/**
 * `scheduled_at` é o envelope que o próprio pg_cron põe em toda chamada
 * (`public.post_internal_edge_job`: `jsonb_build_object('scheduled_at', now())`)
 * e o handler ignora. Sem aceitá-lo, todo endpoint `.strict()` recusaria a
 * rotina agendada com 422.
 */
const envelopeDoCron = {
  scheduled_at: z.string().max(64, "No máximo 64 caracteres").optional(),
};

/** analyze-stage-conversion: days limitado pelo próprio handler (7..365). */
export const EntradaAnalyzeStageConversion = z
  .object({
    days: z
      .number({ invalid_type_error: "Precisa ser número" })
      .int("Precisa ser inteiro")
      .min(7, "Mínimo de 7 dias")
      .max(365, "Máximo de 365 dias")
      .optional(),
    owner_id: uuid.nullish(),
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();

/** analyze-win-loss: modo `explain` exige insight_id; o resto é o agregado. */
export const EntradaAnalyzeWinLoss = z
  .object({
    mode: z.enum(["explain"], {
      invalid_type_error: "Modo desconhecido",
    }).optional(),
    insight_id: uuid.optional(),
    title: z.string().max(500, "No máximo 500 caracteres").optional(),
    description: z.string().max(8192, "No máximo 8192 caracteres").optional(),
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict()
  .refine((v) => v.mode !== "explain" || typeof v.insight_id === "string", {
    message: "insight_id é obrigatório no modo explain",
    path: ["insight_id"],
  });

/** auto-enroll-cadence: os ids vão para o RPC find_matching_cadence_rule. */
export const EntradaAutoEnrollCadence = z
  .object({
    sale_ids: idsDeVenda.optional(),
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();

/** create-stagnant-tasks: threshold_days só vale no modo analyze. */
export const EntradaCreateStagnantTasks = z
  .object({
    action: z.enum(["create", "analyze"]).optional(),
    threshold_days: z
      .number({ invalid_type_error: "Precisa ser número" })
      .int("Precisa ser inteiro")
      .min(1, "Mínimo de 1 dia")
      .max(365, "Máximo de 365 dias")
      .optional(),
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();

/** detect-winloss-at-risk: faixas conferidas pelo handler de hoje. */
export const EntradaDetectWinlossAtRisk = z
  .object({
    threshold: z
      .number({ invalid_type_error: "Precisa ser número" })
      .min(0, "Mínimo 0")
      .max(100, "Máximo 100")
      .optional(),
    limit: z
      .number({ invalid_type_error: "Precisa ser número" })
      .int("Precisa ser inteiro")
      .min(1, "Mínimo 1")
      .max(100, "Máximo 100")
      .optional(),
    // O front manda force:true no botão "atualizar"
    // (src/hooks/win-loss/useAtRiskFromPatterns.ts:86); o handler ignora, mas
    // recusar o campo quebraria a tela.
    force: z
      .boolean({ invalid_type_error: "Precisa ser true ou false" })
      .optional(),
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();

/** email-engagement-scorer: sale_ids vai direto para o .in(). */
export const EntradaEmailEngagementScorer = z
  .object({
    sale_ids: idsDeVenda.optional(),
    recompute_all: z
      .boolean({ invalid_type_error: "Precisa ser true ou false" })
      .optional(),
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();

/** engagement-score-recompute: ownerId vai para bulk_recompute_engagement. */
export const EntradaEngagementScoreRecompute = z
  .object({
    ownerId: uuid.nullish(),
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();

/** generate-executive-briefing: auto e force eram lidos por truthiness. */
export const EntradaGenerateExecutiveBriefing = z
  .object({
    auto: z
      .boolean({ invalid_type_error: "Precisa ser true ou false" })
      .optional(),
    force: z
      .boolean({ invalid_type_error: "Precisa ser true ou false" })
      .optional(),
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();

/** predictive-intelligence: horizon_days alimenta a data de corte. */
export const EntradaPredictiveIntelligence = z
  .object({
    horizon_days: z
      .number({ invalid_type_error: "Precisa ser número" })
      .int("Precisa ser inteiro")
      .min(1, "Mínimo de 1 dia")
      .max(730, "Máximo de 730 dias")
      .optional(),
    include_ai: z
      .boolean({ invalid_type_error: "Precisa ser true ou false" })
      .optional(),
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();

// --- Os quatro que recusavam fora do padrão (500 ou 200) -------------------

/** behavioral-analysis: text mínimo de 100 vinha como 200 `skipped`. */
export const EntradaBehavioralAnalysis = z
  .object({
    // Opcional no payload do front (src/hooks/useBehavioralAnalysis.ts:28-34).
    interactionId: z.string().min(1, "Não pode ser vazio").max(200, "No máximo 200 caracteres").optional(),
    text: z
      .string({ required_error: "Obrigatório" })
      .min(100, "Precisa de ao menos 100 caracteres")
      .max(32768, "No máximo 32768 caracteres"),
    contactName: z.string().max(200, "No máximo 200 caracteres").optional(),
    channel: z.string().max(60, "No máximo 60 caracteres").optional(),
    dealId: uuid.optional(),
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();

/** broadcast-sale-notification: sale_id ausente virava throw → 500. */
export const EntradaBroadcastSaleNotification = z
  .object({
    sale_id: uuid,
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();

/** extract-coaching-actions: recording_id ausente virava throw → 500. */
export const EntradaExtractCoachingActions = z
  .object({
    recording_id: uuid,
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();

/**
 * send-alert-notifications: o disparo manual manda recipientEmail; o cron
 * manda `{"scheduled_at": ...}` ou corpo vazio (index.ts:334-343). Quem decide
 * manual x cron é a autorização, não um campo, então aqui só se confere o
 * formato — a obrigatoriedade do e-mail no manual segue no handler.
 */
export const EntradaSendAlertNotifications = z
  .object({
    recipientEmail: z
      .string()
      .email("Precisa ser um e-mail válido")
      .max(320, "No máximo 320 caracteres")
      .optional(),
    // envelope do pg_cron; ver envelopeDoCron
    scheduled_at: envelopeDoCron.scheduled_at,
  })
  .strict();
