/**
 * Rivalidades da arena: do par bruto da view para o que a tela mostra.
 *
 * A view public.race_rivalries_view entrega o par já normalizado
 * (rival_a < rival_b) com a contagem de ultrapassagens entre os dois. A tela
 * mostra o badge na linha de CADA vendedor, então é preciso virar a tabela:
 * para um vendedor, qual é a rivalidade que vale mostrar e com quem.
 *
 * Lógica pura (sem React, sem Supabase) para ter teste próprio.
 */

/** Linha da view, como o PostgREST devolve (tudo nullable: é view). */
export interface ParDeRivalidade {
  rival_a: string | null;
  rival_b: string | null;
  swap_count: number | null;
  last_swap_at: string | null;
}

export interface RivalidadeDoVendedor {
  /** Vendedor do outro lado da disputa. */
  rivalId: string;
  swapCount: number;
  lastSwapAt: string | null;
}

/**
 * Indexa as rivalidades por vendedor, do par para os dois lados.
 *
 * Descarta linha incompleta (a view é nullable no tipo gerado) e par consigo
 * mesmo. Para cada vendedor guarda a disputa mais acirrada: maior número de
 * ultrapassagens; empate decide pela mais recente, porque é a que tem assunto.
 */
export function rivalidadePorVendedor(
  pares: ParDeRivalidade[]
): Map<string, RivalidadeDoVendedor> {
  const porVendedor = new Map<string, RivalidadeDoVendedor>();

  const considerar = (dono: string, rivalId: string, par: ParDeRivalidade) => {
    const swapCount = par.swap_count ?? 0;
    if (swapCount <= 0) return;
    const atual = porVendedor.get(dono);
    if (atual && !maisAcirrada(swapCount, par.last_swap_at, atual)) return;
    porVendedor.set(dono, { rivalId, swapCount, lastSwapAt: par.last_swap_at ?? null });
  };

  for (const par of pares) {
    const a = par.rival_a;
    const b = par.rival_b;
    if (!a || !b || a === b) continue;
    considerar(a, b, par);
    considerar(b, a, par);
  }

  return porVendedor;
}

function maisAcirrada(
  swapCount: number,
  lastSwapAt: string | null,
  atual: RivalidadeDoVendedor
): boolean {
  if (swapCount !== atual.swapCount) return swapCount > atual.swapCount;
  const nova = lastSwapAt ? Date.parse(lastSwapAt) : 0;
  const velha = atual.lastSwapAt ? Date.parse(atual.lastSwapAt) : 0;
  return nova > velha;
}
