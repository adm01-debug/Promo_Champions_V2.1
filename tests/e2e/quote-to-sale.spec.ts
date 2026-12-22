import { test, expect } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * E2E: Aprovação de orçamento → Converter em venda.
 * Valida:
 *   1. Botão "Converter em venda" aparece quando status = approved e sem sale_id.
 *   2. Clique cria 1 registro em `sales` e 1 em `orders` vinculados ao quote.
 *   3. Segunda invocação da RPC é idempotente (não cria segunda venda/pedido).
 *   4. UI atualiza mostrando badge "Convertido em venda".
 *
 * Requer sessão Supabase injetada (LOVABLE_BROWSER_AUTH_STATUS=injected).
 * Skip gracioso se ausente para não quebrar CI sem auth.
 */

import {
  HAS_AUTH,
  SESSION_JSON,
  STORAGE_KEY,
  SUPABASE_ANON,
  SUPABASE_URL,
  skipReason,
} from './helpers/auth';
import { aprovarQuoteComProva, cleanupQuote } from './helpers/quote-to-sale-helpers';

test.describe('Fluxo: aprovar orçamento e converter em venda', () => {
  test.skip(!HAS_AUTH, `Sessão E2E ausente: ${skipReason()}`);

  let client: SupabaseClient;
  let quoteId: string;

  test.beforeAll(async () => {
    const session = JSON.parse(SESSION_JSON) as {
      access_token: string;
      refresh_token: string;
    };
    client = createClient(SUPABASE_URL, SUPABASE_ANON, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${session.access_token}` } },
    });
    await client.auth.setSession(session);

    // Seed: orçamento aprovado com 1 item, total consistente.
    const total = 250.0;
    const { data: quote, error: qErr } = await client
      .from('quotes')
      .insert({
        client_name: 'E2E Cliente Convert',
        title: 'E2E Orçamento Convert',
        total_value: total,
        subtotal: total,
        // Nasce 'draft': a guarda da RN-24 recusa INSERT já aprovado sem prova.
        status: 'draft',
        source: 'manual',
      })
      .select('id')
      .single();
    if (qErr || !quote) throw new Error(`Falha ao criar quote: ${qErr?.message}`);
    quoteId = quote.id;

    const { error: iErr } = await client.from('quote_items').insert({
      quote_id: quoteId,
      product_name: 'Brinde E2E',
      quantity: 2,
      unit_price: 125.0,
      total_price: total,
    });
    if (iErr) throw new Error(`Falha ao criar quote_items: ${iErr.message}`);

    // Aprova com a prova da RN-24 só depois dos itens (o guard anti-sync-race
    // pula approved sem items).
    await aprovarQuoteComProva(client, quoteId, 'approved');

    // Vai para 'won' para exercitar o path que emite ORC-*: em 'approved' o
    // trigger legado trg_convert_quote_to_order ja cria PED-* e a RPC reusa.
    const { data: won, error: wErr } = await client
      .from('quotes')
      .update({ status: 'won' })
      .eq('id', quoteId)
      .select('id');
    if (wErr || !won?.length) throw new Error(`seed won: ${wErr?.message ?? '0 linhas'}`);
  });

  test.afterAll(async () => {
    if (!client || !quoteId) return;
    await cleanupQuote(client, quoteId, { clientNames: ['E2E Cliente Convert'] });
  });

  test('converte via UI e é idempotente na segunda chamada', async ({
    page,
    context,
  }) => {
    // Restaura sessão no browser
    await context.addInitScript(
      ([key, json]) => {
        window.localStorage.setItem(key, json);
      },
      [STORAGE_KEY, SESSION_JSON] as const
    );

    await page.goto('/orcamentos', { waitUntil: 'domcontentloaded' });

    // Localiza o card do orçamento e abre o detalhe
    const quoteCard = page.getByText('E2E Orçamento Convert').first();
    await quoteCard.waitFor({ state: 'visible', timeout: 15_000 });
    // O card não é clicável: o dialog abre pelo botão "Detalhes".
    const card = quoteCard.locator(
      'xpath=ancestor::div[.//button[contains(normalize-space(.), "Detalhes")]][1]'
    );
    await card.getByRole('button', { name: /Detalhes/i }).click();

    // Botão visível e conversão
    const convertBtn = page.getByRole('button', { name: /Converter em venda/i });
    await expect(convertBtn).toBeVisible();
    await convertBtn.click();

    // Aguarda toast de sucesso
    await expect(page.getByText(/Convertido em venda|Pedido ORC-/i).first()).toBeVisible({
      timeout: 10_000,
    });

    // Valida no banco: exatamente 1 sale e 1 order
    const { data: quoteAfter } = await client
      .from('quotes')
      .select('sale_id, status')
      .eq('id', quoteId)
      .single();
    expect(quoteAfter?.sale_id).toBeTruthy();
    expect(quoteAfter?.status).toBe('converted');

    const { count: salesCount } = await client
      .from('sales')
      .select('*', { count: 'exact', head: true })
      .eq('id', quoteAfter!.sale_id!);
    expect(salesCount).toBe(1);

    const { data: orders } = await client
      .from('orders')
      .select('id, order_number')
      .eq('quote_id', quoteId);
    expect(orders?.length).toBe(1);
    expect(orders?.[0].order_number).toMatch(/^ORC-\d{8}-\d{8}$/);

    // Idempotência: nova chamada direta na RPC não duplica
    const first = orders![0].id;
    const { data: retry, error: retryErr } = await client.rpc(
      'fn_convert_quote_to_sale' as never,
      { _quote_id: quoteId } as never
    );
    expect(retryErr).toBeNull();
    expect((retry as { idempotent: boolean; order_id: string }).idempotent).toBe(true);
    expect((retry as { order_id: string }).order_id).toBe(first);

    const { count: ordersCountAfter } = await client
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('quote_id', quoteId);
    expect(ordersCountAfter).toBe(1);
  });
});
