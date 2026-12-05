CREATE OR REPLACE FUNCTION public.trg_award_sale_xp()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Só quando a venda ESTÁ ganha e (nasceu ganha ou acabou de virar ganha).
  IF NEW.status IS NOT NULL
     AND NEW.status = ANY (ARRAY['completed', 'won', 'closed'])
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status)
  THEN
    BEGIN
      PERFORM public.award_sale_xp(NEW.id);
    EXCEPTION WHEN OTHERS THEN
      -- XP não vale derrubar o registro da venda (ver decisão 3 no topo).
      RAISE WARNING 'award_sale_xp falhou para a venda %: % (%)',
        NEW.id, SQLERRM, SQLSTATE;
    END;
  END IF;

  RETURN NEW;
END;
$function$
