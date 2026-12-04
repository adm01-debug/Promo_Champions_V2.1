/**
 * Resumo financeiro e indicadores do hub de inteligência de compras.
 *
 * POR QUE ISSO EXISTE
 *
 * O cabeçalho do hub mostrava "Score Médio **88.4**" com o selo "Alta
 * Precisão", "Retenção IA **92%**" com "+4.2% mês", e o gráfico "Resumo
 * Financeiro Mensal" trazia Jan a Jun com valores fixos no código
 * (4500/12000 … 7200/31000). Nenhum dos números vinha do banco, e "Retenção
 * IA" não existe em tabela nenhuma.
 *
 * Aqui ficam os cálculos equivalentes, mas medidos:
 *
 *  • score médio → média de `sales.ai_prediction_score` nas vendas que têm
 *    score (a coluna existe e é preenchida pela predição);
 *  • recompra → clientes com 2 ou mais compras ganhas sobre clientes com ao
 *    menos uma. É o indicador de retenção que o dado sustenta;
 *  • resumo mensal → vendas ganhas agrupadas por mês, com o acumulado.
 *
 * Módulo puro, para ter teste próprio.
 */

export interface VendaDoResumo {
  client_id: string | null;
  client_name: string | null;
  amount: number | null;
  /** Data de fechamento/registro, em ISO. */
  data: string;
  ai_prediction_score: number | null;
}

export interface MesDoResumo {
  month: string;
  /** Faturamento ganho no mês. */
  gastado: number;
  /** Acumulado até o fim daquele mês. */
  ltv: number;
}

const MESES = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

/** Chave de identidade do cliente; nome só quando não há id. */
export function chaveDoCliente(v: VendaDoResumo): string | null {
  if (v.client_id) return v.client_id;
  const nome = (v.client_name ?? '').trim();
  return nome ? `nome:${nome.toLowerCase()}` : null;
}

/** Média dos scores existentes, arredondada a uma casa; `null` sem score. */
export function mediaDeScore(vendas: VendaDoResumo[]): number | null {
  const scores = vendas
    .map(v => v.ai_prediction_score)
    .filter((s): s is number => typeof s === 'number' && Number.isFinite(s));
  if (scores.length === 0) return null;
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
}

export interface Recompra {
  /** Clientes com ao menos uma compra ganha. */
  compradores: number;
  /** Clientes com duas ou mais. */
  recorrentes: number;
  /** Percentual de recorrentes; `null` sem comprador. */
  percentual: number | null;
}

export function taxaDeRecompra(vendas: VendaDoResumo[]): Recompra {
  const porCliente = new Map<string, number>();
  for (const v of vendas) {
    const k = chaveDoCliente(v);
    if (!k) continue;
    porCliente.set(k, (porCliente.get(k) ?? 0) + 1);
  }
  const compradores = porCliente.size;
  const recorrentes = [...porCliente.values()].filter(n => n >= 2).length;
  return {
    compradores,
    recorrentes,
    percentual: compradores > 0 ? Math.round((recorrentes / compradores) * 100) : null,
  };
}

/**
 * Agrupa por mês, do mais antigo para o mais novo, com acumulado.
 *
 * `meses` limita o recorte (padrão 6, como o gráfico original mostrava). Mês
 * sem venda não aparece: inventar zero criaria vale que não existe no dado.
 */
export function resumoMensal(
  vendas: VendaDoResumo[],
  meses = 6,
  agora = Date.now()
): MesDoResumo[] {
  const limite = new Date(agora);
  limite.setMonth(limite.getMonth() - (meses - 1));
  limite.setDate(1);
  limite.setHours(0, 0, 0, 0);

  const porMes = new Map<string, number>();
  for (const v of vendas) {
    const t = new Date(v.data);
    if (!Number.isFinite(t.getTime()) || t.getTime() < limite.getTime()) continue;
    const chave = `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}`;
    porMes.set(chave, (porMes.get(chave) ?? 0) + Number(v.amount ?? 0));
  }

  let acumulado = 0;
  return [...porMes.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([chave, total]) => {
      acumulado += total;
      const mes = Number(chave.slice(5, 7)) - 1;
      return {
        month: `${MESES[mes] ?? chave.slice(5, 7)}/${chave.slice(2, 4)}`,
        gastado: Math.round(total),
        ltv: Math.round(acumulado),
      };
    });
}
