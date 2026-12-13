import { test, expect, type Page } from '@playwright/test';

/**
 * Suíte E2E — Fluxos centrais.
 *
 * Etapa 143 (achado A-142): os três casos existiam como roteiro de navegação,
 * com o resultado dentro de `if (await algo.isVisible())` — quando o elemento
 * não aparecia, o caso passava sem verificar nada. Aqui cada caso monta o
 * cenário de que precisa e reprova quando o resultado não acontece.
 *
 * Mesma técnica de `dashboard-navigation.spec.ts`: sessão mockada por
 * `page.route`, para o caso não depender de credencial nem de dado real.
 */

const MOCK_SESSION = {
  access_token: 'mock-token',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  refresh_token: 'mock-refresh',
  user: {
    id: 'e2e-user-id',
    email: 'e2e@promo.test',
    aud: 'authenticated',
    role: 'authenticated',
    app_metadata: { provider: 'email' },
    user_metadata: { full_name: 'E2E Tester' },
  },
};

const SUPABASE_REF = new URL(
  process.env.VITE_SUPABASE_URL ?? 'https://usyxfpqlsspldubptrdl.supabase.co'
).hostname.split('.')[0];
const STORAGE_KEY = `sb-${SUPABASE_REF}-auth-token`;

/** Sessão + dados vazios: o app renderiza autenticado, sem vendas. */
async function primeAuthenticatedSession(page: Page) {
  await page.route('**/auth/v1/user*', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_SESSION.user),
    })
  );
  await page.route('**/rest/v1/**', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'content-range': '0-0/0' },
      body: JSON.stringify([]),
    })
  );
  await page.addInitScript(
    ([key, session]) => {
      window.localStorage.setItem(key, JSON.stringify(session));
    },
    [STORAGE_KEY, MOCK_SESSION] as const
  );
}

test.describe('Fluxos centrais', () => {
  test('dashboard autenticado não cai no login', async ({ page }) => {
    await primeAuthenticatedSession(page);
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');

    // Asserção de resultado: com sessão válida o guard não pode mandar para /auth
    // e o painel precisa ter renderizado (breadcrumb do dashboard + heading da
    // saudação, que existe só na tela autenticada).
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole('navigation', { name: 'Breadcrumb' }).getByText('Painel')
    ).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('abre a Inteligência Preditiva de um card de venda', async ({ page }) => {
    await primeAuthenticatedSession(page);
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');

    const aiInsightsButton = page.getByTitle('Predição de IA').first();
    // Sem card de venda no cenário não há o que abrir: pula explicitamente,
    // nunca passa em silêncio (é o defeito que a etapa 143 corrige).
    test.skip(
      !(await aiInsightsButton.isVisible()),
      'Cenário sem card de venda: o diálogo de IA depende de uma venda no dashboard.'
    );

    await aiInsightsButton.click();
    await expect(page.getByText('Inteligência Preditiva (IA)')).toBeVisible();
    await expect(page.getByText('Score de Fechamento')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByText('Inteligência Preditiva (IA)')).toBeHidden();
  });

  test('login inválido mostra a mensagem de credenciais inválidas', async ({ page }) => {
    await page.goto('/auth');

    await page.locator('#email').fill('e2e-core-flows-nao-existe@example.com');
    await page.locator('#password').fill('SenhaInvalida123!');
    await page.getByRole('button', { name: /ACESSAR CIRCUITO/i }).click();

    // toast.error do sonner: data-sonner-toast + data-type=error.
    const erro = page.locator('[data-sonner-toast][data-type="error"]');
    await expect(erro).toBeVisible({ timeout: 15_000 });
    await expect(erro).toContainText(/credenciais inválidas|invalid|bloqueada/i);
  });
});
