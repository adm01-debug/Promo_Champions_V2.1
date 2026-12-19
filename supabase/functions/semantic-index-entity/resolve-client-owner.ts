/**
 * Resolucao do dono (vendedor) de um cliente para o indice semantico.
 *
 * Por que existe: `clients` nao tem coluna de vendedor (semantic-content.ts:
 * `client: { table: 'clients', ownerCol: null }`), entao o dono so sai de
 * `client_portfolio`. Lendo a carteira com o client do chamador, a RLS
 * "Users can read own client_portfolio" esconde a linha de quem nao e o
 * responsavel atual — e o ex-dono ainda consegue editar o cliente pela policy
 * "Users can update own clients" (auth.uid() = user_id). O resultado era
 * `salesperson_id = null` no indice, o que tira o cliente da busca semantica do
 * responsavel atual (policy semantic_index_select_own_or_admin). Por isso a
 * leitura da carteira usa o service client: o dono gravado no indice tem de ser
 * o real, nao o que o chamador enxerga.
 */

/** Client service_role: só o encadeamento de leitura usado aqui. */
export interface CarteiraReader {
  from(table: string): {
    select(columns: string): {
      eq(
        column: string,
        value: string
      ): {
        is(
          column: string,
          value: null
        ): {
          order(
            column: string,
            opts: { ascending: boolean }
          ): {
            limit(count: number): PromiseLike<{
              data: Array<{ salesperson_id: string | null }> | null;
              error: { message: string } | null;
            }>;
          };
        };
      };
    };
  };
}

/**
 * Dono atual do cliente segundo `client_portfolio`, lido com privilegio de
 * servico. Linhas apagadas logicamente ficam de fora e, quando o cliente
 * aparece em mais de uma carteira, vence a atribuicao mais recente
 * (`assigned_at` desc) — que e o que a reatribuicao de carteira atualiza.
 *
 * Erro de leitura sobe como excecao: gravar `null` por falha de consulta e o
 * que sumia com o cliente na busca do responsavel.
 */
export async function resolveClientOwner(
  db: CarteiraReader,
  clientId: string
): Promise<string | null> {
  const { data, error } = await db
    .from('client_portfolio')
    .select('salesperson_id')
    .eq('client_id', clientId)
    .is('deleted_at', null)
    .order('assigned_at', { ascending: false })
    .limit(1);
  if (error) {
    throw new Error(`client_portfolio read failed: ${error.message}`);
  }
  return data?.[0]?.salesperson_id ?? null;
}

export type IndexDecision = 'reindex' | 'unchanged' | 'realign';

/**
 * O que fazer quando ja existe linha no indice.
 *
 * `unchanged` so vale se o conteudo E o dono continuam os mesmos: com o hash
 * igual e o dono divergente (tipicamente `null` gravado por uma indexacao
 * cega de RLS), pular trancava a correcao para sempre, porque o hash gravado
 * nunca mais mudaria. `realign` conserta so a coluna do dono, sem gastar
 * credito de embedding.
 */
export function decideIndexAction(
  existing: { content_hash: string | null; salesperson_id: string | null } | null,
  contentHash: string,
  salespersonId: string | null
): IndexDecision {
  if (!existing || existing.content_hash !== contentHash) return 'reindex';
  if ((existing.salesperson_id ?? null) !== salespersonId) return 'realign';
  return 'unchanged';
}
