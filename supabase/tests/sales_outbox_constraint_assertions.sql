-- Prova que a constraint alinhada de `sales_outbox` aceita os seis status e
-- ainda recusa lixo. Roda dentro de transacao e desfaz tudo ao final.

BEGIN;

DO $$
DECLARE
  v_order uuid;
  v_status text;
  v_barrado boolean := false;
BEGIN
  SELECT id INTO v_order FROM public.orders LIMIT 1;
  IF v_order IS NULL THEN
    RAISE EXCEPTION 'sem pedido na base para exercitar a constraint';
  END IF;

  -- Positivo: os seis status aceitos pelo CHECK.
  FOREACH v_status IN ARRAY ARRAY['pending', 'processing', 'delivered', 'dead', 'quarentena', 'historico']
  LOOP
    BEGIN
      INSERT INTO public.sales_outbox (order_id, event, payload, status)
      VALUES (v_order, 'teste.constraint.' || v_status, '{}'::jsonb, v_status);
    EXCEPTION WHEN check_violation THEN
      RAISE EXCEPTION 'status % deveria ser aceito pela constraint alinhada', v_status;
    END;
  END LOOP;

  IF (SELECT count(*) FROM public.sales_outbox WHERE event LIKE 'teste.constraint.%') <> 6 THEN
    RAISE EXCEPTION 'esperava 6 status aceitos';
  END IF;

  -- Negativo: status inventado continua barrado.
  BEGIN
    INSERT INTO public.sales_outbox (order_id, event, payload, status)
    VALUES (v_order, 'teste.constraint.invalido', '{}'::jsonb, 'status_inventado');
  EXCEPTION WHEN check_violation THEN
    v_barrado := true;
  END;

  IF NOT v_barrado THEN
    RAISE EXCEPTION 'a constraint deixou de proteger contra status invalido';
  END IF;

  RAISE NOTICE 'OK: sales_outbox aceita os 6 status e recusa os invalidos';
END;
$$;

ROLLBACK;