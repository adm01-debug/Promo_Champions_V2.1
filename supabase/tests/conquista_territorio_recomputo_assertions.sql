-- ============================================================================
-- Conquista de território: recomputo idempotente e cobertura do UPDATE
-- ============================================================================
-- Trava o contrato de 20261202220000_conquista_recomputa_e_cobre_update.sql.
-- Duas partes:
--   A) estrutura (pg_catalog): o trigger cobre INSERT e UPDATE das colunas
--      que mudam o resultado, e nenhuma das duas funções voltou a acumular
--      receita nem ao status cru;
--   B) comportamento: venda inserida fechada conquista; venda que VIRA
--      fechada por UPDATE conquista; o MESMO UPDATE repetido não dobra
--      total_revenue; e o recompute por NOME chega ao mesmo dono e ao mesmo
--      total que o trigger por ID.
-- Tudo dentro de BEGIN/ROLLBACK: zero efeito em produção. Idempotente.
-- A parte B escreve em public.sales e por isso passa pela pilha de triggers
-- da tabela, como quote-to-sale-stress.sql já faz.
-- ============================================================================

\set ON_ERROR_STOP on

BEGIN;

-- Serializa execuções simultâneas (CI de várias PRs no mesmo banco):
-- public.territories é escrita por três triggers de public.sales.
SELECT pg_advisory_xact_lock(hashtext('supabase/tests/conquista_territorio_recomputo_assertions.sql'));

-- ============================================================================
-- A) Estrutura
-- ============================================================================
DO $$
DECLARE
  v_tgtype    SMALLINT;
  v_colunas   TEXT[];
  v_src       TEXT;
BEGIN
  SELECT t.tgtype,
         (SELECT array_agg(a.attname ORDER BY a.attname)
            FROM unnest(t.tgattr::SMALLINT[]) AS u(attnum)
            JOIN pg_attribute a ON a.attrelid = t.tgrelid AND a.attnum = u.attnum)
    INTO v_tgtype, v_colunas
    FROM pg_trigger t
   WHERE t.tgrelid = 'public.sales'::regclass
     AND t.tgname = 'tr_territory_conquest'
     AND NOT t.tgisinternal;

  IF v_tgtype IS NULL THEN
    RAISE EXCEPTION 'tr_territory_conquest nao existe em public.sales';
  END IF;
  IF (v_tgtype & 4) = 0 THEN
    RAISE EXCEPTION 'tr_territory_conquest parou de disparar em INSERT (tgtype=%)', v_tgtype;
  END IF;
  -- O defeito que a migration conserta: sem o UPDATE, a venda que VIRA
  -- fechada (caminho real do CRM) nunca conquista território.
  IF (v_tgtype & 16) = 0 THEN
    RAISE EXCEPTION 'tr_territory_conquest voltou a ser so AFTER INSERT (tgtype=%)', v_tgtype;
  END IF;
  IF (v_tgtype & 2) <> 0 THEN
    RAISE EXCEPTION 'tr_territory_conquest virou BEFORE (tgtype=%)', v_tgtype;
  END IF;
  IF v_colunas IS DISTINCT FROM ARRAY['amount','salesperson_id','status'] THEN
    RAISE EXCEPTION 'lista de colunas do UPDATE mudou: % (esperado amount, salesperson_id, status)', v_colunas;
  END IF;

  -- private.handle_territory_conquest: recomputo, nunca acumulador.
  SELECT prosrc INTO v_src FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'private' AND p.proname = 'handle_territory_conquest';
  IF v_src IS NULL THEN
    RAISE EXCEPTION 'private.handle_territory_conquest nao existe';
  END IF;
  IF v_src LIKE '%total_revenue + NEW.amount%' OR v_src LIKE '%total_deals + 1%' THEN
    RAISE EXCEPTION 'private.handle_territory_conquest voltou a ACUMULAR: com o trigger em UPDATE isso conta a mesma venda a cada mudanca de status';
  END IF;
  IF v_src NOT LIKE '%SUM(amount)%' THEN
    RAISE EXCEPTION 'private.handle_territory_conquest nao recomputa por SUM(amount)';
  END IF;

  -- private.update_territory_conquests: mesmo critério de status do trigger.
  SELECT prosrc INTO v_src FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'private' AND p.proname = 'update_territory_conquests';
  IF v_src IS NULL THEN
    RAISE EXCEPTION 'private.update_territory_conquests nao existe';
  END IF;
  IF v_src LIKE '%status IN (''won''%' THEN
    RAISE EXCEPTION 'private.update_territory_conquests voltou ao status cru: ignora as vendas gravadas como closed e diverge do trigger';
  END IF;
  IF v_src NOT LIKE '%deal_status%' THEN
    RAISE EXCEPTION 'private.update_territory_conquests nao usa deal_status';
  END IF;

  -- Postura de segurança das duas funções preservada.
  IF EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'private'
       AND p.proname IN ('handle_territory_conquest','update_territory_conquests')
       AND (NOT p.prosecdef OR p.proconfig IS NULL
            OR NOT (p.proconfig @> ARRAY['search_path=public']))
  ) THEN
    RAISE EXCEPTION 'funcao de conquista perdeu SECURITY DEFINER ou search_path=public';
  END IF;

  RAISE NOTICE 'A) estrutura ok: trigger INSERT+UPDATE OF %, funcoes recomputam por deal_status', v_colunas;
END $$;

-- ============================================================================
-- B) Comportamento
-- ============================================================================
DO $$
DECLARE
  v_nome      TEXT := '__teste_conquista_recomputo__';
  v_terr      UUID;
  v_sp_a      UUID;
  v_sp_b      UUID;
  v_venda     UUID;
  v_rev       NUMERIC;
  v_deals     INTEGER;
  v_dono      UUID;
  v_dono_nome UUID;
  v_rev_nome  NUMERIC;
BEGIN
  SELECT id INTO v_sp_a FROM public.salespeople ORDER BY id LIMIT 1;
  SELECT id INTO v_sp_b FROM public.salespeople WHERE id <> v_sp_a ORDER BY id LIMIT 1;
  IF v_sp_a IS NULL OR v_sp_b IS NULL THEN
    RAISE NOTICE 'B) pulada: precisa de 2 linhas em public.salespeople (achou a=% b=%)', v_sp_a, v_sp_b;
    RETURN;
  END IF;

  INSERT INTO public.territories (name) VALUES (v_nome) RETURNING id INTO v_terr;

  -- B1) venda INSERIDA ja fechada conquista
  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES ('teste conquista', v_nome, 1000.00, 'closed', v_nome, v_sp_a, v_terr);

  SELECT total_revenue, total_deals, current_owner_id INTO v_rev, v_deals, v_dono
    FROM public.territories WHERE id = v_terr;
  IF v_rev <> 1000.00 OR v_deals <> 1 OR v_dono IS DISTINCT FROM v_sp_a THEN
    RAISE EXCEPTION 'B1 venda inserida fechada nao conquistou: rev=% deals=% dono=%', v_rev, v_deals, v_dono;
  END IF;

  -- B2) venda que NASCE pending e VIRA fechada por UPDATE conquista
  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES ('teste conquista update', v_nome, 3000.00, 'pending', v_nome, v_sp_b, v_terr)
  RETURNING id INTO v_venda;

  SELECT total_revenue INTO v_rev FROM public.territories WHERE id = v_terr;
  IF v_rev <> 1000.00 THEN
    RAISE EXCEPTION 'B2 venda pending nao devia entrar na receita do territorio: rev=%', v_rev;
  END IF;

  UPDATE public.sales SET status = 'closed' WHERE id = v_venda;

  SELECT total_revenue, total_deals, current_owner_id INTO v_rev, v_deals, v_dono
    FROM public.territories WHERE id = v_terr;
  IF v_rev <> 4000.00 OR v_deals <> 2 OR v_dono IS DISTINCT FROM v_sp_b THEN
    RAISE EXCEPTION 'B2 venda que virou fechada por UPDATE nao conquistou: rev=% deals=% dono=%', v_rev, v_deals, v_dono;
  END IF;

  -- B3) o MESMO UPDATE repetido NAO dobra a receita (razao de (a) existir)
  UPDATE public.sales SET status = 'closed' WHERE id = v_venda;
  UPDATE public.sales SET status = 'closed' WHERE id = v_venda;

  SELECT total_revenue, total_deals INTO v_rev, v_deals
    FROM public.territories WHERE id = v_terr;
  IF v_rev <> 4000.00 OR v_deals <> 2 THEN
    RAISE EXCEPTION 'B3 contagem dupla: 3 disparos da mesma venda deram rev=% deals=% (esperado 4000.00 / 2)', v_rev, v_deals;
  END IF;

  -- B4) recompute por NOME e trigger por ID chegam ao MESMO dono e total
  --
  -- LIMITE DECLARADO deste caso, apontado pela revisão adversarial: o fixture
  -- monta product_name = category = nome do território = o território apontado
  -- por territory_id, então a população por NOME e a população por ID são a
  -- MESMA por construção, e a comparação só prova convergência NESSE cenário
  -- alinhado. Com populações divergentes (venda com o mesmo product_name e
  -- territory_id NULL) as duas fontes calculam coisas diferentes e quem escreve
  -- por último — o recompute por NOME — apaga o resultado do trigger por ID.
  -- Esse cenário NÃO está travado aqui: unificar as duas fontes é aposentar uma
  -- delas, que é deleção de comportamento e decisão do dono (AGENTS §5.8).
  -- O que este caso prova de fato: o filtro de status das duas é o mesmo, que é
  -- o que (c) muda.
  PERFORM private.update_territory_conquests();

  SELECT total_revenue, current_owner_id INTO v_rev_nome, v_dono_nome
    FROM public.territories WHERE id = v_terr;
  IF v_rev_nome <> v_rev OR v_dono_nome IS DISTINCT FROM v_dono THEN
    RAISE EXCEPTION 'B4 as duas fontes divergem no mesmo territorio: trigger rev=% dono=% / recompute rev=% dono=%',
      v_rev, v_dono, v_rev_nome, v_dono_nome;
  END IF;

  RAISE NOTICE 'B) comportamento ok: rev=% deals=% dono=% apos insert fechado, update, 2 updates repetidos e recompute',
    v_rev, v_deals, v_dono;
END $$;

-- Rollback garante zero side effects em produção.
ROLLBACK;

\echo 'conquista_territorio_recomputo_assertions.sql: ok — ROLLBACK aplicado, producao intacta.'
