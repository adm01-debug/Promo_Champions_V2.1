import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { getCorsHeaders } from "../_shared/cors.ts";
import { ACAO_CONFIRMAR, confirmarItens } from "./confirmar-itens.ts";
import { validateWebhookPayload, WebhookContracts, validationFailureResponse } from "../_shared/webhook-validator.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { comRegistroDeEntradaWebhook } from "../_shared/webhook-inbound-log.ts";
import { detectFileSignature } from "../_shared/file-signature.ts";
import { enforceRateLimit } from "../_shared/rate-limit.ts";
import {
  mapQuoteStatus,
  mapToPipelineStatus,
  QUOTE_STATUS_VALIDOS,
} from "./status-mapping.ts";
import { garantirVinculoVendedorGifts } from "./vendedor-gifts.ts";
import { vinculoSinguDoOrcamento } from "./vinculo-singu.ts";
import { dadosDoPedido, dataDoEvento } from "./dados-pedido.ts";
import { espelharInbound } from "./mirror-inbound.ts";
import { ACAO_LISTAR_CADENCIAS, aplicarCadenciaEscolhida, listarCadencias } from "./cadencia-escolhida.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const syncApiKey = Deno.env.get("QUOTE_SYNC_API_KEY") ?? "";

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

// ── Types ─────────────────────────────────────────────────────────────
interface IncomingQuoteItem {
  product_id?: string;
  product_name: string;
  product_sku?: string;
  quantity: number;
  unit_price: number;
  subtotal?: number;
  color_name?: string;
  personalizations?: Record<string, unknown>[];
}

interface IncomingQuote {
  id: string;
  quote_number: string;
  client_id?: string | null;
  singu_empresa_id?: string | null;
  singu_contato_id?: string | null;
  client_name: string;
  client_company?: string | null;
  client_cnpj?: string | null;
  pedido?: Record<string, unknown> | null;
  client_email?: string | null;
  client_phone?: string | null;
  seller_id?: string | null;
  seller_name?: string | null;
  seller_email?: string | null;
  status: string;
  subtotal?: number;
  discount_percent?: number;
  discount_amount?: number;
  total: number;
  notes?: string | null;
  valid_until?: string | null;
  champions_cadencia_id?: string | null;
  items: IncomingQuoteItem[];
  created_at?: string;
}

// ── Status mapping ──────────────────────────────────────────────────
// O mapa vive em status-mapping.ts para ser testável sem subir o Deno.serve.

// ── Helper: constant-time-ish string compare ──────────────────────
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(comRegistroDeEntradaWebhook({ source: "gift_store" }, withRequestId("receive-quote-webhook", async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Rate-limit por IP antes de qualquer trabalho — este endpoint é público e não tem HMAC.
  const rl = enforceRateLimit(req, {
    name: "receive-quote-webhook",
    limit: 300,
    windowSeconds: 60,
    bypassAuthenticated: false,
  });
  if (rl) return rl;

  // ── Auth obrigatória ─────────────────────────────────────────────
  if (!syncApiKey) {
    console.error("[receive-quote-webhook] chave de sincronização de cotações não configurada");
    return new Response(
      JSON.stringify({ error: "webhook_unavailable" }),
      { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": "3600" } }
    );
  }

  const apiKey = req.headers.get("x-api-key") ?? "";
  if (!apiKey || !safeEqual(apiKey, syncApiKey)) {
    console.warn("[receive-quote-webhook] unauthorized request (missing/invalid x-api-key)");
    return new Response(
      JSON.stringify({ error: "Unauthorized: invalid or missing x-api-key" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  let logId: string | undefined;

  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid JSON body" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Confirmação de valor de um orçamento que já está aqui: não traz o orçamento, só os itens.
    if ((rawBody as { action?: unknown } | null)?.action === ACAO_CONFIRMAR) {
      const r = await confirmarItens(supabase, rawBody);
      return new Response(JSON.stringify(r.corpo), {
        status: r.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // O Gifts pede as cadências para o vendedor escolher antes de enviar.
    if ((rawBody as { action?: unknown } | null)?.action === ACAO_LISTAR_CADENCIAS) {
      const r = await listarCadencias(supabase);
      return new Response(JSON.stringify(r.corpo), {
        status: r.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Contract validation
    const validation = validateWebhookPayload(WebhookContracts.quoteSync, rawBody, "1.3.0");
    if (!validation.success) {
      return validationFailureResponse(validation, { requestId: ctx.requestId, corsHeaders });
    }

    const { action, quote, pdf_base64, timestamp } = validation.data as {
      action: string;
      quote: IncomingQuote;
      pdf_base64?: string;
      timestamp?: string;
    };

    console.info(`[receive-quote-webhook] action=${action} quote_number=${quote.quote_number} ts=${timestamp}`);

    // ── Deduplicação ─────────────────────────────────────────────
    const correlationKey = `gift_store:${action}:${quote.id}:${timestamp ?? ""}`;
    const { data: dedupeReservation, error: dedupeErr } = await supabase
      .from("webhook_inbound_dedupe")
      .insert({ correlation_key: correlationKey, event: action, source: "gift_store", payload: quote as unknown as Record<string, unknown> })
      .select("id")
      .single();

    if (dedupeErr) {
      if ((dedupeErr as { code?: string }).code === "23505") {
        console.info("[receive-quote-webhook] duplicate_ignored", { correlationKey });
        return new Response(
          JSON.stringify({ status: "duplicate_ignored", correlation_key: correlationKey }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      console.error("[receive-quote-webhook] dedupe_insert_failed", { error: dedupeErr.message });
      // non-duplicate error: proceed without blocking (fail-open to avoid losing events)
    }

    // ── Log inicial ───────────────────────────────────────────────
    const { data: logData, error: logErr } = await supabase
      .from("quote_sync_logs")
      .insert({
        source: "gift_store",
        external_quote_id: quote.id,
        quote_number: quote.quote_number,
        action,
        details: quote as unknown as Record<string, unknown>,
        status: "processing",
      })
      .select("id")
      .single();

    if (logErr) {
      console.error("[receive-quote-webhook] log insert failed:", logErr);
    } else {
      logId = logData?.id;
    }

    try {
      const mappedStatus = mapQuoteStatus(quote.status);
      // Status desconhecido é recusado, não adivinhado: um valor novo do
      // parceiro cairia num padrão permissivo e viraria venda ganha sem erro.
      if (mappedStatus === null) {
        const aviso =
          `status de cotação desconhecido: "${quote.status}". ` +
          `Aceitos: ${QUOTE_STATUS_VALIDOS.join(", ")}`;
        if (logId) {
          await supabase
            .from("quote_sync_logs")
            .update({ status: "failed", error_message: aviso })
            .eq("id", logId);
        }
        return new Response(
          JSON.stringify({
            error: "unsupported_quote_status",
            message: aviso,
            accepted_statuses: QUOTE_STATUS_VALIDOS,
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      const pipelineStatus = mapToPipelineStatus(mappedStatus);
      const now = new Date().toISOString();

      // ── Resumo de produtos para sales.product_name ───────────
      const productSummary = quote.items
        .slice(0, 3)
        .map((i) => `${i.product_name} (x${i.quantity})`)
        .join(", ");
      const productName =
        quote.items.length > 3
          ? `${productSummary} +${quote.items.length - 3} itens`
          : productSummary || `Orçamento ${quote.quote_number}`;

      // ── Vendedor do Gifts → vendedor do CRM (external_seller_map) ──
      // A RPC só acha o dono do orçamento pelo vínculo; sem ele, orçamento e
      // venda entravam sem vendedor. Não bloqueia: falha só fica no log.
      const vinculoVendedor = await garantirVinculoVendedorGifts(
        supabase,
        quote.seller_id,
        quote.seller_email,
      );
      if (vinculoVendedor !== "ja_vinculado" && vinculoVendedor !== "vinculado") {
        console.warn(`[receive-quote-webhook] vendedor do Gifts sem vinculo: ${vinculoVendedor} (quote ${quote.quote_number})`);
      }

      // Espelho em `quotes_inbound`: é o que o painel de vínculo de vendedor
      // lê. Sem ele, vendedor com e-mail fora do CRM entra sem dono e não
      // aparece para vincular à mão. Não bloqueia o orçamento.
      const espelho = await espelharInbound(
        supabase,
        {
          quote_id: quote.id,
          quote_number: quote.quote_number,
          status: quote.status,
          client_name: quote.client_name,
          total: quote.total,
          seller_id: quote.seller_id,
          seller_email: quote.seller_email,
          updated_at: timestamp ?? null,
        },
        { event: action, correlationKey },
      );
      if (espelho === "erro") {
        console.warn(`[receive-quote-webhook] espelho inbound falhou (quote ${quote.quote_number})`);
      }

      // ── Escrita atômica: cliente + quote + quote_items + sale ──
      // Toda a mutação roda em UMA transação dentro da RPC
      // sync_quote_from_webhook: falha em qualquer etapa faz rollback
      // completo, e o retry do emissor reaplica o payload inteiro.
      // quote_sync_logs fica fora da transação para registrar falhas.
      const { data: syncResult, error: syncErr } = await supabase.rpc(
        "sync_quote_from_webhook",
        {
          p_external_quote_id: quote.id,
          p_quote_number: quote.quote_number,
          p_title: `Orçamento ${quote.quote_number}`,
          p_description: quote.notes ?? null,
          p_client_name: quote.client_name,
          p_client_email: quote.client_email ?? null,
          p_client_phone: quote.client_phone ?? null,
          p_seller_name: quote.seller_name ?? null,
          p_external_seller_id: quote.seller_id ?? null,
          p_status: mappedStatus,
          p_pipeline_status: pipelineStatus,
          p_total_value: quote.total,
          p_subtotal: quote.subtotal ?? quote.total,
          p_discount_percent: quote.discount_percent ?? 0,
          p_discount_amount: quote.discount_amount ?? 0,
          p_items: quote.items ?? [],
          p_valid_until: quote.valid_until ?? null,
          p_notes: quote.notes ?? null,
          p_sent_at: mappedStatus === "sent" ? now : null,
          p_approved_at: mappedStatus === "approved" ? now : null,
          p_rejected_at: mappedStatus === "rejected" ? now : null,
          p_quote_created_at: quote.created_at ?? null,
          p_sale_product_name: productName,
        },
      );
      if (syncErr) throw syncErr;

      const quoteId = syncResult.quote_id as string;
      const saleId = (syncResult.sale_id ?? null) as string | null;
      const clientId = (syncResult.client_id ?? null) as string | null;
      const salespersonId = (syncResult.salesperson_id ?? null) as string | null;
      if ((syncResult.itens_sem_produto ?? 0) > 0) {
        console.warn(
          `[receive-quote-webhook] ${syncResult.itens_sem_produto} item(ns) com product_id sem match em products (quote ${quoteId})`,
        );
      }
      console.info(`[receive-quote-webhook] synced quote ${quoteId} (sale ${saleId ?? "—"})`);

      // Aprovação que esperava valor: se veio tudo confirmado e com o mesmo total, ela se completa.
      const { error: esperaErr } = await supabase.rpc("orcamento_confirmar_itens" as never, {
        p_external_quote_id: quote.id,
        p_itens: null,
      } as never);
      if (esperaErr && esperaErr.code !== "PGRST202") throw esperaErr;

      // ── Vínculo com o cadastro do Singu ───────────────────────
      // Grava só o que veio: reenvio sem os campos não apaga o vínculo.
      // Falha aqui não derruba o sync (o orçamento já está gravado).
      const vinculoSingu = vinculoSinguDoOrcamento(quote);
      if (vinculoSingu) {
        const { error: vincErr } = await supabase
          .from("quotes")
          .update(vinculoSingu)
          .eq("id", quoteId);
        if (vincErr) {
          console.warn(
            `[receive-quote-webhook] vínculo Singu não gravado (quote ${quoteId}): ${vincErr.message}`,
          );
        }
      }

      // ── Dados do pedido para os outros setores ────────────────
      // Mesma regra do vínculo: só o que veio, e a falha não derruba o sync.
      // Uma gravação por dado: a data não leva o bloco junto se falhar.
      const avisos: string[] = [];
      const dataEvento = dataDoEvento(quote.pedido?.data_evento);
      if (dataEvento === undefined) avisos.push("quote.pedido.data_evento ignorada: use uma data real, AAAA-MM-DD");
      const pedido = dadosDoPedido(quote);
      for (const dados of [pedido && { dados_pedido: pedido }, dataEvento && { data_evento: dataEvento }]) {
        if (!dados) continue;
        const { error: pedErr } = await supabase.from("quotes").update(dados).eq("id", quoteId);
        if (pedErr) {
          avisos.push(`quote.pedido: ${Object.keys(dados).join(", ")} não foi gravado`);
          console.warn(`[receive-quote-webhook] dados do pedido não gravados (quote ${quoteId}): ${pedErr.message}`);
        }
      }

      // ── Cadência escolhida pelo vendedor ──────────────────────
      if (quote.champions_cadencia_id) {
        const aviso = await aplicarCadenciaEscolhida(supabase, quoteId, quote.champions_cadencia_id);
        if (aviso) avisos.push(aviso);
      }

      // ── Upload de PDF com limite ──────────────────────────────
      if (pdf_base64) {
        try {
          const approxBytes = Math.floor((pdf_base64.length * 3) / 4);
          if (approxBytes > MAX_PDF_BYTES) {
            console.warn(`[receive-quote-webhook] PDF excede limite (${approxBytes} bytes) — ignorando upload`);
          } else {
            const binaryStr = atob(pdf_base64);
            const bytes = new Uint8Array(binaryStr.length);
            for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
            // Magic bytes: só gravar se for PDF de verdade.
            if (detectFileSignature(bytes) !== 'pdf') {
              console.warn(`[receive-quote-webhook] pdf_base64 rejeitado — assinatura não é %PDF`);
            } else {
            // Bucket é PRIVADO: a política de leitura exige o auth.uid() do
            // dono como primeiro segmento do path ({owner}/proposta-N.pdf).
            let ownerFolder: string | null = null;
            if (salespersonId) {
              const { data: sp } = await supabase
                .from("salespeople")
                .select("auth_user_id")
                .eq("id", salespersonId)
                .maybeSingle();
              if (sp?.auth_user_id) ownerFolder = sp.auth_user_id;
            }
            // Sem vendedor vinculado, tenta o criador da cotação — criado por
            // sync guarda salespeople.id, então resolve para auth_user_id.
            // Fallback "unassigned/": legível por admin/manager (a policy só
            // exige dono OU gestor).
            if (!ownerFolder) {
              const { data: q } = await supabase
                .from("quotes")
                .select("created_by")
                .eq("id", quoteId)
                .maybeSingle();
              if (q?.created_by) {
                const { data: sp2 } = await supabase
                  .from("salespeople")
                  .select("auth_user_id")
                  .eq("id", q.created_by)
                  .maybeSingle();
                ownerFolder = sp2?.auth_user_id ?? null;
              }
            }
            // quote.id no nome: mesmo quote_number em cotações distintas não
            // pode se sobrescrever via upsert; retry da mesma cotação reusa.
            const pdfPath = `${ownerFolder ?? "unassigned"}/proposta-${quote.quote_number.replace(/[^a-zA-Z0-9-_]/g, "-")}-${quoteId}.pdf`;
            const { error: uploadErr } = await supabase.storage
              .from("quote-pdfs")
              .upload(pdfPath, bytes, { contentType: "application/pdf", upsert: true });
            if (uploadErr) {
              console.error("[receive-quote-webhook] PDF upload error:", uploadErr);
            } else {
              // Bucket quote-pdfs é PRIVADO: a URL pública (getPublicUrl) retorna
              // 404. Front (QuoteDetailDialog) e send-quote-to-client extraem o
              // path via regex /\/quote-pdfs\/(.+)$/ e assinam createSignedUrl na
              // hora. Gravamos o path embutido no formato /quote-pdfs/, sem depender
              // de domínio fixo — assim o regex casá e a assinatura funciona.
              const pdfUrlPath = `${supabaseUrl}/storage/v1/object/public/quote-pdfs/${pdfPath}`;
              await supabase.from("quotes").update({ pdf_url: pdfUrlPath }).eq("id", quoteId);
            }
            }
          }
        } catch (pdfErr) {
          console.error("[receive-quote-webhook] PDF processing error:", pdfErr);
        }
      }

      // ── Sucesso ───────────────────────────────────────────────
      if (logId) {
        await supabase
          .from("quote_sync_logs")
          .update({ status: "success" })
          .eq("id", logId);
      }

      return new Response(
        JSON.stringify({
          success: true,
          ...(avisos.length > 0 ? { avisos } : {}),
          quote_id: quoteId,
          sale_id: saleId,
          client_id: clientId,
          salesperson_id: salespersonId,
          status: mappedStatus,
          pipeline_status: pipelineStatus,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } catch (processingError) {
      const errMsg = processingError instanceof Error ? processingError.message : "Unknown error";
      console.error("[receive-quote-webhook] processing error:", processingError);

      if (logId) {
        await supabase
          .from("quote_sync_logs")
          .update({ status: "failed", error_message: errMsg })
          .eq("id", logId);
      }

      // Release dedupe reservation so a legitimate retry can be reprocessed
      if (dedupeReservation?.id) {
        await supabase.from("webhook_inbound_dedupe").delete().eq("id", dedupeReservation.id);
      }

      return new Response(
        JSON.stringify({ error: errMsg }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("[receive-quote-webhook] fatal error:", error);
    return new Response(
      JSON.stringify({ error: errMsg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
})));
