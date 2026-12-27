CREATE OR REPLACE FUNCTION private.tg_excecao_pedido_minimo_avisa()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_texto text;
  v_meta  jsonb := jsonb_build_object('quote_id', NEW.referencia_id, 'excecao_id', NEW.id);
BEGIN
  SELECT COALESCE(NULLIF(btrim(q.quote_number), ''), q.title) || ' (R$ '
         || replace(to_char(NEW.valor_referencia, 'FM999999999990.00'), '.', ',') || ')'
    INTO v_texto
    FROM public.quotes q WHERE q.id = NEW.referencia_id;

  IF TG_OP = 'INSERT' THEN
    PERFORM private.pedido_minimo_avisar(
      NEW.solicitado_por, 'Orcamento abaixo do minimo aguardando decisao',
      v_texto || ': ' || btrim(NEW.motivo), '/admin/regras-do-orcamento', 'Decidir', v_meta);
  ELSIF NEW.decisao IS DISTINCT FROM OLD.decisao
        AND NEW.decisao IN ('aprovada', 'recusada')
        AND NEW.solicitado_por IS NOT NULL THEN
    INSERT INTO public.notifications
      (user_id, type, title, message, category, priority, action_url, action_label, metadata)
    VALUES (NEW.solicitado_por, 'excecao_pedido_minimo',
            CASE NEW.decisao WHEN 'aprovada' THEN 'Pode seguir: excecao de pedido minimo aprovada'
                             ELSE 'Excecao de pedido minimo recusada' END,
            v_texto || COALESCE(': ' || NULLIF(btrim(NEW.observacao), ''), ''),
            'approval', 'high', '/orcamentos?orcamento=' || NEW.referencia_id, 'Abrir orcamento', v_meta);
  END IF;
  RETURN NULL;
END;
$function$
