// Cadência de follow-up que o vendedor escolheu no Gifts (contrato orcamento.enviado, ids.champions_cadencia_id;
// decisão do dono em 14/12/2026). Sem escolha, o banco aplica a padrão e abre a tarefa para o vendedor revisar.
// Contrato com o Gifts: docs/contratos/cadencia-do-orcamento.md.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";

export const ACAO_LISTAR_CADENCIAS = "list_cadences";

/** Título da tarefa aberta por public.auto_enroll_quote_cadence quando o orçamento sai sem escolha. */
const TAREFA_DE_ESCOLHA = "Escolher a cadência de follow-up";
/** Cadência sem tipo serve a qualquer uso; a de prospecção não serve a orçamento. */
const serveAOrcamento = (tipo?: string | null) => !tipo || tipo === "quote_followup";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** As cadências que o vendedor pode escolher: ativas e de follow-up de orçamento, como na tela do Champions. */
export async function listarCadencias(
  supabase: SupabaseClient,
): Promise<{ status: number; corpo: Record<string, unknown> }> {
  const { data, error } = await supabase.rpc("cadencias_ativas_para_gifts" as never);
  if (error) {
    console.error("[receive-quote-webhook] lista de cadências falhou", error);
    return { status: 500, corpo: { error: "internal" } };
  }
  const todas = (data ?? []) as { tipo?: string | null }[];
  return {
    status: 200,
    corpo: { success: true, cadencias: todas.filter((c) => serveAOrcamento(c.tipo)) },
  };
}

/**
 * Liga a cadência escolhida ao orçamento já gravado. Devolve o aviso para o Gifts, ou `null` se deu certo.
 *
 * O orçamento que chega já enviado entra na cadência padrão no mesmo instante (gatilho do banco). Aqui a
 * padrão é trocada pela escolhida, desde que nenhum contato tenha saído: trocar depois repetiria a
 * primeira mensagem ao cliente.
 */
export async function aplicarCadenciaEscolhida(
  supabase: SupabaseClient,
  quoteId: string,
  escolhida: string,
): Promise<string | null> {
  const campo = "quote.champions_cadencia_id";
  const falhou = (erro: { message: string }) => {
    console.warn(`[receive-quote-webhook] cadência escolhida não aplicada (quote ${quoteId}): ${erro.message}`);
    return `${campo} não foi aplicada`;
  };

  if (!UUID.test(escolhida)) return `${campo} ignorada: não é um id de cadência`;
  const { data: cadencia, error: cadErr } = await supabase
    .from("cadences").select("id, cadence_type")
    .eq("id", escolhida).eq("is_active", true).is("arquivada_em", null)
    .maybeSingle();
  if (cadErr) return falhou(cadErr);
  if (!cadencia || !serveAOrcamento(cadencia.cadence_type)) {
    return `${campo} ignorada: cadência inexistente, fora de uso ou que não é de orçamento`;
  }

  const { data: orcamento, error: orcErr } = await supabase
    .from("quotes").select("status, cadencia_id").eq("id", quoteId).single();
  if (orcErr) return falhou(orcErr);
  if (orcamento.cadencia_id === escolhida) return null;
  if (orcamento.cadencia_id && orcamento.status !== "draft") {
    return `${campo} ignorada: o orçamento já saiu com outra cadência; a troca é feita no Champions`;
  }

  const { data: matriculas, error: matErr } = await supabase
    .from("prospect_cadences").select("id, cadence_id, status").eq("quote_id", quoteId);
  if (matErr) return falhou(matErr);
  const abertas = (matriculas ?? []).filter((m) => m.status === "active" || m.status === "paused");
  const outras = abertas.filter((m) => m.cadence_id !== escolhida).map((m) => m.id as string);

  if (outras.length > 0) {
    const { data: feitas, error: feitasErr } = await supabase
      .from("cadence_tasks").select("id")
      // chunked-in-lint-ignore-next-line -- um orçamento tem uma ou duas matrículas abertas
      .in("prospect_cadence_id", outras).neq("status", "pending").limit(1);
    if (feitasErr) return falhou(feitasErr);
    if ((feitas ?? []).length > 0) {
      return `${campo} ignorada: o follow-up deste orçamento já começou; a troca é feita no Champions`;
    }
  }

  const { error: gravaErr } = await supabase
    .from("quotes").update({ cadencia_id: escolhida }).eq("id", quoteId);
  if (gravaErr) return falhou(gravaErr);

  // Rascunho: a escolha fica guardada e o banco a usa no envio. Follow-up já encerrado não reabre.
  const semMatricula = orcamento.status === "sent" && (matriculas ?? []).length === 0;
  if (outras.length > 0 || semMatricula) {
    // A nova entra antes de a padrão sair: se falhar no meio, o cliente não fica sem follow-up.
    if (!abertas.some((m) => m.cadence_id === escolhida)) {
      const { error: entraErr } = await supabase.rpc("enroll_quote_in_cadence" as never, {
        _quote_id: quoteId,
        _cadence_id: escolhida,
      } as never);
      if (entraErr) return falhou(entraErr);
    }
    if (outras.length > 0) {
      const { error: saiErr } = await supabase
        .from("prospect_cadences")
        .update({ status: "cancelled", completed_at: new Date().toISOString() })
        // chunked-in-lint-ignore-next-line -- idem
        .in("id", outras);
      if (saiErr) return falhou(saiErr);
    }
  }

  // Já não há o que escolher: a tarefa aberta pelo envio sem escolha sai da lista do vendedor.
  const { error: tarefaErr } = await supabase
    .from("tasks").update({ status: "cancelled" })
    .eq("title", TAREFA_DE_ESCOLHA).eq("status", "pending").like("description", `%${quoteId}%`);
  return tarefaErr ? falhou(tarefaErr) : null;
}
