CREATE OR REPLACE FUNCTION private.tg_aprovador_previsto_chegou()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  r       record;
  v_areas text[] := '{}';
BEGIN
  IF NEW.email IS NULL OR NEW.email_confirmed_at IS NULL THEN
    RETURN NULL;
  END IF;
  FOR r IN
    DELETE FROM private.alteracao_pedido_aprovador_previsto p WHERE p.email = lower(NEW.email::text) RETURNING p.*
  LOOP
    INSERT INTO public.alteracao_pedido_aprovador (area, user_id, ativo, alterado_por)
    VALUES (r.area, NEW.id, true, r.registrado_por)
    ON CONFLICT (area, user_id) DO UPDATE
      SET ativo = true, alterado_por = EXCLUDED.alterado_por, alterado_em = now();
    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, changes)
    VALUES (r.registrado_por, 'alteracao_pedido_aprovador', 'user', NEW.id::text,
            jsonb_build_object('area', r.area, 'ativo', true, 'previsto_desde', r.registrado_em));
    v_areas := v_areas || r.area;
  END LOOP;
  -- As que ja estao abertas esperavam por estas areas: quem chega fica sabendo, uma vez por alteracao.
  PERFORM private.alteracao_pedido_avisar(ARRAY[NEW.id], a.order_id, 'Alteracao de pedido aguardando sua aprovacao', a.motivo)
     FROM public.alteracao_pedido a
    WHERE a.status = 'em_aprovacao' AND a.solicitado_por IS DISTINCT FROM NEW.id
      AND EXISTS (SELECT 1 FROM unnest(v_areas) x
                   WHERE NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d WHERE d.alteracao_id = a.id AND d.area = x));
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- Criar conta e entrar no sistema valem mais que este cadastro: o previsto continua na lista.
  RAISE WARNING 'aprovador previsto nao foi ligado a conta %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NULL;
END;
$function$
