/**
 * E2E — prova com dado real (gravando em produção) das três ligações que o
 * `pages-ligacoes-orfaos.spec.ts` só consegue provar com a listagem completada:
 * inscrição de contatos (#1428), variante de experimento (#1498) e aviso
 * gamificado no resgate de desafio (#1500).
 *
 * GRAVA EM PRODUÇÃO. Fica pulado até o dono liberar com E2E_ESCRITA_PRODUCAO=1:
 * - cria uma sequência temporária, inscreve 1 contato e apaga a sequência
 *   (as inscrições saem junto por ON DELETE CASCADE);
 * - cria um experimento temporário, ativa, lê a variante atribuída e apaga
 *   o experimento (atribuições e variantes saem junto);
 * - resgata de verdade um desafio diário já concluído, se houver: credita XP
 *   ao vendedor do usuário de teste e não tem desfazer.
 *
 * Run with: E2E_ESCRITA_PRODUCAO=1 npx playwright test tests/e2e/pages-ligacoes-escrita.spec.ts
 */
import { test, expect, type Page } from '@playwright/test';

const EMAIL = process.env.E2E_TEST_EMAIL ?? '';
const SENHA = process.env.E2E_TEST_PASSWORD ?? '';
const LIBERADO = process.env.E2E_ESCRITA_PRODUCAO === '1' && Boolean(EMAIL && SENHA);
const MOTIVO = 'grava em produção: só roda com E2E_ESCRITA_PRODUCAO=1 e login de teste';

function anotar(tipo: string, descricao: string) {
  test.info().annotations.push({ type: tipo, description: descricao });
  console.log(`[ligacoes-escrita] ${tipo}: ${descricao}`);
}

async function entrar(page: Page): Promise<void> {
  await page.goto('/auth');
  await page.locator('#email').fill(EMAIL);
  await page.locator('#password').fill(SENHA);
  await page.locator('#password').press('Enter');
  await expect(page).not.toHaveURL(/\/auth$/, { timeout: 30_000 });
}

test.describe('Ligações com dado real em produção', () => {
  test('inscreve 1 contato numa sequência temporária (#1428)', async ({ page }) => {
    test.skip(!LIBERADO, MOTIVO);
    const nome = `E2E temporária ${Date.now()}`;
    await entrar(page);
    await page.goto('/sequences');
    await page.getByRole('button', { name: /Nova sequência/i }).click();
    await page.getByPlaceholder('Ex: Outbound C-Level').fill(nome);
    await page.getByRole('button', { name: /^Criar$/ }).click();
    await expect(page.getByRole('heading', { name: nome })).toBeVisible({
      timeout: 20_000,
    });

    try {
      await page.getByRole('button', { name: /Inscrever contatos/i }).click();
      const primeiro = page.getByRole('dialog').getByRole('checkbox').first();
      await expect(primeiro).toBeVisible({ timeout: 20_000 });
      await primeiro.click();
      const inscricao = page.waitForResponse(
        r =>
          r.url().includes('/functions/v1/sequence-enroll') &&
          r.request().method() === 'POST',
        { timeout: 30_000 }
      );
      await page.getByRole('button', { name: /^Inscrever$/ }).click();
      const resposta = await inscricao;
      anotar('functions/v1/sequence-enroll', `HTTP ${resposta.status()}`);
      expect(resposta.ok()).toBe(true);
    } finally {
      await page.goto('/sequences');
      const cartao = page.locator('div.cursor-pointer').filter({ hasText: nome });
      await expect(cartao).toBeVisible({ timeout: 20_000 });
      const remocao = page.waitForResponse(
        r => r.url().includes('/rest/v1/sequences') && r.request().method() === 'DELETE',
        { timeout: 20_000 }
      );
      await cartao.getByRole('button').last().click();
      const apagou = await remocao;
      anotar('limpeza rest/v1/sequences', `HTTP ${apagou.status()}`);
      await expect(cartao).toHaveCount(0, { timeout: 20_000 });
    }
  });

  test('atribui e mostra a variante de um experimento temporário (#1498)', async ({
    page,
  }) => {
    test.skip(!LIBERADO, MOTIVO);
    const nome = `E2E temporário ${Date.now()}`;
    await entrar(page);
    await page.goto('/admin/experimentos');
    await page
      .getByRole('button', { name: /Novo experimento/i })
      .first()
      .click();
    await page.locator('#exp-nome').fill(nome);
    const atribuicoes: string[] = [];
    page.on('response', r => {
      if (r.url().includes('/rest/v1/experiment_assignments')) {
        atribuicoes.push(`${r.request().method()} ${r.status()}`);
      }
    });
    await page.getByRole('button', { name: /Criar experimento/i }).click();
    const cartao = page
      .locator('div')
      .filter({ hasText: nome })
      .filter({ has: page.getByText('Sua variante') })
      .last();

    try {
      await expect(page.getByText(nome).first()).toBeVisible({ timeout: 20_000 });
      const cartaoDaLista = page
        .locator('div')
        .filter({ has: page.getByText(nome, { exact: true }) })
        .filter({ has: page.getByRole('button', { name: 'Ativar' }) })
        .last();
      const ativacao = page.waitForResponse(
        r => r.url().includes('/rest/v1/experiments') && r.request().method() === 'PATCH',
        { timeout: 20_000 }
      );
      await cartaoDaLista.getByRole('button', { name: 'Ativar' }).click();
      const ativou = await ativacao;
      anotar('ativação rest/v1/experiments', `HTTP ${ativou.status()}`);
      expect(ativou.ok()).toBe(true);
      await expect(
        page
          .locator('div')
          .filter({ has: page.getByText(nome, { exact: true }) })
          .filter({ has: page.getByRole('button', { name: 'Encerrar' }) })
          .last()
      ).toBeVisible({ timeout: 20_000 });
      await expect.poll(() => atribuicoes.length, { timeout: 30_000 }).toBeGreaterThan(0);
      anotar('rest/v1/experiment_assignments', atribuicoes.join(', '));
      expect(atribuicoes.every(a => /\s2\d\d$/.test(a))).toBe(true);
      const badge = cartao
        .getByText('Sua variante')
        .locator('xpath=following-sibling::*[1]');
      await expect(badge).toHaveText(/Controle|Variante/, { timeout: 20_000 });
      anotar('variante', (await badge.innerText()).trim());
    } finally {
      const remocao = page.waitForResponse(
        r =>
          r.url().includes('/rest/v1/experiments') && r.request().method() === 'DELETE',
        { timeout: 20_000 }
      );
      await page.getByRole('button', { name: `Excluir ${nome}` }).click();
      const apagou = await remocao;
      anotar('limpeza rest/v1/experiments', `HTTP ${apagou.status()}`);
      await expect(page.getByText(nome, { exact: true })).toHaveCount(0, {
        timeout: 20_000,
      });
    }
  });

  test('resgata de verdade um desafio concluído e mostra o aviso (#1500)', async ({
    page,
  }) => {
    test.skip(!LIBERADO, MOTIVO);
    test.setTimeout(90_000);
    await entrar(page);
    await page.goto('/dashboard/competicao');
    const coletar = page.getByRole('button', { name: /Coletar Recompensa/i }).first();
    const temDesafio = await coletar
      .waitFor({ state: 'visible', timeout: 30_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(
      !temDesafio,
      'nenhum desafio diário concluído e não resgatado para o usuário de teste'
    );
    const resgate = page.waitForResponse(
      r => r.url().includes('/rest/v1/rpc/claim_daily_challenge_reward'),
      { timeout: 30_000 }
    );
    await coletar.click();
    const resposta = await resgate;
    anotar('rpc/claim_daily_challenge_reward', `HTTP ${resposta.status()}`);
    expect(resposta.ok()).toBe(true);
    await expect(page.getByText(/XP Ganhos!/)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('Desafio diario resgatado')).toBeVisible();
  });
});
