-- Assercoes da porta indicadores-360 (contrato do Promo 360, decisao Q70).
-- Roda dentro de transacao e desfaz tudo no fim (`\i` + ROLLBACK pelo runner).
\set ON_ERROR_STOP on

DO $$
DECLARE
  v_hash text := encode(extensions.digest('chave-teste-360','sha256'),'hex');
  v_r    jsonb;
  v_n    int;
BEGIN
  INSERT INTO public.indicadores_360_chaves (nome, empresa_id, chave_hash)
  VALUES ('promo_360', 'promo_champions', v_hash);

  -- 1. chave invalida -> 42501 (o transporte traduz para 401)
  BEGIN
    PERFORM public.indicadores_360_champions('errada');
    RAISE EXCEPTION 'chave invalida foi aceita';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  -- 2. chave valida devolve o envelope do contrato
  v_r := public.indicadores_360_champions('chave-teste-360');
  IF v_r->>'contrato_versao' IS DISTINCT FROM '1' THEN
    RAISE EXCEPTION 'contrato_versao errado: %', v_r->>'contrato_versao';
  END IF;
  IF v_r->>'fonte' IS DISTINCT FROM 'champions' THEN
    RAISE EXCEPTION 'fonte errada: %', v_r->>'fonte';
  END IF;
  IF v_r->>'data_de_estreia' IS NULL THEN
    RAISE EXCEPTION 'data_de_estreia ausente';
  END IF;
  IF jsonb_typeof(v_r->'itens') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'itens nao e array';
  END IF;
  IF NOT (v_r ? 'gerado_em') OR NOT (v_r ? 'sinal_de_vida') THEN
    RAISE EXCEPTION 'carimbo de hora ausente (Q77)';
  END IF;

  -- 3. antes da estreia a porta nao entrega indicador nenhum
  IF jsonb_array_length(v_r->'itens') <> 0 THEN
    RAISE EXCEPTION 'entregou % itens antes da data de estreia',
      jsonb_array_length(v_r->'itens');
  END IF;

  -- 4. nenhum item tem valor zero no lugar de "sem dado"
  SELECT count(*) INTO v_n
    FROM jsonb_array_elements(v_r->'itens') e
   WHERE (e->>'valor')::numeric = 0 AND (e->>'n_amostra')::int = 0;
  IF v_n > 0 THEN
    RAISE EXCEPTION '% item(ns) com zero e amostra vazia', v_n;
  END IF;

  RAISE NOTICE 'porta indicadores-360: ok';
END $$;
