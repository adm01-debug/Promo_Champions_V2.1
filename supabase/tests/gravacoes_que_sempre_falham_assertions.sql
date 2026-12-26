-- Preco de concorrente, humor do dia e token de API tem que gravar: os tres
-- triggers abortavam a escrita (coluna inexistente / CHECK).
--
-- pre-migration: SELECT CASE WHEN position('NEW.mood_value' in COALESCE(pg_get_functiondef(to_regprocedure('public.validate_mood_value()')), '')) > 0 THEN 1 ELSE 0 END
--
-- Assume o papel de verdade (authenticated + request.jwt.claims) e grava como a
-- tela grava. Tudo dentro de BEGIN/ROLLBACK: nada fica no banco. Rodar SEM
-- --single-transaction.
BEGIN;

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

DO $t$
DECLARE
  u_admin    uuid := gen_random_uuid();
  u_vendedor uuid := gen_random_uuid();
  v_sp       uuid := gen_random_uuid();
  v_produto  uuid := gen_random_uuid();
  v_concorr  uuid := gen_random_uuid();
  v_token_id uuid := gen_random_uuid();
  v_token    text := '$__teste_token_em_claro__' || gen_random_uuid()::text;
  v_n        bigint;
  v_humor    integer;
  v_erro     text;
BEGIN
  INSERT INTO auth.users (id, email) VALUES
    (u_admin, 'gravacoes-admin@exemplo.test'),
    (u_vendedor, 'gravacoes-vendedor@exemplo.test');
  INSERT INTO public.user_roles (user_id, role) VALUES (u_admin, 'admin')
  ON CONFLICT DO NOTHING;
  INSERT INTO public.salespeople (id, name, auth_user_id)
  VALUES (v_sp, '__teste_humor__', u_vendedor);
  INSERT INTO public.products (id, name) VALUES (v_produto, '__teste_preco__');
  INSERT INTO public.competitors_registry (id, name) VALUES (v_concorr, '__teste_concorrente__');

  -- ------------------------------------------------- (1) preco de concorrente
  PERFORM pg_temp.assumir(u_admin);
  INSERT INTO public.competitors_pricing (product_id, competitor_id, price)
  VALUES (v_produto, v_concorr, 12.34);
  PERFORM pg_temp.voltar();

  SELECT count(*) INTO v_n FROM public.price_alerts
  WHERE product_id = v_produto AND alert_type = 'competitor_threat' AND new_price = 12.34;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'FAIL(gravacoes.1): esperado 1 alerta competitor_threat, veio %', v_n;
  END IF;

  -- ------------------------------------------------------- (2) humor do dia
  PERFORM pg_temp.assumir(u_vendedor);
  -- Mesmo upsert de useSubmitMood (cobre INSERT e UPDATE do trigger).
  INSERT INTO public.mood_entries (salesperson_id, entry_date, mood_value)
  VALUES (v_sp, CURRENT_DATE, 4)
  ON CONFLICT (salesperson_id, entry_date) DO UPDATE SET mood_value = EXCLUDED.mood_value;
  INSERT INTO public.mood_entries (salesperson_id, entry_date, mood_value)
  VALUES (v_sp, CURRENT_DATE, 5)
  ON CONFLICT (salesperson_id, entry_date) DO UPDATE SET mood_value = EXCLUDED.mood_value;

  v_erro := NULL;
  BEGIN
    UPDATE public.mood_entries SET mood_value = 6 WHERE salesperson_id = v_sp;
  EXCEPTION WHEN raise_exception THEN
    v_erro := SQLERRM;
  END;
  PERFORM pg_temp.voltar();

  SELECT mood_value INTO v_humor FROM public.mood_entries WHERE salesperson_id = v_sp;
  IF v_humor IS DISTINCT FROM 5 THEN
    RAISE EXCEPTION 'FAIL(gravacoes.2): humor gravado % esperado 5', v_humor;
  END IF;
  IF v_erro IS NULL THEN
    RAISE EXCEPTION 'FAIL(gravacoes.2): humor fora de 1..5 foi aceito';
  END IF;

  -- ------------------------------------------------------- (3) token de API
  PERFORM pg_temp.assumir(u_admin);
  INSERT INTO public.api_tokens (id, token, company_name, created_by)
  VALUES (v_token_id, v_token, '__teste_api__', u_admin);
  UPDATE public.api_tokens SET is_active = false WHERE id = v_token_id;
  UPDATE public.api_tokens SET is_active = true WHERE id = v_token_id;
  PERFORM pg_temp.voltar();

  SELECT count(*) INTO v_n FROM public.audit_logs
  WHERE entity_type = 'api_tokens' AND record_id = v_token_id::text AND actor_id = u_admin;
  IF v_n <> 3 THEN
    RAISE EXCEPTION 'FAIL(gravacoes.3): esperado 3 linhas de auditoria, veio %', v_n;
  END IF;

  -- Uso do token pela API: grava o contador sem gerar auditoria.
  PERFORM public.validate_api_token(v_token);
  SELECT usage_count INTO v_n FROM public.api_tokens WHERE id = v_token_id;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'FAIL(gravacoes.3): usage_count % esperado 1', v_n;
  END IF;
  SELECT count(*) INTO v_n FROM public.audit_logs
  WHERE entity_type = 'api_tokens' AND record_id = v_token_id::text;
  IF v_n <> 3 THEN
    RAISE EXCEPTION 'FAIL(gravacoes.3): uso do token gerou auditoria (% linhas)', v_n;
  END IF;

  DELETE FROM public.api_tokens WHERE id = v_token_id;

  SELECT count(*) INTO v_n FROM public.audit_logs a
  WHERE a.entity_type = 'api_tokens' AND strpos(to_jsonb(a)::text, v_token) > 0;
  IF v_n <> 0 THEN
    RAISE EXCEPTION 'FAIL(gravacoes.3): token gravado em claro em % linha(s) da auditoria', v_n;
  END IF;
END
$t$;

ROLLBACK;
