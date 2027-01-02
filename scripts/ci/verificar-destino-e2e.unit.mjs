import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { avaliarDestino } from './verificar-destino-e2e.mjs';

const script = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'verificar-destino-e2e.mjs');
const rodar = (env) => spawnSync(process.execPath, [script], { encoding: 'utf8', env: { PATH: process.env.PATH, ...env } });

test('aceita banco e site locais (descartavel no executor)', () => {
  const r = avaliarDestino({ VITE_SUPABASE_URL: 'http://127.0.0.1:54321', PLAYWRIGHT_BASE_URL: 'http://localhost:5173' });
  assert.equal(r.ok, true);
  assert.equal(rodar({ VITE_SUPABASE_URL: 'http://127.0.0.1:54321', PLAYWRIGHT_BASE_URL: 'http://localhost:5173' }).status, 0);
});

test('aceita site padrao do playwright sem PLAYWRIGHT_BASE_URL', () => {
  const r = avaliarDestino({ VITE_SUPABASE_URL: 'http://localhost:54321' });
  assert.equal(r.ok, true);
  assert.equal(rodar({ VITE_SUPABASE_URL: 'http://localhost:54321' }).status, 0);
});

test('recusa banco vazio (exit 2)', () => {
  const r = avaliarDestino({});
  assert.equal(r.ok, false);
  assert.equal(r.erros[0].codigo, 2);
  assert.equal(rodar({}).status, 2);
});

test('recusa a base oficial de producao (exit 3)', () => {
  for (const u of [
    'https://usyxfpqlsspldubptrdl.supabase.co',
    'https://usyxfpqlsspldubptrdl.supabase.co/',
    'http://usyxfpqlsspldubptrdl.supabase.co:8000',
    'https://outroprojeto.supabase.co',
  ]) {
    const r = avaliarDestino({ VITE_SUPABASE_URL: u });
    assert.equal(r.ok, false, u);
    assert.equal(r.erros[0].codigo, 3, u);
    assert.equal(rodar({ VITE_SUPABASE_URL: u }).status, 3, u);
  }
});

test('recusa site de producao ou host desconhecido (exit 3)', () => {
  for (const u of [
    'https://promo-champions.vercel.app',
    'https://exemplo.com',
    'https://usyxfpqlsspldubptrdl.supabase.co',
    'ftp://localhost:5173',
    'nao-e-url',
  ]) {
    const r = avaliarDestino({ VITE_SUPABASE_URL: 'http://127.0.0.1:54321', PLAYWRIGHT_BASE_URL: u });
    assert.equal(r.ok, false, u);
    assert.equal(r.erros[0].codigo, 3, u);
    assert.equal(rodar({ VITE_SUPABASE_URL: 'http://127.0.0.1:54321', PLAYWRIGHT_BASE_URL: u }).status, 3, u);
  }
});

test('recusa host remoto no banco tambem (exit 3)', () => {
  for (const u of ['https://db.exemplo.com', 'http://192.168.0.10:54321', 'postgresql://127.0.0.1:54322']) {
    const r = avaliarDestino({ VITE_SUPABASE_URL: u });
    assert.equal(r.ok, false, u);
    assert.equal(r.erros[0].codigo, 3, u);
  }
});
