import { test, expect } from '@playwright/test';
import { HAS_AUTH, skipReason } from './helpers/auth';
import { loadPage, restoreSession } from './helpers/page-helpers';

// Saudação do DashboardHeader: é o primeiro texto que só existe depois que a
// sessão foi aceita e o dashboard montou (src/components/dashboard/DashboardHeader.tsx:46-49).
const SAUDACAO = /Bom dia|Boa tarde|Boa noite|Boa madrugada/;

test.describe('Freight Quest - Core User Flows', () => {
  test.skip(!HAS_AUTH, `Sessão E2E ausente: ${skipReason()}`);

  test('dashboard abre com a sessão e não devolve o usuário para /auth', async ({
    page,
  }) => {
    await restoreSession(page);
    await loadPage(page, '/dashboard');

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(SAUDACAO).first()).toBeVisible({ timeout: 20_000 });
  });

  test('card de venda abre a predição de IA', async ({ page }) => {
    await restoreSession(page);
    await loadPage(page, '/dashboard');

    const botoesDeIA = page.getByRole('button', { name: 'Predição de IA' });
    const total = await botoesDeIA.count();
    test.skip(
      total === 0,
      'Nenhuma venda no ambiente E2E: sem card de venda não existe gatilho para o painel de IA'
    );

    await botoesDeIA.first().click();

    await expect(page.getByText('Inteligência Preditiva (IA)')).toBeVisible();
    await expect(page.getByText('Score de Fechamento')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByText('Inteligência Preditiva (IA)')).toHaveCount(0);
  });
});

test.describe('Freight Quest - Login inválido', () => {
  // Sem sessão E2E de propósito: este caso mede a validação do formulário.
  test('e-mail malformado é barrado antes de chamar o servidor', async ({ page }) => {
    const tentativasDeLogin: string[] = [];
    page.on('request', requisicao => {
      if (requisicao.url().includes('/auth/v1/token'))
        tentativasDeLogin.push(requisicao.url());
    });

    await loadPage(page, '/auth');
    await page.fill('#email', 'sem-arroba');
    await page.fill('#password', 'senha-curta');
    await page.getByRole('button', { name: /ACESSAR CIRCUITO/i }).click();

    await expect(page).toHaveURL(/\/auth/);

    const emailValido = await page
      .locator('#email')
      .evaluate((campo: HTMLInputElement) => campo.checkValidity());
    expect(emailValido).toBe(false);

    // Nenhuma tentativa gasta: o formulário não sai do navegador.
    expect(tentativasDeLogin).toHaveLength(0);
  });
});
