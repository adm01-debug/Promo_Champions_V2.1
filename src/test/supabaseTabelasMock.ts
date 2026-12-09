/**
 * Mock enxuto do client do Supabase para testes de tela: cada tabela devolve a
 * resposta registrada (`respostas[tabela]`) em qualquer encadeamento de
 * select/eq/order/limit/gte..., e `maybeSingle` devolve a primeira linha.
 */
export type RespostaDaTabela = { data: unknown; error: { message: string } | null };

export function criarClienteMock(respostas: Record<string, RespostaDaTabela>) {
  const make = (tabela: string) => {
    const resp = () => respostas[tabela] ?? { data: [], error: null };
    const q: Record<string, unknown> = {};
    const chain = () => q;
    Object.assign(q, {
      select: chain,
      eq: chain,
      gte: chain,
      order: chain,
      limit: chain,
      maybeSingle: () => {
        const r = resp();
        return Promise.resolve({
          data: Array.isArray(r.data) ? (r.data[0] ?? null) : r.data,
          error: r.error,
        });
      },
      then: (ok: (v: unknown) => unknown) => Promise.resolve(resp()).then(ok),
    });
    return q;
  };
  return { from: make };
}
