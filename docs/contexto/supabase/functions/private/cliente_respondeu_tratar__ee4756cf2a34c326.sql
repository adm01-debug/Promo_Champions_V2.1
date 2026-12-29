CREATE OR REPLACE FUNCTION private.cliente_respondeu_tratar(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  e           public.evento_inbox%ROWTYPE;
  v_quando    timestamptz;
  v_canal     text;
  v_orcamento text;
  v_contato   text;
  v_empresa   text;
  v_quotes    uuid[];
  v_paradas   uuid[];
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  IF COALESCE(e.origem, '') !~ '^zapp(_web)?(_v[0-9]+)?$' THEN
    RAISE EXCEPTION 'origem_nao_e_dono: % nao publica %', COALESCE(e.origem, 'vazio'), e.tipo;
  END IF;
  v_quando    := COALESCE((e.dados->>'recebido_em')::timestamptz, e.ocorrido_em, now());
  v_canal     := COALESCE(NULLIF(left(regexp_replace(lower(COALESCE(e.dados->>'canal', '')), '[^a-z_]', '', 'g'), 20), ''), 'whatsapp');
  v_orcamento := NULLIF(btrim(e.ids->>'gifts_orcamento_id'), '');
  v_contato   := NULLIF(btrim(e.ids->>'singu_contato_id'), '');
  v_empresa   := NULLIF(btrim(e.ids->>'singu_empresa_id'), '');

  SELECT q.singu_contato_id INTO v_contato FROM public.quotes q
   WHERE v_contato IS NULL AND q.external_quote_id = v_orcamento AND q.singu_contato_id IS NOT NULL LIMIT 1;
  v_contato := COALESCE(v_contato, NULLIF(btrim(e.ids->>'singu_contato_id'), ''));

  SELECT array_agg(q.id) INTO v_quotes FROM public.quotes q
   WHERE q.status = 'sent' AND q.deleted_at IS NULL AND (q.external_quote_id = v_orcamento OR q.singu_contato_id = v_contato);
  IF v_quotes IS NULL AND v_contato IS NULL THEN
    SELECT array_agg(q.id) INTO v_quotes FROM public.quotes q WHERE q.status = 'sent' AND q.deleted_at IS NULL AND q.singu_empresa_id = v_empresa;
  END IF;
  IF v_quotes IS NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'sem_orcamento_enviado');
  END IF;

  WITH p AS (
    UPDATE public.prospect_cadences pc
       SET status = 'paused', paused_reason = 'response_detected:' || v_canal, paused_at = now(), updated_at = now()
     WHERE pc.status = 'active' AND pc.started_at <= v_quando
       AND (pc.quote_id = ANY (v_quotes) OR pc.sale_id IN (SELECT q.sale_id FROM public.quotes q WHERE q.id = ANY (v_quotes)))
       AND EXISTS (SELECT 1 FROM public.cadences c WHERE c.id = pc.cadence_id AND c.stop_on_reply)
    RETURNING pc.id)
  SELECT array_agg(p.id) INTO v_paradas FROM p;
  IF v_paradas IS NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'cadencias_paradas', 0);
  END IF;
  UPDATE public.cadence_tasks SET status = 'skipped', notes = concat_ws(' ', notes, '[o cliente respondeu no Zapp]'), updated_at = now()
   WHERE status = 'pending' AND prospect_cadence_id = ANY (v_paradas);

  INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
  SELECT s.auth_user_id, 'cliente_respondeu', 'sales', 'high', 'O cliente respondeu: responda no Zapp',
         left(string_agg(DISTINCT q.client_name || ', orcamento ' || COALESCE(q.quote_number, q.title), '; '), 400) || '. O acompanhamento automatico parou.',
         '/orcamentos', jsonb_build_object('evento_id', e.evento_id, 'zapp_conversa_id', e.ids->>'zapp_conversa_id')
    FROM public.quotes q JOIN public.salespeople s ON s.id = q.created_by
   WHERE q.id = ANY (v_quotes) AND s.is_active AND s.auth_user_id IS NOT NULL AND NOT q.eh_teste
     AND EXISTS (SELECT 1 FROM public.prospect_cadences pc WHERE pc.id = ANY (v_paradas) AND (pc.quote_id = q.id OR pc.sale_id = q.sale_id))
   GROUP BY s.auth_user_id;
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'cadencias_paradas', cardinality(v_paradas));
END;
$function$
