/**
 * CONTRATO COMPARTILHADO front/edge — motivos de perda da venda e do orçamento.
 *
 * São os 7 motivos do dono: os 4 do planejamento do Comercial (planilha
 * "Pipeline de Orçamentos" do Closer; manual, cap. 08, item 7) — Valor, Prazo,
 * Atendimento e Desistiu da compra — mais os 3 acrescentados por ele em
 * 15/12/2026: Perdeu para concorrente, Sem resposta e Sem estoque/produto.
 *
 * A mesma lista é cobrada no banco (gatilhos `trg_*_motivo_de_perda_da_lista`,
 * migration 20270330000000). Mudou aqui, muda lá: `motivosDePerdaNoBanco.guard.test.ts`
 * reprova se as duas divergirem.
 *
 * Vale para os dois pontos onde se perde negócio no
 * Champions: o cartão que vai para "Perdido" no `/pipeline` (sales.loss_reason)
 * e o botão "Rejeitar" do orçamento (quotes.rejection_reason).
 *
 * Os dados antigos NÃO são apagados nem regravados: quem agrupa por motivo
 * (relatórios de perda) passa o valor gravado por `motivoCanonico`, que traduz
 * a lista anterior para a nova. Valor que não é de lista nenhuma (texto livre
 * antigo, classificação da IA) volta como veio, para não sumir do relatório.
 *
 * Puro TypeScript — sem imports Deno nem DOM — para ser importado dos dois lados
 * (mesmo padrão de `winloss-contract.ts`).
 */

export const MOTIVOS_DE_PERDA = [
  "Valor",
  "Prazo",
  "Atendimento",
  "Desistiu da compra",
  "Perdeu para concorrente",
  "Sem resposta",
  "Sem estoque/produto",
] as const;

export type MotivoDePerda = (typeof MOTIVOS_DE_PERDA)[number];

/**
 * Lista anterior (vocabulário do diálogo de perda até 06/12/2026) → lista do dono.
 *
 * Motivo antigo que ganhou par exato na lista de 15/12 aponta para ele
 * ("Concorrência" → "Perdeu para concorrente", "Sem resposta do cliente" → "Sem
 * resposta"); o nome do concorrente continua em `sales.competitor_name`.
 * "Outro" não tem par e fica como está (o detalhe dele está em `notes`).
 */
export const MAPA_MOTIVOS_ANTIGOS: Readonly<Record<string, MotivoDePerda>> = {
  "Preço": "Valor",
  "Sem orçamento": "Valor",
  "Concorrência": "Perdeu para concorrente",
  "Comprou de outro fornecedor": "Perdeu para concorrente",
  "Prazo de entrega": "Prazo",
  "Sem resposta do cliente": "Sem resposta",
  "Decisão interna do cliente": "Desistiu da compra",
  "Produto não atende": "Desistiu da compra",
};

/** Comparação sem caixa, acento e espaços sobrando. */
const chave = (v: string): string =>
  v.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

const PELA_CHAVE = new Map<string, MotivoDePerda>([
  ...MOTIVOS_DE_PERDA.map((m) => [chave(m), m] as [string, MotivoDePerda]),
  ...Object.entries(MAPA_MOTIVOS_ANTIGOS).map(
    ([antigo, novo]) => [chave(antigo), novo] as [string, MotivoDePerda],
  ),
]);

export function ehMotivoDePerda(v: string | null | undefined): v is MotivoDePerda {
  return MOTIVOS_DE_PERDA.includes(v as MotivoDePerda);
}

/**
 * Motivo gravado → motivo da lista do dono, para agrupar.
 *
 * Vazio → `null` (perda sem motivo não vira categoria). Desconhecido → o próprio
 * texto, aparado: o relatório continua mostrando o dado antigo.
 */
export function motivoCanonico(v: string | null | undefined): string | null {
  const s = (v ?? "").trim();
  if (!s) return null;
  return PELA_CHAVE.get(chave(s)) ?? s;
}
