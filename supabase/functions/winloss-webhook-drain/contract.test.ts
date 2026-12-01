import { assertEquals } from "jsr:@std/assert@1";
import { buildDispatcherBody, isDispatched, type WinlossOutboxRow } from "./contract.ts";

function linha(over: Partial<WinlossOutboxRow> = {}): WinlossOutboxRow {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    event: "winloss.deal.won",
    payload: { event: "winloss.deal.won", deal_id: "d1", amount: 5000 },
    attempts: 0,
    ...over,
  };
}

Deno.test("buildDispatcherBody repassa o payload com o evento no topo", () => {
  const body = buildDispatcherBody(linha());
  assertEquals(body.event, "winloss.deal.won");
  assertEquals(body.deal_id, "d1");
  assertEquals(body.amount, 5000);
});

Deno.test("o evento da linha vence o que estiver no payload", () => {
  const body = buildDispatcherBody(
    linha({ event: "winloss.deal.lost", payload: { event: "winloss.deal.won", deal_id: "d2" } }),
  );
  assertEquals(body.event, "winloss.deal.lost");
  assertEquals(body.deal_id, "d2");
});

Deno.test("payload nulo ainda produz corpo valido para o schema do dispatcher", () => {
  const body = buildDispatcherBody(linha({ payload: null }));
  assertEquals(body, { event: "winloss.deal.won" });
});

Deno.test("isDispatched aceita a faixa 2xx e recusa o resto", () => {
  assertEquals(isDispatched(200), true);
  assertEquals(isDispatched(202), true);
  assertEquals(isDispatched(299), true);
  assertEquals(isDispatched(300), false);
  assertEquals(isDispatched(401), false);
  assertEquals(isDispatched(422), false);
  assertEquals(isDispatched(500), false);
});
