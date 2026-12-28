CREATE OR REPLACE FUNCTION private.tg_inbox_erro_de_pedido()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF private.pedido_retorno_origem(NEW.tipo) IS NOT NULL THEN
    PERFORM private.pedido_retorno_avisar_gestao(NEW.evento_id, NEW.tipo, NEW.erro);
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'gestao nao avisada do aviso %: % (%)', NEW.evento_id, SQLERRM, SQLSTATE;
  RETURN NULL;
END;
$function$
