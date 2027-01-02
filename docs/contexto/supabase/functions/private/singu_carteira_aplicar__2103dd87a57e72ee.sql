CREATE OR REPLACE FUNCTION private.singu_carteira_aplicar(p_empresa text, p_responsavel text, p_vendedor uuid, p_quando timestamp with time zone, p_evento uuid, p_telefone text DEFAULT NULL::text, p_email text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_cliente uuid;
  v_n       integer;
  v_de      uuid;
  v_antes   text;
  v_jantes  timestamptz;
  v_de_quando timestamptz;
  v_fone    text;
  v_email   text;
BEGIN
  SELECT count(*) INTO v_n FROM public.clients c
   WHERE c.singu_empresa_id = p_empresa AND c.deleted_at IS NULL;
  IF v_n >= 1 THEN
    SELECT c.id INTO v_cliente FROM public.clients c
     WHERE c.singu_empresa_id = p_empresa AND c.deleted_at IS NULL
     ORDER BY c.id LIMIT 1;
  END IF;

  -- Cliente ainda sem vinculo com o Singu: casa por telefone ou e-mail, SOMENTE
  -- se houver um unico candidato. Zero ou varios: nao vincula, fica pendencia.
  IF v_n = 0 THEN
    v_fone := nullif(regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g'), '');
    v_email := lower(nullif(btrim(coalesce(p_email, '')), ''));
    IF v_fone IS NOT NULL OR v_email IS NOT NULL THEN
      SELECT count(*) INTO v_n
        FROM public.clients c
       WHERE c.singu_empresa_id IS NULL AND c.deleted_at IS NULL
         AND ((v_fone IS NOT NULL AND regexp_replace(coalesce(c.phone, ''), '[^0-9]', '', 'g') = v_fone)
           OR (v_email IS NOT NULL AND lower(btrim(coalesce(c.email, ''))) = v_email));
      IF v_n = 1 THEN
        SELECT c.id INTO v_cliente FROM public.clients c
         WHERE c.singu_empresa_id IS NULL AND c.deleted_at IS NULL
           AND ((v_fone IS NOT NULL AND regexp_replace(coalesce(c.phone, ''), '[^0-9]', '', 'g') = v_fone)
             OR (v_email IS NOT NULL AND lower(btrim(coalesce(c.email, ''))) = v_email))
         LIMIT 1;
      END IF;
      IF v_n > 1 THEN
        INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
        VALUES (p_empresa, COALESCE(p_responsavel, ''), 'cliente_ambiguo', p_evento, p_quando)
        ON CONFLICT DO NOTHING;
        PERFORM private.singu_responsavel_avisar(p_empresa, 'cliente_ambiguo', COALESCE(p_responsavel, ''));
        RETURN jsonb_build_object('carteira', 'nao_aplicada', 'motivo', 'cliente_ambiguo', 'clientes', v_n);
      END IF;
      IF v_n = 1 THEN
        UPDATE public.clients c SET singu_empresa_id = p_empresa
         WHERE c.id = v_cliente AND c.singu_empresa_id IS NULL;
        IF NOT FOUND THEN
          v_n := 0; v_cliente := NULL;
        END IF;
      END IF;
    END IF;
  END IF;

  IF v_n > 1 THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (p_empresa, COALESCE(p_responsavel, ''), 'cliente_ambiguo', p_evento, p_quando)
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(p_empresa, 'cliente_ambiguo', COALESCE(p_responsavel, ''));
    RETURN jsonb_build_object('carteira', 'nao_aplicada', 'motivo', 'cliente_ambiguo', 'clientes', v_n);
  END IF;

  IF v_cliente IS NULL THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (p_empresa, COALESCE(p_responsavel, ''), 'cliente_sem_vinculo', p_evento, p_quando)
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(p_empresa, 'cliente_sem_vinculo', COALESCE(p_responsavel, ''));
    RETURN jsonb_build_object('carteira', 'nao_aplicada', 'motivo', 'cliente_sem_vinculo');
  END IF;

  SELECT p.salesperson_id, p.assigned_at INTO v_de, v_de_quando
    FROM public.client_portfolio p
   WHERE p.client_id = v_cliente AND p.is_active IS TRUE
   ORDER BY p.assigned_at DESC, p.id DESC
   LIMIT 1;
  SELECT d.singu_responsavel_id, d.alterado_em INTO v_antes, v_jantes
    FROM private.singu_responsavel_aplicado d
   WHERE d.singu_empresa_id = p_empresa;
  IF v_jantes IS NOT NULL AND v_jantes > p_quando THEN
    RETURN jsonb_build_object('carteira', 'ignorada', 'motivo', 'mais_antiga_que_a_aplicada');
  END IF;
  -- Aviso do Singu so vale para a carteira que ja existia quando ele aconteceu.
  -- Carteira criada depois do aviso (manual ou pelo proprio tratador, se o evento
  -- chegou fora de ordem) nao e desfeita por um aviso mais antigo que ela.
  IF v_de IS DISTINCT FROM p_vendedor
     AND v_de IS NOT NULL
     AND v_de_quando > p_quando THEN
    RETURN jsonb_build_object('carteira', 'ignorada', 'motivo', 'mais_antiga_que_a_carteira_atual');
  END IF;
  IF v_de = p_vendedor THEN
    INSERT INTO private.singu_responsavel_aplicado AS d (singu_empresa_id, singu_responsavel_id, vendedor_id, alterado_em, evento_id, aplicado_em)
    VALUES (p_empresa, p_responsavel, p_vendedor, p_quando, p_evento, now())
    ON CONFLICT (singu_empresa_id) DO UPDATE
      SET singu_responsavel_id = EXCLUDED.singu_responsavel_id,
          vendedor_id = EXCLUDED.vendedor_id,
          alterado_em = EXCLUDED.alterado_em,
          evento_id = EXCLUDED.evento_id
    WHERE d.alterado_em < EXCLUDED.alterado_em;
    RETURN jsonb_build_object('carteira', 'ja_era', 'client_id', v_cliente, 'vendedor', p_vendedor);
  END IF;

  -- A carteira e uma so por cliente: fecha o que ate entao era o responsavel
  -- (o desenho antigo permitia linhas ativas duplicadas) e abre a do vendedor
  -- do Singu. O fechado e preservado como historico.
  UPDATE public.client_portfolio p
     SET is_active = false, updated_at = now()
   WHERE p.client_id = v_cliente AND p.is_active IS TRUE AND p.salesperson_id IS DISTINCT FROM p_vendedor;

  INSERT INTO public.client_portfolio AS p (client_id, salesperson_id, status, assigned_at, source, is_active, updated_at)
  VALUES (v_cliente, p_vendedor, 'active', p_quando, 'singu', true, now())
  ON CONFLICT (client_id, salesperson_id) DO UPDATE
    SET is_active = true,
        status = CASE WHEN p.status IN ('inactive', 'churned') THEN 'active' ELSE p.status END,
        assigned_at = p_quando,
        source = COALESCE(p.source, 'singu'),
        deleted_at = NULL,
        deleted_by = NULL,
        delete_reason = NULL,
        updated_at = now();

  INSERT INTO public.lead_routing_log (client_id, from_salesperson_id, to_salesperson_id, routing_reason, notes, created_at)
  VALUES (v_cliente, v_de, p_vendedor, 'singu_responsavel_alterado',
          left('Troca de responsavel definida pelo Singu (empresa ' || p_empresa || ')', 500), p_quando);

  INSERT INTO private.singu_responsavel_aplicado AS d (singu_empresa_id, singu_responsavel_id, vendedor_id, alterado_em, evento_id, aplicado_em)
  VALUES (p_empresa, p_responsavel, p_vendedor, p_quando, p_evento, now())
  ON CONFLICT (singu_empresa_id) DO UPDATE
    SET singu_responsavel_id = EXCLUDED.singu_responsavel_id,
        vendedor_id = EXCLUDED.vendedor_id,
        alterado_em = EXCLUDED.alterado_em,
        evento_id = EXCLUDED.evento_id,
        aplicado_em = now()
  WHERE d.alterado_em < EXCLUDED.alterado_em;

  RETURN jsonb_build_object('carteira', 'aplicada', 'client_id', v_cliente, 'de', v_de, 'para', p_vendedor,
                            'responsavel_anterior', v_antes);
END;
$function$
