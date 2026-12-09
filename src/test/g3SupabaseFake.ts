/**
 * Cliente Supabase falso para os testes das telas de Pipeline/Vendas (G3).
 *
 * Uso nos testes:
 *   vi.mock('@/integrations/supabase/client', async () => {
 *     const { fakeSupabase } = await import('@/test/g3SupabaseFake');
 *     return { supabase: fakeSupabase };
 *   });
 *   responder('from:buying_committee', { data: [...] });
 *   responder('rpc:calculate_deal_risk_score', { error: { message: 'x' } });
 *
 * A cadeia (`select().eq().order()...`) é encadeável em qualquer ordem e
 * resolve com a resposta registrada para `from:<tabela>` / `rpc:<nome>`.
 * `chamadas` guarda cada operação para os testes conferirem o que foi enviado.
 */
export interface RespostaFake {
  data?: unknown;
  error?: { message: string; code?: string } | null;
  count?: number | null;
}

export interface ChamadaFake {
  alvo: string;
  operacoes: Array<{ metodo: string; args: unknown[] }>;
}

const respostas = new Map<string, RespostaFake>();
export const chamadas: ChamadaFake[] = [];

export function responder(alvo: string, resposta: RespostaFake) {
  respostas.set(alvo, resposta);
}

export function limparFake() {
  respostas.clear();
  chamadas.length = 0;
}

export function chamadasDe(alvo: string): ChamadaFake[] {
  return chamadas.filter(c => c.alvo === alvo);
}

export function operacao(chamada: ChamadaFake | undefined, metodo: string) {
  return chamada?.operacoes.find(o => o.metodo === metodo);
}

function resolver(alvo: string, operacoes: ChamadaFake['operacoes']) {
  const resposta = respostas.get(alvo) ?? { data: [], error: null };
  const unico = operacoes.some(o => o.metodo === 'single' || o.metodo === 'maybeSingle');
  let data = resposta.data ?? null;
  if (unico && Array.isArray(data)) data = data[0] ?? null;
  return { data, error: resposta.error ?? null, count: resposta.count ?? null };
}

function construir(alvo: string) {
  const chamada: ChamadaFake = { alvo, operacoes: [] };
  chamadas.push(chamada);
  const builder: unknown = new Proxy(
    {},
    {
      get(_t, prop: string) {
        if (prop === 'then') {
          return (ok: (v: unknown) => unknown, ko?: (e: unknown) => unknown) =>
            Promise.resolve(resolver(alvo, chamada.operacoes)).then(ok, ko);
        }
        return (...args: unknown[]) => {
          chamada.operacoes.push({ metodo: prop, args });
          return builder;
        };
      },
    }
  );
  return builder;
}

export const fakeSupabase = {
  from: (tabela: string) => construir(`from:${tabela}`),
  rpc: (nome: string, args?: unknown) => {
    const builder = construir(`rpc:${nome}`);
    chamadas[chamadas.length - 1]?.operacoes.push({ metodo: 'rpc', args: [args] });
    return builder;
  },
  functions: {
    invoke: (nome: string, opcoes?: unknown) => {
      chamadas.push({
        alvo: `fn:${nome}`,
        operacoes: [{ metodo: 'invoke', args: [opcoes] }],
      });
      return Promise.resolve(resolver(`fn:${nome}`, []));
    },
  },
  channel: () => ({ on: () => ({ subscribe: () => ({}) }), subscribe: () => ({}) }),
  removeChannel: () => undefined,
  auth: {
    getUser: () => Promise.resolve({ data: { user: { id: 'user-1' } }, error: null }),
  },
};
