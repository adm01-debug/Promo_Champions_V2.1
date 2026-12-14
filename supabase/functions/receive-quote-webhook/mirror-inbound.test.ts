import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { espelharInbound } from "./mirror-inbound.ts";

type Linha = Record<string, unknown>;

/** Cliente falso: guarda o que seria gravado em `quotes_inbound`. */
function clienteFalso(erro: { message: string } | null = null) {
  const estado: { tabela?: string; linha?: Linha; onConflict?: string } = {};
  const cliente = {
    from(tabela: string) {
      estado.tabela = tabela;
      return {
        upsert(linha: Linha, opts: { onConflict?: string }) {
          estado.linha = linha;
          estado.onConflict = opts?.onConflict;
          return Promise.resolve({ error: erro });
        },
      };
    },
  };
  return { cliente, estado };
}

Deno.test("espelha o cabeçalho com o id do vendedor dentro do raw_payload", async () => {
  const { cliente, estado } = clienteFalso();

  const resultado = await espelharInbound(
    cliente,
    {
      quote_id: "8d1e0f7c-0000-4000-8000-000000000001",
      quote_number: "10005/26",
      status: "sent",
      client_name: "Cliente Teste",
      total: 1234.5,
      seller_id: "697f84e2-c308-4e45-992c-c7762565ca65",
      seller_email: "  TI@PromoBrindes.com.br ",
      updated_at: "2026-09-04T03:30:00.299Z",
    },
    { event: "create_or_update_quote", correlationKey: "gift_store:x:1" },
  );

  assertEquals(resultado, "espelhado");
  assertEquals(estado.tabela, "quotes_inbound");
  assertEquals(estado.onConflict, "quote_id");
  assertEquals(estado.linha?.seller_email, "ti@promobrindes.com.br");
  assertEquals(estado.linha?.source, "gift_store");
  assertEquals(estado.linha?.total, 1234.5);
  const raw = estado.linha?.raw_payload as Linha;
  assertEquals(raw.seller_id, "697f84e2-c308-4e45-992c-c7762565ca65");
  assertEquals(raw.seller_email, "ti@promobrindes.com.br");
});

Deno.test("vendedor sem e-mail e sem id não quebra o espelho", async () => {
  const { cliente, estado } = clienteFalso();

  const resultado = await espelharInbound(cliente, {
    quote_id: "8d1e0f7c-0000-4000-8000-000000000002",
    total: Number.NaN,
  });

  assertEquals(resultado, "espelhado");
  assertEquals(estado.linha?.seller_email, null);
  assertEquals(estado.linha?.total, null);
  const raw = estado.linha?.raw_payload as Linha;
  assertEquals(raw.seller_id, null);
});

Deno.test("falha do banco vira 'erro' sem lançar (não bloqueia o orçamento)", async () => {
  const { cliente } = clienteFalso({ message: "boom" });

  const resultado = await espelharInbound(cliente, {
    quote_id: "8d1e0f7c-0000-4000-8000-000000000003",
  });

  assertEquals(resultado, "erro");
});
