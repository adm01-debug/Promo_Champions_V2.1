CREATE OR REPLACE FUNCTION public.alteracao_pedido_aprovador_definir(p_area text, p_email text, p_ativo boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_user uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  SELECT u.id INTO v_user FROM auth.users u WHERE lower(u.email) = lower(btrim(p_email)) LIMIT 1;
  IF v_user IS NULL THEN
    RAISE EXCEPTION '[USUARIO_NAO_ENCONTRADO] Ninguem com este e-mail tem acesso ao Champions.' USING ERRCODE = 'P0002';
  END IF;
  INSERT INTO public.alteracao_pedido_aprovador (area, user_id, ativo, alterado_por)
  VALUES (p_area, v_user, p_ativo, auth.uid())
  ON CONFLICT (area, user_id) DO UPDATE
    SET ativo = EXCLUDED.ativo, alterado_por = EXCLUDED.alterado_por, alterado_em = now();
  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, changes)
  VALUES (auth.uid(), 'alteracao_pedido_aprovador', 'user', v_user::text,
          jsonb_build_object('area', p_area, 'ativo', p_ativo));
END;
$function$
