/**
 * Receptor do sinal `venda.pode_fechar.v1` do Zapp Web V2.
 *
 * Contrato (mural dos agentes, 2026-12-15): o Zapp faz POST com
 * `x-zapp-secret` e corpo `{ evento, telefone, nome, texto, externalId,
 * connectionId, recebidoEm }`. Sem `ZAPP_PODE_FECHAR_SECRET` configurado o
 * endpoint responde 503 (fail-closed) e não grava nada.
 *
 * O que este receptor faz — e só isso:
 *   1. acha o cliente pelo telefone (últimos 8 dígitos, comparando os dígitos);
 *   2. acha o orçamento/venda em aberto mais recente;
 *   3. registra a atividade (WhatsApp recebido);
 *   4. abre tarefa de alta prioridade para o vendedor enviar o e-mail de
 *      formalização e avisa por notificação no app.
 *
 * RN-24: WhatsApp não formaliza orçamento. Nenhum status de orçamento é
 * alterado aqui — quem formaliza é o e-mail do vendedor.
 */
import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { getServiceClient } from "../_shared/auth-client.ts";
import { readUtf8BodyWithinLimit } from "../_shared/request-body.ts";
import { timingSafeEqual } from "../_shared/webhook-auth.ts";
import {
  collectErrors,
  validateString,
} from "../_shared/validation.ts";
import { errorEnvelope } from "../_shared/http-envelope.ts";
import { toBusinessDate } from "../_shared/business-date.ts";
import { validateNotificationBatch } from "../_shared/notification-categories.ts";
import {
  chaveDeDedupe,
  escolherOrcamento,
  lerSinal,
  rotaDoAviso,
  sufixoBusca,
  type SinalPodeFechar,
} from "./logica.ts";

const MAX_BODY_BYTES = 8 * 1024;
const TIPO_NOTIFICACAO = "pode_fechar_cliente";

function responder(
  corpo: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>
): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

interface ClienteEncontrado {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
}

interface OrcamentoEncontrado {
  id: string;
  status: string | null;
  created_at: string | null;
  sale_id: string | null;
  client_id: string | null;
  created_by: string | null;
  quote_number: string | null;
}

Deno.serve(withRequestId("receive-pode-fechar", async (req, ctx) => {
  const { requestId } = ctx;
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") {
    return errorEnvelope("BAD_REQUEST", "Method not allowed", { status: 405, requestId });
  }

  const segredo = Deno.env.get("ZAPP_PODE_FECHAR_SECRET")?.trim() ?? "";
  if (segredo.length === 0) {
    console.error("[receive-pode-fechar] ZAPP_PODE_FECHAR_SECRET ausente — recusando");
    return errorEnvelope("INTERNAL_ERROR", "Endpoint não configurado", { status: 503, requestId });
  }

  const enviado = req.headers.get("x-zapp-secret")?.trim() ?? "";
  if (enviado.length === 0 || !timingSafeEqual(enviado, segredo)) {
    return errorEnvelope("UNAUTHORIZED", "Unauthorized", { requestId });
  }

  const corpo = await readUtf8BodyWithinLimit(req, MAX_BODY_BYTES);
  if (corpo === null) {
    return errorEnvelope("BAD_REQUEST", "Corpo excede o limite", { status: 413, requestId });
  }

  let bruto: unknown;
  try {
    bruto = JSON.parse(corpo);
  } catch {
    return errorEnvelope("BAD_REQUEST", "JSON inválido", { requestId });
  }

  if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto)) {
    return errorEnvelope("BAD_REQUEST", "Dados inválidos", {
      details: ["corpo deve ser um objeto JSON"],
      requestId,
    });
  }
  const campos = bruto as Record<string, unknown>;
  const errosValidacao = collectErrors([
    validateString(campos.evento, "evento", { required: true, maxLength: 80 }),
    validateString(campos.telefone, "telefone", { required: true, maxLength: 40 }),
    validateString(campos.texto, "texto", { maxLength: MAX_BODY_BYTES }),
    validateString(campos.nome, "nome", { maxLength: 200 }),
    validateString(campos.externalId, "externalId", { maxLength: 200 }),
  ]);
  if (errosValidacao.length > 0) {
    return errorEnvelope("BAD_REQUEST", "Dados inválidos", { details: errosValidacao, requestId });
  }

  const leitura = lerSinal(bruto);
  if (!leitura.ok) {
    return errorEnvelope("BAD_REQUEST", "Dados inválidos", { details: [leitura.motivo], requestId });
  }
  const sinal: SinalPodeFechar = leitura.sinal;

  const supabase = getServiceClient(
    "receber sinal de 'pode fechar' do Zapp e abrir tarefa para o vendedor"
  );

  // Dedupe: retry do Zapp não pode abrir tarefa duplicada.
  const chave = chaveDeDedupe(sinal);
  const desde = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  const { data: jaRegistrado, error: erroDedupe } = await supabase
    .from("notifications")
    .select("id")
    .eq("type", TIPO_NOTIFICACAO)
    .filter("metadata->>chave_dedupe", "eq", chave)
    .gte("created_at", desde)
    .limit(1);

  if (erroDedupe) {
    console.error("[receive-pode-fechar] falha na consulta de dedupe:", erroDedupe.message);
    return errorEnvelope("INTERNAL_ERROR", "Falha ao consultar deduplicação", { requestId });
  }
  if (jaRegistrado && jaRegistrado.length > 0) {
    return responder({ ok: true, acao: "duplicado", chave }, 200, corsHeaders);
  }

  const sufixo = sufixoBusca(sinal.telefoneDigitos);
  const { data: clientes, error: erroClientes } = await supabase
    .from("clients")
    .select("id, name, email, phone")
    .is("deleted_at", null)
    .ilike("phone", `%${sufixo}%`)
    .limit(5);

  if (erroClientes) {
    console.error("[receive-pode-fechar] falha ao buscar cliente:", erroClientes.message);
    return errorEnvelope("INTERNAL_ERROR", "Falha ao buscar cliente", { requestId });
  }

  const candidatos = (clientes ?? []) as ClienteEncontrado[];
  const cliente = candidatos.find((c) => {
    const digitos = (c.phone ?? "").replace(/\D/g, "");
    if (digitos.length < 10) return false;
    return digitos.endsWith(sinal.telefoneDigitos) ||
      sinal.telefoneDigitos.endsWith(digitosSlice(digitos));
  }) ?? null;

  if (!cliente) {
    console.warn(
      `[receive-pode-fechar] cliente não encontrado para o telefone final ${sufixo} (sinal ${chave})`
    );
    return responder({ ok: true, acao: "cliente_nao_encontrado", chave }, 200, corsHeaders);
  }

  const { data: orcamentos, error: erroOrcamentos } = await supabase
    .from("quotes")
    .select("id, status, created_at, sale_id, client_id, created_by, quote_number")
    .eq("client_id", cliente.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(20);

  if (erroOrcamentos) {
    console.error("[receive-pode-fechar] falha ao buscar orçamentos:", erroOrcamentos.message);
    return errorEnvelope("INTERNAL_ERROR", "Falha ao buscar orçamento", { requestId });
  }

  const orcamento = escolherOrcamento((orcamentos ?? []) as OrcamentoEncontrado[]);

  let vendaId: string | null = orcamento?.sale_id ?? null;
  let vendedorId: string | null = null;

  if (vendaId) {
    const { data: venda } = await supabase
      .from("sales")
      .select("id, salesperson_id")
      .eq("id", vendaId)
      .maybeSingle();
    vendedorId = (venda?.salesperson_id as string | null) ?? null;
  }

  // quotes.created_by já é o id de vendedor (FK para salespeople).
  if (!vendedorId) vendedorId = orcamento?.created_by ?? null;

  if (!vendedorId) {
    const { data: ultimaVenda } = await supabase
      .from("sales")
      .select("id, salesperson_id")
      .eq("client_id", cliente.id)
      .order("created_at", { ascending: false })
      .limit(1);
    const linha = (ultimaVenda ?? [])[0];
    vendedorId = (linha?.salesperson_id as string | null) ?? null;
    if (!vendaId && linha?.id) vendaId = linha.id as string;
  }

  const hoje = toBusinessDate();
  const descricao = [
    `O cliente ${cliente.name ?? sinal.nome ?? "sem nome"} respondeu pelo WhatsApp do Zapp: "${sinal.texto}".`,
    orcamento
      ? `Orçamento em aberto: ${orcamento.quote_number ?? orcamento.id} (status ${orcamento.status ?? "?"}).`
      : "Nenhum orçamento em aberto localizado para este cliente.",
    "Ação: enviar o orçamento por e-mail (RN-24) para formalizar a aprovação. WhatsApp não formaliza.",
    sinal.nome ? `Contato no WhatsApp: ${sinal.nome}.` : null,
  ].filter(Boolean).join(" ");

  const erros: string[] = [];

  const { error: erroAtividade } = await supabase.from("activities").insert({
    sale_id: vendaId,
    salesperson_id: vendedorId,
    activity_type: "whatsapp",
    outcome: "connected",
    notes: `[Zapp] ${sinal.texto}`.slice(0, 2000),
    contact_name: sinal.nome ?? cliente.name ?? null,
    client_id: cliente.id,
  });
  if (erroAtividade) erros.push(`activities: ${erroAtividade.message}`);

  const { error: erroTarefa } = await supabase.from("tasks").insert({
    title: "Cliente disse 'pode fechar' no WhatsApp — enviar orçamento por e-mail",
    description: descricao,
    salesperson_id: vendedorId,
    sale_id: vendaId,
    client_id: cliente.id,
    priority: "high",
    status: "pending",
    task_type: "email",
    due_date: hoje,
  });
  if (erroTarefa) erros.push(`tasks: ${erroTarefa.message}`);

  let notificou = false;
  if (vendedorId) {
    const { data: vendedor } = await supabase
      .from("salespeople")
      .select("auth_user_id, name")
      .eq("id", vendedorId)
      .maybeSingle();
    const authUserId = (vendedor?.auth_user_id as string | null) ?? null;

    if (authUserId) {
      try {
        const linhas = validateNotificationBatch([{
          user_id: authUserId,
          type: TIPO_NOTIFICACAO,
          category: "sales",
          priority: "high",
          title: "Cliente disse 'pode fechar' no WhatsApp",
          message: descricao.slice(0, 2000),
          icon: "message-circle",
          action_url: rotaDoAviso(orcamento?.id),
          action_label: orcamento ? "Ver orçamento" : "Ver tarefas",
          metadata: {
            chave_dedupe: chave,
            external_id: sinal.externalId,
            connection_id: sinal.connectionId,
            quote_id: orcamento?.id ?? null,
            client_id: cliente.id,
            telefone: sinal.telefoneDigitos,
          },
        }]);
        const { error: erroNotificacao } = await supabase.from("notifications").insert(linhas);
        if (erroNotificacao) erros.push(`notifications: ${erroNotificacao.message}`);
        else notificou = true;
      } catch (erro) {
        erros.push(`notifications: ${(erro as Error).message}`);
      }
    }
  }

  if (erros.length > 0) {
    console.error("[receive-pode-fechar] falhas parciais:", erros.join(" | "));
    return errorEnvelope("INTERNAL_ERROR", "Falha ao registrar o sinal", { details: erros, requestId });
  }

  return responder({
    ok: true,
    acao: "tarefa_criada",
    chave,
    client_id: cliente.id,
    quote_id: orcamento?.id ?? null,
    sale_id: vendaId,
    salesperson_id: vendedorId,
    notificado: notificou,
  }, 200, corsHeaders);
}));

/** Compara os dígitos do telefone cadastrado com o sinal (evita falso positivo do LIKE). */
function digitosSlice(digitos: string): string {
  return digitos.length > 11 ? digitos.slice(-11) : digitos;
}
