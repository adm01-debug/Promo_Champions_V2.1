CREATE OR REPLACE FUNCTION private.singu_tratar_evento(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  e          public.evento_inbox%ROWTYPE;
  v_empresa  text;
  v_resp     text;
  v_quando   timestamptz;
  v_vendedor uuid;
  v_ativo    boolean;
  v_ja       timestamptz;
  v_sing_j   jsonb;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'evento_ausente' USING ERRCODE = '22023';
  END IF;

  v_empresa := nullif(btrim(coalesce(e.ids->>'singu_empresa_id', e.dados->>'singu_empresa_id', '')), '');
  IF v_empresa IS NULL THEN
    RAISE EXCEPTION 'singu_empresa_ausente: o aviso % nao trouxe ids.singu_empresa_id', e.tipo USING ERRCODE = '22023';
  END IF;
  v_resp := nullif(btrim(coalesce(e.dados->>'responsavel_id', e.ids->>'responsavel_id', '')), '');
  -- A regua de ordem e alterado_em. Sem ela nao ha como saber se este aviso e
  -- mais novo ou mais velho que o que ja esta aplicado: recusa em vez de chutar.
  BEGIN
    v_quando := coalesce(nullif(btrim(coalesce(e.dados->>'alterado_em', '')), '')::timestamptz, e.ocorrido_em);
  EXCEPTION WHEN others THEN
    RAISE EXCEPTION 'singu_alterado_em_invalido' USING ERRCODE = '22023';
  END;
  IF v_quando IS NULL THEN
    RAISE EXCEPTION 'singu_alterado_em_ausente: o aviso % precisa de alterado_em', e.tipo USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('carteira_singu:' || v_empresa, 0));

  IF e.tipo = 'contato.alterado' THEN
    RETURN private.singu_contato_alterado(p_evento_id);
  END IF;

  -- Sem responsavel no aviso: a empresa ficou sem responsavel no Singu. A regra
  -- desta lacuna nao esta definida; a carteira fica como esta e o admin e avisado.
  IF v_resp IS NULL THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (v_empresa, '', 'evento_invalido', p_evento_id, v_quando)
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(v_empresa, 'evento_invalido', '');
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'carteira', 'preservada', 'motivo', 'sem_responsavel');
  END IF;

  IF v_resp !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RAISE EXCEPTION 'singu_responsavel_invalido: responsavel_id nao e identificador' USING ERRCODE = '22023';
  END IF;

  SELECT d.alterado_em INTO v_ja FROM private.singu_responsavel_aplicado d WHERE d.singu_empresa_id = v_empresa;
  IF v_ja IS NOT NULL AND v_ja > v_quando THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'carteira', 'ignorada', 'motivo', 'mais_antiga_que_a_aplicada');
  END IF;
  IF v_ja IS NOT NULL AND v_ja = v_quando THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'carteira', 'ja_aplicado', 'evento_id', p_evento_id);
  END IF;

  v_vendedor := private.singu_vendedor_por_responsavel(v_resp);
  IF v_vendedor IS NULL THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (v_empresa, v_resp, 'vendedor_desconhecido', p_evento_id, v_quando)
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(v_empresa, 'vendedor_desconhecido', v_resp);
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'carteira', 'preservada', 'motivo', 'vendedor_desconhecido');
  END IF;
  SELECT s.is_active INTO v_ativo FROM public.salespeople s WHERE s.id = v_vendedor;
  IF v_ativo IS NOT TRUE THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (v_empresa, v_resp, 'vendedor_inativo', p_evento_id, v_quando)
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(v_empresa, 'vendedor_inativo', v_resp);
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'carteira', 'preservada', 'motivo', 'vendedor_inativo');
  END IF;

  v_sing_j := private.singu_carteira_aplicar(v_empresa, v_resp, v_vendedor, v_quando, p_evento_id,
    coalesce(e.dados->>'telefone', e.ids->>'telefone'), coalesce(e.dados->>'email', e.ids->>'email'));
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'evento_id', p_evento_id) || v_sing_j;
END;
$function$
