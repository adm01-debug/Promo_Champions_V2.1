/**
 * URLs externas centralizadas do PROMO CHAMPIONS.
 * `VITE_APP_URL`/`VITE_CANONICAL_URL` permitem sobrescrever em build/deploy;
 * os demais são endpoints de terceiros com fallback para o valor padrão.
 */
// ── URLs do próprio app ──
/** URL pública do app (produção na Vercel). Sobrescrever com VITE_APP_URL em outros ambientes. */
export const APP_URL =
  import.meta.env.VITE_APP_URL ?? 'https://promo-champions-v2-1.vercel.app';
/** Domínio canônico de produção (SEO/links públicos). */
export const CANONICAL_URL =
  import.meta.env.VITE_CANONICAL_URL ?? 'https://promochampions.com.br';
// ── Serviços externos ──
export const WA_ME_URL = 'https://wa.me';
/**
 * Central de chamadas do ecossistema (Hello V3): clicar no telefone abre o
 * softphone da central em vez do discador do aparelho de quem clicou.
 * Sobrescrever com VITE_HELLO_URL em homologacao ou dominio proprio.
 */
export const HELLO_URL =
  import.meta.env.VITE_HELLO_URL ?? 'https://hello-v3.vercel.app';
export const DICEBEAR_AVATARS_URL = 'https://api.dicebear.com/7.x/avataaars/svg';
export const PRAVATAR_URL = 'https://i.pravatar.cc/150';
export const CARBON_FIBRE_TEXTURE_URL =
  'https://www.transparenttextures.com/patterns/carbon-fibre.png';
