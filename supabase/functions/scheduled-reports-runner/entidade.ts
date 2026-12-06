/**
 * Resolucao e validacao da entidade consultada pelo relatorio agendado.
 *
 * POR QUE ISSO EXISTE
 *
 * `executeReport` montava `admin.from(entity)` com `entity` vindo de
 * `custom_reports.entity` e, quando o relatorio e do tipo `cross`, de
 * `custom_reports.config.base` — um JSONB **sem CHECK**, gravavel por
 * qualquer `authenticated` no seu proprio relatorio. O client do runner usa
 * service_role e ignora RLS, e so as quatro entidades do mapa de dono
 * recebiam recorte por vendedor. Fora do mapa: nenhum recorte.
 *
 * Com `config.base = "_internal_secrets"` o runner lia a tabela de onde ele
 * mesmo tira o segredo do pg_cron e mandava `key`/`value` por e-mail, em CSV,
 * com link assinado valido por 7 dias.
 *
 * As duas funcoes irmas que executam o mesmo tipo de relatorio ja tinham a
 * allowlist no mesmo ponto do fluxo — `report-builder-execute/index.ts` e
 * `report-embed-public/index.ts`. O runner era o unico sem ela.
 *
 * Modulo puro (sem Deno, sem Supabase, sem fetch) para ter teste proprio.
 */

/**
 * Entidades que um relatorio pode consultar. Lista identica a de
 * `report-builder-execute/index.ts` e `report-embed-public/index.ts`: se o
 * construtor de relatorios aceita, o agendamento do mesmo relatorio tambem
 * aceita, e vice-versa. `leads` fica na lista por paridade com o construtor;
 * a tabela nao existe no banco oficial e a consulta falha sozinha no
 * PostgREST, caindo no mesmo catch.
 */
export const ALLOWED_ENTITIES = [
  'sales',
  'accounts',
  'activities',
  'leads',
  'salespeople_public',
  'clients',
] as const;

export class EntidadeNaoPermitidaError extends Error {
  constructor(entidade: string) {
    super(`Entidade de relatorio nao permitida: ${entidade}`);
    this.name = 'EntidadeNaoPermitidaError';
  }
}

/**
 * Aplica os remapeamentos do runner e recusa o que nao esta na allowlist.
 *
 * @param entity valor de `custom_reports.entity`
 * @param base valor de `custom_reports.config.base` (usado quando entity e `cross`)
 * @throws EntidadeNaoPermitidaError quando a entidade resolvida nao e permitida
 */
export function resolverEntidade(entity: unknown, base: unknown): string {
  let resolvida = String(entity ?? '');
  if (resolvida === 'salespeople') resolvida = 'salespeople_public';
  if (resolvida === 'cross') resolvida = String(base ?? 'sales');

  if (!(ALLOWED_ENTITIES as readonly string[]).includes(resolvida)) {
    throw new EntidadeNaoPermitidaError(resolvida);
  }
  return resolvida;
}
