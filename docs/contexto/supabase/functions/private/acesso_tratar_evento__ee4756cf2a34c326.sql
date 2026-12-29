CREATE OR REPLACE FUNCTION private.acesso_tratar_evento(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  e        public.evento_inbox%ROWTYPE;
  v_dp     text;
  v_inicio text;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  IF e.origem IS DISTINCT FROM 'dp' THEN
    RAISE EXCEPTION 'origem_nao_e_dono: % nao publica %', COALESCE(e.origem, 'vazio'), e.tipo;
  END IF;
  IF lower(btrim(COALESCE(e.dados->>'sistema', ''))) !~ '^(promo[_ -]?)?champions([_ -]?v[0-9._]+)?$' THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'outro_sistema');
  END IF;
  v_dp := NULLIF(btrim(COALESCE(e.ids->>'dp_colaborador_id', '')), '');
  v_inicio := NULLIF(btrim(COALESCE(e.dados #>> '{vigencia,inicio}', '')), '');
  IF v_dp IS NULL OR v_inicio IS NULL THEN
    RAISE EXCEPTION 'acesso_incompleto: faltam ids.dp_colaborador_id ou dados.vigencia.inicio';
  END IF;
  INSERT INTO private.acesso_dp (evento_id, dp_colaborador_id, acao, vale_de, motivo, ocorrido_em)
  VALUES (e.evento_id, v_dp, split_part(e.tipo, '.', 2),
          -- So a data: comeca a meia-noite daqui. Relogio adiantado de quem manda nao passa na frente do proximo aviso.
          CASE WHEN v_inicio ~ '^\d{4}-\d{2}-\d{2}$' THEN v_inicio::date::timestamp AT TIME ZONE 'America/Sao_Paulo' ELSE v_inicio::timestamptz END,
          left(e.dados->>'motivo', 500), LEAST(COALESCE(e.ocorrido_em, clock_timestamp()), clock_timestamp()))
  ON CONFLICT (evento_id) DO NOTHING;
  PERFORM private.acesso_aplicar();
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo,
    'resultado', COALESCE((SELECT x.resultado FROM private.acesso_dp x WHERE x.evento_id = e.evento_id), 'espera_a_data'));
END;
$function$
