/**
 * E2E — prova com login real das funcionalidades que a varredura de código
 * sem uso ligou (docs/auditoria/atualizacao-2026-12-14/codigo-sem-uso.md).
 *
 * Só lê: abre telas e diálogos, mas não inscreve contato, não grava XP e não
 * altera experimento. Cada teste registra em `annotations` o status HTTP da
 * chamada real ao banco ou à edge function, para servir de evidência.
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

  test('Sequências: "Inscrever contatos" abre e lista contatos do banco (#1428)', async ({
    page,
  }) => {
    test.skip(SEM_LOGIN, skipReason());
    await entrar(page);
    await abrir(page, '/sequences');
    const primeira = page.locator('div.cursor-pointer h3').first();
    const vazio = page.getByText('Nenhuma sequência ainda');
    await expect(primeira.or(vazio)).toBeVisible({ timeout: 30_000 });
    test.skip(await vazio.isVisible(), 'nenhuma sequência cadastrada para abrir');

    await primeira.click();
    const botao = page.getByRole('button', { name: /Inscrever contatos/i });
    await expect(botao).toBeVisible({ timeout: 20_000 });

    const busca = page.waitForResponse(r => r.url().includes('/rest/v1/clients'), {
      timeout: 20_000,
    });
    await botao.click();
    await expect(page.getByRole('tab', { name: 'Clientes' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Leads em aberto' })).toBeVisible();
    const resposta = await busca;
    anotar('rest/v1/clients', `HTTP ${resposta.status()}`);
    expect(resposta.status()).toBe(200);
    await expect(page.getByText(/Não foi possível carregar os contatos/)).toHaveCount(0);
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
    await abrir(page, '/admin/experimentos');
    const rotulo = page.getByText('Sua variante').first();
    const vazio = page.getByText(/nenhum experimento/i).first();
    const negado = page.getByText(/acesso negado/i).first();
    await expect(rotulo.or(vazio).or(negado)).toBeVisible({ timeout: 30_000 });
    test.skip(semPermissao(page), 'usuário de teste sem perfil de admin');
    test.skip(await vazio.isVisible(), 'nenhum experimento cadastrado');
    const badge = rotulo.locator('xpath=following-sibling::*[1]');
    await expect(badge).not.toHaveText('carregando', { timeout: 20_000 });
    anotar('variante', (await badge.innerText()).trim());
  });
});
