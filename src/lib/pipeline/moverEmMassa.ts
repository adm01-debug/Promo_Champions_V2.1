/**
 * Planejamento da transferência de vendas em massa.
 *
 * Regra de transição (espelha public.is_valid_status_transition, que é o que o
 * trigger enforce_status_transition e transition_sale_status aplicam):
 *   - origem nula ou igual ao destino: válido;
 *   - origem que não consta em status_transitions (vocabulário legado): válido;
 *   - caso contrário só vale se existir a linha (sales, origem, destino).
 *
 * O caminho canônico do funil é bulk_transition_sale_status (valida por venda e
 * devolve as ignoradas). bulk_update_deal_stages faz UPDATE direto em
 * sales.status e aborta o lote inteiro na primeira transição inválida; por isso
 * só é usada como contingência, DEPOIS de filtrar aqui as vendas que a máquina
 * de estados barraria. O trigger do banco continua sendo a barreira final.
 */

export interface TransicaoDeStatus {
  status_origem: string;
  status_destino: string;
}

export interface VendaParaMover {
  id: string;
  status: string | null;
}

export interface VendaBloqueada {
  sale_id: string;
  motivo: string;
}

export function transicaoValida(
  origem: string | null,
  destino: string,
  transicoes: TransicaoDeStatus[]
): boolean {
  if (origem === null || origem === destino) return true;
  const doOrigem = transicoes.filter(t => t.status_origem === origem);
  if (doOrigem.length === 0) return true;
  return doOrigem.some(t => t.status_destino === destino);
}

export interface PlanoDeMovimento {
  permitidas: string[];
  bloqueadas: VendaBloqueada[];
}

export function planejarMovimentoEmMassa(
  vendas: VendaParaMover[],
  idsSelecionados: string[],
  destino: string,
  transicoes: TransicaoDeStatus[]
): PlanoDeMovimento {
  const porId = new Map(vendas.map(v => [v.id, v]));
  const permitidas: string[] = [];
  const bloqueadas: VendaBloqueada[] = [];

  for (const id of new Set(idsSelecionados)) {
    const venda = porId.get(id);
    if (!venda) {
      bloqueadas.push({ sale_id: id, motivo: 'Venda não encontrada ou sem acesso.' });
    } else if (transicaoValida(venda.status, destino, transicoes)) {
      permitidas.push(id);
    } else {
      bloqueadas.push({
        sale_id: id,
        motivo: `Transição de status inválida: ${venda.status} → ${destino}`,
      });
    }
  }
  return { permitidas, bloqueadas };
}

/** A RPC canônica ainda não existe neste banco (PostgREST PGRST202 / Postgres 42883). */
export function rpcInexistente(
  erro: { code?: string; message?: string } | null
): boolean {
  if (!erro) return false;
  if (erro.code === 'PGRST202' || erro.code === '42883') return true;
  return /could not find the function|does not exist/i.test(erro.message ?? '');
}

/** Probabilidade (fração 0-1) → texto "75%"; nulo quando a etapa não tem probabilidade cadastrada. */
export function formatarProbabilidadeDaEtapa(
  p: number | null | undefined
): string | null {
  if (p === null || p === undefined || Number.isNaN(Number(p))) return null;
  return `${Math.round(Number(p) * 100)}%`;
}
