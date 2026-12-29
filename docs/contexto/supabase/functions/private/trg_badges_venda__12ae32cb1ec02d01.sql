CREATE OR REPLACE FUNCTION private.trg_badges_venda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_desde timestamptz;
  v_mes timestamp;
  v_total bigint;
BEGIN
  v_desde := private.badges_desde();
  IF v_desde IS NULL OR NEW.closed_at IS NULL OR NEW.closed_at < v_desde THEN
    RETURN NEW;
  END IF;

  -- Primeira venda de verdade: quem ja tinha venda ganha antes do marco nao leva.
  IF NOT EXISTS (
    SELECT 1 FROM private.sales_reais s
     WHERE s.salesperson_id = NEW.salesperson_id
       AND s.id <> NEW.id
       AND s.deleted_at IS NULL
       AND s.status IN ('completed', 'won', 'closed')
       AND (s.closed_at IS NULL OR s.closed_at < v_desde)
  ) THEN
    PERFORM private.conceder_badges(NEW.salesperson_id, 'first_sale', 1);
  END IF;

  v_mes := date_trunc('month', NEW.closed_at AT TIME ZONE 'America/Sao_Paulo');
  SELECT count(*) INTO v_total
    FROM private.sales_reais s
   WHERE s.salesperson_id = NEW.salesperson_id
     AND s.deleted_at IS NULL
     AND s.status IN ('completed', 'won', 'closed')
     AND s.closed_at >= GREATEST(v_mes AT TIME ZONE 'America/Sao_Paulo', v_desde)
     AND s.closed_at < (v_mes + interval '1 month') AT TIME ZONE 'America/Sao_Paulo';
  PERFORM private.conceder_badges(NEW.salesperson_id, 'monthly_sales', v_total);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badges de venda falharam para %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
