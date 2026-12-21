-- A pausa de cadencia por resposta tem de respeitar cadences.stop_on_reply.
--
-- public.auto_pause_cadence_on_response() nasceu em
-- 20261230120400_cadencias_motor_regras_e_exclusao.sql:153-155 justamente para
-- parar de pausar cadencia cujo stop_on_reply e false, mas o gatilho continuou
-- apontando para private.auto_pause_cadence_on_response(), que pausa sempre.
-- 20270215000000 religa o gatilho na versao public.
--
-- O que este arquivo prova:
--   (1) catalogo -- existe exatamente um trigger de resposta em
--       public.channel_interactions e a funcao dele esta no schema 'public'
--       (falha se voltar para private); a funcao ligada le stop_on_reply.
--   (2) comportamento -- com duas cadencias sinteticas dentro de BEGIN/ROLLBACK:
--       resposta inbound em cadencia com stop_on_reply = false NAO pausa;
--       com stop_on_reply = true pausa, carimba paused_reason/paused_at e
--       descarta a tarefa pendente; mensagem outbound nao pausa nada.
--
-- Nada e gravado: tudo roda dentro de transacao com ROLLBACK.
--
-- pre-migration: SELECT CASE WHEN (SELECT n.nspname FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace cn ON cn.oid=c.relnamespace JOIN pg_proc p ON p.oid=t.tgfoid JOIN pg_namespace n ON n.oid=p.pronamespace WHERE cn.nspname='public' AND c.relname='channel_interactions' AND t.tgname='trg_auto_pause_cadence_on_response' AND NOT t.tgisinternal) = 'public' THEN 1 ELSE 0 END

BEGIN;

-- ---- (1) catalogo ----
DO $t$
DECLARE
  v_n int;
  v_schema text;
  v_def text;
BEGIN
  SELECT count(*) INTO v_n
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace cn ON cn.oid = c.relnamespace
   WHERE cn.nspname = 'public' AND c.relname = 'channel_interactions'
     AND t.tgname = 'trg_auto_pause_cadence_on_response'
     AND NOT t.tgisinternal;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'pausa_por_resposta_sem_gatilho_ou_duplicado_%', v_n;
  END IF;

  SELECT n.nspname, pg_get_functiondef(p.oid) INTO v_schema, v_def
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace cn ON cn.oid = c.relnamespace
    JOIN pg_proc p ON p.oid = t.tgfoid
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE cn.nspname = 'public' AND c.relname = 'channel_interactions'
     AND t.tgname = 'trg_auto_pause_cadence_on_response'
     AND NOT t.tgisinternal;

  -- A copia private pausa sempre: se o gatilho voltar para ela, a regra
  -- stop_on_reply fica sem dono de novo.
  IF v_schema IS DISTINCT FROM 'public' THEN
    RAISE EXCEPTION 'pausa_por_resposta_aponta_para_schema_%', v_schema;
  END IF;

  IF position('stop_on_reply' in v_def) = 0 THEN
    RAISE EXCEPTION 'funcao_ligada_nao_le_stop_on_reply';
  END IF;
END
$t$;

-- ---- (2) comportamento ----
DO $t$
DECLARE
  v_cad_nao uuid;
  v_cad_sim uuid;
  v_insc_nao uuid;
  v_insc_sim uuid;
  v_venda_nao uuid;
  v_venda_sim uuid;
  v_vendedor uuid;
  v_passo uuid;
  v_tarefa_nao uuid;
  v_tarefa_sim uuid;
  v_status text;
  v_motivo text;
  v_pausado_em timestamptz;
BEGIN
  SELECT id INTO v_vendedor FROM public.salespeople LIMIT 1;
  IF v_vendedor IS NULL THEN
    RAISE EXCEPTION 'sem_salesperson_para_a_fixture';
  END IF;
  SELECT id INTO v_passo FROM public.cadence_steps LIMIT 1;
  IF v_passo IS NULL THEN
    RAISE EXCEPTION 'sem_cadence_step_para_a_fixture';
  END IF;

  -- prospect_cadences.sale_id e channel_interactions.deal_id tem FK para
  -- public.sales: as vendas da fixture precisam existir (dentro da transacao).
  INSERT INTO public.sales (salesperson_id, client_name, product_name, amount)
       VALUES (v_vendedor, 'TESTE pausa por resposta OFF', 'Fixture', 0)
       RETURNING id INTO v_venda_nao;
  INSERT INTO public.sales (salesperson_id, client_name, product_name, amount)
       VALUES (v_vendedor, 'TESTE pausa por resposta ON', 'Fixture', 0)
       RETURNING id INTO v_venda_sim;

  INSERT INTO public.cadences (name, stop_on_reply)
       VALUES ('TESTE pausa por resposta OFF', false) RETURNING id INTO v_cad_nao;
  INSERT INTO public.cadences (name, stop_on_reply)
       VALUES ('TESTE pausa por resposta ON', true) RETURNING id INTO v_cad_sim;

  INSERT INTO public.prospect_cadences (sale_id, cadence_id, status)
       VALUES (v_venda_nao, v_cad_nao, 'active') RETURNING id INTO v_insc_nao;
  INSERT INTO public.prospect_cadences (sale_id, cadence_id, status)
       VALUES (v_venda_sim, v_cad_sim, 'active') RETURNING id INTO v_insc_sim;

  INSERT INTO public.cadence_tasks (prospect_cadence_id, cadence_step_id, scheduled_date, status)
       VALUES (v_insc_nao, v_passo, CURRENT_DATE + 1, 'pending') RETURNING id INTO v_tarefa_nao;
  INSERT INTO public.cadence_tasks (prospect_cadence_id, cadence_step_id, scheduled_date, status)
       VALUES (v_insc_sim, v_passo, CURRENT_DATE + 1, 'pending') RETURNING id INTO v_tarefa_sim;

  -- (a) stop_on_reply = false: a resposta NAO pode parar a cadencia.
  INSERT INTO public.channel_interactions (salesperson_id, channel, direction, contact_name, deal_id)
       VALUES (v_vendedor, 'whatsapp', 'inbound', 'TESTE resposta OFF', v_venda_nao);

  SELECT status INTO v_status FROM public.prospect_cadences WHERE id = v_insc_nao;
  IF v_status <> 'active' THEN
    RAISE EXCEPTION 'cadencia_com_stop_on_reply_false_foi_pausada_status_%', v_status;
  END IF;
  SELECT status INTO v_status FROM public.cadence_tasks WHERE id = v_tarefa_nao;
  IF v_status <> 'pending' THEN
    RAISE EXCEPTION 'tarefa_de_cadencia_sem_parada_por_resposta_virou_%', v_status;
  END IF;

  -- (b) stop_on_reply = true: pausa, carimba o motivo e descarta a tarefa.
  INSERT INTO public.channel_interactions (salesperson_id, channel, direction, contact_name, deal_id)
       VALUES (v_vendedor, 'whatsapp', 'inbound', 'TESTE resposta ON', v_venda_sim);

  SELECT status, paused_reason, paused_at INTO v_status, v_motivo, v_pausado_em
    FROM public.prospect_cadences WHERE id = v_insc_sim;
  IF v_status <> 'paused' THEN
    RAISE EXCEPTION 'cadencia_com_stop_on_reply_true_nao_pausou_status_%', v_status;
  END IF;
  IF v_motivo IS NULL OR position('response_detected:' in v_motivo) <> 1 THEN
    RAISE EXCEPTION 'paused_reason_inesperado_%', COALESCE(v_motivo, '(null)');
  END IF;
  IF v_pausado_em IS NULL THEN
    RAISE EXCEPTION 'paused_at_nao_foi_carimbado';
  END IF;
  SELECT status INTO v_status FROM public.cadence_tasks WHERE id = v_tarefa_sim;
  IF v_status <> 'skipped' THEN
    RAISE EXCEPTION 'tarefa_pendente_nao_foi_descartada_status_%', v_status;
  END IF;

  -- (c) mensagem enviada (outbound) nunca pausa: o gatilho le NEW.direction.
  UPDATE public.prospect_cadences
     SET status = 'active', paused_reason = NULL, paused_at = NULL
   WHERE id = v_insc_sim;
  INSERT INTO public.channel_interactions (salesperson_id, channel, direction, contact_name, deal_id)
       VALUES (v_vendedor, 'whatsapp', 'outbound', 'TESTE envio', v_venda_sim);
  SELECT status INTO v_status FROM public.prospect_cadences WHERE id = v_insc_sim;
  IF v_status <> 'active' THEN
    RAISE EXCEPTION 'mensagem_de_saida_pausou_a_cadencia_status_%', v_status;
  END IF;
END
$t$;

ROLLBACK;
