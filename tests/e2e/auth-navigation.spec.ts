import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import {
  HAS_AUTH,
  SESSION_JSON,
  SUPABASE_ANON,
  SUPABASE_URL,
  skipReason,
} from './helpers/auth';
import { restoreSession } from './helpers/page-helpers';

/**
 * Smoke de rotas com a API stubada: serve para provar que o app monta e navega,
 * não para provar o guard. O `role: 'admin'` abaixo é só fixture para o usuário
 * atravessar o `ProtectedRoute` — o guard de papel é verificado nos casos de
 * sessão real do describe "Guard de rota", mais abaixo.
 */
test.describe('Authentication and Navigation Flows', () => {
  test('should redirect unauthenticated users from /dashboard to /auth', async ({
    page,
  }) => {
    // Intercept Supabase session check to return null
    await page.route('**/auth/v1/user', route => {
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'unauthorized' }),
      });
    });

    await page.goto('/dashboard');

    // Should be redirected to /auth
    await expect(page).toHaveURL(/.*auth/);
    await expect(page.getByText(/ACESSO AO CIRCUITO/i)).toBeVisible();
  });

  test('should allow a user to login and see the dashboard', async ({ page }) => {
    // Mock successful Supabase sign in
    await page.route('**/auth/v1/token?grant_type=password', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'mock-token',
          token_type: 'bearer',
          expires_in: 3600,
          refresh_token: 'mock-refresh-token',
          user: { id: 'test-user-id', email: 'test@example.com' },
        }),
      });
    });

    // Mock user fetch
    await page.route('**/auth/v1/user', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'test-user-id', email: 'test@example.com' }),
      });
    });

    // Mock salesperson profile fetch
    await page.route('**/rest/v1/salespeople*', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'sales-123',
            name: 'Test Salesperson',
            email: 'test@example.com',
            role: 'admin',
            auth_user_id: 'test-user-id',
          },
        ]),
      });
    });

    // Mock dashboard data fetch to avoid errors
    await page.route('**/rest/v1/**', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    await page.goto('/auth');

    await page.getByLabel(/E-mail de Acesso/i).fill('test@example.com');
    await page.getByLabel(/Senha de Acesso/i).fill('password123');

    await page.getByRole('button', { name: /ACESSAR CIRCUITO/i }).click();

    // Verify redirection to dashboard
    await expect(page).toHaveURL(/.*dashboard/);

    // Check if dashboard content is visible (Sidebar usually has the app name)
    await expect(page.locator('#main-navigation')).toBeVisible();
  });

  test('should navigate between pages after login', async ({ page }) => {
    // We need to be "logged in" for this.
    // We'll mock the session and salesperson profile.

    await page.addInitScript(() => {
      window.localStorage.setItem(
        'sb-test-auth-token',
        JSON.stringify({
          access_token: 'mock-token',
          token_type: 'bearer',
          expires_in: 3600,
          refresh_token: 'mock-refresh-token',
          user: { id: 'test-user-id', email: 'test@example.com' },
        })
      );
    });

    await page.route('**/auth/v1/user', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'test-user-id', email: 'test@example.com' }),
      });
    });

    await page.route('**/rest/v1/salespeople*', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'sales-123',
            name: 'Test Salesperson',
            email: 'test@example.com',
            role: 'admin',
            auth_user_id: 'test-user-id',
          },
        ]),
      });
    });

    await page.route('**/rest/v1/**', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    await page.goto('/dashboard');
    await expect(page.locator('#main-navigation')).toBeVisible();

    // Navigate to Clientes
    // Assuming the sidebar has a link to /clientes
    const clientesLink = page.locator('a[href="/clientes"]');
    if (await clientesLink.isVisible()) {
      await clientesLink.click();
      await expect(page).toHaveURL(/.*clientes/);
    } else {
      // Try another common route if /clientes is not directly in sidebar
      await page.goto('/vendas');
      await expect(page).toHaveURL(/.*vendas/);
    }
  });

  test('should allow user to logout', async ({ page }) => {
    // Mock session
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'sb-test-auth-token',
        JSON.stringify({
          access_token: 'mock-token',
          user: { id: 'test-user-id', email: 'test@example.com' },
        })
      );
    });

    await page.route('**/auth/v1/user', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'test-user-id', email: 'test@example.com' }),
      });
    });

    await page.route('**/auth/v1/logout', route => {
      route.fulfill({ status: 204 });
    });

    await page.goto('/dashboard');

    // Find logout button - usually in a user profile menu
    // We'll look for a button with "Sair" or a common logout icon
    const userMenuButton = page.locator('button[aria-haspopup="menu"]').first();
    if (await userMenuButton.isVisible()) {
      await userMenuButton.click();
      const logoutButton = page.getByRole('menuitem', { name: /Sair/i });
      if (await logoutButton.isVisible()) {
        await logoutButton.click();
        await expect(page).toHaveURL(/.*auth/);
      }
    }
  });

  test('should allow user to request password reset', async ({ page }) => {
    await page.goto('/auth');

    const forgotPasswordButton = page.getByRole('button', { name: /Esqueci a chave/i });
    await expect(forgotPasswordButton).toBeVisible();
    await forgotPasswordButton.click();

    await expect(page.getByText(/RECUPERAR ACESSO/i)).toBeVisible();

    const resetEmailInput = page.getByPlaceholder(/Email cadastrado/i);
    await resetEmailInput.fill('test@example.com');

    // Mock the reset request
    await page.route('**/auth/v1/recover', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    });

    await page.getByRole('button', { name: /Enviar Resgate/i }).click();

    // O fluxo atual confirma por toast e fecha o modal após aceitar a solicitação.
    await expect(page.getByText(/RECUPERAR ACESSO/i)).not.toBeVisible();
  });
});

/**
 * Guard de rota por papel — só faz sentido com sessão real.
 *
 * Mockar `salespeople.role` no ponto que o teste deveria exercitar fazia o spec
 * passar com ou sem `ProtectedRoute` (achado A-143). Aqui a sessão vem do
 * `global-setup` (E2E_TEST_EMAIL/E2E_TEST_PASSWORD) e o papel é lido de
 * `user_roles` com essa mesma sessão, então a asserção é sobre o comportamento
 * do guard: rota `<Admin>` é `/audit-logs` (src/routes/AppRoutes.tsx:551-553).
 * Sem credencial o describe inteiro é pulado explicitamente — nunca verde falso.
 */
const ROTA_SO_ADMIN = '/audit-logs';
const PAPEIS_POR_PRIVILEGIO = ['admin', 'manager', 'salesperson'] as const;

async function papelDaSessaoE2E(): Promise<string | null> {
  const session = JSON.parse(SESSION_JSON) as {
    access_token: string;
    refresh_token: string;
    user: { id: string };
  };
  const client = createClient(SUPABASE_URL, SUPABASE_ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${session.access_token}` } },
  });
  await client.auth.setSession(session);

  const { data, error } = await client
    .from('user_roles')
    .select('role')
    .eq('user_id', session.user.id);
  if (error) {
    throw new Error(`[e2e guard] não foi possível ler user_roles: ${error.message}`);
  }

  const papeis = (data ?? []).map(linha => String(linha.role));
  return PAPEIS_POR_PRIVILEGIO.find(papel => papeis.includes(papel)) ?? null;
}

test.describe('Guard de rota: papel real da sessão, sem mock', () => {
  test.skip(!HAS_AUTH, `Sessão E2E ausente: ${skipReason()}`);

  test('quem não é admin cai em /acesso-negado e a tentativa é registrada', async ({
    page,
  }) => {
    const papel = await papelDaSessaoE2E();
    test.skip(
      papel === 'admin',
      'Sessão E2E é admin: a negativa é o caso do outro teste deste describe'
    );

    // A policy de INSERT de access_denied_logs exige auth.uid() = user_id
    // (supabase/migrations/20260517112315_9fb13796:76-79), então a escrita
    // acontece como o próprio usuário e pode ser observada pela resposta HTTP.
    const statusDaNegativa: number[] = [];
    page.on('response', resposta => {
      if (
        resposta.url().includes('/rest/v1/access_denied_logs') &&
        resposta.request().method() === 'POST'
      ) {
        statusDaNegativa.push(resposta.status());
      }
    });

    await restoreSession(page);
    await page.goto(ROTA_SO_ADMIN);

    await expect(page).toHaveURL(/acesso-negado/);
    await expect(page.getByRole('heading', { name: /Acesso Negado/i })).toBeVisible();

    await expect
      .poll(() => statusDaNegativa.length, { timeout: 15_000 })
      .toBeGreaterThan(0);
    expect(statusDaNegativa.every(status => status < 400)).toBe(true);
  });

  test('admin abre a rota de admin sem redirect nem negativa', async ({ page }) => {
    const papel = await papelDaSessaoE2E();
    test.skip(
      papel !== 'admin',
      `Sessão E2E tem papel ${papel ?? 'desconhecido'}: sem credencial de admin este caso não roda`
    );

    const negativas: string[] = [];
    page.on('request', requisicao => {
      if (
        requisicao.url().includes('/rest/v1/access_denied_logs') &&
        requisicao.method() === 'POST'
      ) {
        negativas.push(requisicao.url());
      }
    });

    await restoreSession(page);
    await page.goto(ROTA_SO_ADMIN);

    await expect(page).toHaveURL(/audit-logs/);
    await expect(page.getByRole('heading', { name: /Acesso Negado/i })).toHaveCount(0);
    expect(negativas).toHaveLength(0);
  });
});
