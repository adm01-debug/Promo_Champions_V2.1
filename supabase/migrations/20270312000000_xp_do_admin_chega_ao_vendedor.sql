-- O XP do ajuste manual (manual_xp_adjustment) e da aprovacao de tarefa
-- (grant_task_xp) so era gravado em xp_adjustments. O vendedor ve
-- salesperson_xp, alimentada por xp_history, entao esse XP nunca chegava.
--
-- 1) Gatilho: todo ajuste novo vira uma linha em xp_history. Os gatilhos ja
--    existentes somam no total e na liga semanal.
-- 2) Reparo: a console de tarefas gravava salespeople.id onde o sistema espera
--    o ID de login. Converte as linhas ja gravadas. Nada de XP retroativo.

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
$function$;

REVOKE ALL ON FUNCTION private.lancar_ajuste_de_xp() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tr_lancar_ajuste_de_xp ON public.xp_adjustments;
CREATE TRIGGER tr_lancar_ajuste_de_xp
  AFTER INSERT ON public.xp_adjustments
  FOR EACH ROW EXECUTE FUNCTION private.lancar_ajuste_de_xp();

-- Reparo dos IDs. So altera linha cujo valor e um salespeople.id com login.
UPDATE public.task_assignments t
   SET assigned_to = s.auth_user_id
  FROM public.salespeople s
 WHERE t.assigned_to = s.id AND s.auth_user_id IS NOT NULL AND s.auth_user_id <> s.id;

UPDATE public.xp_adjustments x
   SET user_id = s.auth_user_id
  FROM public.salespeople s
 WHERE x.user_id = s.id AND s.auth_user_id IS NOT NULL AND s.auth_user_id <> s.id;

-- squad_members tem PK (squad_id, user_id): converte so o que ainda nao existe
-- com o ID de login; a linha antiga que sobrar e duplicata.
INSERT INTO public.squad_members (squad_id, user_id, added_at)
SELECT m.squad_id, s.auth_user_id, m.added_at
  FROM public.squad_members m
  JOIN public.salespeople s ON s.id = m.user_id
 WHERE s.auth_user_id IS NOT NULL AND s.auth_user_id <> s.id
ON CONFLICT (squad_id, user_id) DO NOTHING;

DELETE FROM public.squad_members m
 USING public.salespeople s
 WHERE m.user_id = s.id AND s.auth_user_id IS NOT NULL AND s.auth_user_id <> s.id;
