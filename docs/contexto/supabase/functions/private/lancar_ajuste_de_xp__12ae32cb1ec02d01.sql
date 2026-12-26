CREATE OR REPLACE FUNCTION private.lancar_ajuste_de_xp()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_vendedor uuid;
  v_origem text := coalesce(NEW.related_assignment_id, NEW.id)::text;
BEGIN
  SELECT s.id INTO v_vendedor
    FROM public.salespeople s
   WHERE s.auth_user_id = NEW.user_id OR s.id = NEW.user_id
   ORDER BY (s.auth_user_id = NEW.user_id) DESC NULLS LAST
   LIMIT 1;

  -- Usuario sem cadastro de vendedor nao tem placar: o ajuste fica so no historico.
  IF v_vendedor IS NULL THEN
    RETURN NEW;
  END IF;

  -- grant_task_xp aceita a mesma tarefa duas vezes: o placar soma uma so.
  IF EXISTS (SELECT 1 FROM public.xp_history h
              WHERE h.source_type = NEW.source AND h.source_id = v_origem) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
  VALUES (v_vendedor, NEW.amount, NEW.source, v_origem, NEW.reason);

  -- sync_total_xp soma o total mas nao o nivel, que os rankings leem. Mesma
  -- regua de award_sale_xp; o nivel so sobe.
  UPDATE public.salesperson_xp x
     SET current_level = GREATEST(x.current_level, (
           SELECT count(*)::int
             FROM jsonb_array_elements_text(COALESCE(
                    (SELECT value FROM public.app_config WHERE key = 'xp.level_thresholds'),
                    '[0,100,250,500,850,1300,1900,2700,3700,5000,6500,8500,11000,14000,18000,23000,30000,40000,55000,75000]'::jsonb
                  )) AS t(v)
            WHERE v::numeric <= x.total_xp))
   WHERE x.salesperson_id = v_vendedor;

  RETURN NEW;
END;
$function$
