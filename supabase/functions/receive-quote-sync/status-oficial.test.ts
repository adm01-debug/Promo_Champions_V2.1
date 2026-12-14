import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { statusPermitidoNaSincronizacao } from "./status-oficial.ts";

Deno.test("orçamento existente: approved vindo do V4 não muda o status", () => {
  assertEquals(statusPermitidoNaSincronizacao("approved", "sent", true), undefined);
  assertEquals(statusPermitidoNaSincronizacao("Rejected", "sent", true), undefined);
  assertEquals(statusPermitidoNaSincronizacao("converted", "draft", true), undefined);
  assertEquals(statusPermitidoNaSincronizacao("won", "sent", true), undefined);
});

Deno.test("orçamento existente: sent/draft passam, salvo se já aprovado", () => {
  assertEquals(statusPermitidoNaSincronizacao("sent", "draft", true), "sent");
  assertEquals(statusPermitidoNaSincronizacao("draft", "rejected", true), "draft");
  assertEquals(statusPermitidoNaSincronizacao("draft", "approved", true), undefined);
  assertEquals(statusPermitidoNaSincronizacao("sent", "converted", true), undefined);
});

Deno.test("orçamento novo: status oficial entra como sent", () => {
  assertEquals(statusPermitidoNaSincronizacao("approved", null, false), "sent");
  assertEquals(statusPermitidoNaSincronizacao("rejected", null, false), "sent");
  assertEquals(statusPermitidoNaSincronizacao("draft", null, false), "draft");
});

Deno.test("sem status no payload: nada muda", () => {
  assertEquals(statusPermitidoNaSincronizacao(undefined, "sent", true), undefined);
  assertEquals(statusPermitidoNaSincronizacao(undefined, null, false), undefined);
});
