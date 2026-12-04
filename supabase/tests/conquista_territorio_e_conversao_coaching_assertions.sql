-- Conquista de território e as CTEs de conversão do coaching enxergam a venda
-- gravada como `closed`.
--
-- Em produção as 550 vendas ganhas estão como `won` (464) e `closed` (86), e
-- ZERO como `completed` (medição citada em
-- supabase/migrations/20261201021500_fix_metricas_usam_deal_status.sql,
-- comentário linhas 10-14). Dois objetos filtravam o status cru e por isso
-- ignoravam as 86 `closed`:
--   - trigger public.tr_territory_conquest (WHEN com 'won' OR 'completed');
--   - view public.coaching_impact_metrics (FILTER com status = 'completed',
--     que em produção casa com nada).
-- Corrigidos em 20261202210000_conquista_e_conversao_usam_deal_status.sql
-- para a coluna GENERATED `sales.deal_status`.
--
-- Este arquivo é comportamental: grava uma venda `closed` de verdade e cobra o
-- efeito. Roda inteiro dentro de BEGIN/ROLLBACK — não suja produção.
--
-- POR QUE O TERRITÓRIO DO TESTE É NOMEADO PELO PRODUTO
-- public.sales tem dois triggers de território que se sobrepõem:
--   - tr_territory_conquest  -> private.handle_territory_conquest() (usa
--     NEW.territory_id e grava o dono correto);
--   - tr_sync_territory      -> public.sync_territory_ownership(), que IGNORA
--     NEW.territory_id e resolve o território por
--     `name = COALESCE(product_name, category, 'Outros')`.
-- Como o segundo roda depois, qualquer território cujo nome não bata com o
-- product_name da venda é sobrescrito com current_owner_id = NULL. Com
-- território de nome aleatório, a asserção 1 falhava por causa disso, não por
-- causa do filtro de deal_status que esta migration conserta.
-- Nomear o território com o product_name faz os dois triggers concordarem e
-- isola o que o teste realmente cobra.
--
-- Uso:
--   psql -f supabase/tests/conquista_territorio_e_conversao_coaching_assertions.sql

\set ON_ERROR_STOP on

BEGIN;

-- Serializa execuções simultâneas (CI de várias PRs no mesmo banco).
SELECT pg_advisory_xact_lock(hashtext('supabase/tests/conquista_territorio_e_conversao_coaching_assertions.sql'));

-- Injeta auth.uid() para award_sale_xp, que o trigger trg_award_sale_xp chama
-- ao gravar a venda. Sem isto a funcao aborta com
-- 'Autenticacao obrigatoria (28000)' e o INSERT da venda falha em cascata,
-- deixando o territorio sem dono. Mesmo padrao de quote-to-sale-stress.sql:46.
-- A transacao termina em ROLLBACK, entao o vendedor escolhido nao e afetado.
SELECT set_config(
  'request.jwt.claims',
  json_build_object(
    'sub', (SELECT auth_user_id FROM public.salespeople WHERE auth_user_id IS NOT NULL ORDER BY created_at LIMIT 1),
    'role', 'authenticated'
  )::text,
  true
);

DO $$
DECLARE
  v_salesperson_id UUID;
  v_coach_id UUID := gen_random_uuid();
  v_territory_id UUID;
  v_territory_name TEXT := 'territorio-teste-deal-status-' || left(replace(gen_random_uuid()::text, '-', ''), 12);
  v_territory_lost TEXT := 'territorio-teste-perdido-' || left(replace(gen_random_uuid()::text, '-', ''), 12);
  v_territory_upd TEXT := 'territorio-teste-update-' || left(replace(gen_random_uuid()::text, '-', ''), 12);
  v_territory_orfao TEXT := 'territorio-teste-orfao-' || left(replace(gen_random_uuid()::text, '-', ''), 12);
  v_sale_id UUID;
  v_rev NUMERIC;
  v_deals INT;
  v_session_id UUID;
  v_owner_id UUID;
  v_historico INT;
  v_pre NUMERIC;
  v_post NUMERIC;
  v_pre_ticket NUMERIC;
BEGIN
  SELECT id INTO v_salesperson_id FROM public.salespeople ORDER BY created_at LIMIT 1;
  IF v_salesperson_id IS NULL THEN
    RAISE EXCEPTION 'sem_vendedor_para_o_teste: public.salespeople está vazia';
  END IF;

  -- --------------------------------------------------------------------------
  -- 1. Venda `closed` conquista território
  --    Antes do conserto: o WHEN do trigger só aceitava 'won'/'completed',
  --    então nada rodava e current_owner_id ficava NULL.
  -- --------------------------------------------------------------------------
  INSERT INTO public.territories (name, total_revenue, total_deals)
  VALUES (v_territory_name, 0, 0)
  RETURNING id INTO v_territory_id;

  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES ('Cliente Teste deal_status', v_territory_name, 1234.56, 'closed', 'subscription', v_salesperson_id, v_territory_id);

  SELECT current_owner_id INTO v_owner_id FROM public.territories WHERE id = v_territory_id;
  IF v_owner_id IS DISTINCT FROM v_salesperson_id THEN
    RAISE EXCEPTION 'venda_closed_nao_conquistou_territorio: current_owner_id=% esperado=%', v_owner_id, v_salesperson_id;
  END IF;

  SELECT count(*) INTO v_historico FROM public.territory_history WHERE territory_id = v_territory_id;
  IF v_historico <> 1 THEN
    RAISE EXCEPTION 'historico_de_conquista_nao_gravado: % linhas em territory_history (esperado 1)', v_historico;
  END IF;

  -- --------------------------------------------------------------------------
  -- 2. CTEs pre/pos conversão do coaching contam a venda `closed`
  --    Antes do conserto: FILTER (WHERE sa.status = 'completed') em produção
  --    casa com zero linha, então pre/post_conversion e os tickets vinham 0.
  -- --------------------------------------------------------------------------
  INSERT INTO public.coaching_sessions (salesperson_id, coach_id, scheduled_at, status, completed_at, outcome_rating)
  VALUES (v_salesperson_id, v_coach_id, now() - interval '15 days', 'completed', now() - interval '15 days', 4)
  RETURNING id INTO v_session_id;

  -- uma venda `closed` nos 30 dias ANTES da sessão
  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, created_at)
  VALUES ('Cliente Pre deal_status', 'Produto Pre', 1000.00, 'closed', 'subscription', v_salesperson_id, now() - interval '20 days');

  -- uma venda `closed` nos 30 dias DEPOIS da sessão
  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, created_at)
  VALUES ('Cliente Pos deal_status', 'Produto Pos', 2000.00, 'closed', 'subscription', v_salesperson_id, now() - interval '5 days');

  SELECT pre_conversion, post_conversion, pre_ticket
    INTO v_pre, v_post, v_pre_ticket
  FROM public.coaching_impact_metrics
  WHERE session_id = v_session_id;

  IF v_pre IS NULL THEN
    RAISE EXCEPTION 'sessao_ausente_da_view: coaching_impact_metrics não devolveu a sessão %', v_session_id;
  END IF;
  IF v_pre <= 0 THEN
    RAISE EXCEPTION 'pre_conversion_ignorou_venda_closed: pre_conversion=% (esperado > 0)', v_pre;
  END IF;
  IF v_post <= 0 THEN
    RAISE EXCEPTION 'post_conversion_ignorou_venda_closed: post_conversion=% (esperado > 0)', v_post;
  END IF;
  IF v_pre_ticket <= 0 THEN
    RAISE EXCEPTION 'pre_ticket_ignorou_venda_closed: pre_ticket=% (esperado > 0)', v_pre_ticket;
  END IF;

  -- --------------------------------------------------------------------------
  -- 3. Contraprova: venda perdida NÃO conquista território
  --    `deal_status` mapeia lost/cancelled para 'lost', então o WHEN novo
  --    continua recusando — o conserto alargou o filtro, não o abriu.
  -- --------------------------------------------------------------------------
  INSERT INTO public.territories (name, total_revenue, total_deals)
  VALUES (v_territory_lost, 0, 0)
  RETURNING id INTO v_territory_id;

  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES ('Cliente Perdido deal_status', v_territory_lost, 999.00, 'lost', 'subscription', v_salesperson_id, v_territory_id);

  SELECT current_owner_id INTO v_owner_id FROM public.territories WHERE id = v_territory_id;
  IF v_owner_id IS NOT NULL THEN
    RAISE EXCEPTION 'venda_perdida_conquistou_territorio: current_owner_id=% (esperado NULL)', v_owner_id;
  END IF;

  -- --------------------------------------------------------------------------
  -- 4. UPDATE da venda fechada recomputa o total (não soma de novo)
  --    Resgatado da #908. Com `total_revenue + NEW.amount` e o trigger cobrindo
  --    UPDATE, cada edição inflava o território; aqui o valor tem de seguir a
  --    venda, inclusive numa repetição idêntica.
  -- --------------------------------------------------------------------------
  INSERT INTO public.territories (name, total_revenue, total_deals)
  VALUES (v_territory_upd, 0, 0)
  RETURNING id INTO v_territory_id;

  INSERT INTO public.sales (id, client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES (gen_random_uuid(), 'Cliente Update', v_territory_upd, 1000.00, 'won', 'subscription', v_salesperson_id, v_territory_id)
  RETURNING id INTO v_sale_id;

  UPDATE public.sales SET amount = 5000.00 WHERE id = v_sale_id;
  UPDATE public.sales SET amount = 5000.00 WHERE id = v_sale_id;
  SELECT total_revenue, total_deals INTO v_rev, v_deals FROM public.territories WHERE id = v_territory_id;
  IF v_rev <> 5000.00 THEN
    RAISE EXCEPTION 'update_duplicou_receita: total_revenue=% (esperado 5000, soma incremental daria 11000)', v_rev;
  END IF;
  IF v_deals <> 1 THEN
    RAISE EXCEPTION 'update_duplicou_deals: total_deals=% (esperado 1)', v_deals;
  END IF;

  -- --------------------------------------------------------------------------
  -- 5. Venda sem vendedor não pode virar dona do território
  --    Com o GROUP BY sem `salesperson_id IS NOT NULL`, o grupo NULL ganha o
  --    ORDER BY quando é a maior receita e o território fica sem dono.
  -- --------------------------------------------------------------------------
  INSERT INTO public.territories (name, total_revenue, total_deals)
  VALUES (v_territory_orfao, 0, 0)
  RETURNING id INTO v_territory_id;

  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES ('Sem vendedor', v_territory_orfao, 8000.00, 'won', 'subscription', NULL, v_territory_id);
  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES ('Do vendedor', v_territory_orfao, 1000.00, 'won', 'subscription', v_salesperson_id, v_territory_id);

  SELECT current_owner_id INTO v_owner_id FROM public.territories WHERE id = v_territory_id;
  IF v_owner_id IS DISTINCT FROM v_salesperson_id THEN
    RAISE EXCEPTION 'venda_sem_vendedor_virou_dona: current_owner_id=% esperado=%', v_owner_id, v_salesperson_id;
  END IF;

  RAISE NOTICE 'OK: venda closed conquistou territorio e entrou nas CTEs de conversao (pre=%, post=%, pre_ticket=%)', v_pre, v_post, v_pre_ticket;
  RAISE NOTICE 'OK: update recomputa o total (sem duplicar) e venda sem vendedor nao conquista territorio';
END $$;

ROLLBACK;
