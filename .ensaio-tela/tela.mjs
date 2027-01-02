// Descartavel: navegador -> app local -> banco de ensaio. Nada sai desta maquina.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
const DB = process.env.DB, APP = 'http://127.0.0.1:5199', A = '00000000-0000-4000-8000-00000000c0a1', B = '00000000-0000-4000-8000-00000000c0b2';
const lit = v => v === null || v === undefined ? 'null' : typeof v === 'boolean' || typeof v === 'number' ? String(v)
  : `'${(typeof v === 'object' ? JSON.stringify(v) : String(v)).replace(/'/g, "''")}'`;
const sql = (uid, q) => {
  const claims = lit(JSON.stringify({ sub: uid, role: 'authenticated' }));
  const out = execFileSync('psql', [DB, '-XqAt', '-v', 'ON_ERROR_STOP=1', '-c', `select set_config('request.jwt.claims',${claims},false)`, '-c', 'set role authenticated', '-c', q], { encoding: 'utf8', stdio: 'pipe' });
  return out.trim().split('\n').slice(1).join('\n');
};
const feitas = [];
async function abreComo(browser, uid, nome) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1500 } });
  const user = { id: uid, aud: 'authenticated', role: 'authenticated', email: `${nome}@ficticio.invalid`, app_metadata: {}, user_metadata: { name: nome }, created_at: '2027-01-01T00:00:00Z' };
  const jwt = ['{"alg":"HS256"}', JSON.stringify({ sub: uid, exp: 4102444800, role: 'authenticated' }), 'x'].map(s => Buffer.from(s).toString('base64url')).join('.');
  await page.addInitScript(([u, t]) => {
    const s = JSON.stringify({ access_token: t, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: u });
    const orig = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) { return /^sb-.*-auth-token$/.test(k) ? s : orig.call(this, k); };
  }, [user, jwt]);
  await page.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin === APP) return route.continue();
    if (/devolucao|orders|roles/.test(url.pathname)) console.log('REQ', req.method(), url.host, url.pathname);
    if (url.port !== '54999') return route.abort();
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: JSON.stringify(body) });
    if (req.method() === 'OPTIONS') return json({});
    if (url.pathname.startsWith('/auth/v1/')) return json(url.pathname.endsWith('/user') ? user : {});
    const um = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
    try {
      const rpc = url.pathname.match(/\/rest\/v1\/rpc\/(devolucao_\w+)$/);
      if (rpc) {
        const args = Object.entries(req.postDataJSON() || {}).map(([k, v]) => `${k} => ${lit(v)}`).join(', ');
        const conjunto = rpc[1] !== 'devolucao_mudar_situacao';
        const r = JSON.parse(sql(uid, conjunto ? `select coalesce(json_agg(t),'[]') from public.${rpc[1]}(${args}) t` : `select public.${rpc[1]}(${args})`));
        feitas.push(`${nome} ${rpc[1]} -> ok`);
        return json(r);
      }
      const tab = url.pathname.match(/\/rest\/v1\/(orders|order_items|salespeople|user_roles|profiles)$/);
      if (tab && req.method() === 'GET') {
        const onde = [...url.searchParams].filter(([, v]) => v.startsWith('eq.')).map(([k, v]) => `${k} = ${lit(v.slice(3))}`);
        const r = JSON.parse(sql(uid, `select coalesce(json_agg(t),'[]') from (select * from public.${tab[1]} ${onde.length ? 'where ' + onde.join(' and ') : ''} limit 50) t`));
        return um ? json(r[0] ?? null) : json(r);
      }
      return um ? json(null) : json([]);
    } catch (e) {
      const m = /ERROR:\s+(.*)/.exec(String(e.stderr || e))?.[1] ?? 'erro';
      feitas.push(`${nome} ${url.pathname.split('/').pop()} -> recusado: ${m.slice(0, 80)}`);
      return json({ message: m, code: 'P0001' }, 400);
    }
  });
  page.on('console', m => { if (/devolu|CORS|Failed to load|fetch/i.test(m.text())) console.log('CONSOLE', m.text().slice(0, 200)); });
  await page.goto(`${APP}/devolucoes`, { waitUntil: 'domcontentloaded' });
  return page;
}
const browser = await chromium.launch();
try {
  const p = await abreComo(browser, A, 'vendedor-a');
  await p.getByRole('button', { name: 'Registrar caso' }).waitFor({ timeout: 90000 });
  for (const t of [/Pular|Fechar|Agora não|Entendi/i]) await p.getByRole('button', { name: t }).first().click({ timeout: 2000 }).catch(() => {});
  await p.getByLabel('Pedido', { exact: true }).click();
  await p.getByRole('option', { name: /TESTE-E491-1/ }).click();
  await p.getByLabel('Quantidade de Caneca ficticia').fill('2');
  await p.getByLabel('Tipo do motivo').selectOption('erro_gravacao');
  await p.getByLabel('Motivo', { exact: true }).fill('Estampa saiu errada (dado ficticio)');
  await p.getByRole('button', { name: 'Registrar caso' }).click();
  await p.locator('[data-frente="logistica"]').waitFor({ timeout: 30000 });
  await p.screenshot({ path: '.ensaio-tela/1-caso-aberto.png', fullPage: true });
  for (const f of ['logistica', 'nota', 'reposicao']) {
    const bloco = p.locator(`[data-frente="${f}"]`);
    await bloco.getByRole('button').first().click();
    await bloco.getByText('Em andamento').waitFor({ timeout: 30000 });
    await bloco.getByRole('button').first().click();
    await bloco.getByText('Concluída').waitFor({ timeout: 30000 });
    console.log(f, '-> Em andamento -> Concluída (na tela)');
  }
  await p.getByText('Resolvida').first().waitFor({ timeout: 30000 });
  await p.screenshot({ path: '.ensaio-tela/2-desfecho.png', fullPage: true });
  console.log('desfecho Resolvida visivel; botoes nas frentes:', await p.locator('[data-frente] button').count());
  const o = await abreComo(browser, B, 'vendedor-b');
  await o.getByRole('button', { name: 'Registrar caso' }).waitFor({ timeout: 60000 });
  await o.waitForTimeout(3000);
  console.log('vendedor B ve o pedido de A na tela:', await o.getByText('TESTE-E491-1').count());
  await o.screenshot({ path: '.ensaio-tela/3-outro-vendedor.png', fullPage: true });
} catch (e) {
  console.log('FALHOU', e.message.split('\n')[0]);
  const pg = browser.contexts().flatMap(c => c.pages())[0];
  await pg?.screenshot({ path: '.ensaio-tela/falha.png' });
} finally {
  console.log(feitas.join('\n'));
  await browser.close();
}
