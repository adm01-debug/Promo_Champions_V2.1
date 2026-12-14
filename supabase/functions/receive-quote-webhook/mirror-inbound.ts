/**
 * Espelha o cabeçalho do orçamento recebido em `quotes_inbound`.
 *
 * A porta oficial (`receive-quote-webhook`) não gravava esse espelho — quem
 * gravava era a porta antiga (`receive-quote-sync`), que ficou só com o
 * cabeçalho. Sem o espelho, o painel de vínculo de vendedor
 * (`SellerMapPanel`) e o gatilho `fn_auto_map_inbound_seller` não enxergam
 * vendedor que chega pela porta oficial: se o e-mail dele não existe no CRM,
 * o orçamento entra sem dono e ninguém consegue vincular à mão.
 *
 * `raw_payload.seller_id` guarda o id do vendedor no Gifts — é a chave que a
 * RPC `sync_quote_from_webhook` usa para achar o dono (`external_seller_map`).
 *
 * Nunca bloqueia o orçamento: falha aqui só vai para o log.
 */

// Só a parte do cliente Supabase usada aqui é permite teste sem rede.
// deno-lint-ignore no-explicit-any
type Cliente = { from: (tabela: string) => any };

export interface CabecalhoEspelho {
  quote_id: string;
  quote_number?: string | null;
  status?: string | null;
  client_name?: string | null;
  total?: number | null;
  seller_id?: string | null;
  seller_email?: string | null;
  updated_at?: string | null;
}

export type ResultadoEspelho = "espelhado" | "erro";

function emailNormalizado(email: unknown): string | null {
  if (typeof email !== "string") return null;
  const e = email.trim().toLowerCase();
  return e.length > 0 ? e : null;
}

function numero(valor: unknown): number | null {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}

export async function espelharInbound(
  supabase: Cliente,
  cabecalho: CabecalhoEspelho,
  opcoes: { source?: string; event?: string; correlationKey?: string | null } = {},
): Promise<ResultadoEspelho> {
  const sellerEmail = emailNormalizado(cabecalho.seller_email);
  const sellerId = typeof cabecalho.seller_id === "string" ? cabecalho.seller_id : null;

  const { error } = await supabase.from("quotes_inbound").upsert(
    {
      quote_id: cabecalho.quote_id,
      quote_number: cabecalho.quote_number ?? null,
      status: cabecalho.status ?? null,
      client_name: cabecalho.client_name ?? null,
      total: numero(cabecalho.total),
      seller_email: sellerEmail,
      source: opcoes.source ?? "gift_store",
      source_updated_at: cabecalho.updated_at ?? null,
      last_event: opcoes.event ?? null,
      last_correlation_key: opcoes.correlationKey ?? null,
      raw_payload: {
        quote_id: cabecalho.quote_id,
        quote_number: cabecalho.quote_number ?? null,
        status: cabecalho.status ?? null,
        seller_id: sellerId,
        seller_email: sellerEmail,
        total: numero(cabecalho.total),
        updated_at: cabecalho.updated_at ?? null,
      },
      received_at: new Date().toISOString(),
    },
    { onConflict: "quote_id" },
  );

  return error ? "erro" : "espelhado";
}
