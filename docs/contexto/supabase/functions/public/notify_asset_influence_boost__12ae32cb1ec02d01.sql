CREATE OR REPLACE FUNCTION public.notify_asset_influence_boost()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_deals_count BIGINT;
    v_asset_title TEXT;
BEGIN
    -- So avisa quando o registro traz um negocio ainda nao contado para o material.
    -- deal_id nao tem chave estrangeira: negocio que nao existe em sales nao vale.
    IF NEW.deal_id IS NULL
       OR NOT EXISTS (SELECT 1 FROM public.sales s WHERE s.id = NEW.deal_id)
       OR EXISTS (
        SELECT 1 FROM asset_usage_logs
         WHERE asset_id = NEW.asset_id AND deal_id = NEW.deal_id AND id <> NEW.id
    ) THEN
        RETURN NEW;
    END IF;

    -- Um registro por vez por material: dois simultaneos nao duplicam o aviso.
    PERFORM pg_advisory_xact_lock(hashtextextended('asset_influence_boost:' || NEW.asset_id::text, 0));

    -- Verifica quantos deals esse asset influenciou
    SELECT COUNT(DISTINCT l.deal_id) INTO v_deals_count
    FROM asset_usage_logs l
    JOIN public.sales s ON s.id = l.deal_id
    WHERE l.asset_id = NEW.asset_id;

    -- Notifica a cada 10 deals influenciados
    IF v_deals_count > 0 AND v_deals_count % 10 = 0 THEN
        SELECT title INTO v_asset_title FROM sales_enablement_assets WHERE id = NEW.asset_id;
        
        INSERT INTO public.notifications (
            user_id,
            type,
            title,
            message,
            category,
            priority,
            action_url,
            metadata
        )
        SELECT 
            sp.auth_user_id,
            'sales_milestone',
            '🔥 Boost de Eficiência: ' || v_asset_title,
            'Este material já foi usado em ' || v_deals_count || ' negócios. Considere usá-lo mais vezes.',
            'sales',
            'medium',
            '/sales-enablement',
            jsonb_build_object('boost_asset_id', NEW.asset_id, 'boost_marco', v_deals_count)
        FROM salespeople sp
        WHERE sp.auth_user_id IS NOT NULL
          -- AFTER ... FOR EACH ROW: num insert em lote toda linha ve o total final.
          AND NOT EXISTS (
            SELECT 1 FROM public.notifications n
             WHERE n.user_id = sp.auth_user_id
               AND n.metadata @> jsonb_build_object('boost_asset_id', NEW.asset_id, 'boost_marco', v_deals_count)
          );
    END IF;
    RETURN NEW;
END;
$function$
