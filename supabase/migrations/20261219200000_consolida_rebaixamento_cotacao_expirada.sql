-- Etapa 044 / A-125 (segunda parte): consolida num único caminho o
-- rebaixamento de venda ganha quando a cotação de origem volta a rascunho.
--
-- A primeira parte do achado (status externo desconhecido virar "ganho" por
-- adivinhação) já foi corrigida no PR #1088 (status-mapping.ts, mapeamento
-- explícito e exaustivo; "expired" nunca produz won/completed/closed).
--
-- O que restava — confirmado agora, não no arquivo/linha que 03-ACHADOS.md
-- citava (supabase/migrations/20261027140000_lgpd_gamificacao_r3.sql:850-852
-- é o award_sale_xp, sem relação com isto; citação do achado está errada,
-- mas o problema que ela descreve é real e foi reproduzido em Postgres local):
--
--   1. supabase/functions/receive-quote-webhook/index.ts chama
--      sync_quote_from_webhook, que roda em UMA transação:
--        a) UPDATE quotes SET status = p_status, ...
--           → dispara tr_sync_quote_to_sale (AFTER UPDATE OF status,
--             total_value) → sync_quote_to_sale_status() decide o novo
--             status de sales COM proteção de estado terminal (migration
--             20260718000001).
--        b) na sequência, UPDATE sales SET status = p_pipeline_status, ...
--           SEM NENHUMA proteção — sobrescreve o que (a) acabou de proteger.
--      Reproduzido localmente (Postgres 16 descartável): uma venda 'won'
--      criada por um webhook "approved" voltava para 'lead' num segundo
--      webhook "draft" do mesmo external_quote_id, mesmo com a trigger de
--      2026-07-18 ativa — porque o passo (b) roda depois e não checa nada.
--
--   2. Mesmo sem o passo (b), a própria trigger sync_quote_to_sale_status
--      não protegia o status 'closed' — mas é exatamente o valor que o seu
--      próprio CASE produz para uma cotação 'approved', e 'closed' é ganho
--      canônico no app (src/constants/index.ts: WON_SALE_STATUSES =
--      ['completed','won','closed']). Sem isto, uma venda 'closed' também
--      seria rebaixada por essa mesma trigger, com ou sem o passo (b).
--
-- Correção (consolida no caminho único = a trigger de 2026-07-18):
--   * sync_quote_to_sale_status: estado terminal protegido passa a incluir
--     'closed', junto com 'won'/'completed'/'cancelled'.
--   * sync_quote_from_webhook: quando a venda já existe, o UPDATE de
--     `sales` não escreve mais `status`/`amount` — esses dois já saem
--     corretos (e protegidos) da trigger disparada pelo UPDATE de `quotes`
--     feito poucas linhas antes, na mesma transação. Só os campos que a
--     trigger não cobre (cliente/vendedor/nome do produto) continuam sendo
--     escritos aqui. Para venda nova (não existe ainda) nada muda: não há
--     estado anterior para proteger.
--
-- Verificado em Postgres 16 local descartável (sem acesso ao Supabase de
-- produção nesta sessão — PAT inválido): ver corpo da PR para o script e a
-- saída. Produção só aplica isto quando esta migration for mergeada em
-- main (auto-apply-migrations.yml).

CREATE OR REPLACE FUNCTION public.sync_quote_to_sale_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_pipeline_status TEXT;
  v_current_sale_status TEXT;
BEGIN
  IF NEW.sale_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Read the current sale status to decide whether to allow sync
  SELECT status INTO v_current_sale_status
  FROM public.sales
  WHERE id = NEW.sale_id;

  -- Terminal states must never be overwritten by a quote status change.
  -- 'closed' entrou aqui porque é exatamente o que o CASE abaixo produz
  -- para 'approved', e é ganho canônico (WON_SALE_STATUSES em
  -- src/constants/index.ts) — sem ele, essa mesma trigger rebaixava uma
  -- cotação aprovada que voltasse a rascunho.
  IF v_current_sale_status IN ('won', 'completed', 'closed', 'cancelled') THEN
    RETURN NEW;
  END IF;

  v_pipeline_status := CASE
    WHEN NEW.status = 'draft'    THEN 'lead'
    WHEN NEW.status = 'sent'     THEN 'proposal'
    WHEN NEW.status = 'approved' THEN 'closed'
    WHEN NEW.status = 'rejected' THEN 'cancelled'
    WHEN NEW.status = 'expired'  THEN 'cancelled'
    ELSE v_current_sale_status  -- unknown quote status → leave sale status unchanged
  END;

  -- Only write when the status actually needs to change
  IF v_pipeline_status IS DISTINCT FROM v_current_sale_status THEN
    UPDATE public.sales
    SET
      status     = v_pipeline_status,
      amount     = NEW.total_value,
      updated_at = now()
    WHERE id = NEW.sale_id;
  ELSE
    -- Status unchanged — still sync the amount
    UPDATE public.sales
    SET
      amount     = NEW.total_value,
      updated_at = now()
    WHERE id = NEW.sale_id;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_quote_from_webhook(
  p_external_quote_id  text,
  p_quote_number       text,
  p_title              text,
  p_description        text,
  p_client_name        text,
  p_client_email       text,
  p_client_phone       text,
  p_seller_name        text,
  p_external_seller_id text,
  p_status             text,
  p_pipeline_status    text,
  p_total_value        numeric,
  p_subtotal           numeric,
  p_discount_percent   numeric,
  p_discount_amount    numeric,
  p_items              jsonb,
  p_valid_until        timestamptz,
  p_notes              text,
  p_sent_at            timestamptz,
  p_approved_at        timestamptz,
  p_rejected_at        timestamptz,
  p_quote_created_at   timestamptz,
  p_sale_product_name  text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_client_id         uuid;
  v_salesperson_id    uuid;
  v_quote_id          uuid;
  v_sale_id           uuid;
  v_quote_inserted    boolean := false;
  v_now               timestamptz := now();
  v_items_sem_produto int := 0;
BEGIN
  -- 1) Upsert de cliente — mesmo helper que a edge function chamava via RPC
  IF p_client_email IS NOT NULL OR p_client_phone IS NOT NULL THEN
    v_client_id := public.upsert_client_from_quote(
      p_client_name, p_client_email, p_client_phone, NULL
    );
  END IF;

  -- 2) Vendedor externo → salesperson interno (external_seller_map)
  IF p_external_seller_id IS NOT NULL THEN
    SELECT salesperson_id INTO v_salesperson_id
    FROM public.external_seller_map
    WHERE external_source = 'gift_store'
      AND external_id = p_external_seller_id;
  END IF;

  -- 3) Quote existente — FOR UPDATE serializa retries concorrentes do mesmo
  --    external_quote_id dentro da transação
  SELECT id, sale_id INTO v_quote_id, v_sale_id
  FROM public.quotes
  WHERE external_quote_id = p_external_quote_id
  LIMIT 1
  FOR UPDATE;

  IF v_quote_id IS NULL THEN
    BEGIN
      INSERT INTO public.quotes (
        client_name, client_email, client_phone, seller_name,
        external_seller_id, client_id, created_by, title, description,
        total_value, status, external_reference, external_quote_id,
        quote_number, subtotal, discount_percent, discount_amount,
        items, valid_until, notes, source, synced_from_external,
        sync_status, last_synced_at, sent_at, approved_at, rejected_at,
        created_at, updated_at
      ) VALUES (
        p_client_name, p_client_email, p_client_phone, p_seller_name,
        p_external_seller_id, v_client_id, v_salesperson_id, p_title,
        p_description, p_total_value, p_status, p_quote_number,
        p_external_quote_id, p_quote_number, p_subtotal,
        p_discount_percent, p_discount_amount, p_items, p_valid_until,
        p_notes, 'gift_store', true, 'synced', v_now,
        p_sent_at, p_approved_at, p_rejected_at,
        COALESCE(p_quote_created_at, v_now), v_now
      )
      RETURNING id INTO v_quote_id;
      v_quote_inserted := true;
    EXCEPTION WHEN unique_violation THEN
      -- Dois webhooks concorrentes criando o mesmo external_quote_id:
      -- cai no caminho de update em vez de estourar 23505.
      SELECT id, sale_id INTO v_quote_id, v_sale_id
      FROM public.quotes
      WHERE external_quote_id = p_external_quote_id
      LIMIT 1
      FOR UPDATE;
    END;
  END IF;

  IF NOT v_quote_inserted THEN
    UPDATE public.quotes SET
      client_name          = p_client_name,
      client_email         = p_client_email,
      client_phone         = p_client_phone,
      seller_name          = p_seller_name,
      external_seller_id   = p_external_seller_id,
      client_id            = v_client_id,
      created_by           = v_salesperson_id,
      title                = p_title,
      description          = p_description,
      total_value          = p_total_value,
      status               = p_status,
      external_reference   = p_quote_number,
      quote_number         = p_quote_number,
      subtotal             = p_subtotal,
      discount_percent     = p_discount_percent,
      discount_amount      = p_discount_amount,
      items                = p_items,
      valid_until          = p_valid_until,
      notes                = p_notes,
      source               = 'gift_store',
      synced_from_external = true,
      sync_status          = 'synced',
      last_synced_at       = v_now,
      sent_at              = COALESCE(p_sent_at, sent_at),
      approved_at          = COALESCE(p_approved_at, approved_at),
      rejected_at          = COALESCE(p_rejected_at, rejected_at),
      updated_at           = v_now
    WHERE id = v_quote_id;
  END IF;

  -- 4) Substituição atômica dos itens normalizados (delete + insert na mesma
  --    transação — antes eram duas chamadas PostgREST independentes)
  IF p_items IS NOT NULL
     AND jsonb_typeof(p_items) = 'array'
     AND jsonb_array_length(p_items) > 0 THEN
    DELETE FROM public.quote_items WHERE quote_id = v_quote_id;

    INSERT INTO public.quote_items (
      quote_id, product_id, product_name, quantity, unit_price,
      discount_amount, total_price
    )
    SELECT
      v_quote_id,
      prod.id,
      it.item->>'product_name',
      ROUND((it.item->>'quantity')::numeric)::int,
      (it.item->>'unit_price')::numeric,
      0,
      COALESCE(
        (it.item->>'subtotal')::numeric,
        (it.item->>'quantity')::numeric * (it.item->>'unit_price')::numeric
      )
    FROM jsonb_array_elements(p_items) AS it(item)
    LEFT JOIN public.products AS prod
      ON prod.id::text = it.item->>'product_id';

    -- Observabilidade: itens cujo product_id externo não existe em products
    SELECT COUNT(*) INTO v_items_sem_produto
    FROM jsonb_array_elements(p_items) AS it(item)
    LEFT JOIN public.products AS prod
      ON prod.id::text = it.item->>'product_id'
    WHERE NULLIF(it.item->>'product_id', '') IS NOT NULL
      AND prod.id IS NULL;
  END IF;

  -- 5) Pipeline (sales) + vínculo sale_id no quote.
  --
  -- Venda já existente: o UPDATE de `quotes` acima já disparou
  -- tr_sync_quote_to_sale (AFTER UPDATE OF status, total_value), que grava
  -- o novo status/amount em public.sales com a proteção de estado terminal
  -- de sync_quote_to_sale_status() — esse é o único caminho de status
  -- agora. Escrever `status`/`amount` aqui de novo era o segundo caminho,
  -- sem proteção nenhuma, que sempre vencia por rodar depois (ver
  -- comentário no topo do arquivo desta migration). Só seguem aqui os
  -- campos que a trigger não cobre.
  IF v_sale_id IS NOT NULL THEN
    UPDATE public.sales SET
      client_name    = p_client_name,
      product_name   = p_sale_product_name,
      client_id      = v_client_id,
      salesperson_id = v_salesperson_id,
      updated_at     = v_now
    WHERE id = v_sale_id;
  ELSE
    -- Venda nova: não há estado anterior para proteger, o status inicial
    -- vem do mapeamento do webhook.
    INSERT INTO public.sales (
      client_name, product_name, amount, status, category,
      client_id, salesperson_id, source, created_at
    ) VALUES (
      p_client_name, p_sale_product_name, p_total_value, p_pipeline_status,
      'brindes', v_client_id, v_salesperson_id, 'gift_store',
      COALESCE(p_quote_created_at, v_now)
    )
    RETURNING id INTO v_sale_id;

    UPDATE public.quotes SET sale_id = v_sale_id WHERE id = v_quote_id;
  END IF;

  RETURN jsonb_build_object(
    'quote_id',          v_quote_id,
    'sale_id',           v_sale_id,
    'client_id',         v_client_id,
    'salesperson_id',    v_salesperson_id,
    'itens_sem_produto', v_items_sem_produto
  );
END;
$$;
