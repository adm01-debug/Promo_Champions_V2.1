/**
 * Fluxos centrais com resultado verificado (etapa 143 / achado A-142).
 *
 * Antes este arquivo era um roteiro de navegação: os três casos passavam sem
 * verificar nada — `if (await elemento.isVisible())` envolvia cada asserção, e
 * quando o elemento não existia o teste terminava em verde. Um teste assim não
 * reprova quando a tela quebra; só gasta tempo.
 *
 * Aqui cada caso verifica o resultado: onde a tela parou, o que apareceu e o
 * que o componente mostra. Quando o dado depende da base (indicadores do
 * dashboard, lista de vendas), o caso verifica o resultado possível — número
 * calculado ou estado vazio explícito — em vez de não verificar nada.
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

      // O painel renderiza o indicador ou o estado vazio explícito — nunca tela em branco.
      await expect(
        page.getByText('Faturamento Total').or(page.getByText('Nenhum faturamento registrado')).first(),
      ).toBeVisible();
      await expect(
        page.getByText('Conversão Global').or(page.getByText('Sem dados de conversão')).first(),
      ).toBeVisible();

      // Trocar o período não pode derrubar o painel nem recarregar a rota.
      const seletorPeriodo = page.getByRole('button', { name: /PERÍODO:/i });
      await seletorPeriodo.click();
      await page.getByRole('menuitem', { name: 'Semana', exact: true }).click();
      await expect(page.getByRole('button', { name: /PERÍODO:\s*Semana/i })).toBeVisible();
      await expect(page).toHaveURL(/\/dashboard$/);
      await expect(page).toHaveTitle(/Dashboard/i);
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

/**
 * Suíte E2E — fluxos centrais do vendedor.
 *
 * Etapa 143 (docs/qa/04-PLANO.md, achado A-142): os três casos originais
 * navegavam e não verificavam nada -- cada um tinha um `if (await
 * elemento.isVisible())` e, quando o elemento não existia, passava sem
 * asserção nenhuma (`/dashboard` não é rota do app, então os dois primeiros
 * casos nunca entravam no `if`).
 *
 * Os três casos abaixo verificam o RESULTADO do fluxo, com dados mockados
 * no nível de rede (mesmo padrão de `dashboard-navigation.spec.ts`), sem
 * depender de sessão real nem de base populada.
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

/** Linha de `sales` com as colunas que `SALES_LIST_COLUMNS` seleciona. */
const MOCK_SALE = {
  id: '11111111-2222-3333-4444-555555555555',
  client_id: 'c1',
  client_name: 'Cliente E2E',
  product_id: 'p1',
  product_name: 'Caneca E2E',
  sku: 'SKU-E2E',
  amount: 1500,
  status: 'pending',
  salesperson_id: null,
  sdr_id: null,
  closer_id: null,
  created_at: '2026-01-05T12:00:00.000Z',
  ai_prediction_score: 73,
  ai_prediction_reasoning: 'Cliente com histórico de recompra',
  whatsapp_status: null,
  whatsapp_last_interaction: null,
  markup_pct: 32.5,
  margin_amount: 487.5,
  unit_cost: 28.4,
  total_cost: 1012.5,
  cost_source: 'manual',
  cost_synced_at: null,
  client: { name: 'Cliente E2E' },
  product: { name: 'Caneca E2E' },
};

/** Chave de storage do supabase-js v2: `sb-<ref do projeto>-auth-token`. */
const SUPABASE_REF = new URL(
  process.env.VITE_SUPABASE_URL ?? 'https://usyxfpqlsspldubptrdl.supabase.co'
).hostname.split('.')[0];
const STORAGE_KEY = `sb-${SUPABASE_REF}-auth-token`;

async function primeAuthentication(page: Page) {
  await page.route('**/auth/v1/user*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_SESSION.user),
    })
  );

  await page.route('**/rest/v1/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'content-range': '0-0/0' },
      body: JSON.stringify([]),
    })
  );

  // Registrado depois do genérico: no Playwright a última rota é a que vence.
  // A lista de vendas (view `sales_with_markup`) devolve uma linha; o resumo de
  // markup (`select=markup_pct`) devolve vazio para o `fetchAllRows` encerrar na
  // primeira janela. Regex em vez de glob: `?` do glob é curinga e casaria com
  // outras tabelas de prefixo `sales`.
  await page.route(/\/rest\/v1\/sales(_with_markup)?\?/, (route) => {
    const select = new URL(route.request().url()).searchParams.get('select') ?? '';
    if (select.trim() === 'markup_pct') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'content-range': '0-0/0' },
        body: JSON.stringify([]),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'content-range': '0-0/1' },
      body: JSON.stringify([MOCK_SALE]),
    });
  });

  await page.addInitScript(
    ({ session, key }) => {
      localStorage.setItem(key, JSON.stringify(session));
      localStorage.setItem('supabase.auth.token', JSON.stringify(session));
    },
    { session: MOCK_SESSION, key: STORAGE_KEY }
  );
}

test.describe('Fluxos centrais — vendas', () => {
  test.beforeEach(async ({ page }) => {
    await primeAuthentication(page);
  });

  test('a lista de vendas mostra o card da venda com cliente e valor', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/vendas');

    await expect(page.getByText('Cliente E2E').first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Caneca E2E').first()).toBeVisible();
    await expect(page.getByTitle('Predição de IA').first()).toBeVisible();
    expect(errors, `Erros de runtime: ${errors.join(' | ')}`).toHaveLength(0);
  });

  test('o card de venda abre o painel de IA com o score da venda', async ({ page }) => {
    await page.goto('/vendas');

    const aiButton = page.getByTitle('Predição de IA').first();
    await expect(aiButton).toBeVisible({ timeout: 20_000 });
    await aiButton.click();

    await expect(page.getByText('Inteligência Preditiva (IA)')).toBeVisible();
    await expect(page.getByText('Score de Fechamento')).toBeVisible();
    await expect(page.getByText('73%')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByText('Inteligência Preditiva (IA)')).toBeHidden();
  });
});

test.describe('Fluxos centrais — login', () => {
  test('login com senha errada mostra o erro e mantém o usuário em /auth', async ({ page }) => {
    // Anônimo: nenhuma sessão no storage, /auth não deve redirecionar.
    await page.route('**/rest/v1/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'content-range': '0-0/0' },
        body: JSON.stringify([]),
      })
    );
    await page.route('**/auth/v1/token*', (route) =>
      route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'invalid_grant',
          error_description: 'Invalid login credentials',
          msg: 'Invalid login credentials',
        }),
      })
    );
    await page.addInitScript(() => localStorage.clear());

    await page.goto('/');

    await page.getByLabel('E-mail de Acesso').fill('invalid@example.com');
    await page.getByLabel('Senha de Acesso').fill('senhaerrada123');
    await page.getByRole('button', { name: /acessar circuito/i }).click();

    await expect(page.getByText(/Credenciais inválidas/)).toBeVisible({ timeout: 15_000 });
    await expect(page).toHaveURL(/\/auth/);
  });
});
