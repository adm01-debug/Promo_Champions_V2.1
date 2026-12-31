-- O vendedor ve o que e dele (migration 20270314000000): follow-up de orcamento,
-- historico de WhatsApp, card de churn, avisos de material e alerta de lead
-- quente usam o id certo (salespeople.id x auth.users.id). O alerta de lead so
-- aceita o dono da cadencia, a gestao ou a rotina sem usuario logado.
--
-- Assume o papel de verdade (SET LOCAL ROLE authenticated) com fixtures proprias.
-- Tudo dentro de BEGIN/ROLLBACK: nada e gravado.
--
-- pre-migration: SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'client_churn_alerts_state' AND policyname = 'Users can view their own churn alert state' AND qual LIKE '%get_current_salesperson_id%'

BEGIN;

CREATE OR REPLACE FUNCTION pg_temp.assumir(p_user uuid) RETURNS void AS $f$
BEGIN
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated', 'aud', 'authenticated')::text, true);
  PERFORM set_config('role', 'authenticated', true);
END;
$f$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION pg_temp.voltar() RETURNS void AS $f$
BEGIN
  PERFORM set_config('request.jwt.claims', ''::text, true);
  PERFORM set_config('role', 'postgres', true);
END;
$f$ LANGUAGE plpgsql;

DO $t$
DECLARE
  u_a uuid := gen_random_uuid();   -- login do vendedor dono
  u_b uuid := gen_random_uuid();   -- login de outro vendedor
  u_g uuid := gen_random_uuid();   -- login do gestor
  sp_a uuid := gen_random_uuid();
  sp_b uuid := gen_random_uuid();
  v_cad uuid;
  v_quote uuid := gen_random_uuid();
  v_pc uuid;
  v_sale uuid;
  v_asset uuid;
  v_boost uuid;
  v_vendas uuid[];
  v_n bigint;
  v_json jsonb;
  v_sem_dono uuid;
  v_alvo uuid;
BEGIN
  INSERT INTO auth.users (id, email) VALUES
    (u_a, 'vvq-a-' || u_a || '@exemplo.test'),
    (u_b, 'vvq-b-' || u_b || '@exemplo.test'),
    (u_g, 'vvq-g-' || u_g || '@exemplo.test');
  INSERT INTO public.user_roles (user_id, role) VALUES (u_g, 'manager') ON CONFLICT DO NOTHING;
  INSERT INTO public.salespeople (id, name, auth_user_id) VALUES
    (sp_a, 'VVQ vendedor A', u_a),
    (sp_b, 'VVQ vendedor B', u_b);

  -- (1) Follow-up de orcamento nasce com o vendedor que fez o orcamento.
  INSERT INTO public.cadences (name, cadence_type, is_active)
  VALUES ('VVQ follow-up', 'quote_followup', true) RETURNING id INTO v_cad;
  INSERT INTO public.cadence_steps (cadence_id, action_type, title, step_order)
  VALUES (v_cad, 'call', 'VVQ ligar', 1);
  -- A tarefa de escolher so nasce com mais de uma cadencia em uso (20270393000000).
  INSERT INTO public.cadences (name, cadence_type, is_active) VALUES ('VVQ outra', 'quote_followup', true);

  INSERT INTO public.quotes (id, client_name, title, status, created_by)
  VALUES (v_quote, 'VVQ cliente', 'VVQ orcamento', 'sent', sp_a);

  SELECT id INTO v_pc FROM public.prospect_cadences WHERE quote_id = v_quote AND salesperson_id = sp_a;
  IF v_pc IS NULL THEN
    RAISE EXCEPTION 'FAIL(VVQ.1): a cadencia do orcamento nasceu sem o vendedor';
  END IF;

  PERFORM pg_temp.assumir(u_a);
  SELECT count(*) INTO v_n FROM public.prospect_cadences WHERE id = v_pc;
  IF v_n <> 1 THEN RAISE EXCEPTION 'FAIL(VVQ.2): o vendedor nao ve a propria cadencia'; END IF;
  SELECT count(*) INTO v_n FROM public.tasks
   WHERE salesperson_id = sp_a AND title = 'Escolher a cadência de follow-up';
  IF v_n <> 1 THEN RAISE EXCEPTION 'FAIL(VVQ.3): a tarefa de escolher cadencia nao chegou ao vendedor'; END IF;
  PERFORM pg_temp.voltar();

  -- (2) Historico de WhatsApp: dono e gestor gravam e leem; outro vendedor nao.
  INSERT INTO public.sales (salesperson_id, client_name, product_name, amount, status)
  VALUES (sp_a, 'VVQ cliente', 'VVQ produto', 1, 'pending') RETURNING id INTO v_sale;

  PERFORM pg_temp.assumir(u_a);
  INSERT INTO public.whatsapp_conversations (sale_id, direction, body, status)
  VALUES (v_sale, 'outbound', 'VVQ mensagem', 'sent');
  SELECT count(*) INTO v_n FROM public.whatsapp_conversations WHERE sale_id = v_sale;
  IF v_n <> 1 THEN RAISE EXCEPTION 'FAIL(VVQ.4): o vendedor nao le o historico da propria venda'; END IF;
  PERFORM pg_temp.voltar();

  PERFORM pg_temp.assumir(u_b);
  SELECT count(*) INTO v_n FROM public.whatsapp_conversations WHERE sale_id = v_sale;
  IF v_n <> 0 THEN RAISE EXCEPTION 'FAIL(VVQ.5): outro vendedor le o historico alheio'; END IF;
  BEGIN
    INSERT INTO public.whatsapp_conversations (sale_id, direction, body) VALUES (v_sale, 'outbound', 'x');
    RAISE EXCEPTION 'FAIL(VVQ.6): outro vendedor grava no historico alheio';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM pg_temp.voltar();

  PERFORM pg_temp.assumir(u_g);
  SELECT count(*) INTO v_n FROM public.whatsapp_conversations WHERE sale_id = v_sale;
  IF v_n <> 1 THEN RAISE EXCEPTION 'FAIL(VVQ.7): o gestor nao le o historico da venda'; END IF;
  PERFORM pg_temp.voltar();

  -- (3) Card de churn: dono e gestor leem; outro vendedor nao.
  INSERT INTO public.client_churn_alerts_state (salesperson_id, client_name, last_level, last_days_since)
  VALUES (sp_a, 'VVQ cliente churn', 'high', 90);

  PERFORM pg_temp.assumir(u_a);
  SELECT count(*) INTO v_n FROM public.client_churn_alerts_state WHERE salesperson_id = sp_a;
  IF v_n <> 1 THEN RAISE EXCEPTION 'FAIL(VVQ.8): o vendedor nao ve o proprio risco de churn'; END IF;
  PERFORM pg_temp.voltar();
  PERFORM pg_temp.assumir(u_b);
  SELECT count(*) INTO v_n FROM public.client_churn_alerts_state WHERE salesperson_id = sp_a;
  IF v_n <> 0 THEN RAISE EXCEPTION 'FAIL(VVQ.9): outro vendedor ve o churn alheio'; END IF;
  PERFORM pg_temp.voltar();
  PERFORM pg_temp.assumir(u_g);
  SELECT count(*) INTO v_n FROM public.client_churn_alerts_state WHERE salesperson_id = sp_a;
  IF v_n <> 1 THEN RAISE EXCEPTION 'FAIL(VVQ.10): o gestor nao ve o risco de churn'; END IF;
  PERFORM pg_temp.voltar();

  -- (4) Material "IA Ativa" (50a visualizacao) chega no login dos vendedores.
  INSERT INTO public.sales_enablement_assets (title, view_count)
  VALUES ('VVQ material ativo', 49) RETURNING id INTO v_asset;
  PERFORM pg_temp.assumir(u_a);
  INSERT INTO public.asset_usage_logs (asset_id, user_id, action) VALUES (v_asset, u_a, 'view');
  SELECT count(*) INTO v_n FROM public.notifications
   WHERE user_id = u_a AND title LIKE '%VVQ material ativo';
  IF v_n <> 1 THEN RAISE EXCEPTION 'FAIL(VVQ.11): aviso de material IA Ativa nao chegou'; END IF;
  PERFORM pg_temp.voltar();

  -- (5) Boost: o 10o negocio nao derruba o registro do vendedor e avisa uma vez.
  WITH novas AS (
    INSERT INTO public.sales (salesperson_id, client_name, product_name, amount, status)
    SELECT sp_a, 'VVQ cliente', 'VVQ produto ' || i, 1, 'pending' FROM generate_series(1, 9) i
    RETURNING id
  )
  SELECT array_agg(id) INTO v_vendas FROM novas;

  INSERT INTO public.sales_enablement_assets (title) VALUES ('VVQ material boost') RETURNING id INTO v_boost;
  INSERT INTO public.asset_usage_logs (asset_id, user_id, action, deal_id)
  SELECT v_boost, u_b, 'share', unnest(v_vendas);

  PERFORM pg_temp.assumir(u_a);
  INSERT INTO public.asset_usage_logs (asset_id, user_id, action, deal_id)
  VALUES (v_boost, u_a, 'share', v_sale);
  -- Repetir o mesmo negocio (ou nao informar negocio) nao avisa de novo.
  INSERT INTO public.asset_usage_logs (asset_id, user_id, action, deal_id)
  VALUES (v_boost, u_a, 'share', v_sale);
  INSERT INTO public.asset_usage_logs (asset_id, user_id, action) VALUES (v_boost, u_a, 'view');
  SELECT count(*) INTO v_n FROM public.notifications
   WHERE user_id = u_a AND title LIKE '%VVQ material boost';
  IF v_n <> 1 THEN RAISE EXCEPTION 'FAIL(VVQ.12): esperava 1 aviso de boost, veio %', v_n; END IF;
  PERFORM pg_temp.voltar();
  SELECT count(*) INTO v_n FROM public.notifications
   WHERE user_id = u_b AND title LIKE '%VVQ material boost';
  IF v_n <> 1 THEN RAISE EXCEPTION 'FAIL(VVQ.13): o boost nao chegou aos demais vendedores'; END IF;

  -- Insert em lote pela API: negocio inventado nao conta nem avisa ninguem.
  INSERT INTO public.sales_enablement_assets (title) VALUES ('VVQ lote inventado') RETURNING id INTO v_asset;
  PERFORM pg_temp.assumir(u_a);
  INSERT INTO public.asset_usage_logs (asset_id, user_id, action, deal_id)
  SELECT v_asset, u_a, 'share', gen_random_uuid() FROM generate_series(1, 1000);
  PERFORM pg_temp.voltar();
  SELECT count(*) INTO v_n FROM public.notifications WHERE title LIKE '%VVQ lote inventado';
  IF v_n <> 0 THEN RAISE EXCEPTION 'FAIL(VVQ.21): negocio inexistente gerou % aviso(s)', v_n; END IF;

  -- Lote com 10 negocios reais: um aviso por vendedor, nao um por linha.
  INSERT INTO public.sales_enablement_assets (title) VALUES ('VVQ lote real') RETURNING id INTO v_asset;
  PERFORM pg_temp.assumir(u_a);
  INSERT INTO public.asset_usage_logs (asset_id, user_id, action, deal_id)
  SELECT v_asset, u_a, 'share', unnest(v_vendas || v_sale);
  PERFORM pg_temp.voltar();
  SELECT count(*) INTO v_n FROM public.notifications
   WHERE user_id IN (u_a, u_b) AND title LIKE '%VVQ lote real';
  IF v_n <> 2 THEN RAISE EXCEPTION 'FAIL(VVQ.22): esperava 1 aviso por vendedor no lote, veio % para os dois', v_n; END IF;

  -- (6) Lead quente: cria a tarefa "ligar agora" e avisa o login do vendedor.
  UPDATE public.cadence_funnel_rules SET is_active = false;
  INSERT INTO public.cadence_funnel_rules (from_stage, to_stage, condition_type, condition_value)
  VALUES ('new', 'high_interest', 'manual', 1);

  -- Outro vendedor nao dispara a cadencia alheia, nem uma sem vendedor.
  INSERT INTO public.prospect_cadences (sale_id, cadence_id)
  VALUES (v_sale, v_cad) RETURNING id INTO v_sem_dono;
  PERFORM pg_temp.assumir(u_b);
  FOREACH v_alvo IN ARRAY ARRAY[v_pc, v_sem_dono] LOOP
    BEGIN
      PERFORM public.process_lead_intent_event(v_alvo, 'manual', '{}'::jsonb);
      RAISE EXCEPTION 'FAIL(VVQ.17): outro vendedor dispara cadencia que nao e dele';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END LOOP;
  PERFORM pg_temp.voltar();
  SELECT count(*) INTO v_n FROM public.intent_audit_logs WHERE lead_id IN (v_pc, v_sem_dono);
  IF v_n <> 0 THEN RAISE EXCEPTION 'FAIL(VVQ.18): a tentativa recusada deixou % evento(s)', v_n; END IF;
  IF has_function_privilege('anon', 'public.process_lead_intent_event(uuid, text, jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL(VVQ.19): anon executa o alerta de lead';
  END IF;

  PERFORM pg_temp.assumir(u_a);
  v_json := public.process_lead_intent_event(v_pc, 'manual', '{}'::jsonb);
  IF NOT (v_json ->> 'transitioned')::boolean THEN
    RAISE EXCEPTION 'FAIL(VVQ.14): o lead nao mudou de estagio (%)', v_json;
  END IF;
  SELECT count(*) INTO v_n FROM public.tasks
   WHERE salesperson_id = sp_a AND title = 'Ligar agora: lead com alto interesse';
  IF v_n <> 1 THEN RAISE EXCEPTION 'FAIL(VVQ.15): tarefa de ligar nao criada'; END IF;
  SELECT count(*) INTO v_n FROM public.notifications
   WHERE user_id = u_a AND title LIKE '%Lead com Alto Interesse!';
  IF v_n <> 1 THEN RAISE EXCEPTION 'FAIL(VVQ.16): alerta de lead quente nao chegou'; END IF;
  PERFORM pg_temp.voltar();

  -- A gestao e a rotina sem usuario logado (e-mail) continuam registrando.
  PERFORM pg_temp.assumir(u_g);
  PERFORM public.process_lead_intent_event(v_pc, 'manual', '{}'::jsonb);
  PERFORM pg_temp.voltar();
  PERFORM public.process_lead_intent_event(v_pc, 'manual', '{}'::jsonb);
  SELECT count(*) INTO v_n FROM public.intent_audit_logs WHERE lead_id = v_pc;
  IF v_n <> 3 THEN RAISE EXCEPTION 'FAIL(VVQ.20): esperava 3 eventos (dono, gestor, rotina), veio %', v_n; END IF;

  RAISE NOTICE 'OK: o vendedor ve o que e dele';
END;
$t$;

ROLLBACK;
