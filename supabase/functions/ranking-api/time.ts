/**
 * Quem é membro de um time, no modelo que o banco realmente tem.
 *
 * POR QUE ISSO EXISTE
 *
 * `ranking-api/index.ts` consultava `.from("team_members")` em seis pontos
 * (linhas 89, 167, 186, 262, 317 e 382, antes desta mudança) — e essa relação
 * **não existe** no banco. O que existe é:
 *
 *   - `public.teams` com uma coluna `sdr_id` (o SDR do time);
 *   - `public.team_closers` com `(team_id, closer_id)` (os closers do time).
 *
 * Como `team_members` não existe, o PostgREST responde erro em toda rota de
 * time: `GET team/users`, `GET team/logs`, `GET company/users` com token de
 * time, e as três checagens de pertencimento que protegem contra vazamento de
 * dado entre times (`user/:id`, pontuação por e-mail e `addfield`). A rota
 * está publicada e registrada em `src/hooks/admin/rankingApiCatalog.ts`, então
 * o erro aparece para quem usa a API.
 *
 * O papel devolvido usa o mesmo vocabulário do resto da function
 * (`VALID_ROLES` = sdr | closer | hybrid): quem é SDR e closer do mesmo time
 * sai como `hybrid`.
 *
 * Módulo puro (sem Deno e sem Supabase): o index.ts chama `Deno.serve` no
 * carregamento, então importá-lo num teste subiria um servidor.
 */

export type PapelNoTime = 'sdr' | 'closer' | 'hybrid';

export interface PessoaDoTime {
  id: string;
  name: string;
  email: string | null;
  avatar_url: string | null;
  score_total: number | null;
}

export interface MembroDoTime {
  salesperson_id: string;
  role: PapelNoTime;
  /** Mesmo formato do embed que a rota devolvia antes (`salespeople(...)`). */
  salespeople: PessoaDoTime | null;
}

/** Ids dos membros do time, sem nulo e sem repetição, SDR primeiro. */
export function idsDoTime(sdrId: string | null | undefined, closerIds: Array<string | null | undefined>): string[] {
  const vistos = new Set<string>();
  const ids: string[] = [];
  for (const id of [sdrId, ...closerIds]) {
    if (typeof id === 'string' && id.length > 0 && !vistos.has(id)) {
      vistos.add(id);
      ids.push(id);
    }
  }
  return ids;
}

/** `null` quando a pessoa não é membro do time. */
export function papelNoTime(
  salespersonId: string,
  sdrId: string | null | undefined,
  closerIds: Array<string | null | undefined>,
): PapelNoTime | null {
  const ehSdr = sdrId === salespersonId;
  const ehCloser = closerIds.some(id => id === salespersonId);
  if (ehSdr && ehCloser) return 'hybrid';
  if (ehSdr) return 'sdr';
  if (ehCloser) return 'closer';
  return null;
}

export function ehMembroDoTime(
  salespersonId: string | null | undefined,
  sdrId: string | null | undefined,
  closerIds: Array<string | null | undefined>,
): boolean {
  if (typeof salespersonId !== 'string' || salespersonId.length === 0) return false;
  return papelNoTime(salespersonId, sdrId, closerIds) !== null;
}

/**
 * Monta a lista de membros na ordem dos ids do time, juntando os dados das
 * pessoas carregadas. Membro sem pessoa correspondente (vendedor apagado, por
 * exemplo) aparece com `salespeople: null` em vez de desaparecer da lista:
 * sumir calado esconderia um dado inconsistente.
 */
export function montarMembros(
  sdrId: string | null | undefined,
  closerIds: Array<string | null | undefined>,
  pessoas: PessoaDoTime[],
): MembroDoTime[] {
  const porId = new Map(pessoas.map(p => [p.id, p]));
  return idsDoTime(sdrId, closerIds).map(id => ({
    salesperson_id: id,
    role: papelNoTime(id, sdrId, closerIds) as PapelNoTime,
    salespeople: porId.get(id) ?? null,
  }));
}
