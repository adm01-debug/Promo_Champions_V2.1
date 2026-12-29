CREATE OR REPLACE FUNCTION public.alteracao_pedido_aprovador_definir(p_area text, p_email text, p_ativo boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_email text := lower(btrim(COALESCE(p_email, '')));
  v_user  uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  IF p_ativo IS NULL OR p_area IS NULL OR p_area NOT IN ('comercial', 'compras', 'financeiro', 'arte_final') THEN
    RAISE EXCEPTION '[AREA_INVALIDA] Escolha a area de quem aprova.' USING ERRCODE = '22023';
  END IF;
  IF v_email NOT LIKE '%_@_%._%' OR v_email ~ '\s' THEN
    RAISE EXCEPTION '[EMAIL_INVALIDO] Confira o e-mail.' USING ERRCODE = '22023';
  END IF;

  -- Sem e-mail confirmado ninguem provou que a conta e daquela pessoa.
  SELECT u.id INTO v_user FROM auth.users u
   WHERE lower(u.email) = v_email AND (u.email_confirmed_at IS NOT NULL OR NOT p_ativo)
   LIMIT 1;

  IF v_user IS NOT NULL THEN
    INSERT INTO public.alteracao_pedido_aprovador (area, user_id, ativo, alterado_por)
    SELECT p_area, v_user, p_ativo, auth.uid()
     WHERE p_ativo OR EXISTS (SELECT 1 FROM public.alteracao_pedido_aprovador a WHERE a.area = p_area AND a.user_id = v_user)
    ON CONFLICT (area, user_id) DO UPDATE
      SET ativo = EXCLUDED.ativo, alterado_por = EXCLUDED.alterado_por, alterado_em = now();
  END IF;
  IF p_ativo AND v_user IS NULL THEN
    INSERT INTO private.alteracao_pedido_aprovador_previsto (area, email, registrado_por)
    VALUES (p_area, v_email, auth.uid())
    ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM private.alteracao_pedido_aprovador_previsto WHERE area = p_area AND email = v_email;
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, changes)
  VALUES (auth.uid(), 'alteracao_pedido_aprovador', 'user', COALESCE(v_user::text, v_email),
          jsonb_build_object('area', p_area, 'ativo', p_ativo, 'previsto', v_user IS NULL));
END;
$function$
