-- Tres gravacoes da tela falhavam sempre, cada uma por um trigger desalinhado
-- com a tabela. O erro do trigger desfaz a gravacao inteira.
--
-- 1. Preco de concorrente: check_price_threats inseria a coluna price_alerts.message
--    (nao existe), omitia new_price (NOT NULL) e usava alert_type
--    'competitor_threat', recusado pelo CHECK. Segue SECURITY INVOKER.
-- 2. Humor do dia: validate_mood_value lia NEW.mood_score; a coluna e mood_value.
-- 3. Token de API: process_audit_log inseria audit_logs.changed_by (nao existe).
--    Passa a usar audit_log_row_change(), o trigger canonico de auditoria, que
--    mascara a coluna token (audit_scrub). O UPDATE e auditado so nas colunas de
--    cadastro: validate_api_token atualiza usage_count/last_used_at a cada
--    chamada da API e geraria uma linha de auditoria por requisicao.
--
-- Idempotente: CREATE OR REPLACE e DROP ... IF EXISTS antes de criar.

CREATE OR REPLACE FUNCTION public.check_price_threats()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NEW.price > 0 THEN
        INSERT INTO public.price_alerts (product_id, alert_type, new_price, is_read)
        VALUES (NEW.product_id, 'competitor_threat', NEW.price, false);
    END IF;

    RETURN NEW;
END;
$function$;

ALTER TABLE public.price_alerts DROP CONSTRAINT IF EXISTS price_alerts_alert_type_check;
ALTER TABLE public.price_alerts ADD CONSTRAINT price_alerts_alert_type_check
  CHECK (alert_type = ANY (ARRAY[
    'price_drop'::text, 'price_increase'::text, 'new_best_price'::text, 'competitor_threat'::text
  ]));

COMMENT ON COLUMN public.price_alerts.alert_type IS
  'Tipo de alerta: price_drop, price_increase, new_best_price ou competitor_threat.';

CREATE OR REPLACE FUNCTION public.validate_mood_value()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.mood_value IS NOT NULL AND (NEW.mood_value < 1 OR NEW.mood_value > 5) THEN
    RAISE EXCEPTION 'mood_value must be between 1 and 5';
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_audit_api_tokens ON public.api_tokens;
CREATE TRIGGER trg_audit_api_tokens
  AFTER INSERT OR DELETE
    OR UPDATE OF token, company_name, team_id, created_by, is_active, expires_at
  ON public.api_tokens
  FOR EACH ROW EXECUTE FUNCTION public.audit_log_row_change();
