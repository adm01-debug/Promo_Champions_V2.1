// Contrato do agrupamento de erros do front (edge error-log-alerter).
// O que estes casos protegem: um defeito que atinge 40 pessoas precisa virar UM
// alerta com 40 ocorrências, e não 40 alertas de 1 — e severidade crítica não
// pode esperar o limiar.
import { assertEquals, assert } from "jsr:@std/assert@1";
import {
  aggregateErrors,
  dedupeKey,
  DEFAULT_ALWAYS_ALERT,
  fingerprintOf,
  selectAlertable,
  type ErrorLogRow,
} from "./error-log-aggregate.ts";

function row(over: Partial<ErrorLogRow> = {}): ErrorLogRow {
  return {
    message: "TypeError: cannot read 'id' of undefined",
    severity: "medium",
    category: "runtime",
    component: "Vendas",
    created_at: "2026-12-20T10:00:00Z",
    ...over,
  };
}

Deno.test("mensagens que so mudam no id caem no mesmo grupo", () => {
  const a = row({ message: "Falha ao salvar venda 4112b2c3-1111-2222-3333-444455556666" });
  const b = row({ message: "Falha ao salvar venda 9a8b7c6d-aaaa-bbbb-cccc-ddddeeeeffff" });
  assertEquals(fingerprintOf(a), fingerprintOf(b));
});

Deno.test("numeros longos e espacos sao normalizados", () => {
  const a = row({ message: "Orcamento  123456 nao encontrado" });
  const b = row({ message: "Orcamento 987654 nao encontrado" });
  assertEquals(fingerprintOf(a), fingerprintOf(b));
});

Deno.test("mensagem diferente gera grupo diferente", () => {
  const a = row({ message: "Falha ao salvar venda" });
  const b = row({ message: "Falha ao excluir venda" });
  assert(fingerprintOf(a) !== fingerprintOf(b));
});

Deno.test("agrupamento conta ocorrencias e mantem a primeira e a ultima data", () => {
  const groups = aggregateErrors([
    row({ created_at: "2026-12-20T10:00:00Z" }),
    row({ created_at: "2026-12-20T10:05:00Z" }),
    row({ created_at: "2026-12-20T09:59:00Z" }),
    row({ message: "outro erro", created_at: "2026-12-20T10:01:00Z" }),
  ]);
  assertEquals(groups.length, 2);
  assertEquals(groups[0].count, 3);
  assertEquals(groups[0].firstSeen, "2026-12-20T09:59:00Z");
  assertEquals(groups[0].lastSeen, "2026-12-20T10:05:00Z");
  assertEquals(groups[1].count, 1);
});

Deno.test("limiar deixa passar so o que passou do volume", () => {
  const groups = aggregateErrors([
    row(),
    row(),
    row(),
    row({ message: "erro raro" }),
  ]);
  const alertable = selectAlertable(groups, { threshold: 3 });
  assertEquals(alertable.length, 1);
  assertEquals(alertable[0].count, 3);
});

Deno.test("severidade critica alerta com uma unica ocorrencia", () => {
  const groups = aggregateErrors([row({ severity: "critical", message: "Tela branca" })]);
  const alertable = selectAlertable(groups, { threshold: 50 });
  assertEquals(alertable.length, 1);
  assert(DEFAULT_ALWAYS_ALERT.includes("critical"));
});

Deno.test("teto de grupos por alerta e respeitado, maiores primeiro", () => {
  const rows: ErrorLogRow[] = [];
  for (let i = 0; i < 5; i++) rows.push(row({ message: `erro ${i}` }));
  for (let i = 0; i < 3; i++) rows.push(row({ message: "campeao" }));
  const groups = aggregateErrors(rows);
  const alertable = selectAlertable(groups, { threshold: 1, maxGroups: 2 });
  assertEquals(alertable.length, 2);
  assertEquals(alertable[0].count, 3);
});

Deno.test("chave de dedupe e estavel por fingerprint", () => {
  const fp = fingerprintOf(row());
  assertEquals(dedupeKey(fp), `error-log:${fp}`);
  assertEquals(dedupeKey(fp), dedupeKey(fingerprintOf(row())));
});