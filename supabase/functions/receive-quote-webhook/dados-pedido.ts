/**
 * O que o orçamento do Gifts traz para o pedido (contrato pedido.formalizado v2 do kit):
 * tipo, endereços de entrega, faturamento e pagamento. Vai inteiro para `quotes.dados_pedido`;
 * o banco copia para o pedido quando ele nasce e confere o que falta.
 *
 * `null` quando não veio nada: reenvio sem os campos não apaga o que já está gravado.
 */
export const TIPOS_DE_PEDIDO = ["padrao", "evento", "urgente", "amostra", "reposicao"] as const;

export interface DadosDoPedido {
  tipo?: string;
  entregas?: Record<string, unknown>[];
  cliente?: Record<string, string>;
  pagamento?: Record<string, string>;
}

function texto(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const t = valor.trim();
  return t.length > 0 ? t : null;
}

function soPreenchidos(campos: Record<string, unknown>): Record<string, string> | undefined {
  const cheios = Object.entries(campos)
    .map(([k, v]) => [k, texto(v)] as const)
    .filter((par): par is [string, string] => par[1] !== null);
  return cheios.length > 0 ? Object.fromEntries(cheios) : undefined;
}

export function dadosDoPedido(quote: {
  pedido?: Record<string, unknown> | null;
  client_company?: unknown;
  client_cnpj?: unknown;
}): DadosDoPedido | null {
  const p = quote.pedido ?? {};
  const cliente = (p.cliente ?? {}) as Record<string, unknown>;
  const pagamento = (p.pagamento ?? {}) as Record<string, unknown>;
  const tipo = texto(p.tipo);
  const entregas = Array.isArray(p.entregas) ? p.entregas as Record<string, unknown>[] : [];

  const out: DadosDoPedido = {};
  if (tipo) out.tipo = tipo;
  if (entregas.length > 0) out.entregas = entregas;
  const faturamento = soPreenchidos({
    razao_social: texto(cliente.razao_social) ?? quote.client_company,
    cnpj: texto(cliente.cnpj) ?? quote.client_cnpj,
    inscricao_estadual: cliente.inscricao_estadual,
  });
  if (faturamento) out.cliente = faturamento;
  const cobranca = soPreenchidos({ condicao: pagamento.condicao });
  if (cobranca) out.pagamento = cobranca;
  return Object.keys(out).length > 0 ? out : null;
}
