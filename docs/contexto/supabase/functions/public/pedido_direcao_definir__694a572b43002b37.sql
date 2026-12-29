CREATE OR REPLACE FUNCTION public.pedido_direcao_definir(p_email text, p_ativo boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_email text := lower(btrim(COALESCE(p_email, '')));
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] Só o administrador diz quem é a direção.' USING ERRCODE = '42501';
  END IF;
  IF p_ativo IS NULL OR v_email NOT LIKE '%_@_%._%' OR v_email ~ '\s' THEN
    RAISE EXCEPTION '[EMAIL_INVALIDO] Confira o e-mail.' USING ERRCODE = '22023';
  END IF;
  IF p_ativo THEN
    INSERT INTO private.pedido_direcao (email, registrado_por) VALUES (v_email, auth.uid()) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM private.pedido_direcao WHERE email = v_email;
  END IF;
  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, changes)
  VALUES (auth.uid(), 'pedido_direcao', 'user', v_email, jsonb_build_object('ativo', p_ativo));
END;
$function$
