/**
 * Helpers compartilhados pelos specs quote-to-sale.
 *
 * Realidade do banco (crítico entender):
 *
 *  - Trigger `trg_convert_quote_to_order` cria automaticamente uma order
 *    `PED-*` para todo INSERT/UPDATE de `quotes` que aterrissa em
 *    `status='approved'`. Portanto quotes semeados com approved SEMPRE
 *    já têm uma order pré-existente quando a RPC é chamada.
 *
 *  - Status `won` e `accepted` NÃO disparam o trigger; a RPC entra no
 *    path de criação nova e gera `ORC-YYYYMMDD-NNNNNNNN`. Esse é o único
 *    caminho onde `orders_conversion_seq` avança.
 *
 *  - Regex `ORDER_NUMBER_REGEX` aceita ambos os prefixos.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export const ORDER_NUMBER_REGEX = /^(ORC|PED)-/;
export const ORC_PATTERN = /^ORC-\d{8}-\d{8}$/;
export const PED_PATTERN = /^PED-/;

export type ConversionPayload = {
  sale_id: string;
  order_id: string;
  order_number: string;
  idempotent?: boolean;
  reused_order?: boolean;
  items_count?: number;
};

export type SeedResult = {
  quoteId: string;
  preExistingOrderId: string | null;
  preExistingOrderNumber: string | null;
};

/** Status que a guarda da RN-24 trata como "aprovado". */
export type StatusAprovado = 'approved' | 'accepted' | 'won';

/**
 * RN-24 (migration 20261221050000_aprovacao_orcamento_por_email_rn24):
 * `tg_quotes_guard_client_approval` recusa qualquer transição para
 * approved/accepted/won/converted sem prova de aprovação do cliente por e-mail
 * corporativo. Anexa a prova mínima que a guarda aceita e devolve o id dela.
 *
 * Restrições do banco honradas aqui:
 *   - `source='manual_upload'` exige `storage_path` + `file_sha256`
 *     (quote_approval_evidence_arquivo_check);
 *   - `storage_path` começa pela pasta do próprio orçamento
 *     (quote_approval_evidence_path_check);
 *   - domínio corporativo, senão a guarda exige liberação de coordenador
 *     ([FREE_EMAIL_NEEDS_OVERRIDE]).
 */
export async function anexarProvaDeAprovacao(
  client: SupabaseClient,
  quoteId: string
): Promise<string> {
  // RN-24: a policy quote_approval_evidence_insert só aceita prova em orçamento
  // do próprio vendedor (ou de admin/gestor). Se o seed criou a quote sem
  // created_by, adota o vendedor da sessão antes de anexar — senão o INSERT é
  // recusado pela RLS e o UPDATE para 'approved' morre em
  // [APPROVAL_EVIDENCE_REQUIRED].
  const { data: quoteOwner } = await client
    .from('quotes')
    .select('created_by')
    .eq('id', quoteId)
    .maybeSingle();
  if (quoteOwner && !quoteOwner.created_by) {
    const { data: spId } = await client.rpc('get_current_salesperson_id');
    if (spId) {
      await client.from('quotes').update({ created_by: spId }).eq('id', quoteId);
    }
  }

  // uniq_quote_approval_evidence_sha é (quote_id, file_sha256): numa retentativa
  // do mesmo cenário (ou re-run da suíte) a prova do arquivo fixo já existe.
  // Reaproveita em vez de tentar inserir de novo.
  const { data: existente } = await client
    .from('quote_client_approval_evidence')
    .select('id')
    .eq('quote_id', quoteId)
    .eq('file_sha256', 'a'.repeat(64))
    .maybeSingle();
  if (existente?.id) return existente.id as string;

  const { data: evidence, error } = await client
    .from('quote_client_approval_evidence')
    .insert({
      quote_id: quoteId,
      source: 'manual_upload',
      sender_email: 'e2e@cliente-corporativo.com.br',
      sender_name: 'Cliente E2E',
      received_at: new Date().toISOString(),
      storage_path: `${quoteId}/aprovacao-e2e.eml`,
      file_sha256: 'a'.repeat(64),
      file_name: 'aprovacao-e2e.eml',
      mime_type: 'message/rfc822',
    })    .select('id')
    .single();
  if (error || !evidence) {
    throw new Error(`anexarProvaDeAprovacao: falha ao anexar prova: ${error?.message}`);
  }
  return evidence.id as string;
}

/**
 * Leva o orçamento a um status aprovado anexando antes a prova da RN-24.
 *
 * Use isto em vez de INSERT/UPDATE direto com status aprovado: sem
 * `approval_evidence_id` a guarda aborta com [APPROVAL_EVIDENCE_REQUIRED] e o
 * seed morre antes de o cenário rodar.
 */
export async function aprovarQuoteComProva(
  client: SupabaseClient,
  quoteId: string,
  status: StatusAprovado
): Promise<string> {
  const evidenceId = await anexarProvaDeAprovacao(client, quoteId);
  const { error } = await client
    .from('quotes')
    .update({ status, approval_evidence_id: evidenceId })
    .eq('id', quoteId);
  if (error) throw new Error(`aprovarQuoteComProva: falha ao aprovar quote: ${error.message}`);
  return evidenceId;
}

/**
 * Mesma transição de aprovarQuoteComProva ('approved' com a prova), mas com o
 * status vindo de uma variável em vez de literal. Existe para os seeds que
 * precisam escolher o status em tempo de execução (ex.: ir direto para 'won'):
 * assim a escrita crítica fica concentrada nos helpers, onde a guarda da RN-24
 * é aplicada e o teste estático de contrato (src/test/quote-to-sale-seed-rn24)
 * enxerga a auditoria num lugar só.
 */
export async function aprovarComProvaNoStatus(
  client: SupabaseClient,
  quoteId: string,
  status: StatusAprovado
): Promise<string> {
  return aprovarQuoteComProva(client, quoteId, status);
}

/**
 * Semeia um quote + 1 quote_item e, quando o status dispara o trigger legado,
 * retorna a order pré-existente para asserts de reuso.
 */
export async function seedQuote(
  client: SupabaseClient,
  opts: {
    status: 'draft' | 'approved' | 'accepted' | 'won';
    total: number;
    itemTotal?: number; // default = total
    ownerSpId?: string;
    withItems?: boolean; // default true
    label?: string;
  }
): Promise<SeedResult> {
  const total = opts.total;
  const itemTotal = opts.itemTotal ?? total;
  const label = opts.label ?? 'E2E Quote';

  const insertPayload: Record<string, unknown> = {
    client_name: label,
    title: label,
    total_value: total,
    subtotal: total,
    // Insere como 'draft' para o trigger trg_convert_quote_to_order só
    // disparar no UPDATE, quando os items já existem (guard anti-sync-race
    // pula INSERT approved sem items).
    status: 'draft',
    source: 'manual',
  };
  if (opts.ownerSpId) {
    insertPayload.created_by = opts.ownerSpId;
  } else {
    // Sem ownerSpId explícito, atribui o vendedor do usuário autenticado:
    // a policy de quote_items exige dono (created_by) OU admin/manager —
    // sem isto o seed só funciona para sessões gestoras.
    const { data: spId } = await client.rpc('get_current_salesperson_id');
    if (spId) insertPayload.created_by = spId;
  }

  const { data: q, error } = await client
    .from('quotes')
    .insert(insertPayload)
    .select('id')
    .single();

  if (error || !q) throw new Error(`seedQuote: falha ao criar quote: ${error?.message}`);

  if (opts.withItems !== false) {
    const { error: iErr } = await client.from('quote_items').insert({
      quote_id: q.id,
      product_name: `${label} · item`,
      quantity: 1,
      unit_price: itemTotal,
      total_price: itemTotal,
    });
    if (iErr) throw new Error(`seedQuote: falha ao inserir item: ${iErr.message}`);
  }

  if (opts.status !== 'draft') {
    await aprovarQuoteComProva(client, q.id as string, opts.status);
  }

  // Trigger legado pode ter criado uma order PED-*
  const { data: preOrders } = await client
    .from('orders')
    .select('id, order_number')
    .eq('quote_id', q.id)
    .order('created_at', { ascending: true })
    .limit(1);
  const preOrder = preOrders?.[0] ?? null;

  return {
    quoteId: q.id,
    preExistingOrderId: preOrder?.id ?? null,
    preExistingOrderNumber: preOrder?.order_number ?? null,
  };
}

/**
 * Cleanup determinístico. Ordem crítica para evitar bloqueios de FK:
 *   1. Ler `quotes.sale_id`
 *   2. Localizar TODAS as sales criadas pelo teste — a linkada em
 *      `quotes.sale_id` E eventuais gêmeas: conversões concorrentes ou
 *      reenvios podem gravar mais de uma sale para a mesma quote, e só a
 *      última fica linkada. As demais só são localizáveis pelo
 *      `client_name` semeado — por isso `opts.clientNames` (prefixos) é
 *      obrigatório para specs que convertem de verdade. O match é
 *      case-sensitive e limitado a `created_at >= opts.since` (padrão:
 *      3h) para nunca tocar em vendas de outra spec ou de dados reais.
 *   3. Nullificar `quotes.sale_id` para liberar a FK
 *   4. Limpar filhos de `sales` que NÃO possuem ON DELETE CASCADE/SET NULL:
 *        - `sale_notifications_audit` (populada por tr_notify_sale_victory)
 *        - `follow_up_notifications`  (populada por tr_auto_followup_on_sale)
 *        - `follow_up_audit_logs`     (populada por triggers de follow-up)
 *      Sem isso, o DELETE em `sales` falha com foreign_key_violation.
 *   5. Deletar `sales` (demais filhos caem via CASCADE)
 *   6. Deletar `orders` (FK quote_id -> quotes é SET NULL, precisa delete explícito)
 *   7. Deletar `quotes` (CASCADE remove `quote_items`; delete explícito é defensivo)
 *   7b. O DELETE em `quotes` leva junto, por CASCADE do próprio banco:
 *        - `quote_items`                        (quote_items_quote_id_fkey)
 *        - `quote_client_approval_evidence`     (prova da RN-24)
 *        - `prospect_cadences` → `cadence_tasks` / `cadence_ab_assignments`
 *          (criadas por trg_auto_enroll_quote_cadence quando o seed usa
 *           status 'sent')
 *      Estas três NÃO podem ser apagadas daqui: `authenticated` só tem
 *      SELECT/INSERT em `quote_client_approval_evidence` e SELECT/INSERT/UPDATE
 *      em `prospect_cadences` e `cadence_tasks` (schema.sql:31802, 31784,
 *      31300). Antes da migration 20270216000000 essas FKs eram RESTRICT e o
 *      DELETE em `quotes` era recusado — por isso o cleanup falhava sempre.
 *      A ação de CASCADE é executada pelo próprio Postgres, que não passa pelos
 *      GRANTs nem pela RLS do chamador; a RLS que ainda vale é a de `quotes`
 *      (`admin_delete_quotes`: só admin/gestor apaga orçamento).
 *   8. Deletar as `accounts` que o trigger `trg_auto_link_sale_to_account`
 *      criou a partir do `client_name` da sale — a sale morre no passo 5 e a
 *      conta ficava órfã. Só conta que casa o prefixo, está na janela e não
 *      tem mais sale apontando para ela.
 * Todos os DELETEs têm erro verificado — silenciar aqui deixava vendas de
 * teste órfãs em produção (invariante orphan_sales do CI).
 * Se `strict=true`, verifica ao final que não sobraram linhas.
 */
async function addSalesByClientName(
  client: SupabaseClient,
  saleIds: Set<string>,
  names: string[],
  since: string
): Promise<void> {
for (const prefix of names) {
    const { data: extra, error } = await client
      .from('sales')
      .select('id')
      .like('client_name', `${prefix}%`)
      .eq('source', 'quote_conversion')
      .gte('created_at', since);
    if (error)
      throw new Error(
        `cleanupQuote: falha ao listar sales '${prefix}%': ${error.message}`
      );
    for (const s of extra ?? []) saleIds.add(s.id as string);
  }
}

async function deleteOrphanAccounts(
  client: SupabaseClient,
  names: string[],
  since: string,
  strict: boolean
): Promise<void> {
  // 8. Contas criadas pelo trigger `trg_auto_link_sale_to_account`, que insere
  //    em `accounts` (name = trim(client_name)) a cada sale nova. A sale morre
  //    no passo 5 e a conta ficava: medido em produção em 02/12, 124 de 124
  //    contas eram sobra de E2E ("E2E SDR Test Lead", "E2E Won Multi 1"...).
  //    Só apaga conta que casa o prefixo semeado, está na janela `since` e NÃO
  //    tem mais nenhuma sale apontando para ela.
  for (const prefix of names) {
    const { data: contas, error: cErr } = await client
      .from('accounts')
      .select('id, name')
      .like('name', `${prefix}%`)
      .gte('created_at', since);
    if (cErr)
      throw new Error(
        `cleanupQuote: falha ao listar accounts '${prefix}%': ${cErr.message}`
      );
    for (const conta of contas ?? []) {
      const { count: vivas } = await client
        .from('sales')
        .select('*', { count: 'exact', head: true })
        .eq('account_id', conta.id as string);
      if ((vivas ?? 0) > 0) continue;
      // `.select('id')` porque RLS que barra DELETE devolve erro NULO com 0
      // linhas: sem conferir, a sobra voltaria a passar silenciosa.
      const { data: apagadas, error: dErr } = await client
        .from('accounts')
        .delete()
        .eq('id', conta.id as string)
        .select('id');
      if (dErr)
        throw new Error(
          `cleanupQuote: falha ao deletar account ${conta.name}: ${dErr.message}`
        );
      if ((apagadas ?? []).length === 0) {
        const aviso =
          `cleanupQuote: account '${conta.name}' não foi apagada (RLS exige admin/gestor: ` +
          `policy "Managers can delete accounts")`;
        if (strict) throw new Error(aviso);
        console.warn(aviso);
      }
    }
  }
}

async function deleteSalesAndChildren(
  client: SupabaseClient,
  saleIds: Set<string>,
  quoteId: string,
  quoteSaleId: string | null | undefined
): Promise<void> {
  if (saleIds.size > 0) {
    const ids = [...saleIds];
    if (quoteSaleId) {
      const { error } = await client
        .from('quotes')
        .update({ sale_id: null })
        .eq('id', quoteId);
      if (error)
        throw new Error(`cleanupQuote: falha ao nullificar sale_id: ${error.message}`);
    }
    // Filhos de sales sem CASCADE — precisam ser removidos antes do DELETE em sales.
    for (const t of [
      'sale_notifications_audit',
      'follow_up_notifications',
      'follow_up_audit_logs',
    ] as const) {
      const { error } = await client.from(t).delete().in('sale_id', ids);
      if (error) throw new Error(`cleanupQuote: falha ao limpar ${t}: ${error.message}`);
    }
    const { error } = await client.from('sales').delete().in('id', ids);
    if (error) throw new Error(`cleanupQuote: falha ao deletar sales: ${error.message}`);
  }
}

export async function cleanupQuote(
  client: SupabaseClient,
  quoteId: string | null | undefined,
  opts: { strict?: boolean; clientNames?: string[]; since?: string } = {}
): Promise<void> {
  if (!quoteId) return;

  const { data: q } = await client
    .from('quotes')
    .select('sale_id')
    .eq('id', quoteId)
    .maybeSingle();

  const saleIds = new Set<string>();
  if (q?.sale_id) saleIds.add(q.sale_id);

  const since = opts.since ?? new Date(Date.now() - 3 * 3600_000).toISOString();
  const names = opts.clientNames ?? [];
  await addSalesByClientName(client, saleIds, names, since);

  await deleteSalesAndChildren(client, saleIds, quoteId, q?.sale_id);

  await deleteOrphanAccounts(client, names, since, opts.strict ?? false);

  const { error: oErr } = await client.from('orders').delete().eq('quote_id', quoteId);
  if (oErr) throw new Error(`cleanupQuote: falha ao deletar orders: ${oErr.message}`);
  const { error: iErr } = await client
    .from('quote_items')
    .delete()
    .eq('quote_id', quoteId);
  if (iErr)
    throw new Error(`cleanupQuote: falha ao deletar quote_items: ${iErr.message}`);
  const { data: qRows, error: qErr } = await client
    .from('quotes')
    .delete()
    .eq('id', quoteId)
    .select('id');
  // Sem RLS/GRANT de DELETE a exclusão devolve erro NULO e 0 linhas — o silêncio
  // já mascarou órfão em produção. Tratar como falha.
  if (qErr) throw new Error(`cleanupQuote: falha ao deletar quote: ${qErr.message}`);
  if ((qRows ?? []).length === 0) {
    const { count: aindaExiste } = await client
      .from('quotes')
      .select('*', { count: 'exact', head: true })
      .eq('id', quoteId);
    if ((aindaExiste ?? 0) > 0)
      throw new Error(
        'cleanupQuote: falha ao deletar quote: 0 linhas afetadas (RLS/GRANT de DELETE em quotes)'
      );
  }

  if (opts.strict) {
    const { count: remQuotes } = await client
      .from('quotes')
      .select('*', { count: 'exact', head: true })
      .eq('id', quoteId);
    if ((remQuotes ?? 0) > 0)
      throw new Error(`cleanupQuote: quote ${quoteId} não removido`);
    const { count: remOrders } = await client
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('quote_id', quoteId);
    if ((remOrders ?? 0) > 0)
      throw new Error(`cleanupQuote: orders órfãs para ${quoteId}`);
    if (saleIds.size > 0) {
      const { count: remSales } = await client
        .from('sales')
        .select('*', { count: 'exact', head: true })
        .in('id', [...saleIds]);
      if ((remSales ?? 0) > 0)
        throw new Error(`cleanupQuote: sales órfãs para ${quoteId}`);
    }
    // Prova da RN-24 e cadências saem por CASCADE (passo 7b). Conferir aqui é o
    // que prova que o CASCADE existe em produção: se uma FK voltar a ser
    // RESTRICT, o DELETE acima falha; se virar SET NULL/NO ACTION, a linha
    // sobra e o teste acusa em vez de deixar lixo no banco.
    const { count: remEvidence } = await client
      .from('quote_client_approval_evidence')
      .select('*', { count: 'exact', head: true })
      .eq('quote_id', quoteId);
    if ((remEvidence ?? 0) > 0)
      throw new Error(`cleanupQuote: prova de aprovação órfã para ${quoteId}`);
    const { count: remCadences } = await client
      .from('prospect_cadences')
      .select('*', { count: 'exact', head: true })
      .eq('quote_id', quoteId);
    if ((remCadences ?? 0) > 0)
      throw new Error(`cleanupQuote: prospect_cadences órfãs para ${quoteId}`);
  }
}

export async function getSeqLast(client: SupabaseClient): Promise<number> {
  const { data, error } = await client.rpc('fn_get_orders_conversion_seq_last' as never);
  if (error) throw new Error(`getSeqLast: ${error.message}`);
  const n = Number(data);
  if (!Number.isFinite(n)) throw new Error(`getSeqLast: retorno inválido ${data}`);
  return n;
}

export async function convert(
  client: SupabaseClient,
  quoteId: string
): Promise<{ payload: ConversionPayload | null; error: unknown }> {
  const { data, error } = await client.rpc(
    'fn_convert_quote_to_sale' as never,
    {
      _quote_id: quoteId,
    } as never
  );
  return { payload: (data as ConversionPayload | null) ?? null, error };
}
