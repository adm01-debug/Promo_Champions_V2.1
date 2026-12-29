import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  mapQuoteStatus,
  mapToPipelineStatus,
  PIPELINE_STATUS_MAP,
  QUOTE_STATUS_MAP,
  QUOTE_STATUS_VALIDOS,
} from "./status-mapping.ts";

// ── status conhecidos ────────────────────────────────────────────────
// Um caso por status que o parceiro pode enviar. Se o Promo Gifts mudar o
// vocabulário, é aqui que o teste precisa mudar — de propósito.

Deno.test("mapeia cada status externo conhecido para o interno esperado", () => {
  const esperado: Record<string, string> = {
    draft: "draft",
    sent: "sent",
    pending: "draft",
    approved: "approved",
    accepted: "approved",
    rejected: "rejected",
    declined: "rejected",
    expired: "expired",
    cancelled: "rejected",
  };
  for (const [externo, interno] of Object.entries(esperado)) {
    assertEquals(mapQuoteStatus(externo), interno, `status ${externo}`);
  }
});

Deno.test("expirada nao vira ganho — o caso que custa receita e comissao", () => {
  assertEquals(mapQuoteStatus("expired"), "expired");
  assertEquals(mapToPipelineStatus("expired"), "cancelled");
  // Nenhum dos status de ganho pode sair de uma cotacao vencida: 'closed' e
  // GANHO (WON_SALE_STATUSES), e era o que este mapa devolvia antes.
  const ganhos = ["won", "completed", "closed"];
  const daVencida = mapToPipelineStatus(mapQuoteStatus("expired")!);
  assertEquals(daVencida, "cancelled");
  assertEquals(ganhos.includes(daVencida as string), false);
});

Deno.test("so cotacao aprovada vira status de ganho no pipeline", () => {
  const ganhos = ["won", "completed", "closed"];
  for (const [interno, pipeline] of Object.entries(PIPELINE_STATUS_MAP)) {
    assertEquals(ganhos.includes(pipeline), interno === "approved", `${interno} -> ${pipeline}`);
  }
});

Deno.test("aceita variacao de caixa e espaco em volta, como o parceiro manda", () => {
  assertEquals(mapQuoteStatus(" APPROVED "), "approved");
  assertEquals(mapQuoteStatus("Rejected"), "rejected");
  assertEquals(mapQuoteStatus("EXPIRED"), "expired");
});

// ── status desconhecido: recusa, nunca padrao ────────────────────────
// Este bloco e o mais valioso do arquivo. Se alguem reintroduzir o
// `|| "draft"` de antes, os testes abaixo falham.

Deno.test("status desconhecido devolve null, nao um valor padrao", () => {
  assertEquals(mapQuoteStatus("in_review"), null);
  assertEquals(mapQuoteStatus("awaiting_approval"), null);
  assertEquals(mapQuoteStatus("partially_approved"), null);
});

Deno.test("status desconhecido nao escorrega para draft nem para lead", () => {
  const desconhecido = mapQuoteStatus("something_new_from_partner");
  assertEquals(desconhecido, null);
  // O fallback antigo era `|| "draft"` aqui e `|| "lead"` no pipeline.
  assertEquals(desconhecido === "draft", false);
  assertEquals(mapToPipelineStatus("something_new_from_partner"), null);
  assertEquals(mapToPipelineStatus("something_new_from_partner") === "lead", false);
});

Deno.test("string vazia e status so de espaco tambem sao recusados", () => {
  assertEquals(mapQuoteStatus(""), null);
  assertEquals(mapQuoteStatus("   "), null);
});

Deno.test("nenhum status externo desconhecido produz status de ganho", () => {
  const ganhos = ["won", "completed", "closed"];
  const candidatos = ["", " ", "x", "in_review", "partial", "null", "undefined", "N/A", "0"];
  for (const c of candidatos) {
    const interno = mapQuoteStatus(c);
    if (interno === null) continue;
    const pipeline = mapToPipelineStatus(interno);
    assertEquals(ganhos.includes(pipeline as string), false, `"${c}" virou ${pipeline}`);
  }
});

// ── consistencia entre os dois mapas ─────────────────────────────────

Deno.test("todo status interno tem status de pipeline", () => {
  // Se um status interno novo entrar no mapa sem entrada no pipeline, o
  // fallback silencioso voltaria pela porta dos fundos.
  for (const interno of new Set(Object.values(QUOTE_STATUS_MAP))) {
    assertEquals(
      mapToPipelineStatus(interno) !== null,
      true,
      `status interno "${interno}" sem mapeamento de pipeline`,
    );
  }
});

Deno.test("a lista publicada bate com o mapa", () => {
  assertEquals(QUOTE_STATUS_VALIDOS.length, Object.keys(QUOTE_STATUS_MAP).length);
  for (const s of QUOTE_STATUS_VALIDOS) {
    assertEquals(mapQuoteStatus(s) !== null, true, s);
  }
});

Deno.test("PIPELINE_STATUS_MAP cobre exatamente os status internos conhecidos", () => {
  const internos = [...new Set(Object.values(QUOTE_STATUS_MAP))].sort();
  const doPipeline = Object.keys(PIPELINE_STATUS_MAP).sort();
  assertEquals(doPipeline, internos);
});