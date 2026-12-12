/**
 * Fluxos centrais com resultado verificado (etapa 143 / achado A-142).
 *
 * Antes este arquivo era um roteiro de navegação: os três casos passavam sem
 * verificar nada — `if (await elemento.isVisible())` envolvia cada asserção, e
 * quando o elemento não existia o teste terminava em verde. Um teste assim não
 * reprova quando a tela quebra; só gasta tempo.
 *
 * Aqui cada caso verifica o resultado: onde a tela parou, o que apareceu e o
 * que o componente mostra. Quando o dado depende da base (lista de vendas), o
 * caso verifica o resultado possível — venda na lista ou estado vazio — em vez
 * de não verificar nada.
 */
import { test, expect } from '@playwright/test';
import { HAS_AUTH, loadPage, restoreSession, skipReason } from './helpers/page-helpers';

test.describe('Fluxos centrais', () => {
  test.describe('com sessão real', () => {
    test.skip(!HAS_AUTH, skipReason());

    test.beforeEach(async ({ page }) => {
      await restoreSession(page);
    });

    test('dashboard abre no painel de indicadores, sem cair no login', async ({
      page,
    }) => {
      await loadPage(page, '/dashboard');

      await expect(page).toHaveURL(/\/dashboard$/);
      await expect(page).toHaveTitle(/Dashboard/i);
      await expect(page.getByText('Faturamento Total')).toBeVisible();
      await expect(page.getByText('Conversão Global')).toBeVisible();

      // Trocar o período não pode derrubar o painel nem recarregar a rota.
      await page.getByRole('button', { name: 'Semana' }).click();
      await expect(page.getByText('Faturamento Total')).toBeVisible();
      await expect(page).toHaveURL(/\/dashboard$/);
    });

    test('vendas lista as vendas ou diz que não há nenhuma', async ({ page }) => {
      await loadPage(page, '/vendas');

      await expect(page).toHaveURL(/\/vendas$/);
      await expect(page.getByRole('heading', { name: 'Vendas' })).toBeVisible();

      const cartao = page.getByTitle('Predição de IA').first();
      if ((await cartao.count()) === 0) {
        await expect(page.getByText('Nenhuma venda encontrada')).toBeVisible();
        return;
      }

      await cartao.click();

      const dialogo = page.getByRole('dialog');
      await expect(dialogo.getByText('Inteligência Preditiva (IA)')).toBeVisible();
      await expect(dialogo.getByText('Score de Fechamento')).toBeVisible();
      // O score é o número que o componente renderiza — não pode sair vazio.
      await expect(dialogo.getByText(/^\d+%$/)).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(dialogo).toBeHidden();
    });
  });

  test('login com e-mail inválido mostra a validação e fica na tela', async ({
    page,
  }) => {
    await loadPage(page, '/auth');

    await page.getByPlaceholder('seu@email.com').fill('invalido@sem-dominio');
    await page.getByPlaceholder('••••••••').fill('1234567890');
    await page.getByRole('button', { name: /ACESSAR CIRCUITO/i }).click();

    await expect(page.getByText('Email inválido')).toBeVisible();
    await expect(page).toHaveURL(/\/auth$/);
  });
});
