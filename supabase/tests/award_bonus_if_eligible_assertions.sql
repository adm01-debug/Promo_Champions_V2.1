-- Etapa 147 do docs/qa/04-PLANO.md: concessao de premiacao (A-07, A-08).
--
-- award_bonus_if_eligible decide sozinha, no servidor, se o vendedor merece o
-- premio: le trigger_condition da regra, calcula a metrica no banco e recusa o
-- que nao reconhece. Antes da 20261219110000 ela so validava auth.uid(),
-- is_active, escopo e idempotencia -- chamar a RPC com achieved=true forjado
-- (ou sem achieved nenhum) sempre concedia.
--
-- O que este arquivo prova:
--   (1) catalogo -- a funcao em producao le a regra e nao o parametro do
--       cliente; o vocabulario de condicao e fechado; o premio sai com valor e
--       tipo da REGRA; a idempotencia e por (bonus_id, salesperson_id,
--       period_month); so authenticated executa.
--   (2) comportamento -- com um vendedor e cinco regras sinteticas dentro de
--       BEGIN/ROLLBACK: condicao atendida concede uma vez so (segunda chamada
--       devolve o mesmo id), valor e tipo vem da regra e nao do parametro,
--       condicao desconhecida recusa, bonus de outro vendedor recusa, bonus
--       inativo recusa, bonus PERCENTUAL grava dinheiro e nao o percentual
--       (etapa 074), chamada sem JWT levanta 'not authenticated'.
--
-- Nada e gravado: tudo roda dentro de transacao com ROLLBACK.
--
-- pre-migration: SELECT CASE WHEN position('trigger_condition' in COALESCE(pg_get_functiondef(to_regprocedure('public.award_bonus_if_eligible(uuid,numeric,text)')), '')) > 0 THEN 1 ELSE 0 END

BEGIN;

-- Helper local: aplica o papel e o JWT de um usuario ficticio. Igual ao usado
-- em rls_cadeia_de_dinheiro_assertions.sql -- o SET LOCAL ROLE volta no ROLLBACK.
CREATE OR REPLACE FUNCTION pg_temp.assumir(p_user uuid) RETURNS void AS $f$
BEGIN
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated', 'aud', 'authenticated')::text, true);
END;
$f$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION pg_temp.voltar() RETURNS void AS $f$
BEGIN
  PERFORM set_config('request.jwt.claims', ''::text, true);
  PERFORM set_config('role', 'postgres', true);
END;
$f$ LANGUAGE plpgsql;

-- ============================================================================
-- (1) Catalogo: a definicao viva em producao, nao o arquivo de migration.
-- ============================================================================
DO $t$
DECLARE
  v_def text;
  v_n int;
  v_sig constant text := 'public.award_bonus_if_eligible(uuid,numeric,text)';
  v_chave text;
  v_chaves text[] := ARRAY['milestone_amount','rank_top','streak_days','first_sale'];
BEGIN
  v_def := pg_get_functiondef(v_sig::regprocedure);
  IF v_def IS NULL THEN
    RAISE EXCEPTION 'FAIL(147.1): award_bonus_if_eligible nao existe em producao';
  END IF;

  -- (1.1) A elegibilidade vem da regra gravada no banco.
  IF position('trigger_condition' in v_def) = 0 THEN
    RAISE EXCEPTION 'FAIL(147.1): a funcao nao le trigger_condition -- volta a conceder o que o cliente afirma'
      USING HINT = 'Etapa 008 / migration 20261219110000.';
  END IF;

  -- (1.2) Vocabulario fechado: toda chave suportada e lida explicitamente.
  FOREACH v_chave IN ARRAY v_chaves LOOP
    IF position(v_chave in v_def) = 0 THEN
      RAISE EXCEPTION 'FAIL(147.2): a funcao nao reconhece a condicao %', v_chave;
    END IF;
  END LOOP;

  -- (1.3) O caminho de recusa existe (condicao vazia ou desconhecida).
  IF position('_eligible := false' in v_def) = 0 THEN
    RAISE EXCEPTION 'FAIL(147.3): nao ha caminho de recusa -- condicao desconhecida voltaria a conceder';
  END IF;

  -- (1.4) O valor e o tipo do premio tem de sair da REGRA. Os parametros
  -- _computed_amount e _bonus_kind podem aparecer uma unica vez: na assinatura.
  -- Se aparecerem duas ou mais, voltaram a ser usados no corpo e o cliente
  -- consegue forjar o valor do premio.
  v_n := (length(v_def) - length(replace(v_def, '_computed_amount', ''))) / length('_computed_amount');
  IF v_n > 1 THEN
    RAISE EXCEPTION 'FAIL(147.4): _computed_amount aparece % vezes -- o valor do cliente voltou a ser usado', v_n;
  END IF;
  v_n := (length(v_def) - length(replace(v_def, '_bonus_kind', ''))) / length('_bonus_kind');
  IF v_n > 1 THEN
    RAISE EXCEPTION 'FAIL(147.4): _bonus_kind aparece % vezes -- o tipo do cliente voltou a ser usado', v_n;
  END IF;
  IF position('_bonus.bonus_amount' in v_def) = 0 OR position('_bonus.bonus_kind' in v_def) = 0 THEN
    RAISE EXCEPTION 'FAIL(147.4): o INSERT nao usa bonus_amount/bonus_kind da regra';
  END IF;

  -- (1.5) Idempotencia por mes: a chave e a mesma UNIQUE da tabela.
  IF position('ON CONFLICT (bonus_id, salesperson_id, period_month)' in v_def) = 0 THEN
    RAISE EXCEPTION 'FAIL(147.5): sem ON CONFLICT (bonus_id, salesperson_id, period_month) -- segunda chamada no mes estoura 23505';
  END IF;

  -- (1.6) O mes do premio e o mes de negocio, nao o UTC do servidor.
  IF position('America/Sao_Paulo' in v_def) = 0 THEN
    RAISE EXCEPTION 'FAIL(147.6): period_month calculado sem fuso de negocio -- premio cai no mes errado na virada';
  END IF;

  -- (1.7) Superficie: anon nao executa, authenticated sim.
  IF has_function_privilege('anon', v_sig, 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL(147.7): anon executa award_bonus_if_eligible';
  END IF;
  IF NOT has_function_privilege('authenticated', v_sig, 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL(147.7): authenticated nao executa award_bonus_if_eligible -- a tela do vendedor quebra';
  END IF;

  RAISE NOTICE 'ok(147.1-147.7): definicao em producao confere';
END
$t$;

-- ============================================================================
-- (2) Comportamento: regras sinteticas, tudo desfeito no ROLLBACK.
-- ============================================================================
DO $t$
DECLARE
  v_user   uuid := 'c0000000-0000-4000-8000-000000000147';
  v_sp     uuid;
  v_sp2    uuid;
  v_ok     uuid := 'c0000000-0000-4000-8000-000000000149';
  v_desc   uuid := 'c0000000-0000-4000-8000-00000000014a';
  v_alheio uuid := 'c0000000-0000-4000-8000-00000000014b';
  v_inativo uuid := 'c0000000-0000-4000-8000-00000000014c';
  v_pct    uuid := 'c0000000-0000-4000-8000-00000000014d';
  v_id1 uuid;
  v_id2 uuid;
  v_linhas int;
  v_valor numeric;
  v_tipo text;
  v_base numeric;
  v_pct_col numeric;
  v_erro text;
  v_levantou boolean;
  v_casos int := 0;
BEGIN
  -- Vendedor e um segundo vendedor sinteticos. auth_user_id nao tem FK no repo,
  -- entao um uuid ficticio basta para a funcao derivar _sp_id de auth.uid().
  INSERT INTO public.salespeople (name, auth_user_id)
  VALUES ('probe 147 vendedor', v_user) RETURNING id INTO v_sp;

  INSERT INTO public.salespeople (name, auth_user_id)
  VALUES ('probe 147 outro', 'c0000000-0000-4000-8000-000000000148') RETURNING id INTO v_sp2;

  -- (a) condicao atendida sem depender de venda: streak_days 0 <= current_streak 0
  INSERT INTO public.commission_bonuses (id, name, bonus_type, trigger_condition, bonus_amount, bonus_kind)
  VALUES (v_ok, 'probe 147 atingido', 'streak', '{"streak_days": 0}'::jsonb, 123.45, 'fixed');

  -- (b) condicao que o servidor nao conhece
  INSERT INTO public.commission_bonuses (id, name, bonus_type, trigger_condition, bonus_amount, bonus_kind)
  VALUES (v_desc, 'probe 147 desconhecido', 'other', '{"chave_inventada": 1}'::jsonb, 50.00, 'fixed');

  -- (c) bonus individual de OUTRO vendedor
  INSERT INTO public.commission_bonuses (id, name, bonus_type, trigger_condition, bonus_amount, bonus_kind, salesperson_id)
  VALUES (v_alheio, 'probe 147 alheio', 'streak', '{"streak_days": 0}'::jsonb, 70.00, 'fixed', v_sp2);

  -- (e) bonus PERCENTUAL: bonus_amount guarda o percentual, nao o valor.
  INSERT INTO public.commission_bonuses (id, name, bonus_type, trigger_condition, bonus_amount, bonus_kind)
  VALUES (v_pct, 'probe 147 percentual', 'streak', '{"streak_days": 0}'::jsonb, 5.00, 'percentage');

  -- (d) bonus desativado
  INSERT INTO public.commission_bonuses (id, name, bonus_type, trigger_condition, bonus_amount, bonus_kind, is_active)
  VALUES (v_inativo, 'probe 147 inativo', 'streak', '{"streak_days": 0}'::jsonb, 90.00, 'fixed', false);

  PERFORM pg_temp.assumir(v_user);

  -- (2.1) Condicao atendida concede -- e ignora os parametros do cliente.
  SELECT public.award_bonus_if_eligible(v_ok, 9999.99, 'percentage') INTO v_id1;
  IF v_id1 IS NULL THEN
    RAISE EXCEPTION 'FAIL(147.8): condicao atendida nao concedeu o premio'
      USING HINT = 'streak_days 0 com current_streak 0 deveria ser elegivel.';
  END IF;

  -- Lido como postgres: o valor gravado e o objeto do teste, nao a policy de
  -- leitura do vendedor (essa e da etapa 236).
  PERFORM pg_temp.voltar();
  SELECT computed_amount, bonus_kind INTO v_valor, v_tipo
  FROM public.commission_bonus_awards WHERE id = v_id1;
  PERFORM pg_temp.assumir(v_user);
  IF v_valor <> 123.45 OR v_tipo <> 'fixed' THEN
    RAISE EXCEPTION 'FAIL(147.9): premio gravado com valor % / tipo % -- esperado 123.45 / fixed (da regra)', v_valor, v_tipo;
  END IF;
  v_casos := v_casos + 1;

  -- (2.2) Idempotencia: a segunda chamada no mesmo mes devolve o mesmo id.
  SELECT public.award_bonus_if_eligible(v_ok, 1.00, 'fixed') INTO v_id2;
  IF v_id2 IS DISTINCT FROM v_id1 THEN
    RAISE EXCEPTION 'FAIL(147.10): segunda chamada devolveu % -- esperado o mesmo id %', v_id2, v_id1;
  END IF;
  PERFORM pg_temp.voltar();
  SELECT count(*) INTO v_linhas FROM public.commission_bonus_awards WHERE bonus_id = v_ok;
  PERFORM pg_temp.assumir(v_user);
  IF v_linhas <> 1 THEN
    RAISE EXCEPTION 'FAIL(147.10): % premios gravados para o mesmo bonus no mesmo mes', v_linhas;
  END IF;
  v_casos := v_casos + 1;

  -- (2.3) Condicao desconhecida recusa.
  SELECT public.award_bonus_if_eligible(v_desc, 50.00, 'fixed') INTO v_id1;
  IF v_id1 IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL(147.11): condicao desconhecida concedeu o premio %', v_id1;
  END IF;
  v_casos := v_casos + 1;

  -- (2.4) Bonus individual de outro vendedor recusa.
  SELECT public.award_bonus_if_eligible(v_alheio, 70.00, 'fixed') INTO v_id1;
  IF v_id1 IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL(147.12): vendedor recebeu bonus individual de outro';
  END IF;
  v_casos := v_casos + 1;

  -- (2.5) Bonus inativo recusa.
  SELECT public.award_bonus_if_eligible(v_inativo, 90.00, 'fixed') INTO v_id1;
  IF v_id1 IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL(147.13): bonus inativo concedeu o premio';
  END IF;
  v_casos := v_casos + 1;

  -- (2.7) Bonus percentual: grava o valor em reais, nunca o percentual.
  INSERT INTO public.sales (client_name, product_name, amount, salesperson_id)
  VALUES ('probe 147 cliente', 'probe 147 produto', 2000.00, v_sp);

  SELECT public.award_bonus_if_eligible(v_pct, 0.00, 'fixed') INTO v_id1;
  IF v_id1 IS NULL THEN
    RAISE EXCEPTION 'FAIL(147.15): regra percentual nao concedeu o premio';
  END IF;
  PERFORM pg_temp.voltar();
  SELECT computed_amount, base_amount, bonus_percentage
    INTO v_valor, v_base, v_pct_col
  FROM public.commission_bonus_awards WHERE id = v_id1;
  PERFORM pg_temp.assumir(v_user);
  IF v_valor <> 100.00 THEN
    RAISE EXCEPTION 'FAIL(147.15): premio percentual gravou % -- esperado 100,00 (5%% de 2000,00)', v_valor
      USING HINT = 'Etapa 074: percentual nao e valor. Se gravou 5, voltou a somar R$ no lugar de %.';
  END IF;
  IF v_base IS NULL OR v_base <= 0 THEN
    RAISE EXCEPTION 'FAIL(147.15): base_amount nao gravado -- o valor em reais nao tem origem auditavel';
  END IF;
  IF v_pct_col IS DISTINCT FROM 5 THEN
    RAISE EXCEPTION 'FAIL(147.15): bonus_percentage % -- esperado 5', v_pct_col;
  END IF;
  v_casos := v_casos + 1;

  -- (2.6) Sem JWT a funcao nao executa.
  PERFORM pg_temp.voltar();
  PERFORM set_config('role', 'authenticated', true);
  v_levantou := false;
  BEGIN
    PERFORM public.award_bonus_if_eligible(v_ok, 1.00, 'fixed');
  EXCEPTION WHEN OTHERS THEN
    v_levantou := true;
    GET STACKED DIAGNOSTICS v_erro = MESSAGE_TEXT;
  END;
  IF NOT v_levantou THEN
    RAISE EXCEPTION 'FAIL(147.14): chamada sem JWT nao levantou erro';
  END IF;
  IF position('not authenticated' in v_erro) = 0 THEN
    RAISE EXCEPTION 'FAIL(147.14): sem JWT levantou "%" -- esperado not authenticated', v_erro;
  END IF;
  PERFORM pg_temp.voltar();
  v_casos := v_casos + 1;

  RAISE NOTICE 'ok(147.8-147.15): % casos comportamentais conferem', v_casos;
END
$t$;

ROLLBACK;