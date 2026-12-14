/**
 * Versão do build (etapa 158 / achado A-15).
 *
 * `__APP_VERSION__` é injetado em tempo de build por `vite.config.ts` a partir
 * do `package.json`. Sem isso, diante de um problema ninguém sabe qual código
 * está no ar. Em ambiente sem o `define` (Vitest, execução isolada) cai em
 * 'dev' em vez de estourar ReferenceError.
 */
export const APP_VERSION: string =
  typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : 'dev';
