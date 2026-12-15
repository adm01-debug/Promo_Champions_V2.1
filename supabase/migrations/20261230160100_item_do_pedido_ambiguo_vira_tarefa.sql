-- types-drift: pre-migration (funcoes novas; types.ts nao declara RPC que so o gatilho usa)
-- CORRIGIR do coordenador (revisao da #1507, mural 15/12) — bloqueios 1 e 2.
--
-- 1. Ambiguidade nao falha mais em silencio. Antes, dois itens iguais em nome,
--    quantidade e preco (duas cores) devolviam null e o gatilho saia sem
--    preencher nada: a O.S. seguia ao Supply sem cor nem tecnica, e o snapshot
--    do orcamento nao era gravado. Agora:
--      - a chave forte e o id do item no Promo Gifts (quotes.items[].gifts_item_id),
--        que existe por cor/variacao; e por ele que se casa, nao por nome;
--      - sem essa chave, cai em nome + quantidade + preco;
--      - ambiguo ou sem correspondencia abre TAREFA alta para o vendedor e guarda
--        os candidatos em order_items.personalizacao (prova). O orcamento nao
--        muda de status (RN-24).
-- 2. 'A + B' nao desalinha mais tecnica x local: as aplicacoes viram pares
--    "tecnica @ local" (uma lista so), e quantidade_personalizada passa a ser
--    peca personalizada (a quantidade do item), nao a soma das gravacoes.
BEGIN;

-- Candidatos do orcamento para um item do pedido.
CREATE OR REPLACE FUNCTION public.fn_itens_do_orcamento_para_item(
  p_order_id uuid,
  p_product_name text,
  p_quantity integer,
  p_unit_price numeric,
  p_gifts_item_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH itens AS (
    SELECT it.item
      FROM public.orders o
      JOIN public.quotes q ON q.id = o.quote_id
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]'::jsonb END
      ) AS it(item)
     WHERE o.id = p_order_id
  ),
  por_gifts AS (
    SELECT item FROM itens
     WHERE p_gifts_item_id IS NOT NULL
       AND (item ->> 'gifts_item_id') ~ '^[0-9a-fA-F-]{36}$'
       AND (item ->> 'gifts_item_id')::uuid = p_gifts_item_id
  ),
  por_igual AS (
    SELECT item FROM itens
     WHERE p_product_name IS NOT NULL
       AND item ->> 'product_name' = p_product_name
       AND (item ->> 'quantity') ~ '^\s*[0-9]+(\.[0-9]+)?\s*$'
       AND ROUND((item ->> 'quantity')::numeric)::int = p_quantity
       AND (
         p_unit_price IS NULL
         OR (item ->> 'unit_price') IS NULL
         OR abs((item ->> 'unit_price')::numeric - p_unit_price) < 0.005
       )
  )
  SELECT jsonb_agg(DISTINCT item)
    FROM (
      SELECT item FROM por_gifts
      UNION ALL
      SELECT item FROM por_igual WHERE NOT EXISTS (SELECT 1 FROM por_gifts)
    ) c;
$$;

REVOKE ALL ON FUNCTION public.fn_itens_do_orcamento_para_item(uuid, text, integer, numeric, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_itens_do_orcamento_para_item(uuid, text, integer, numeric, uuid) TO service_role;

-- Item do pedido: copia a personalizacao do orcamento ou abre tarefa.
CREATE OR REPLACE FUNCTION public.tg_order_items_personalizacao_gifts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cand   jsonb;
  v_snap   jsonb;
  v_pers   jsonb;
  v_aplic  jsonb;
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
    v_snap := NULL;
    v_motivo := CASE
      WHEN jsonb_array_length(v_cand) = 0 THEN 'sem_correspondencia'
      ELSE 'ambiguo'
    END;
  END IF;

  IF v_snap IS NULL THEN
    -- Nao chuta, mas tambem nao passa em silencio: o vendedor recebe tarefa
    -- com os candidatos, e o item guarda a prova do que veio do orcamento.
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
  SELECT jsonb_agg(jsonb_build_object('tecnica', tecnica, 'local', local)
                   ORDER BY tecnica, local),
         string_agg(DISTINCT CASE
                      WHEN tecnica IS NULL THEN local
                      WHEN local IS NULL THEN tecnica
                      ELSE tecnica || ' @ ' || local
                    END, ' + ' ORDER BY CASE
                      WHEN tecnica IS NULL THEN local
                      WHEN local IS NULL THEN tecnica
                      ELSE tecnica || ' @ ' || local
                    END),
         string_agg(DISTINCT local, ' + ' ORDER BY local)
    INTO v_aplic, v_tec, v_loc
    FROM pares
   WHERE tecnica IS NOT NULL OR local IS NOT NULL;

  IF NULLIF(btrim(NEW.tecnica), '') IS NULL THEN
    NEW.tecnica := v_tec;
  END IF;

  IF NULLIF(btrim(NEW.local_aplicacao), '') IS NULL THEN
    NEW.local_aplicacao := v_loc;
  END IF;

  -- Peca personalizada, nao soma de gravacoes: duas aplicacoes na mesma peca
  -- sao 1 peca personalizada. A soma das aplicacoes fica no snapshot.
  IF NEW.quantidade_personalizada IS NULL AND NEW.quantity IS NOT NULL AND NEW.quantity > 0 THEN
    NEW.quantidade_personalizada := NEW.quantity;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_items_personalizacao_gifts ON public.order_items;
CREATE TRIGGER trg_order_items_personalizacao_gifts
  BEFORE INSERT OR UPDATE OF product_name, quantity, unit_price, gifts_item_id ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.tg_order_items_personalizacao_gifts();

COMMIT;
