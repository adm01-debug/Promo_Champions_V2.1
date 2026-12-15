-- types-drift: pre-migration (funcoes de gatilho; types.ts nao declara o que so o banco usa)
-- ITEM COMPLETO DO PEDIDO — tecnica, cor, local e quantidade personalizada saem
-- do orcamento para a O.S. e para o payload do Supply (pedido.criado do kit).
--
-- Correcao do reexame do coordenador (mural 15/12):
--  - o casamento orcamento x pedido usa a chave forte do Promo Gifts
--    (quotes.items[].gifts_item_id), nao a posicao do item; sem ela cai em
--    nome + quantidade + preco;
--  - ambiguo ou sem correspondencia NAO passa em silencio: abre tarefa alta para
--    o vendedor e guarda os candidatos em order_items.personalizacao;
--  - tecnica x local saem em pares ("Laser @ Peito + Silk @ Costas");
--    local_aplicacao continua na lista de lugares;
--  - quantidade_personalizada e PECA personalizada (a quantidade do item), nao
--    a soma das gravacoes;
--  - o gatilho da O.S. roda em INSERT e nos UPDATE de personalizacao.
--
-- Uma migration so: aplicar a 160000 e depois a 160100 sobre um banco onde a
-- 160000 ja rodou quebrava o gatilho. Prova no fim garante colunas, gatilhos,
-- funcao fechada para cliente e nenhum item em silencio.
BEGIN;

-- 1. Colunas da O.S.
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS color_name               text,
  ADD COLUMN IF NOT EXISTS tecnica                  text,
  ADD COLUMN IF NOT EXISTS local_aplicacao          text,
  ADD COLUMN IF NOT EXISTS quantidade_personalizada integer,
  ADD COLUMN IF NOT EXISTS personalizacao           jsonb,
  ADD COLUMN IF NOT EXISTS gifts_item_id            uuid,
  ADD COLUMN IF NOT EXISTS total_price              numeric;

COMMENT ON COLUMN public.order_items.tecnica IS
  'Tecnicas do orcamento em pares com o local: "Laser @ Peito + Silk @ Costas".';
COMMENT ON COLUMN public.order_items.local_aplicacao IS
  'Locais distintos do orcamento: "Costas + Peito".';
COMMENT ON COLUMN public.order_items.quantidade_personalizada IS
  'Pecas personalizadas (a quantidade do item), nao a soma das gravacoes.';
COMMENT ON COLUMN public.order_items.personalizacao IS
  'Snapshot do orcamento. Quando o item nao casa, guarda os candidatos (lista).';


-- 2. Candidatos do orcamento para um item do pedido.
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

COMMENT ON FUNCTION public.fn_itens_do_orcamento_para_item(uuid, text, integer, numeric, uuid) IS
  'Itens do orcamento do pedido que correspondem ao item da O.S.: primeiro por gifts_item_id; sem ele, por nome + quantidade + preco. Lista de 1 = certeza; 0 ou mais de 1 = vendedor decide.';

-- 3. Item da O.S.: preenche pelo orcamento ou abre tarefa.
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
$$;

REVOKE ALL ON FUNCTION public.tg_order_items_personalizacao_gifts() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_order_items_personalizacao_gifts ON public.order_items;
CREATE TRIGGER trg_order_items_personalizacao_gifts
  BEFORE INSERT OR UPDATE OF product_name, quantity, unit_price, gifts_item_id ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.tg_order_items_personalizacao_gifts();

-- 4. Payload do Supply (pedido.criado): chave so entra quando o dado existe.
CREATE OR REPLACE FUNCTION public.tg_supply_outbox_personalizacao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item public.order_items%ROWTYPE;
  v_novo jsonb := '{}'::jsonb;
BEGIN
  IF NEW.order_item_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_item FROM public.order_items WHERE id = NEW.order_item_id;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  IF NULLIF(btrim(v_item.tecnica), '') IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('tecnica', v_item.tecnica);
  END IF;
  IF NULLIF(btrim(v_item.color_name), '') IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('cor', v_item.color_name);
  END IF;
  IF NULLIF(btrim(v_item.local_aplicacao), '') IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('local', v_item.local_aplicacao);
  END IF;
  IF v_item.quantidade_personalizada IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('quantidade_personalizada', v_item.quantidade_personalizada);
  END IF;
  IF v_item.gifts_item_id IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('gifts_item_id', v_item.gifts_item_id);
  END IF;

  IF v_novo <> '{}'::jsonb THEN
    NEW.payload := COALESCE(NEW.payload, '{}'::jsonb) || v_novo;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.tg_supply_outbox_personalizacao() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_supply_outbox_personalizacao ON public.supply_outbox;
CREATE TRIGGER trg_supply_outbox_personalizacao
  BEFORE INSERT ON public.supply_outbox
  FOR EACH ROW EXECUTE FUNCTION public.tg_supply_outbox_personalizacao();

-- 5. Itens que ja existem (so onde o campo esta null) -------------------------
UPDATE public.order_items oi
   SET color_name   = COALESCE(oi.color_name,
                               NULLIF(btrim(public.fn_itens_do_orcamento_para_item(
                                 o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id) -> 0 ->> 'color_name'), '')),
       gifts_item_id = COALESCE(oi.gifts_item_id,
                               CASE WHEN (public.fn_itens_do_orcamento_para_item(
                                            o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id) -> 0 ->> 'gifts_item_id') ~ '^[0-9a-fA-F-]{36}$'
                                    THEN (public.fn_itens_do_orcamento_para_item(
                                            o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id) -> 0 ->> 'gifts_item_id')::uuid END),
       total_price  = COALESCE(oi.total_price,
                               CASE WHEN (public.fn_itens_do_orcamento_para_item(
                                            o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id) -> 0 ->> 'subtotal') ~ '^-?[0-9]+(\.[0-9]+)?$'
                                    THEN (public.fn_itens_do_orcamento_para_item(
                                            o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id) -> 0 ->> 'subtotal')::numeric END),
       personalizacao = COALESCE(oi.personalizacao,
                               CASE WHEN jsonb_typeof(public.fn_itens_do_orcamento_para_item(
                                            o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id) -> 0 -> 'personalizations') = 'array'
                                    THEN public.fn_itens_do_orcamento_para_item(
                                            o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id) -> 0 -> 'personalizations' END),
       tecnica = COALESCE(NULLIF(btrim(oi.tecnica), ''),
                          (SELECT string_agg(DISTINCT CASE
                                    WHEN COALESCE(btrim(p ->> 'technique_name'), '') = ''
                                      THEN NULLIF(btrim(p ->> 'location_name'), '')
                                    WHEN COALESCE(btrim(p ->> 'location_name'), '') = ''
                                      THEN btrim(p ->> 'technique_name')
                                    ELSE btrim(p ->> 'technique_name') || ' @ ' || btrim(p ->> 'location_name')
                                  END, ' + '
                                  ORDER BY CASE
                                    WHEN COALESCE(btrim(p ->> 'technique_name'), '') = ''
                                      THEN NULLIF(btrim(p ->> 'location_name'), '')
                                    WHEN COALESCE(btrim(p ->> 'location_name'), '') = ''
                                      THEN btrim(p ->> 'technique_name')
                                    ELSE btrim(p ->> 'technique_name') || ' @ ' || btrim(p ->> 'location_name')
                                  END)
                             FROM jsonb_array_elements(CASE WHEN jsonb_typeof(
                                    public.fn_itens_do_orcamento_para_item(
                                      o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id) -> 0 -> 'personalizations') = 'array'
                                    THEN public.fn_itens_do_orcamento_para_item(
                                      o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id) -> 0 -> 'personalizations'
                                    ELSE '[]'::jsonb END) AS p
                            WHERE COALESCE(btrim(p ->> 'technique_name'), '') <> ''
                               OR COALESCE(btrim(p ->> 'location_name'), '') <> '')),
       local_aplicacao = COALESCE(NULLIF(btrim(oi.local_aplicacao), ''),
                          (SELECT string_agg(DISTINCT NULLIF(btrim(p ->> 'location_name'), ''), ' + '
                                             ORDER BY NULLIF(btrim(p ->> 'location_name'), ''))
                             FROM jsonb_array_elements(CASE WHEN jsonb_typeof(
                                    public.fn_itens_do_orcamento_para_item(
                                      o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id) -> 0 -> 'personalizations') = 'array'
                                    THEN public.fn_itens_do_orcamento_para_item(
                                      o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id) -> 0 -> 'personalizations'
                                    ELSE '[]'::jsonb END) AS p)),
       quantidade_personalizada = COALESCE(oi.quantidade_personalizada,
                            CASE WHEN oi.quantity > 0 THEN oi.quantity END)
  FROM public.orders o
 WHERE o.id = oi.order_id
   AND jsonb_array_length(public.fn_itens_do_orcamento_para_item(
         o.id, oi.product_name, oi.quantity, oi.unit_price, oi.gifts_item_id)) = 1
   AND (oi.color_name IS NULL OR oi.tecnica IS NULL OR oi.local_aplicacao IS NULL
        OR oi.quantidade_personalizada IS NULL OR oi.personalizacao IS NULL
        OR oi.gifts_item_id IS NULL OR oi.total_price IS NULL);

-- 6. Prova -------------------------------------------------------------------
DO $prova$
BEGIN
  IF (SELECT count(*) FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'order_items'
         AND column_name IN ('color_name', 'tecnica', 'local_aplicacao',
                             'quantidade_personalizada', 'personalizacao',
                             'gifts_item_id', 'total_price')) <> 7 THEN
    RAISE EXCEPTION 'item completo: colunas ausentes';
  END IF;

  IF (SELECT count(*) FROM pg_trigger
       WHERE NOT tgisinternal
         AND tgname IN ('trg_order_items_personalizacao_gifts', 'trg_supply_outbox_personalizacao')) <> 2 THEN
    RAISE EXCEPTION 'item completo: gatilhos ausentes';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
              WHERE n.nspname = 'public'
                AND p.proname IN ('fn_itens_do_orcamento_para_item',
                                  'tg_order_items_personalizacao_gifts', 'tg_supply_outbox_personalizacao')
                AND (has_function_privilege('authenticated', p.oid, 'EXECUTE')
                     OR has_function_privilege('anon', p.oid, 'EXECUTE')
                     OR NOT EXISTS (SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%'))) THEN
    RAISE EXCEPTION 'item completo: funcao executavel por cliente ou sem search_path';
  END IF;

  RAISE NOTICE 'item completo: colunas, gatilhos, casamento pelo item do Gifts e preenchimento aplicados.';
END $prova$;

COMMIT;
