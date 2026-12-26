CREATE OR REPLACE FUNCTION public.tg_publica_status_do_pedido()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_situacao text;
  v_dados    jsonb;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;
  IF NEW.status IS NULL THEN
    RETURN NEW;
  END IF;

  v_situacao := CASE
    WHEN NEW.prazo_prometido IS NOT NULL
     AND NEW.prazo_prometido < (now() AT TIME ZONE 'America/Sao_Paulo')::date
     AND NEW.status NOT IN ('delivered', 'cancelled') THEN 'atrasado'
    ELSE 'normal'
  END;

  v_dados := jsonb_build_object(
    'etapa', NEW.status,
    'prazo_situacao', v_situacao,
    'atualizado_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );
  IF NEW.prazo_prometido IS NOT NULL THEN
    v_dados := v_dados || jsonb_build_object(
      'previsao_entrega',
      to_char((NEW.prazo_prometido::timestamp AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'UTC',
              'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    );
  END IF;

  PERFORM private.champions_fato_publicar(
    'champions.pedido.status',
    'promo_champions',
    v_dados,
    jsonb_build_object('champions_pedido_id', NEW.id::text),
    'pedido_status:' || NEW.id::text || ':' || NEW.status || ':' ||
      (extract(epoch FROM now())::bigint)::text,
    1
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'barramento: champions.pedido.status falhou para o pedido %: % (%)',
    NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
