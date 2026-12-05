-- F3065: contrato dos triggers de public.sales apos o profiling.
-- pre-migration: SELECT CASE WHEN (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='private' AND p.proname='refresh_ranking_after_sales_change') = 1 THEN 1 ELSE 0 END
-- Somente leitura. Qualquer divergencia aborta a suite.
DO $t$
DECLARE
  v_n int;
  v_stmt text;
  v_depth int;
BEGIN
  -- 1. O trigger duplicado de territorios saiu (sobrepunha tr_sync_territory).
  SELECT count(*) INTO v_n
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace ns ON ns.oid = c.relnamespace
   WHERE ns.nspname = 'public' AND c.relname = 'sales'
     AND t.tgname = 'update_territories_on_sale';
  IF v_n <> 0 THEN
    RAISE EXCEPTION 'territory_trigger_still_duplicated';
  END IF;

  -- 2. Existe exatamente um refresh de ranking por statement em sales.
  SELECT count(*) INTO v_n
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace ns ON ns.oid = c.relnamespace
   WHERE ns.nspname = 'public' AND c.relname = 'sales'
     AND t.tgname IN ('trg_refresh_ranking_on_sale_change', 'trg_refresh_ranking_apos_venda');
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'ranking_refresh_trigger_count_expected_1_got_%', v_n;
  END IF;

  -- 3. E ele e FOR EACH STATEMENT (pg_trigger.tgtype bit 0x1 = ROW).
  -- O nome nao e fixo: a secao 2 aceita os dois historicos. Fixar um so
  -- fazia a consulta voltar zero linhas, v_n ficar NULL e NULL IS DISTINCT
  -- FROM 0 virar true - vermelho falso no trigger correto (medido em
  -- producao: existe trg_refresh_ranking_on_sale_change, tgtype bit 0 = 0).
  SELECT max((t.tgtype & 1)::int) INTO v_n
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace ns ON ns.oid = c.relnamespace
   WHERE ns.nspname = 'public' AND c.relname = 'sales'
     AND t.tgname IN ('trg_refresh_ranking_on_sale_change', 'trg_refresh_ranking_apos_venda');
  IF v_n IS DISTINCT FROM 0 THEN
    RAISE EXCEPTION 'ranking_refresh_must_be_statement_level';
  END IF;

  -- 4. A guarda contra refresh em cascata continua no corpo da funcao.
  SELECT pg_get_functiondef('private.refresh_ranking_after_sales_change()'::regprocedure) INTO v_stmt;
  IF position('pg_trigger_depth()' in v_stmt) = 0 THEN
    RAISE EXCEPTION 'ranking_refresh_guard_missing';
  END IF;

  -- 5. Nao pode ter ficado sem refresh nenhum: a funcao de refresh precisa existir.
  SELECT count(*) INTO v_n
    FROM pg_proc p JOIN pg_namespace ns ON ns.oid = p.pronamespace
   WHERE ns.nspname = 'private' AND p.proname = 'refresh_competitive_ranking';
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'refresh_competitive_ranking_missing';
  END IF;
END
$t$;
