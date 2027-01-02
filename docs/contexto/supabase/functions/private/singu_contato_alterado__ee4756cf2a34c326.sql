CREATE OR REPLACE FUNCTION private.singu_contato_alterado(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  e          public.evento_inbox%ROWTYPE;
  v_empresa  text;
  v_contato  text;
  v_cliente  uuid;
  v_n        integer;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'evento_ausente' USING ERRCODE = '22023';
  END IF;
  v_empresa := nullif(btrim(coalesce(e.ids->>'singu_empresa_id', e.dados->>'singu_empresa_id', '')), '');
  v_contato := nullif(btrim(coalesce(e.ids->>'singu_contato_id', e.dados->>'singu_contato_id', '')), '');
  IF v_empresa IS NULL THEN
    RAISE EXCEPTION 'singu_empresa_ausente: o aviso de contato nao trouxe a empresa' USING ERRCODE = '22023';
  END IF;
  IF v_contato IS NULL THEN
    RETURN jsonb_build_object('contato', 'ignorado', 'motivo', 'contato_ausente');
  END IF;

  -- A empresa tem um cliente so (ux_client_singu_empresa_id). Anotar o contato
  -- nao cria cliente novo: contato e da empresa, e varios contatos usam o mesmo cliente.
  SELECT c.id INTO v_cliente FROM public.clients c
   WHERE c.singu_empresa_id = v_empresa AND c.deleted_at IS NULL
   ORDER BY c.id LIMIT 1;
  IF v_cliente IS NULL THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (v_empresa, COALESCE(e.dados->>'responsavel_id', ''), 'cliente_sem_vinculo', p_evento_id, coalesce(e.ocorrido_em, now()))
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(v_empresa, 'cliente_sem_vinculo', COALESCE(e.dados->>'responsavel_id', ''));
    RETURN jsonb_build_object('contato', 'nao_aplicado', 'motivo', 'cliente_sem_vinculo');
  END IF;

  UPDATE public.clients c
     SET singu_contato_id = COALESCE(c.singu_contato_id, v_contato), updated_at = now()
   WHERE c.id = v_cliente AND c.singu_contato_id IS NULL;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN jsonb_build_object('contato', CASE WHEN v_n = 1 THEN 'anotado' ELSE 'ja_existia' END, 'client_id', v_cliente);
END;
$function$
