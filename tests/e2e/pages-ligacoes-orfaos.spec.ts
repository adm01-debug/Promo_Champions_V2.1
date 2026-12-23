/**
 * E2E — prova com login real das funcionalidades que a varredura de código
 * sem uso ligou (docs/auditoria/atualizacao-2026-12-14/codigo-sem-uso.md).
 *
 * Só lê: abre telas e diálogos, mas não inscreve contato, não grava XP e não
 * altera experimento. Cada teste registra em `annotations` o status HTTP da
 * chamada real ao banco ou à edge function, para servir de evidência.
 *
 * Run with: npx playwright test tests/e2e/pages-ligacoes-orfaos.spec.ts
 */
import { test, expect, type Page } from '@playwright/test';
import { HAS_AUTH, skipReason, restoreSession, loadPage } from './helpers/page-helpers';

const EMAIL = process.env.E2E_TEST_EMAIL ?? '';
const SENHA = process.env.E2E_TEST_PASSWORD ?? '';

function anotar(tipo: string, descricao: string) {
  test.info().annotations.push({ type: tipo, description: descricao });
  console.log(`[ligacoes-orfaos] ${tipo}: ${descricao}`);
}

async function semPermissao(page: Page): Promise<boolean> {
  return /acesso-negado|\/auth/.test(page.url());
}

test.describe('Ligações da varredura de código sem uso', () => {
  test('login consulta o portão de IP (#1498)', async ({ page }) => {
    test.skip(!EMAIL || !SENHA, skipReason());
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
    test.skip(!HAS_AUTH, skipReason());
    await restoreSession(page);
    await loadPage(page, '/sequences');
    const primeira = page.locator('div.cursor-pointer h3').first();
    const vazio = page.getByText('Nenhuma sequência ainda');
    await expect(primeira.or(vazio)).toBeVisible({ timeout: 20_000 });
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
    test.skip(!HAS_AUTH, skipReason());
    await restoreSession(page);
    await loadPage(page, '/admin', 30_000);
    test.skip(await semPermissao(page), 'usuário de teste sem perfil de admin');
    const card = page
      .getByText('Performance Queries')
      .locator('xpath=ancestor::div[contains(@class,"rounded-lg")][1]');
    await expect(card).toBeVisible({ timeout: 20_000 });
    const total = Number((await card.locator('p.text-lg').first().innerText()).trim());
    anotar('performance-queries', `total=${total}`);
    expect(total).toBeGreaterThan(0);
  });

  test('Celebração de XP assina salesperson_xp no realtime (#1427)', async ({ page }) => {
    test.skip(!HAS_AUTH, skipReason());
    const quadros: string[] = [];
    page.on('websocket', ws => {
      ws.on('framesent', f => {
        const texto = typeof f.payload === 'string' ? f.payload : f.payload.toString();
        if (texto.includes('salesperson_xp')) quadros.push(texto);
      });
    });
    await restoreSession(page);
    await loadPage(page, '/dashboard', 30_000);
    await expect.poll(() => quadros.length, { timeout: 30_000 }).toBeGreaterThan(0);
    anotar('realtime', `${quadros.length} assinatura(s) de salesperson_xp`);
  });

  test('Perfil gamer lê o XP real do vendedor (#1500)', async ({ page }) => {
    test.skip(!HAS_AUTH, skipReason());
    await restoreSession(page);
    const xp = page.waitForResponse(r => r.url().includes('/rest/v1/salesperson_xp'), {
      timeout: 30_000,
    });
    await loadPage(page, '/perfil-gamer', 30_000);
    const resposta = await xp;
    anotar('rest/v1/salesperson_xp', `HTTP ${resposta.status()}`);
    expect(resposta.status()).toBe(200);
  });

  test('Experimentos mostra a variante do usuário (#1498)', async ({ page }) => {
    test.skip(!HAS_AUTH, skipReason());
    await restoreSession(page);
    await loadPage(page, '/admin/experimentos', 30_000);
    test.skip(await semPermissao(page), 'usuário de teste sem perfil de admin');
    const rotulo = page.getByText('Sua variante').first();
    const vazio = page.getByText(/nenhum experimento/i).first();
    await expect(rotulo.or(vazio)).toBeVisible({ timeout: 20_000 });
    test.skip(await vazio.isVisible(), 'nenhum experimento cadastrado');
    const badge = rotulo.locator('xpath=following-sibling::*[1]');
    await expect(badge).not.toHaveText('carregando', { timeout: 20_000 });
    anotar('variante', (await badge.innerText()).trim());
  });
});
