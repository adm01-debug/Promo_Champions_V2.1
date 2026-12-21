// FP-06: cliente reatribuido sumia da busca semantica do novo responsavel.
// A carteira era lida com o client do chamador, a RLS de client_portfolio
// escondia a linha do ex-dono e o indice gravava salesperson_id nulo — com o
// hash ja atualizado, a reindexacao incremental pulava o registro para sempre.
// Estes testes fixam as duas pontas: leitura da carteira (dono real, sem
// engolir erro) e a decisao de pular quando o dono gravado diverge.
import { assertEquals, assertRejects } from 'jsr:@std/assert@1';
import {
  type CarteiraReader,
  decideIndexAction,
  resolveClientOwner,
} from './resolve-client-owner.ts';

const CLIENTE = '11111111-1111-1111-1111-111111111111';
const DONO_ATUAL = '22222222-2222-2222-2222-222222222222';
const EX_DONO = '33333333-3333-3333-3333-333333333333';

interface ChamadaCarteira {
  table?: string;
  columns?: string;
  eq?: [string, string];
  is?: [string, null];
  order?: [string, { ascending: boolean }];
  limit?: number;
}

/** Carteira falsa: devolve as linhas dadas e registra o encadeamento usado. */
function carteiraFalsa(
  resposta: {
    data?: Array<{ salesperson_id: string | null }> | null;
    error?: { message: string } | null;
  },
  registro: ChamadaCarteira = {}
): CarteiraReader {
  return {
    from: (table: string) => {
      registro.table = table;
      return {
        select: (columns: string) => {
          registro.columns = columns;
          return {
            eq: (col: string, val: string) => {
              registro.eq = [col, val];
              return {
                is: (colIs: string, valIs: null) => {
                  registro.is = [colIs, valIs];
                  return {
                    order: (colOrder: string, opts: { ascending: boolean }) => {
                      registro.order = [colOrder, opts];
                      return {
                        limit: (count: number) => {
                          registro.limit = count;
                          return Promise.resolve({
                            data: resposta.data ?? null,
                            error: resposta.error ?? null,
                          });
                        },
                      };
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
  };
}

Deno.test('resolveClientOwner devolve o dono atual da carteira', async () => {
  const dono = await resolveClientOwner(
    carteiraFalsa({ data: [{ salesperson_id: DONO_ATUAL }] }),
    CLIENTE
  );
  assertEquals(dono, DONO_ATUAL);
});

Deno.test('resolveClientOwner ignora carteira apagada e pega a atribuicao mais recente', async () => {
  const registro: ChamadaCarteira = {};
  await resolveClientOwner(
    carteiraFalsa({ data: [{ salesperson_id: DONO_ATUAL }] }, registro),
    CLIENTE
  );
  assertEquals(registro.table, 'client_portfolio');
  assertEquals(registro.eq, ['client_id', CLIENTE]);
  assertEquals(registro.is, ['deleted_at', null]);
  assertEquals(registro.order, ['assigned_at', { ascending: false }]);
  assertEquals(registro.limit, 1);
});

Deno.test('resolveClientOwner devolve null quando o cliente nao esta em carteira', async () => {
  assertEquals(await resolveClientOwner(carteiraFalsa({ data: [] }), CLIENTE), null);
});

Deno.test('resolveClientOwner falha alto em erro de leitura em vez de gravar dono nulo', async () => {
  await assertRejects(
    () => resolveClientOwner(carteiraFalsa({ error: { message: 'permission denied' } }), CLIENTE),
    Error,
    'client_portfolio read failed'
  );
});

Deno.test('decideIndexAction: conteudo e dono iguais nao reindexam', () => {
  assertEquals(
    decideIndexAction({ content_hash: 'abc', salesperson_id: DONO_ATUAL }, 'abc', DONO_ATUAL),
    'unchanged'
  );
});

Deno.test('decideIndexAction: hash igual com dono nulo gravado pede realinhamento', () => {
  assertEquals(
    decideIndexAction({ content_hash: 'abc', salesperson_id: null }, 'abc', DONO_ATUAL),
    'realign'
  );
});

Deno.test('decideIndexAction: hash igual com dono antigo gravado pede realinhamento', () => {
  assertEquals(
    decideIndexAction({ content_hash: 'abc', salesperson_id: EX_DONO }, 'abc', DONO_ATUAL),
    'realign'
  );
});

Deno.test('decideIndexAction: conteudo mudou reindexa', () => {
  assertEquals(
    decideIndexAction({ content_hash: 'antigo', salesperson_id: DONO_ATUAL }, 'novo', DONO_ATUAL),
    'reindex'
  );
});

Deno.test('decideIndexAction: sem linha no indice reindexa', () => {
  assertEquals(decideIndexAction(null, 'abc', DONO_ATUAL), 'reindex');
});

Deno.test('decideIndexAction: entidade sem dono (playbook/produto) nao realinha a toa', () => {
  assertEquals(decideIndexAction({ content_hash: 'abc', salesperson_id: null }, 'abc', null), 'unchanged');
});
