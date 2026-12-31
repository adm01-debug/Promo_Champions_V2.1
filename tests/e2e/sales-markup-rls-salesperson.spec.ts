/**
 * SEC-Markup — Garante que um usuário com role "salesperson" enxerga
 * markup_pct via `sales_with_markup`, mas NUNCA recebe unit_cost/total_cost
 * (mascarados como null pela view por questões de proteção de dados).
 *
 * Estratégia:
 *  1. Entra com a conta só de vendedor para chamar a Data API.
 *  2. Confirma que o usuário atual NÃO é admin/manager (senão o teste é
 *     inválido para este objetivo e falha).
 *  3. Lê `sales_with_markup` diretamente e valida linha a linha:
 *       - markup_pct pode ser null OU number;
 *       - unit_cost e total_cost DEVEM ser null.
 *  4. Tenta também acessar a tabela base `sales` selecionando as colunas
 *     de custo — o PostgREST deve retornar erro (coluna inexistente na
 *     projeção pública) OU linhas com custos nulos. Nunca valores > 0.
 */
import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { HAS_AUTH, SUPABASE_ANON, SUPABASE_URL, skipReason } from './helpers/auth';

// Conta só de vendedor (scripts/ci/banco-de-teste.sh): a sessão geral do E2E também é admin.
const EMAIL = process.env.E2E_VENDEDOR_EMAIL ?? '';
const PASSWORD = process.env.E2E_VENDEDOR_PASSWORD ?? '';
// HAS_AUTH junto: é o global-setup que recusa rodar contra a base oficial.
const HAS_VENDEDOR = Boolean(HAS_AUTH && EMAIL && PASSWORD);
const SEM_VENDEDOR = skipReason() || 'E2E_VENDEDOR_EMAIL/E2E_VENDEDOR_PASSWORD ausentes';

async function entrarComoVendedor(): Promise<{ token: string; userId: string }> {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.signInWithPassword({
    email: EMAIL,
    password: PASSWORD,
  });
  if (error || !data.session) {
    throw new Error(
      `Login do vendedor de teste falhou: ${error?.message ?? 'sessão vazia'}`
    );
  }
  return { token: data.session.access_token, userId: data.session.user.id };
}

async function rest(path: string, token: string) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: {
      apikey: SUPABASE_ANON,
      Authorization: `Bearer ${token}`,
    },
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* keep raw */
  }
  return { status: res.status, body: text, json };
}

test.describe('SEC-Markup — salesperson não vê custos', () => {
  test.skip(!HAS_VENDEDOR, SEM_VENDEDOR);

  let token = '';
  let userId = '';

  test.beforeAll(async () => {
    ({ token, userId } = await entrarComoVendedor());
  });

  test('sessão é só de vendedor (sem admin/manager)', async () => {
    const { status, json } = await rest(
      `user_roles?user_id=eq.${userId}&select=role`,
      token
    );
    expect(status).toBe(200);
    const roles = Array.isArray(json)
      ? (json as Array<{ role: string }>).map(r => r.role)
      : [];
    expect(roles).toEqual(['salesperson']);
  });

  test('sales_with_markup expõe markup_pct e mascara unit_cost/total_cost', async () => {
    const { status, json } = await rest(
      'sales_with_markup?select=id,amount,markup_pct,margin_amount,unit_cost,total_cost,cost_source&limit=50',
      token
    );
    expect(status, `Falha HTTP ao ler sales_with_markup: ${status}`).toBe(200);
    const rows = Array.isArray(json) ? (json as Array<Record<string, unknown>>) : [];

    // Não é obrigatório existir venda, mas se houver, todas devem estar mascaradas.
    for (const row of rows) {
      expect(
        row.unit_cost,
        `unit_cost vazou para salesperson na venda ${String(row.id)}: ${JSON.stringify(row)}`
      ).toBeNull();
      expect(
        row.total_cost,
        `total_cost vazou para salesperson na venda ${String(row.id)}: ${JSON.stringify(row)}`
      ).toBeNull();
      if (row.markup_pct !== null && row.markup_pct !== undefined) {
        expect(typeof row.markup_pct).toBe('number');
      }
    }
  });

  test('tabela base sales não retorna unit_cost/total_cost com valor > 0', async () => {
    const { status, json } = await rest(
      'sales?select=id,unit_cost,total_cost&limit=50',
      token
    );

    // Cenário aceitável 1: PostgREST bloqueia a projeção (colunas revogadas)
    if (status >= 400) {
      expect([400, 401, 403, 404]).toContain(status);
      return;
    }

    // Cenário aceitável 2: retorna linhas, mas todas com custos nulos.
    expect(status).toBe(200);
    const rows = Array.isArray(json) ? (json as Array<Record<string, unknown>>) : [];
    for (const row of rows) {
      expect(
        row.unit_cost,
        `unit_cost vazou via tabela base para venda ${String(row.id)}`
      ).toBeNull();
      expect(
        row.total_cost,
        `total_cost vazou via tabela base para venda ${String(row.id)}`
      ).toBeNull();
    }
  });

  test('filtro em unit_cost não escapa da máscara', async () => {
    // Se o RLS ou a view estivesse quebrado, um filtro `unit_cost=gt.0`
    // poderia devolver linhas onde o custo é conhecido. Deve resultar
    // em zero linhas OU em erro do PostgREST.
    const { status, json } = await rest(
      'sales_with_markup?unit_cost=gt.0&select=id,unit_cost&limit=5',
      token
    );
    if (status === 200) {
      const rows = Array.isArray(json) ? (json as unknown[]) : [];
      expect(rows.length, 'salesperson conseguiu enumerar vendas por unit_cost > 0').toBe(
        0
      );
    } else {
      expect([400, 401, 403, 404]).toContain(status);
    }
  });
});
