CREATE OR REPLACE FUNCTION private.tg_pedido_teste_saida_so_fecha()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.fechada_em IS NULL AND NEW.fechada_em IS NOT NULL
     AND to_jsonb(NEW) - 'fechada_em' - 'fechada_por' = to_jsonb(OLD) - 'fechada_em' - 'fechada_por' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION '[REGISTRO_FIXO] A saida de um pedido de teste so pode ser fechada, nunca alterada ou apagada.' USING ERRCODE = 'check_violation';
END;
$function$
