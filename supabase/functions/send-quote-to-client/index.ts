import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { escapeHtml } from "../_shared/html-escape.ts";
import { getServiceClient, getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { extrairCaminhoPdf } from "../_shared/quote-pdf-url.ts";
import { assuntoDaProposta } from "./assunto.ts";

interface SendQuoteRequest {
  quote_id: string;
  channels?: Array<"email" | "whatsapp">;
  custom_message?: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(withRequestId("send-quote-to-client", async (req, _ctx) => {
  const responseCorsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: responseCorsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });
  }

  // JWT validado com a anon key; nunca use service_role para autenticar o chamador.
  let auth: Awaited<ReturnType<typeof getUserClient>>;
  try {
    auth = await getUserClient(req);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
      });
    }
    console.error("[send-quote-to-client] falha ao validar JWT:", error);
    return new Response(JSON.stringify({ error: "Falha ao validar autenticação" }), {
      status: 500,
      headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });
  }

  let body: SendQuoteRequest;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!body.quote_id || typeof body.quote_id !== "string" || !UUID_RE.test(body.quote_id)) {
    return new Response(JSON.stringify({ error: "quote_id é obrigatório" }), {
      status: 400,
      headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });
  }

  const channels = body.channels && body.channels.length > 0 ? body.channels : ["email"];

  // A primeira consulta respeita RLS e evita buscar um orçamento de terceiro
  // com service_role antes de saber se o chamador pode acessá-lo.
  const { data: authorizedQuote, error: authorizedQuoteErr } = await auth.client
    .from("quotes")
    .select("id, created_by")
    .eq("id", body.quote_id)
    .maybeSingle();

  if (authorizedQuoteErr) {
    console.error("[send-quote-to-client] falha ao autorizar orçamento:", authorizedQuoteErr);
    return new Response(JSON.stringify({ error: "Não foi possível confirmar as permissões" }), {
      status: 503,
      headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!authorizedQuote) {
    return new Response(JSON.stringify({ error: "Orçamento não encontrado" }), {
      status: 404,
      headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });
  }

  // Só cria o cliente privilegiado depois de validar JWT e autorização via RLS.
  const svcSupabase = getServiceClient(
    "send-quote-to-client lê o orçamento e registra os resultados de entrega",
  );

  const { data: quote, error: quoteErr } = await svcSupabase
    .from("quotes")
    .select("id, quote_number, client_name, client_email, client_phone, total_value, valid_until, pdf_url, client_id, notes, created_by")
    .eq("id", body.quote_id)
    .maybeSingle();

  if (quoteErr || !quote) {
    return new Response(JSON.stringify({ error: "Orçamento não encontrado" }), {
      status: 404,
      headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });
  }

  // Alinhado às policies de quotes: dono (salesperson), admin ou manager.
  // A checagem é explícita porque as operações posteriores usam service_role.
  const { data: isAdminOrManager, error: roleErr } = await auth.client.rpc(
    "is_admin_or_manager" as never,
    { _user_id: auth.userId } as never,
  );
  if (roleErr) {
    console.error("[send-quote-to-client] falha ao verificar role:", roleErr);
    return new Response(JSON.stringify({ error: "Não foi possível confirmar as permissões" }), {
      status: 503,
      headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!isAdminOrManager) {
    const { data: salesperson, error: salespersonErr } = await svcSupabase
      .from("salespeople")
      .select("id")
      .eq("auth_user_id", auth.userId)
      .eq("is_active", true)
      .maybeSingle();

    if (salespersonErr) {
      console.error("[send-quote-to-client] falha ao verificar dono do orçamento:", salespersonErr);
      return new Response(JSON.stringify({ error: "Não foi possível confirmar as permissões" }), {
        status: 503,
        headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!salesperson || salesperson.id !== quote.created_by) {
      return new Response(JSON.stringify({ error: "Sem permissão para enviar este orçamento" }), {
        status: 403,
        headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
      });
    }
  }

  // Validade padrão e pedido mínimo ANTES do e-mail: a mensagem precisa sair com a
  // data, e o bloqueio não adianta depois que o cliente já recebeu a proposta.
  const { data: preparo, error: preparoErr } = await svcSupabase.rpc(
    "orcamento_preparar_envio" as never,
    { p_quote_id: body.quote_id } as never,
  );
  // PGRST202 = função publicada antes da migration 20270331000000: segue como era.
  if (preparoErr && preparoErr.code !== "PGRST202") {
    console.error("[send-quote-to-client] falha ao conferir as regras do orçamento:", preparoErr);
    return new Response(
      JSON.stringify({ error: "Não foi possível conferir as regras do orçamento" }),
      { status: 503, headers: { ...responseCorsHeaders, "Content-Type": "application/json" } },
    );
  }
  const regras = preparo as {
    valid_until: string | null;
    pedido_minimo: number;
    bloqueado: boolean;
  } | null;
  if (regras?.bloqueado) {
    const minimo = Number(regras.pedido_minimo).toFixed(2).replace(".", ",");
    return new Response(
      // 200 com success:false, como nas outras recusas de envio desta função: a tela
      // lê o motivo no corpo.
      JSON.stringify({
        success: false,
        channels: {},
        motivo: `abaixo do pedido mínimo de R$ ${minimo}`,
      }),
      { status: 200, headers: { ...responseCorsHeaders, "Content-Type": "application/json" } },
    );
  }
  if (regras) quote.valid_until = regras.valid_until;

  const results: Record<string, unknown> = {};

  // Gerar signed URL (30 dias) se houver PDF.
  //
  // NUNCA caia de volta para `quote.pdf_url`: o bucket `quote-pdfs` é privado
  // (supabase/schema.sql, bucket criado com `public` = false; migration
  // 20260402110607 fez `UPDATE storage.buckets SET public = false`) e
  // `pdf_url` guarda o endereço no formato
  // `/storage/v1/object/public/quote-pdfs/...`, que com bucket privado responde
  // 404. O fallback antigo mandava link morto ao cliente por e-mail e WhatsApp
  // registrando só um `console.warn` — ninguém ficava sabendo.
  //
  // DECISÃO: falha ao assinar NÃO aborta o envio. A mensagem sem link ainda tem
  // valor comercial (valor, validade e a mensagem do vendedor) e o cliente pode
  // pedir o PDF ao vendedor; abortar deixaria a proposta parada por um problema
  // de storage. Em troca, o chamador distingue os dois casos pela resposta:
  // `pdf_attached` (boolean) e `pdf_error` (motivo, ou null).
  let signedPdfUrl: string | null = null;
  let pdfError: string | null = null;
  if (quote.pdf_url) {
    try {
      const pdfPath = extrairCaminhoPdf(String(quote.pdf_url));
      if (!pdfPath) {
        pdfError = "pdf_url fora do padrão do bucket quote-pdfs";
      } else {
        const { data: signed, error: signErr } = await svcSupabase.storage
          .from("quote-pdfs")
          .createSignedUrl(pdfPath, 60 * 60 * 24 * 30);
        if (signErr || !signed?.signedUrl) {
          pdfError = signErr?.message ?? "createSignedUrl não devolveu URL";
        } else {
          signedPdfUrl = signed.signedUrl;
        }
      }
    } catch (e) {
      pdfError = e instanceof Error ? e.message : String(e);
    }

    if (pdfError) {
      // `error`, não `warn`: o cliente recebe a proposta sem o PDF.
      console.error("[send-quote-to-client] PDF não anexado, enviando sem link:", {
        quote_id: body.quote_id,
        motivo: pdfError,
      });
    }
  }

  // Fallback de contato: cotações manuais não preenchem client_email/
  // client_phone — resolve pelo cadastro do cliente vinculado.
  let clientEmail = quote.client_email as string | null;
  let clientPhone = quote.client_phone as string | null;
  if ((!clientEmail || !clientPhone) && quote.client_id) {
    const { data: cli } = await svcSupabase
      .from("clients")
      .select("email, phone")
      .eq("id", quote.client_id)
      .maybeSingle();
    clientEmail = clientEmail ?? cli?.email ?? null;
    clientPhone = clientPhone ?? cli?.phone ?? null;
  }

  const pdfLine = signedPdfUrl ? `\n\nAcesse a proposta: ${signedPdfUrl}` : "";
  const customLine = body.custom_message ? `\n\n${body.custom_message}` : "";

  // ── Email ──
  if (channels.includes("email") && clientEmail) {
    try {
      const emailPayload = {
        to: clientEmail,
        // RN-24: o código [ORC-...] no assunto casa a resposta do cliente com o orçamento.
        subject: assuntoDaProposta(quote.quote_number, quote.id),
        html: `<p>Olá ${escapeHtml(quote.client_name) || "cliente"},</p>
               <p>Segue sua proposta no valor de <strong>R$ ${Number(quote.total_value).toFixed(2)}</strong>.</p>
               ${quote.valid_until ? `<p>Válida até ${new Date(quote.valid_until).toLocaleDateString("pt-BR")}.</p>` : ""}
               ${signedPdfUrl ? `<p><a href="${escapeHtml(signedPdfUrl)}">Acessar proposta em PDF</a></p>` : ""}
               ${body.custom_message ? `<p>${escapeHtml(body.custom_message)}</p>` : ""}`,
      };

      const { data, error } = await svcSupabase.functions.invoke("send-transactional-email", {
        body: emailPayload,
      });
      results.email = error ? { error: error.message } : { ok: true, data };
    } catch (e) {
      results.email = { error: e instanceof Error ? e.message : String(e) };
    }
  } else if (channels.includes("email")) {
    results.email = { skipped: "sem client_email" };
  }

  // ── WhatsApp ──
  if (channels.includes("whatsapp") && clientPhone) {
    try {
      const msg = `Olá ${quote.client_name || "cliente"}! Sua proposta ${quote.quote_number} está pronta.\nValor: R$ ${Number(quote.total_value).toFixed(2)}${pdfLine}${customLine}`;
      const { data, error } = await svcSupabase.functions.invoke("send-multichannel-message", {
        body: {
          ownerId: auth.userId,
          channel: "whatsapp",
          to: clientPhone,
          body: msg,
        },
      });
      const result = data as { ok?: boolean; error?: string } | null;
      results.whatsapp = error
        ? { error: error.message }
        : result?.ok
          ? { ok: true, data: result }
          : { error: result?.error ?? "multichannel_send_failed" };
    } catch (e) {
      results.whatsapp = { error: e instanceof Error ? e.message : String(e) };
    }
  } else if (channels.includes("whatsapp")) {
    results.whatsapp = { skipped: "sem client_phone" };
  }

  // ── Marcar como enviado ──
  const anySuccess = Object.values(results).some(
    (r) => typeof r === "object" && r !== null && "ok" in (r as object)
  );

  if (anySuccess) {
    await svcSupabase
      .from("quotes")
      .update({ status: "sent", sent_at: new Date().toISOString() })
      .eq("id", body.quote_id);

    // Log em client_interactions (se cliente existir).
    //
    // As colunas reais da tabela sao `type` (NOT NULL) e `content`: gravar
    // `interaction_type`/`notes` fazia o PostgREST recusar a linha inteira, e
    // como o retorno nao era desestruturado o erro sumia. Resultado: a Timeline
    // do cliente (src/components/clients/ClientTimeline.tsx) nunca mostrava a
    // proposta enviada. `type: "proposal"` e o vocabulario que essa Timeline ja
    // conhece (icone + rotulo "Proposta"), por isso nao foi inventado um tipo novo.
    if (quote.client_id) {
      const { error: interactionError } = await svcSupabase
        .from("client_interactions")
        .insert({
          client_id: quote.client_id,
          user_id: auth.userId,
          type: "proposal",
          content:
            `Proposta ${quote.quote_number} enviada via ${channels.join(", ")}`,
          metadata: {
            quote_id: body.quote_id,
            quote_number: quote.quote_number,
            channels,
            pdf_attached: signedPdfUrl !== null,
          },
        });

      if (interactionError) {
        // Nao derruba o envio: a proposta ja saiu. So deixa rastro de que o
        // registro da interacao falhou, em vez de engolir o erro.
        console.error("client_interactions insert falhou", interactionError);
      }
    }
  }

  return new Response(
    JSON.stringify({
      success: anySuccess,
      channels: results,
      pdf_url: signedPdfUrl,
      // Deixa explícito para o chamador se o link foi anexado às mensagens.
      pdf_attached: signedPdfUrl !== null,
      pdf_error: pdfError,
    }),
    { status: 200, headers: { ...responseCorsHeaders, "Content-Type": "application/json" } }
  );
}));
