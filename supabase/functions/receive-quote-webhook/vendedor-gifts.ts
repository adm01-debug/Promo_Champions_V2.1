/**
 * Liga o vendedor do Promo Gifts ao vendedor do CRM antes da RPC
 * `sync_quote_from_webhook`.
 *
 * A RPC procura o dono do orçamento em `external_seller_map` com
 * `external_source = 'gift_store'` e `external_id = quote.seller_id` (o id do
 * usuário no Gifts). Ninguém gravava esse vínculo: o painel de vínculo manual
 * só lista vendedores que chegam por `quotes_inbound` (outra porta), e o
 * gatilho `fn_auto_map_inbound_seller` também só olha `quotes_inbound`. Sem
 * vínculo, o orçamento e a venda entravam sem vendedor — fora do funil de
 * quem vendeu.
 *
 * Regra igual à do `fn_auto_map_inbound_seller`: só casa e-mail idêntico
 * (sem caixa e sem espaços) de vendedor ATIVO do CRM. Vínculo existente
 * (inclusive o manual) nunca é trocado. Falha aqui não bloqueia o orçamento:
 * ele entra sem vendedor, como antes, e o motivo vai para o log.
 */

// Só a parte do cliente Supabase usada aqui — permite teste sem rede.
// deno-lint-ignore no-explicit-any
type Cliente = { from: (tabela: string) => any };

export type ResultadoVinculo =
  | "sem_dados"
  | "ja_vinculado"
  | "vinculado"
  | "vendedor_nao_encontrado"
  | "erro";

export function normalizarEmail(email: unknown): string | null {
  if (typeof email !== "string") return null;
  const e = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

/** Escapa curingas do ILIKE: e-mail com `_` não pode casar outro e-mail. */
function escaparIlike(v: string): string {
  return v.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export async function garantirVinculoVendedorGifts(
  supabase: Cliente,
  sellerId: string | null | undefined,
  sellerEmail: string | null | undefined,
): Promise<ResultadoVinculo> {
  const externalId = typeof sellerId === "string" ? sellerId.trim() : "";
  const email = normalizarEmail(sellerEmail);
  if (!externalId || externalId.length > 128 || !email) return "sem_dados";

  try {
    const { data: existente, error: erroMapa } = await supabase
      .from("external_seller_map")
      .select("id")
      .eq("external_source", "gift_store")
      .eq("external_id", externalId)
      .maybeSingle();
    if (erroMapa) throw erroMapa;
    if (existente) return "ja_vinculado";

    const { data: candidatos, error: erroVendedor } = await supabase
      .from("salespeople")
      .select("id, email")
      .eq("is_active", true)
      .ilike("email", escaparIlike(email))
      .limit(5);
    if (erroVendedor) throw erroVendedor;
    const vendedor = ((candidatos ?? []) as { id: string; email: string | null }[])
      .find((c) => normalizarEmail(c.email) === email);
    if (!vendedor) return "vendedor_nao_encontrado";

    const { error: erroInsert } = await supabase
      .from("external_seller_map")
      .upsert(
        {
          external_id: externalId,
          external_source: "gift_store",
          salesperson_id: vendedor.id,
          external_email: email,
        },
        { onConflict: "external_source,external_id", ignoreDuplicates: true },
      );
    if (erroInsert) throw erroInsert;
    return "vinculado";
  } catch (e) {
    console.error("[receive-quote-webhook] vinculo_vendedor_gifts_falhou", {
      external_id: externalId,
      error: (e as { message?: string })?.message ?? String(e),
    });
    return "erro";
  }
}
