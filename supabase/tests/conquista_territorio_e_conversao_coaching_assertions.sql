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

-- A migration que conserta a conquista so chega ao banco DEPOIS do merge
-- (workflow Auto Apply Migrations). O job SQL Suites roda contra producao
-- a cada PR, entao esta suite se declara pre-migration: enquanto a producao
-- ainda tiver o handle_territory_conquest antigo, scripts/run-sql-tests.sh a
-- pula com aviso.
--
-- O marcador tem de detectar o QUE ESTA SUITE ASSERE, nao um sintoma qualquer.
-- Medido em producao (2026-12-05): o trigger antigo tem WHEN `status='won'
-- OR 'completed'` e grava em territory_history colunas que nao existem
-- (`event_type`, `description`). Ou seja, as vendas `won` ABORTAM o INSERT e as
-- `closed` nem disparam. Procurar '%new.status%' na definicao do trigger nao
-- distingue nada (o trigger antigo ja tem esse texto) e a suite rodava mesmo
-- assim, medindo o banco errado. O discriminador correto e a existencia da
-- fonte unica private.sincronizar_territorio, criada por esta migration.
-- pre-migration: SELECT CASE WHEN COALESCE((SELECT pg_get_functiondef(p.oid) ILIKE '%event_type%' FROM pg_proc p WHERE p.proname = 'sincronizar_territorio' LIMIT 1), false) THEN 1 ELSE 0 END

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
  -- O territorio e identificado pelo territory_id do vinculo da venda, nunca
  -- pelo nome: em producao as 957 vendas tem territory_id NULL, e o sync antigo
  -- resolvia territorio por `name = product_name` com tres escritores
  -- concorrentes. Aqui o nome e apenas rotulo.
  v_t_main TEXT := 'territorio-teste-principal-' || left(replace(gen_random_uuid()::text, '-', ''), 12);
  v_t_lost TEXT := 'territorio-teste-perdido-' || left(replace(gen_random_uuid()::text, '-', ''), 12);
  v_t_upd TEXT := 'territorio-teste-update-' || left(replace(gen_random_uuid()::text, '-', ''), 12);
  v_t_orfao TEXT := 'territorio-teste-orfao-' || left(replace(gen_random_uuid()::text, '-', ''), 12);
  v_t_conv TEXT := 'territorio-teste-convergencia-' || left(replace(gen_random_uuid()::text, '-', ''), 12);
  v_sale_id UUID;
  v_rev NUMERIC;
  v_deals INT;
  v_tgtype INT;
  v_colunas NAME[];
  v_src TEXT;
  v_session_id UUID;
  v_owner_id UUID;
  v_historico INT;
  v_pre NUMERIC;
  v_post NUMERIC;
  v_pre_ticket NUMERIC;
BEGIN
  -- O vendedor precisa estar ATIVO. Em producao o registro mais antigo
  -- (f30b3354..., "Administrador Promo Brindes") esta inativo e, com ele, o
  -- trigger de conquista nunca dispara: o teste mede is_active, nao conquista.
  SELECT id INTO v_salesperson_id FROM public.salespeople
   WHERE COALESCE(is_active, true) ORDER BY (auth_user_id IS NOT NULL) DESC, created_at LIMIT 1;
  IF v_salesperson_id IS NULL THEN
    RAISE EXCEPTION 'sem_vendedor_para_o_teste: public.salespeople está vazia';
  END IF;

  -- --------------------------------------------------------------------------
  -- 1. Venda `closed` conquista territorio
  --    Antes do conserto: o WHEN do trigger so aceitava 'won'/'completed',
  --    entao nada rodava e current_owner_id ficava NULL.
  --    Depois do conserto o territorio e o do vinculo (territory_id): a
  --    migration faz o sync delegar a private.sincronizar_territorio(uuid) e
  --    abandona a resolucao por nome do produto, que era o defeito de origem.
  -- --------------------------------------------------------------------------
  INSERT INTO public.territories (name, total_revenue, total_deals)
  VALUES (v_t_main, 0, 0)
  RETURNING id INTO v_territory_id;

  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES ('Cliente Teste deal_status', 'Produto Teste deal_status', 1234.56, 'closed', 'subscription', v_salesperson_id, v_territory_id);

  SELECT current_owner_id INTO v_owner_id FROM public.territories WHERE id = v_territory_id;
  IF v_owner_id IS DISTINCT FROM v_salesperson_id THEN
    RAISE EXCEPTION 'venda_closed_nao_conquistou_territorio: current_owner_id=% esperado=%', v_owner_id, v_salesperson_id;
  END IF;

  SELECT count(*) INTO v_historico FROM public.territory_history WHERE territory_id = v_territory_id;
  IF v_historico < 1 THEN
    RAISE EXCEPTION 'historico_de_conquista_nao_gravado: % linhas em territory_history (esperado >= 1)', v_historico;
  END IF;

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
  VALUES (v_t_lost, 0, 0)
  RETURNING id INTO v_territory_id;

  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES ('Cliente Perdido deal_status', 'Produto Perdido', 999.00, 'lost', 'subscription', v_salesperson_id, v_territory_id);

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
  VALUES (v_t_upd, 0, 0)
  RETURNING id INTO v_territory_id;

  INSERT INTO public.sales (id, client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES (gen_random_uuid(), 'Cliente Update', 'Produto Update', 1000.00, 'won', 'subscription', v_salesperson_id, v_territory_id)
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
  VALUES (v_t_orfao, 0, 0)
  RETURNING id INTO v_territory_id;

  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES ('Sem vendedor', 'Produto Orfao', 8000.00, 'won', 'subscription', NULL, v_territory_id);
  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES ('Do vendedor', 'Produto Orfao', 1000.00, 'won', 'subscription', v_salesperson_id, v_territory_id);

  SELECT current_owner_id INTO v_owner_id FROM public.territories WHERE id = v_territory_id;
  IF v_owner_id IS DISTINCT FROM v_salesperson_id THEN
    RAISE EXCEPTION 'venda_sem_vendedor_virou_dona: current_owner_id=% esperado=%', v_owner_id, v_salesperson_id;
  END IF;

  RAISE NOTICE 'OK: venda closed conquistou territorio e entrou nas CTEs de conversao (pre=%, post=%, pre_ticket=%)', v_pre, v_post, v_pre_ticket;
  RAISE NOTICE 'OK: update recomputa o total (sem duplicar) e venda sem vendedor nao conquista territorio';

  -- --------------------------------------------------------------------------
  -- 6. Regressão estrutural do trigger e das funções de conquista
  --    Resgatado da #908. O comportamento acima cobre o dado; esta parte pega
  --    se alguém reverter o trigger para AFTER INSERT ou voltar a somar.
  -- --------------------------------------------------------------------------
  SELECT t.tgtype, ARRAY(SELECT a.attname FROM pg_attribute a
                          WHERE a.attrelid = t.tgrelid AND a.attnum = ANY(t.tgattr::smallint[])
                          ORDER BY a.attname)
    INTO v_tgtype, v_colunas
    FROM pg_trigger t WHERE t.tgname = 'tr_territory_conquest' AND t.tgrelid = 'public.sales'::regclass;
  IF v_tgtype IS NULL THEN
    RAISE EXCEPTION 'tr_territory_conquest nao existe em public.sales';
  END IF;
  IF (v_tgtype::int & 4) = 0 OR (v_tgtype::int & 16) = 0 THEN
    RAISE EXCEPTION 'tr_territory_conquest voltou a ser so AFTER INSERT (tgtype=%)', v_tgtype;
  END IF;
  IF v_colunas <> ARRAY['amount','salesperson_id','status']::name[] THEN
    RAISE EXCEPTION 'lista de colunas do UPDATE mudou: % (esperado amount, salesperson_id, status)', v_colunas;
  END IF;

  -- A recomputação mora em private.sincronizar_territorio(), para onde o
  -- trigger delega. Conferir as duas pontas: o handler delega e a fonte única
  -- recomputa por SUM/COUNT em vez de acumular.
  SELECT pg_get_functiondef(p.oid) INTO v_src FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'private' AND p.proname = 'handle_territory_conquest';
  IF v_src IS NULL THEN
    RAISE EXCEPTION 'private.handle_territory_conquest nao existe';
  END IF;
  IF v_src ~* 'total_revenue\s*\+' THEN
    RAISE EXCEPTION 'private.handle_territory_conquest voltou a ACUMULAR: com o trigger em UPDATE isso conta a mesma venda a cada mudanca';
  END IF;
  IF v_src !~* 'sincronizar_territorio' AND v_src !~* 'SUM\s*\(\s*(NEW\.)?amount\s*\)' THEN
    RAISE EXCEPTION 'private.handle_territory_conquest nao recomputa nem delega para sincronizar_territorio';
  END IF;

  SELECT pg_get_functiondef(p.oid) INTO v_src FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'private' AND p.proname = 'sincronizar_territorio';
  IF v_src IS NULL THEN
    RAISE EXCEPTION 'private.sincronizar_territorio nao existe (fonte unica do territorio)';
  END IF;
  IF v_src !~* 'SUM\s*\(\s*s\.amount\s*\)' OR v_src !~* 'COUNT\s*\(\s*\*\s*\)' THEN
    RAISE EXCEPTION 'private.sincronizar_territorio nao recomputa por SUM(amount)/COUNT(*)';
  END IF;
  IF v_src !~* 'salesperson_id\s+IS\s+NOT\s+NULL' THEN
    RAISE EXCEPTION 'private.sincronizar_territorio voltou a deixar venda sem vendedor virar dona';
  END IF;

  SELECT pg_get_functiondef(p.oid) INTO v_src FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'private' AND p.proname = 'update_territory_conquests';
  IF v_src IS NOT NULL THEN
    IF v_src ~* '''won''' AND v_src !~* 'deal_status' THEN
      RAISE EXCEPTION 'private.update_territory_conquests voltou ao status cru: ignora vendas gravadas como closed e diverge do trigger';
    END IF;
    IF v_src !~* 'deal_status' THEN
      RAISE EXCEPTION 'private.update_territory_conquests nao usa deal_status';
    END IF;
  END IF;
  RAISE NOTICE 'OK: estrutura do trigger (INSERT+UPDATE OF %) e das funcoes de conquista conferida', v_colunas;

  -- --------------------------------------------------------------------------
  -- 7. O recomputo por NOME tem de concordar com o trigger
  --    Antes, update_territory_conquests filtrava `status IN ('won','completed')`
  --    e devolvia rev=0/owner=NULL para o mesmo território que o trigger
  --    calculava como 9000. Aqui as duas fontes são medidas sobre a mesma venda.
  -- --------------------------------------------------------------------------
  INSERT INTO public.territories (name, total_revenue, total_deals)
  VALUES (v_t_conv, 0, 0)
  RETURNING id INTO v_territory_id;

  INSERT INTO public.sales (client_name, product_name, amount, status, category, salesperson_id, territory_id)
  VALUES ('Cliente Convergencia', v_t_conv, 9000.00, 'closed', 'subscription', v_salesperson_id, v_territory_id);

  -- O recomputo por NOME (chamavel a mao) tem de enxergar a venda `closed` que
  -- o trigger ja viu, e nao pode apagar o dono que o trigger gravou.
  PERFORM private.update_territory_conquests();
  SELECT total_revenue, total_deals, current_owner_id INTO v_rev, v_deals, v_owner_id
    FROM public.territories WHERE id = v_territory_id;
  IF v_rev <> 9000.00 OR v_deals <> 1 THEN
    RAISE EXCEPTION 'recomputo_por_nome_ignora_closed: rev=% deals=% (esperado 9000.00 / 1, o trigger ja ve essa venda)', v_rev, v_deals;
  END IF;
  IF v_owner_id IS DISTINCT FROM v_salesperson_id THEN
    RAISE EXCEPTION 'recomputo_por_nome_apagou_dono: current_owner_id=% esperado=%', v_owner_id, v_salesperson_id;
  END IF;
  RAISE NOTICE 'OK: recomputo por nome concorda com o trigger (rev=%, deals=%, dono=%)', v_rev, v_deals, v_owner_id;
END $$;

ROLLBACK;
