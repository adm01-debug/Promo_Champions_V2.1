// confirm_quote_items: o Gifts avisa que Compras confirmou o valor de itens de um orçamento já aprovado.
// Contrato: ECOSSISTEMA-COORDENACAO/INTEGRACAO/GIFTS-CHAMPIONS-ITEM-SEM-VALOR-E-QUEM-GRAVA.md. Não leva preço.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import { z } from "npm:zod@3.23.8";

export const ACAO_CONFIRMAR = "confirm_quote_items";

const Corpo = z.object({
  action: z.literal(ACAO_CONFIRMAR),
  source: z.string().max(60).optional(),
  timestamp: z.string().max(40).optional(),
  quote_id: z.string().trim().min(1).max(120),
  event_at: z.string().datetime({ offset: true }),
  // Fechado: preço ou qualquer outro campo é recusado. Preço novo vem pelo envio completo, e o cliente aprova de novo.
  itens: z.array(
    z.object({ gifts_item_id: z.string().trim().min(1).max(120), valor_situacao: z.literal("confirmado") }).strict(),
  ).min(1).max(500),
}).strict();

type Resposta = { status: number; corpo: Record<string, unknown> };

export async function confirmarItens(supabase: SupabaseClient, bruto: unknown): Promise<Resposta> {
  const lido = Corpo.safeParse(bruto);
  if (!lido.success) {
    return {
      status: 422,
      corpo: {
        error: "invalid_payload",
        details: lido.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
    };
  }
  const { quote_id, itens } = lido.data;
  const { data, error } = await supabase.rpc("orcamento_confirmar_itens" as never, {
    p_external_quote_id: quote_id,
    p_itens: itens,
  } as never);
  if (error) {
    console.error("[receive-quote-webhook] confirmacao de itens falhou", error);
    return { status: 500, corpo: { error: "internal" } };
  }
  const r = data as { resultado?: string; quote_id?: string; itens_a_confirmar?: number; pedido_criado?: boolean } | null;
  if (r?.resultado === "orcamento_nao_encontrado") {
    return { status: 404, corpo: { error: "quote_not_found", quote_id } };
  }
  return {
    status: 200,
    corpo: {
      success: true,
      quote_id: r?.quote_id ?? null,
      itens_a_confirmar: r?.itens_a_confirmar ?? null,
      pedido_criado: r?.pedido_criado ?? false,
    },
  };
}
