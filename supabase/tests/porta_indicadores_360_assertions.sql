-- Assercoes da porta indicadores-360 (contrato 1.2 do Promo 360, decisao Q70).
-- Abre a propria transacao e desfaz tudo no fim.
-- pre-migration: SELECT count(*) FROM pg_proc WHERE oid = to_regprocedure('public.indicadores_360_champions(timestamptz)')
\set ON_ERROR_STOP on
BEGIN;

INSERT INTO public.indicadores_360_chaves (nome, chave_hash)
VALUES ('teste_360', encode(extensions.digest('chave-teste-360', 'sha256'), 'hex'));

DO $$
DECLARE
  v_r   jsonb;
  v_n   int;
  v_def text;
BEGIN
  -- 1. sem cabecalho, ou com chave errada: 42501 (para o anon o PostgREST responde 401)
  FOR v_n IN 1..2 LOOP
    PERFORM set_config('request.headers', CASE v_n WHEN 1 THEN '' ELSE '{"x-indicadores-chave":"errada"}' END, true);
    BEGIN
      PERFORM public.indicadores_360_champions();
      RAISE EXCEPTION 'chave ausente ou invalida foi aceita (caso %)', v_n;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END LOOP;

  -- 2. a versao com a chave como argumento nao e chamada de fora
  IF has_function_privilege('anon', 'public.indicadores_360_champions(text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.indicadores_360_champions(text)', 'EXECUTE')
     OR NOT has_function_privilege('anon', 'public.indicadores_360_champions(timestamptz)', 'EXECUTE') THEN
    RAISE EXCEPTION 'permissoes da porta fora do esperado';
  END IF;

  -- 3. envelope: hora com fuso certo, e nada antes da estreia
  PERFORM set_config('request.headers', '{"x-indicadores-chave":"chave-teste-360"}', true);
  v_r := public.indicadores_360_champions();
  -- o Promo 360 manda ?desde= a partir da segunda leitura: mesma resposta, nunca erro
  IF public.indicadores_360_champions(desde => now()) IS DISTINCT FROM v_r THEN
    RAISE EXCEPTION 'desde mudou a resposta';
  END IF;
  IF v_r->>'contrato_versao' IS DISTINCT FROM '1' OR v_r->>'fonte' IS DISTINCT FROM 'champions' THEN
    RAISE EXCEPTION 'envelope errado: %', v_r - 'itens';
  END IF;
  IF (v_r->>'gerado_em') !~ '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$'
     OR abs(extract(epoch FROM (v_r->>'gerado_em')::timestamptz - now())) > 1
     OR v_r->>'sinal_de_vida' IS DISTINCT FROM v_r->>'gerado_em' THEN
    RAISE EXCEPTION 'hora fora do contrato: %', v_r->>'gerado_em';
  END IF;
  IF (now() AT TIME ZONE 'America/Sao_Paulo')::date < (v_r->>'data_de_estreia')::date
     AND jsonb_array_length(v_r->'itens') <> 0 THEN
    RAISE EXCEPTION 'entregou % itens antes da data de estreia', jsonb_array_length(v_r->'itens');
  END IF;

  -- 4. como se ja tivesse estreado: a mesma funcao com a data puxada para tras
  v_def := pg_get_functiondef('public.indicadores_360_champions(text)'::regprocedure);
  IF position('2027-01-05' IN v_def) = 0 THEN RAISE EXCEPTION 'data de estreia mudou: ajuste este teste'; END IF;
  EXECUTE replace(v_def, '2027-01-05', '2020-01-01');
  v_r := public.indicadores_360_champions();

  SELECT count(*) INTO v_n FROM jsonb_array_elements(v_r->'itens') e
   WHERE coalesce(e->>'referencia_abrir', '') !~ '^https://'
      OR jsonb_typeof(e#>'{recorte,setor}') <> 'null'
      OR (e->>'n_amostra')::int = 0;
  IF v_n > 0 THEN RAISE EXCEPTION '% item(ns) fora do contrato', v_n; END IF;

  -- 5. por etapa: um total por indicador, igual a soma, e toda etapa com nome
  SELECT count(*) INTO v_n FROM (
    SELECT 1 FROM jsonb_array_elements(v_r->'itens') e
     WHERE e->>'codigo' IN ('P01.F4.I02', 'P01.F4.I03')
     GROUP BY e->>'codigo'
    HAVING count(*) FILTER (WHERE NOT e->'recorte' ? 'etapa') <> 1
        OR sum((e->>'valor')::numeric) FILTER (WHERE e->'recorte' ? 'etapa')
           IS DISTINCT FROM sum((e->>'valor')::numeric) FILTER (WHERE NOT e->'recorte' ? 'etapa')) x;
  IF v_n > 0 THEN RAISE EXCEPTION 'total das etapas nao fecha'; END IF;
  SELECT count(*) INTO v_n FROM jsonb_array_elements(v_r->'itens') e
   WHERE e->'recorte' ? 'etapa' AND NOT EXISTS (
     SELECT 1 FROM jsonb_array_elements(v_r->'dimensoes') d
      WHERE d->>'dimensao' = 'etapa' AND d->>'chave' = e#>>'{recorte,etapa}');
  IF v_n > 0 THEN RAISE EXCEPTION '% etapa(s) sem nome', v_n; END IF;

  RAISE NOTICE 'porta indicadores-360: ok';
END $$;

ROLLBACK;
