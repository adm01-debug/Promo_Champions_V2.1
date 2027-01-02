/**
 * Objeções críticas medidas nas perdas reais, não escritas à mão.
 *
 * POR QUE ISSO EXISTE
 *
 * `ObjectionsLibraryPage.tsx` trazia três afirmações literais no JSX, ao lado
 * da biblioteca real:
 *
 *   «Preço — Responsável por 45% das perdas no último mês.»
 *   «Concorrência — Aumento de 12% em menções ao Player X.»
 *   «Vendedores que utilizam a biblioteca têm uma taxa de conversão 18%
 *    superior em estágios de negociação.»
 *
 * Nenhuma vinha de query. Os 45%, os 12% e o "Player X" eram texto fixo. E a
 * terceira **não é mensurável**: nada no banco liga o uso da biblioteca a um
 * negócio, então não existe como saber a conversão de quem usa contra quem não
 * usa. Em vez de inventar outro número, a tela passou a mostrar o que a
 * própria biblioteca mede (uso e efetividade).
 *
 * As duas primeiras saem de `sales.loss_reason` e `sales.competitor_name` das
 * vendas perdidas, com o período anterior de igual tamanho para a comparação.
 *
 * Módulo puro, para ter teste próprio.
 */

import { MOTIVOS_DE_PERDA, motivoCanonico } from '@/components/pipeline/motivoDePerda';

/**
 * Uma perda contada no relatório, venha de onde vier:
 *  * `sales.loss_reason`  — cartão perdido, com ou sem orçamento ligado;
 *  * `quotes.rejection_reason` — orçamento rejeitado/expirado **sem venda
 *    ligada** (sale_id nulo). Sem esta segunda fonte, a perda do orçamento
 *    que nunca chegou a virar venda desaparecia do painel (E390).
 */
export interface VendaPerdida {
  loss_reason: string | null;
  competitor_name: string | null;
  /** Data do fechamento/registro da perda, em ISO. */
  data: string;
}

export interface MotivoDePerda {
  motivo: string;
  perdas: number;
  /** Fatia das perdas do período, em %. */
  percentual: number;
}

export interface MencaoDeConcorrente {
  concorrente: string;
  mencoes: number;
  /** Variação sobre o período anterior, em %; `null` sem base anterior. */
  variacao: number | null;
}

const DIA = 24 * 60 * 60 * 1000;

function naJanela(iso: string, fim: number, dias: number): boolean {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return false;
  return t <= fim && t > fim - dias * DIA;
}

function normalizar(v: string | null): string | null {
  const s = (v ?? '').trim();
  return s ? s : null;
}

/**
 * Motivos de perda do período: sempre os 7 da lista do dono, do mais frequente
 * para o menos, com os que não tiveram nenhuma perda valendo zero.
 *
 * Agrupa pela lista do dono (7 motivos):
 * perda gravada com a lista antiga ("Preço", "Prazo de entrega"…) é contada no
 * motivo novo correspondente, sem regravar nada no banco (`motivoCanonico`).
 *
 * Perda sem motivo registrado não entra nesta lista: contá-la como "outros"
 * daria peso a uma categoria que não existe, e o percentual dos motivos reais
 * ficaria diluído por falta de preenchimento, não por comportamento do mercado.
 * Ela aparece em `perdasSemMotivo`, ao lado, para o total fechar.
 */
export function motivosDePerda(
  perdidas: VendaPerdida[],
  agora: number,
  dias = 30
): MotivoDePerda[] {
  const janela = perdidas.filter(v => naJanela(v.data, agora, dias));
  const porMotivo = new Map<string, number>(MOTIVOS_DE_PERDA.map(m => [m, 0]));
  for (const v of janela) {
    const m = motivoCanonico(v.loss_reason);
    if (!m) continue;
    porMotivo.set(m, (porMotivo.get(m) ?? 0) + 1);
  }
  const total = [...porMotivo.values()].reduce((s, n) => s + n, 0);
  return [...porMotivo.entries()]
    .map(([motivo, perdas]) => ({
      motivo,
      perdas,
      percentual: total === 0 ? 0 : Math.round((perdas / total) * 100),
    }))
    .sort((a, b) => b.perdas - a.perdas || a.motivo.localeCompare(b.motivo));
}

/** Perdidas do período que entraram sem motivo registrado (histórico antigo). */
export interface PerdasSemMotivo {
  /** Quantas perdidas do período vieram sem motivo. */
  perdas: number;
  /** Todas as perdidas do período, com e sem motivo. */
  totalPerdidas: number;
}

export function perdasSemMotivo(
  perdidas: VendaPerdida[],
  agora: number,
  dias = 30
): PerdasSemMotivo {
  const janela = perdidas.filter(v => naJanela(v.data, agora, dias));
  const sem = janela.filter(v => !motivoCanonico(v.loss_reason)).length;
  return { perdas: sem, totalPerdidas: janela.length };
}
/** Concorrente mais citado nas perdas do período, com a variação medida. */

export function concorrenteMaisCitado(
  perdidas: VendaPerdida[],
  agora: number,
  dias = 30
): MencaoDeConcorrente | null {
  const conta = (fim: number) => {
    const m = new Map<string, number>();
    for (const v of perdidas) {
      if (!naJanela(v.data, fim, dias)) continue;
      const c = normalizar(v.competitor_name);
      if (!c) continue;
      m.set(c, (m.get(c) ?? 0) + 1);
    }
    return m;
  };

  const atual = conta(agora);
  if (atual.size === 0) return null;

  const [concorrente, mencoes] = [...atual.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
  )[0] as [string, number];

  const anterior = conta(agora - dias * DIA).get(concorrente) ?? 0;
  return {
    concorrente,
    mencoes,
    variacao: anterior > 0 ? Math.round(((mencoes - anterior) / anterior) * 100) : null,
  };
}

export interface ItemDaBiblioteca {
  objection: string;
  usage_count: number | null;
  effectiveness_score: number | null;
}

export interface UsoDaBiblioteca {
  itens: number;
  /** Soma dos usos registrados. */
  usos: number;
  /** Média de effectiveness_score entre os itens que têm nota; `null` sem nota. */
  efetividadeMedia: number | null;
  /** Item mais usado; `null` quando nenhum foi usado ainda. */
  maisUsado: { objection: string; usos: number } | null;
}

/**
 * O que a biblioteca mede de si mesma.
 *
 * Substitui a afirmação de "conversão 18% superior", que exigiria ligar o uso
 * da biblioteca a negócios — ligação que não existe em tabela nenhuma.
 */
export function usoDaBiblioteca(itens: ItemDaBiblioteca[]): UsoDaBiblioteca {
  const usos = itens.reduce((s, i) => s + (i.usage_count ?? 0), 0);
  const notas = itens
    .map(i => i.effectiveness_score)
    .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  const usados = itens.filter(i => (i.usage_count ?? 0) > 0);
  const top = usados.sort((a, b) => (b.usage_count ?? 0) - (a.usage_count ?? 0))[0];

  return {
    itens: itens.length,
    usos,
    efetividadeMedia:
      notas.length > 0
        ? Math.round((notas.reduce((s, n) => s + n, 0) / notas.length) * 10) / 10
        : null,
    maisUsado: top ? { objection: top.objection, usos: top.usage_count ?? 0 } : null,
  };
}
