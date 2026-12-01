/**
 * Ambiente do deploy e se ele está apontando para o banco de PRODUÇÃO.
 *
 * Por que existe: `src/integrations/supabase/env.ts` cai no projeto de
 * produção (`usyxfpqlsspldubptrdl`) quando `VITE_SUPABASE_URL` não está
 * definida. Isso é intencional para o build de produção, mas um **preview de
 * PR na Vercel** herda o mesmo default: quem abre o link do preview e faz
 * login com a conta real grava de verdade em produção, sem nenhum sinal na
 * tela de que não é um ambiente de teste.
 *
 * O conserto definitivo é um projeto Supabase de staging com env var própria
 * por ambiente na Vercel (receita em docs/STAGING.md) — decisão de custo do
 * dono. Até lá, este módulo torna a situação VISÍVEL em vez de silenciosa.
 *
 * `__DEPLOY_ENV__` é injetado em tempo de build por `vite.config.ts` a partir
 * de `VERCEL_ENV` (production | preview | development). Fora da Vercel vale
 * 'local'.
 */

/** Ref do projeto Supabase de produção — o único que existe hoje. */
export const PRODUCTION_PROJECT_REF = 'usyxfpqlsspldubptrdl';

export type DeployEnv = 'production' | 'preview' | 'development' | 'local';

const RAW: string =
  typeof __DEPLOY_ENV__ === 'string' && __DEPLOY_ENV__ ? __DEPLOY_ENV__ : 'local';

export const deployEnv: DeployEnv =
  RAW === 'production' || RAW === 'preview' || RAW === 'development' ? RAW : 'local';

/** Extrai o ref do projeto de uma URL `https://<ref>.supabase.co`. */
export function projectRefFromUrl(url: string): string | null {
  const m = /^https:\/\/([a-z0-9]{20})\.supabase\.co/.exec(url.trim());
  return m ? m[1] : null;
}

/**
 * true quando este build NÃO é o de produção mas conversa com o banco de
 * produção — ou seja, quando uma gravação feita aqui é real.
 */
export function isNonProductionBuildOnProductionDb(
  supabaseUrl: string,
  env: DeployEnv = deployEnv
): boolean {
  if (env === 'production') return false;
  return projectRefFromUrl(supabaseUrl) === PRODUCTION_PROJECT_REF;
}
