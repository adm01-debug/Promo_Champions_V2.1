CREATE OR REPLACE FUNCTION public.tg_order_items_personalizacao_gifts()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_cand   jsonb;
  v_snap   jsonb;
  v_pers   jsonb;
  v_tec    text;
  v_loc    text;
  v_vend   uuid;
  v_motivo text;
BEGIN
  v_cand := public.fn_itens_do_orcamento_para_item(
    NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, NEW.gifts_item_id);

  IF jsonb_array_length(v_cand) = 1 THEN
    v_snap := v_cand -> 0;
  ELSE
    v_motivo := CASE
      WHEN jsonb_array_length(v_cand) = 0 THEN 'sem_correspondencia'
      ELSE 'ambiguo'
    END;
  END IF;

  IF v_snap IS NULL THEN
    -- Nao chuta e nao passa em silencio: tarefa ao vendedor com os candidatos,
    -- e o item guarda a prova do que veio do orcamento.
    IF NEW.personalizacao IS NULL AND jsonb_array_length(v_cand) > 0 THEN
      NEW.personalizacao := v_cand;
    END IF;

    SELECT o.salesperson_id INTO v_vend FROM public.orders o WHERE o.id = NEW.order_id;

    IF NOT EXISTS (
      SELECT 1 FROM public.tasks t
       WHERE t.status = 'pending'
         AND t.salesperson_id IS NOT DISTINCT FROM v_vend
         AND t.description LIKE '%[item:' || NEW.id::text || ']%'
    ) THEN
      INSERT INTO public.tasks (title, description, salesperson_id, priority, status, task_type)
      VALUES (
        'Completar item do pedido: tecnica, cor e local',
        format('[item:%s] O item "%s" (%s pecas) do pedido %s nao casou um item do orcamento (%s). '
               'Preencha tecnica, cor e local antes de mandar ao Supply. Candidatos: %s',
               NEW.id, COALESCE(NEW.product_name, '?'), NEW.quantity, NEW.order_id,
               v_motivo, left(v_cand::text, 1800)),
        v_vend,
        'high'::public.task_priority,
        'pending'::public.task_status,
        'follow_up'::public.task_type
      );
    END IF;

    RETURN NEW;
  END IF;

  IF NULLIF(btrim(NEW.color_name), '') IS NULL THEN
    NEW.color_name := NULLIF(btrim(v_snap ->> 'color_name'), '');
  END IF;

  IF NEW.gifts_item_id IS NULL AND (v_snap ->> 'gifts_item_id') ~ '^[0-9a-fA-F-]{36}$' THEN
    NEW.gifts_item_id := (v_snap ->> 'gifts_item_id')::uuid;
  END IF;

  IF NEW.total_price IS NULL AND (v_snap ->> 'subtotal') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    NEW.total_price := (v_snap ->> 'subtotal')::numeric;
  END IF;

  v_pers := CASE WHEN jsonb_typeof(v_snap -> 'personalizations') = 'array'
                 THEN v_snap -> 'personalizations' ELSE '[]'::jsonb END;

  IF jsonb_array_length(v_pers) = 0 THEN
    RETURN NEW;
  END IF;

  IF NEW.personalizacao IS NULL THEN
    NEW.personalizacao := v_pers;
  END IF;

  WITH pares AS (
    SELECT NULLIF(btrim(p ->> 'technique_name'), '') AS tecnica,
           NULLIF(btrim(p ->> 'location_name'), '')  AS local
      FROM jsonb_array_elements(v_pers) AS p
  )
  SELECT string_agg(DISTINCT CASE
                      WHEN tecnica IS NULL THEN local
                      WHEN local IS NULL THEN tecnica
                      ELSE tecnica || ' @ ' || local
                    END, ' + ' ORDER BY CASE
                      WHEN tecnica IS NULL THEN local
                      WHEN local IS NULL THEN tecnica
                      ELSE tecnica || ' @ ' || local
                    END),
         string_agg(DISTINCT local, ' + ' ORDER BY local)
    INTO v_tec, v_loc
    FROM pares
   WHERE tecnica IS NOT NULL OR local IS NOT NULL;

  IF NULLIF(btrim(NEW.tecnica), '') IS NULL THEN
    NEW.tecnica := v_tec;
  END IF;

  IF NULLIF(btrim(NEW.local_aplicacao), '') IS NULL THEN
    NEW.local_aplicacao := v_loc;
  END IF;

  -- Peca personalizada, nao soma de gravacoes.
  IF NEW.quantidade_personalizada IS NULL AND NEW.quantity IS NOT NULL AND NEW.quantity > 0 THEN
    NEW.quantidade_personalizada := NEW.quantity;
  END IF;

  RETURN NEW;
END;
$function$
