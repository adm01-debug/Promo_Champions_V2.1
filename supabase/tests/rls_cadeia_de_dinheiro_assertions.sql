-- Etapa 236 do docs/qa/04-PLANO.md -- escopo por papel na cadeia de dinheiro
-- (achado A-148). As tabelas que decidem pagamento sao commissions,
-- commission_bonus_awards, sales, quotes e orders. docs/RLS_MATRIX.md descreve
-- a intencao ("salesperson: so as proprias"), mas A-43 mostrou que descricao
-- nao e garantia -- nenhum teste executado afirmava isso.
--
-- Metodo: assume o papel de verdade (SET LOCAL ROLE authenticated +
-- request.jwt.claims) com uuid FICTICIO. Nao usa service_role: com ele tudo
-- passa e o teste nao prova nada. Nao depende de linha existente no banco --
-- os cenarios de "nenhuma linha" e de "escrita cruzada barrada" valem mesmo em
-- base vazia, e e por isso que rodam em producao sem risco.
--
-- Escrita: tudo dentro de BEGIN/ROLLBACK. Nada e gravado.
--
-- Sem `-- pre-migration:`: nao depende de migration pendente. Se o escopo
-- por papel quebrar, este arquivo quebra na hora.

BEGIN;

-- Helper local: aplica o papel e o JWT de um usuario ficticio. SECURITY
-- INVOKER de proposito -- quem chama ja e postgres/superuser, e o SET LOCAL
-- ROLE volta no fim da transacao.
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
  -- uuids que nao existem em auth.users nem em salespeople: nenhum papel real,
  -- entao get_current_salesperson_id() devolve NULL e has_role() devolve false.
  v_vendedor uuid := 'a0000000-0000-4000-8000-000000000001';
  v_outro    uuid := 'a0000000-0000-4000-8000-000000000002';
  v_salesperson uuid;
  v_linhas bigint;
  v_erro text;
  v_casos int := 0;
  v_tabelas text[] := ARRAY['commissions','commission_bonus_awards','sales','quotes','orders'];
  v_tabela text;
BEGIN
  -- ==========================================================================
  -- (1) Toda tabela da cadeia tem RLS ligada. Sem isso, o resto e decoracao.
  -- ==========================================================================
  FOREACH v_tabela IN ARRAY v_tabelas LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = v_tabela
    ) THEN
      RAISE EXCEPTION 'FAIL(236.1): tabela public.% nao existe', v_tabela;
    END IF;
    IF NOT (SELECT relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relname = v_tabela) THEN
      RAISE EXCEPTION 'FAIL(236.1): public.% esta sem RLS -- todo o escopo por papel cai', v_tabela;
    END IF;
    v_casos := v_casos + 1;
  END LOOP;

  -- ==========================================================================
  -- (2) Vendedor generico (sem vinculo em salespeople) nao ve nada.
  --     E o caso que pega a policy permissiva reaberta: qualquer USING(true)
  --     faria a contagem sair diferente de zero numa base com dado.
  -- ==========================================================================
  PERFORM pg_temp.assumir(v_vendedor);
  FOREACH v_tabela IN ARRAY v_tabelas LOOP
    EXECUTE format('SELECT count(*) FROM public.%I', v_tabela) INTO v_linhas;
    IF v_linhas <> 0 THEN
      RAISE EXCEPTION
        'FAIL(236.2): usuario sem papel le % linha(s) de public.%',
        v_linhas, v_tabela
        USING HINT = 'Procure policy permissiva USING(true) na tabela -- por OR, ela anula as restritivas.';
    END IF;
    v_casos := v_casos + 1;
  END LOOP;
  PERFORM pg_temp.voltar();

  -- ==========================================================================
  -- (3) Escrita cruzada: vendedor nao pode premiar a si mesmo nem a outro.
  --     Este e o caso que o plano chama de mais importante -- e o que nenhum
  --     teste cobria. A coluna salesperson_id e o que direciona o pagamento.
  -- ==========================================================================
  SELECT id INTO v_salesperson FROM public.salespeople LIMIT 1;

  IF v_salesperson IS NOT NULL THEN
    PERFORM pg_temp.assumir(v_vendedor);
    v_erro := NULL;
    BEGIN
      INSERT INTO public.commission_bonus_awards
        (bonus_id, salesperson_id, period_month, computed_amount, bonus_kind)
      VALUES (gen_random_uuid(), v_salesperson, current_date, 1, 'fixed');
    EXCEPTION WHEN insufficient_privilege OR check_violation THEN
      v_erro := SQLSTATE;
    END;
    PERFORM pg_temp.voltar();

    IF v_erro IS NULL THEN
      RAISE EXCEPTION
        'FAIL(236.3a): usuario sem papel conseguiu CRIAR premio de comissao para outro vendedor'
        USING HINT = 'A policy de INSERT de commission_bonus_awards nao tem WITH CHECK restritivo.';
    END IF;
    v_casos := v_casos + 1;

    -- e nao pode LER premio de outro vendedor
    PERFORM pg_temp.assumir(v_vendedor);
    SELECT count(*) INTO v_linhas FROM public.commission_bonus_awards WHERE salesperson_id = v_salesperson;
    PERFORM pg_temp.voltar();
    IF v_linhas <> 0 THEN
      RAISE EXCEPTION 'FAIL(236.3b): usuario sem papel le % premio(s) de outro vendedor', v_linhas;
    END IF;
    v_casos := v_casos + 1;

    -- e nao pode LER comissao de outro vendedor
    PERFORM pg_temp.assumir(v_vendedor);
    SELECT count(*) INTO v_linhas FROM public.commissions WHERE salesperson_id = v_salesperson;
    PERFORM pg_temp.voltar();
    IF v_linhas <> 0 THEN
      RAISE EXCEPTION 'FAIL(236.3c): usuario sem papel le % comissao(oes) de outro vendedor', v_linhas;
    END IF;
    v_casos := v_casos + 1;
  ELSE
    RAISE NOTICE 'AVISO(236.3): public.salespeople vazia -- casos de escrita cruzada pulados';
  END IF;

  -- ==========================================================================
  -- (4) sales: a escrita exige papel. Sem ele, INSERT e UPDATE sao barrados.
  --     E aqui que o custo e a margem ficam -- A-43 mostrou que ja houve duas
  --     policies usando(true) nesta tabela (20261119700000).
  -- ==========================================================================
  PERFORM pg_temp.assumir(v_outro);
  v_erro := NULL;
  BEGIN
    UPDATE public.sales SET amount = 1 WHERE id = gen_random_uuid();
    -- UPDATE sem linha alvo nao exercita o USING; o INSERT sim.
    INSERT INTO public.sales (salesperson_id, client_name, product_name, amount)
    VALUES (coalesce(v_salesperson, gen_random_uuid()), 'x', 'x', 1);
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_erro := SQLSTATE;
  END;
  PERFORM pg_temp.voltar();

  IF v_erro IS NULL THEN
    RAISE EXCEPTION
      'FAIL(236.4): usuario sem papel inseriu em public.sales'
      USING HINT = 'As policies de INSERT de sales devem exigir is_admin_or_manager(auth.uid()).';
  END IF;
  v_casos := v_casos + 1;

  RAISE NOTICE 'OK(236): % assercoes de escopo por papel na cadeia de dinheiro', v_casos;
END
$t$;

ROLLBACK;