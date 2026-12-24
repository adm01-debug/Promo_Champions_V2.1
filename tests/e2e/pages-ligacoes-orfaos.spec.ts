/**
 * E2E — prova com login real das funcionalidades que a varredura de código
 * sem uso ligou (docs/auditoria/atualizacao-2026-12-14/codigo-sem-uso.md).
 *
 * Só lê: abre telas e diálogos, mas não inscreve contato, não grava XP e não
 * altera experimento. Quando produção não tem o dado que a tela precisa (sequência,
 * experimento, desafio), o item entra só na resposta da listagem; as consultas da
 * funcionalidade continuam indo ao banco real. Cada teste registra em
 * `annotations` o status HTTP da chamada real ao banco ou à edge function,
 * para servir de evidência.
 *
 * Cada teste entra pelo formulário em vez de reaproveitar a sessão do
 * global-setup: com testes em paralelo, o refresh token compartilhado é
 * rotacionado por um teste e invalida os outros, que caem em /auth.
 *
 * Run with: npx playwright test tests/e2e/pages-ligacoes-orfaos.spec.ts
 */
import { test, expect, type Page } from '@playwright/test';
import { skipReason } from './helpers/page-helpers';

const EMAIL = process.env.E2E_TEST_EMAIL ?? '';
const SENHA = process.env.E2E_TEST_PASSWORD ?? '';
const SEM_LOGIN = !EMAIL || !SENHA;

function anotar(tipo: string, descricao: string) {
  test.info().annotations.push({ type: tipo, description: descricao });
  console.log(`[ligacoes-orfaos] ${tipo}: ${descricao}`);
}

async function entrar(page: Page): Promise<void> {
  await page.goto('/auth');
  await page.locator('#email').fill(EMAIL);
  await page.locator('#password').fill(SENHA);
  await page.locator('#password').press('Enter');
  await expect(page).not.toHaveURL(/\/auth$/, { timeout: 30_000 });
}

async function abrir(page: Page, rota: string): Promise<void> {
  await page.goto(rota, { waitUntil: 'domcontentloaded', timeout: 30_000 });
}

function semPermissao(page: Page): boolean {
  return /acesso-negado|\/auth/.test(page.url());
}

const ID_E2E = '00000000-0000-4000-8000-00000000e2e1';
const ID_E2E_2 = '00000000-0000-4000-8000-00000000e2e2';

/**
 * Acrescenta `item` à resposta real de uma listagem do PostgREST, sem gravar
 * nada no banco: a requisição vai ao Supabase e só a resposta é completada.
 * Sem `sempre`, só injeta quando a lista real vem vazia. Consultas por id
 * (`id=eq.`) passam intactas, para a funcionalidade bater no banco real.
 */
async function completarLista(
  page: Page,
  tabela: string,
  item: Record<string, unknown>,
  sempre = false
): Promise<() => boolean> {
  let injetado = false;
  await page.route(
    url => url.pathname === `/rest/v1/${tabela}`,
    async route => {
      const req = route.request();
      if (req.method() !== 'GET' || /[?&]id=eq\./.test(req.url()))
        return route.continue();
      const resposta = await route.fetch();
      let corpo: unknown;
      try {
        corpo = await resposta.json();
      } catch {
        return route.fulfill({ response: resposta });
      }
      if (Array.isArray(corpo) && (sempre || corpo.length === 0)) {
        corpo.push(item);
        injetado = true;
      }
      await route.fulfill({ response: resposta, json: corpo });
    }
  );
  return () => injetado;
}

test.describe('Ligações da varredura de código sem uso', () => {
  test('login consulta o portão de IP (#1498)', async ({ page }) => {
    test.skip(SEM_LOGIN, skipReason());
    await page.goto('/auth');
    const portao = page.waitForResponse(r => r.url().includes('/functions/v1/ip-gate'), {
      timeout: 30_000,
    });
    await page.locator('#email').fill(EMAIL);
    await page.locator('#password').fill(SENHA);
    await page.locator('#password').press('Enter');
    const resposta = await portao;
    anotar('ip-gate', `HTTP ${resposta.status()}`);
    expect(resposta.status()).toBeLessThan(500);
    await expect(page).not.toHaveURL(/\/auth$/, { timeout: 30_000 });
  });

  test('Sequências: "Inscrever contatos" busca clientes e leads no banco (#1428)', async ({
    page,
  }) => {
    test.skip(SEM_LOGIN, skipReason());
    await entrar(page);
    const agora = new Date().toISOString();
    const injetou = await completarLista(page, 'sequences', {
      id: ID_E2E,
      owner_id: ID_E2E,
      name: 'Sequência E2E (não salva)',
      description: null,
      channel_mix: ['email'],
      enabled: false,
      exit_on_reply: true,
      exit_on_meeting: true,
      send_time_optimization: false,
      auto_pause_on_reply: true,
      auto_pause_on_bounce: true,
      created_at: agora,
      updated_at: agora,
    });
    await abrir(page, '/sequences');
    const primeira = page.locator('div.cursor-pointer h3').first();
    await expect(primeira).toBeVisible({ timeout: 30_000 });
    anotar(
      'sequences',
      injetou()
        ? 'sem sequência em produção: uma foi injetada só na resposta da listagem'
        : 'sequência real'
    );

    await primeira.click();
    const botao = page.getByRole('button', { name: /Inscrever contatos/i });
    await expect(botao).toBeVisible({ timeout: 20_000 });

    const clientes = page.waitForResponse(r => r.url().includes('/rest/v1/clients?'), {
      timeout: 20_000,
    });
    await botao.click();
    await expect(page.getByRole('tab', { name: 'Clientes' })).toBeVisible();
    const rc = await clientes;
    anotar('rest/v1/clients', `HTTP ${rc.status()}`);
    expect(rc.status()).toBe(200);

    const leads = page.waitForResponse(
      r => r.url().includes('/rest/v1/sales?') && r.url().includes('status=in.'),
      { timeout: 20_000 }
    );
    await page.getByRole('tab', { name: 'Leads em aberto' }).click();
    const rl = await leads;
    anotar('rest/v1/sales (leads em aberto)', `HTTP ${rl.status()}`);
    expect(rl.status()).toBe(200);
    await expect(page.getByText(/Não foi possível carregar os contatos/)).toHaveCount(0);
  });

  test('Aviso gamificado aparece ao resgatar desafio diário (#1500)', async ({
    page,
  }) => {
    test.skip(SEM_LOGIN, skipReason());
    await entrar(page);
    const agora = new Date().toISOString();
    const reais: number[] = [];
    page.on('response', r => {
      if (r.url().includes('/rest/v1/daily_challenges?')) reais.push(r.status());
    });
    await completarLista(
      page,
      'daily_challenges',
      {
        id: ID_E2E,
        title: 'Desafio E2E (não salvo)',
        description: 'injetado pelo teste',
        challenge_type: 'calls',
        target_value: 1,
        xp_reward: 10,
        challenge_date: agora.slice(0, 10),
        is_active: true,
        created_at: agora,
        updated_at: agora,
      },
      true
    );
    await completarLista(
      page,
      'daily_challenge_progress',
      {
        id: ID_E2E_2,
        challenge_id: ID_E2E,
        salesperson_id: ID_E2E,
        current_value: 1,
        xp_claimed: false,
        completed_at: agora,
        created_at: agora,
        updated_at: agora,
      },
      true
    );
    // O resgate nunca chega ao banco: a RPC é respondida aqui, sem creditar XP.
    await page.route(
      url => url.pathname === '/rest/v1/rpc/claim_daily_challenge_reward',
      route => route.fulfill({ json: { xp_reward: 10 } })
    );
    await abrir(page, '/dashboard/competicao');
    const coletar = page.getByRole('button', { name: /Coletar Recompensa/i }).first();
    await expect(coletar).toBeVisible({ timeout: 30_000 });
    await coletar.click();
    await expect(page.getByText('+10 XP Ganhos!')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('Desafio diario resgatado')).toBeVisible();
    anotar('rest/v1/daily_challenges', `HTTP ${reais.join(',')}`);
    expect(reais.length).toBeGreaterThan(0);
    expect(reais.every(s => s === 200)).toBe(true);
  });

  test('Admin: card Performance Queries mede consultas reais (#1429)', async ({
    page,
  }) => {
    test.skip(SEM_LOGIN, skipReason());
    await entrar(page);
    await abrir(page, '/admin');
    const titulo = page.getByText('Performance Queries');
    await expect(titulo.or(page.getByText(/acesso negado/i).first())).toBeVisible({
      timeout: 30_000,
    });
    test.skip(semPermissao(page), 'usuário de teste sem perfil de admin');
    const card = titulo.locator('xpath=ancestor::div[contains(@class,"rounded-lg")][1]');
    const total = card.locator('p.text-lg').first();
    await expect
      .poll(async () => Number((await total.innerText()).trim()), { timeout: 20_000 })
      .toBeGreaterThan(0);
    anotar('performance-queries', `total=${(await total.innerText()).trim()}`);
  });

  test('Celebração de XP assina salesperson_xp no realtime (#1427)', async ({ page }) => {
    test.skip(SEM_LOGIN, skipReason());
    const quadros: string[] = [];
    page.on('websocket', ws => {
      ws.on('framesent', f => {
        const texto = typeof f.payload === 'string' ? f.payload : f.payload.toString();
        if (texto.includes('salesperson_xp')) quadros.push(texto);
      });
    });
    await entrar(page);
    await abrir(page, '/dashboard');
    await expect.poll(() => quadros.length, { timeout: 30_000 }).toBeGreaterThan(0);
    anotar('realtime', `${quadros.length} assinatura(s) de salesperson_xp`);
  });

  test('Perfil gamer lê o XP real do vendedor (#1500)', async ({ page }) => {
    test.skip(SEM_LOGIN, skipReason());
    await entrar(page);
    const respostas: number[] = [];
    page.on('response', r => {
      if (r.url().includes('/rest/v1/salesperson_xp')) respostas.push(r.status());
    });
    await abrir(page, '/perfil-gamer');
    const semVinculo = page.getByText(/vincular seu acesso/i).first();
    await expect
      .poll(async () => respostas.length > 0 || (await semVinculo.isVisible()), {
        timeout: 30_000,
      })
      .toBe(true);
    test.skip(respostas.length === 0, 'usuário de teste sem vendedor vinculado');
    anotar('rest/v1/salesperson_xp', `HTTP ${respostas.join(',')}`);
    expect(respostas.every(s => s === 200)).toBe(true);
  });

  test('Experimentos mostra a variante do usuário (#1498)', async ({ page }) => {
    test.skip(SEM_LOGIN, skipReason());
    await entrar(page);
    const injetou = await completarLista(page, 'experiments', {
      id: ID_E2E,
      name: 'Experimento E2E (não salvo)',
      description: null,
      is_active: true,
      start_date: null,
      end_date: null,
      created_at: new Date().toISOString(),
      experiment_variants: [
        {
          id: ID_E2E_2,
          experiment_id: ID_E2E,
          name: 'Variante E2E',
          weight: 100,
          config: {},
        },
      ],
    });
    const leituras: { url: string; status: number }[] = [];
    page.on('response', r => {
      if (r.url().includes('/rest/v1/experiments?') && r.url().includes('id=eq.')) {
        leituras.push({ url: r.url(), status: r.status() });
      }
    });
    await abrir(page, '/admin/experimentos');
    const rotulo = page.getByText('Sua variante').first();
    const negado = page.getByText(/acesso negado/i).first();
    await expect(rotulo.or(negado)).toBeVisible({ timeout: 30_000 });
    test.skip(semPermissao(page), 'usuário de teste sem perfil de gestor');
    anotar(
      'experiments',
      injetou()
        ? 'sem experimento em produção: um foi injetado só na resposta da listagem'
        : 'experimento real'
    );
    const badge = rotulo.locator('xpath=following-sibling::*[1]');
    await expect(badge).not.toHaveText('carregando', { timeout: 20_000 });
    await expect.poll(() => leituras.length, { timeout: 20_000 }).toBeGreaterThan(0);
    anotar('rest/v1/experiments?id=eq.', `HTTP ${leituras.map(l => l.status).join(',')}`);
    expect(leituras.every(l => l.status === 200)).toBe(true);
    anotar('variante', (await badge.innerText()).trim());
  });
});
