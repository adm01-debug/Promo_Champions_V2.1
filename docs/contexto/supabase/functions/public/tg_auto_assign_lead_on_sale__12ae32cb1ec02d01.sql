CREATE OR REPLACE FUNCTION public.tg_auto_assign_lead_on_sale()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  BEGIN
    PERFORM public.auto_assign_lead(NEW.id);
  EXCEPTION WHEN OTHERS THEN
    -- Roteamento é melhoria, não pré-requisito: venda sem regra compatível
    -- (ou sem vendedor ativo) continua sendo criada, sem vendedor, como era
    -- antes deste trigger existir. O motivo fica no log do Postgres.
    RAISE WARNING 'auto_assign_lead falhou para a venda % (%): %',
      NEW.id, SQLSTATE, SQLERRM;
  END;
  RETURN NULL;
END;
$function$
