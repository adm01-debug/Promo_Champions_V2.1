/**
 * Série mensal de vendas a partir de public.monthly_sales_summary
 * (mantida por trigger em sales; month = 'YYYY-MM'). Módulo puro.
 */

export interface ResumoMensal {
  month: string;
  revenue: number | null;
  deals: number | null;
  won_deals: number | null;
  lost_deals: number;
  updated_at?: string | null;
}

export interface PontoMensal {
  month: string;
  rotulo: string;
  receita: number;
  ganhos: number;
  perdidos: number;
  negocios: number;
  /** ganhos / (ganhos + perdidos), 0-100; null quando nada foi decidido no mês. */
  taxaDeGanho: number | null;
}

const MESES = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

export function rotuloDoMes(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return month;
  const indice = Number(m[2]) - 1;
  if (indice < 0 || indice > 11) return month;
  return `${MESES[indice]}/${m[1]?.slice(2) ?? ''}`;
}

export function montarSerieMensal(
  linhas: ResumoMensal[],
  ultimosMeses = 12
): PontoMensal[] {
  const ordenadas = [...linhas].sort((a, b) => a.month.localeCompare(b.month));
  return ordenadas.slice(-ultimosMeses).map(l => {
    const ganhos = Number(l.won_deals ?? 0);
    const perdidos = Number(l.lost_deals ?? 0);
    const decididos = ganhos + perdidos;
    return {
      month: l.month,
      rotulo: rotuloDoMes(l.month),
      receita: Number(l.revenue ?? 0),
      ganhos,
      perdidos,
      negocios: Number(l.deals ?? 0),
      taxaDeGanho: decididos === 0 ? null : Math.round((ganhos / decididos) * 1000) / 10,
    };
  });
}

export interface TotaisDaSerie {
  receita: number;
  ganhos: number;
  perdidos: number;
  taxaDeGanho: number | null;
}

export function totalizarSerie(pontos: PontoMensal[]): TotaisDaSerie {
  const receita = pontos.reduce((s, p) => s + p.receita, 0);
  const ganhos = pontos.reduce((s, p) => s + p.ganhos, 0);
  const perdidos = pontos.reduce((s, p) => s + p.perdidos, 0);
  const decididos = ganhos + perdidos;
  return {
    receita,
    ganhos,
    perdidos,
    taxaDeGanho: decididos === 0 ? null : Math.round((ganhos / decididos) * 1000) / 10,
  };
}
