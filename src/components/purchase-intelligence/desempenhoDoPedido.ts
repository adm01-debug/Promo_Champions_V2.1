/**
 * Indicadores do painel "Análise de Performance" do pedido.
 *
 * Antes os dois blocos eram literais de maquete: `+12.4% no ticket médio` e
 * `Fechamento em 4 dias (Fast-track)` apareciam iguais para qualquer cliente
 * e qualquer pedido, sem ler `orders`. Aqui a conta sai do dado do proprio
 * cliente e devolve `null` quando falta dado — nesse caso o bloco nao e
 * renderizado, em vez de exibir numero fixo.
 */

export interface PedidoParaDesempenho {
  id: string;
  total: number | null;
  created_at: string;
  credit_decided_at?: string | null;
}

/** Total utilizavel do pedido, ou null quando ausente/invalido. */
function totalUtilizavel(total: number | null | undefined): number | null {
  if (total === null || total === undefined) return null;
  const valor = Number(total);
  return Number.isFinite(valor) ? valor : null;
}

/**
 * Variacao percentual do total deste pedido contra a media dos OUTROS
 * pedidos do mesmo cliente. `null` quando nao ha outro pedido com total
 * utilizavel ou quando essa media e zero.
 */
export function variacaoContraMediaDosOutros(
  pedido: PedidoParaDesempenho,
  todos: PedidoParaDesempenho[]
): number | null {
  const atual = totalUtilizavel(pedido.total);
  if (atual === null) return null;

  const outros = todos
    .filter(p => p.id !== pedido.id)
    .map(p => totalUtilizavel(p.total))
    .filter((valor): valor is number => valor !== null);

  if (outros.length === 0) return null;

  const media = outros.reduce((soma, valor) => soma + valor, 0) / outros.length;
  if (media === 0) return null;

  return ((atual - media) / media) * 100;
}

/**
 * Dias entre a criacao do pedido e a decisao de credito. `null` quando o
 * pedido ainda nao teve decisao registrada ou a data e invalida.
 */
export function diasAteDecisaoDeCredito(pedido: PedidoParaDesempenho): number | null {
  if (!pedido.credit_decided_at) return null;

  const criado = new Date(pedido.created_at).getTime();
  const decidido = new Date(pedido.credit_decided_at).getTime();
  if (!Number.isFinite(criado) || !Number.isFinite(decidido)) return null;
  if (decidido < criado) return null;

  return Math.round((decidido - criado) / (1000 * 60 * 60 * 24));
}

/** Texto da variacao, com sinal explicito. */
export function textoDaVariacao(variacao: number): string {
  const sinal = variacao >= 0 ? '+' : '';
  return `${sinal}${variacao.toFixed(1)}% contra a média do cliente`;
}

/** Texto da janela de decisao de credito. */
export function textoDaJanelaDeCredito(dias: number): string {
  if (dias === 0) return 'Crédito decidido no mesmo dia';
  return `Crédito decidido em ${dias} ${dias === 1 ? 'dia' : 'dias'}`;
}
