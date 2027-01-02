#!/usr/bin/env node
/**
 * Trava de destino dos testes E2E (Playwright).
 *
 * Os testes de tela criam e apagam orcamento, pedido, venda e comissao. Este
 * script e chamado ANTES de cada passo que roda Playwright e recusa o disparo
 * quando o banco (VITE_SUPABASE_URL) ou o site (PLAYWRIGHT_BASE_URL) nao esta
 * ja garantidamente fora de producao:
 *
 *   - VITE_SUPABASE_URL vazia, invalida ou ausente             -> exit 2 (destino vazio)
 *   - VITE_SUPABASE_URL apontando para a base oficial           -> exit 3 (destino proibido)
 *     (usyxfpqlsspldubptrdl.supabase.co ou qualquer *.supabase.co)
 *   - PLAYWRIGHT_BASE_URL preenchida fora da lista local       -> exit 3 (destino proibido)
 *
 * Lista de destinos permitidos (so loopback):
 *   banco: http://127.0.0.1:<porta> | http://localhost:<porta> | http://[::1]:<porta>
 *   site : http://localhost:<porta> (padrao do playwright.config.ts:5173),
 *          http://127.0.0.1:<porta> | http://[::1]:<porta>
 *
 * Uso:
 *   node scripts/ci/verificar-destino-e2e.mjs            (le o ambiente atual)
 *   VITE_SUPABASE_URL=http://127.0.0.1:54321 PLAYWRIGHT_BASE_URL=http://localhost:5173 \
 *     node scripts/ci/verificar-destino-e2e.mjs
 */
import { fileURLToPath } from 'node:url';

export const REF_DE_PRODUCAO = 'usyxfpqlsspldubptrdl';
const HOSTS_LOOPBACK = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

function loopback(u) {
  if (!u) return null;
  let url;
  try {
    url = new URL(u);
  } catch {
    return { ok: false, motivo: 'URL invalida' };
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    return { ok: false, motivo: `protocolo nao permitido (${url.protocol})` };
  }
  if (url.hostname.endsWith('.supabase.co') || url.hostname.includes(REF_DE_PRODUCAO)) {
    return { ok: false, motivo: 'aponta para a nuvem do Supabase (producao)' };
  }
  if (!HOSTS_LOOPBACK.has(url.hostname)) {
    return { ok: false, motivo: `host nao permitido (${url.hostname}); use localhost/127.0.0.1` };
  }
  return { ok: true };
}

/** Avalia o ambiente e devolve { ok, erros, avisos }. Nunca lanca. */
export function avaliarDestino(env = process.env) {
  const erros = [];
  const avisos = [];
  const banco = (env.VITE_SUPABASE_URL ?? '').trim();
  const site = (env.PLAYWRIGHT_BASE_URL ?? '').trim();

  if (!banco) {
    erros.push({
      codigo: 2,
      campo: 'VITE_SUPABASE_URL',
      motivo: 'destino vazio: suba o banco descartavel (scripts/ci/banco-de-teste.sh) antes dos E2E',
    });
  } else {
    const r = loopback(banco);
    if (!r.ok) {
      erros.push({ codigo: 3, campo: 'VITE_SUPABASE_URL', motivo: `destino proibido: ${r.motivo} (${banco})` });
    }
  }

  if (site) {
    const r = loopback(site);
    if (!r.ok) {
      erros.push({ codigo: 3, campo: 'PLAYWRIGHT_BASE_URL', motivo: `destino proibido: ${r.motivo} (${site})` });
    }
  } else if (env.CI) {
    // Sem PLAYWRIGHT_BASE_URL o playwright cai no padrao http://localhost:5173; em CI
    // isso e permitido, mas o aviso fica registrado para quem lê o log.
    avisos.push('PLAYWRIGHT_BASE_URL ausente: usando o padrao local http://localhost:5173');
  }

  return { ok: erros.length === 0, erros, avisos };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = avaliarDestino();
  for (const a of r.avisos) console.log(`[destino-e2e] aviso: ${a}`);
  if (!r.ok) {
    for (const e of r.erros) console.log(`::error title=Destino E2E proibido::${e.campo}: ${e.motivo}`);
    process.exit(r.erros[0].codigo);
  }
  console.log('[destino-e2e] ok: banco e site sao locais (fora de producao)');
}
