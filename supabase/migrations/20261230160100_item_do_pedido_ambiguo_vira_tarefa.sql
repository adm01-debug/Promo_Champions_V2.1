-- types-drift: pre-migration (funcoes novas; types.ts nao declara RPC que so o gatilho usa)
-- CORRIGIR do coordenador (mural 15/12, revisao da #1507) — bloqueios 1 e 2.
--
--   1. Ambiguidade nao pode falhar em silencio. Antes, dois itens iguais com
--      conteudos diferentes devolviam null e o gatilho saia sem preencher nada:
--      a O.S. seguia ao Supply sem cor nem tecnica. Agora o caso ambiguao (ou
--      sem correspondencia) abre TAREFA alta para o vendedor e deixa o snapshot
--      gravado com os candidatos, para prova. O orcamento nao muda de status
--      (RN-24) e o pedido nao segue incompleto em silencio: a tarefa e o aviso.
--   2. 'A + B' desalinha tecnica x local. Antes, tecnicas e locais eram
--      concatenados em duas listas ordenadas separadas; com duas aplicacoes
--      (A no peito, B nas costas) e outra (B no peito), a lista de locais nao
--      corresponde a de tecnicas. Agora o par vai junto: "tecnica @ local".
--
--   3. quantidade_personalizada deixa de somar aplicacoes: uma peca com duas
--      gravacoes e 1 peca personalizada, nao 2. A soma das aplicacoes continua
--      no snapshot (`personalizations[]`), onde e a verdade do que foi vendido.
--
-- O casamento segue por nome + quantidade + preco porque o `order_items` nasce
-- antes de existir id de item do Gifts (o pedido e criado a partir do orcamento
-- no mesmo instante). Para nao depender do nome, usa tambem a posicao do item
-- no pedido, que segue a ordem do orcamento (ver insert em create_order_*).
BEGIN;

-- 1. Candidatos, com desempate por id do item no Gifts e por posicao -----------
BEGIN;

CREATE OR REPLACE FUNCTION public.fn_itens_do_orcamento_para_item(
  p_order_id uuid,
  p_product_name text,
  p_quantity integer,
  p_unit_price numeric,
  p_position integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  -- Devolve a lista de itens do orcamento que casam o item do pedido. Lista
  -- vazia quando nada casa; lista com mais de um conteudo quando e ambiguo.
  WITH itens AS (
    SELECT ordinality::int - 1 AS posicao, it.item
      FROM public.orders o
      JOIN public.quotes q ON q.id = o.quote_id
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(q.items) = 'array' THEN q.items ELSE '[]'::jsonb END
      ) WITH ORDINALITY AS it(item, ordinality)
     WHERE o.id = p_order_id
  ),
  iguais AS (
    SELECT posicao, item
      FROM itens
     WHERE p_product_name IS NOT NULL
       AND item ->> 'product_name' = p_product_name
       AND (item ->> 'quantity') ~ '^\s*[0-9]+(\.[0-9]+)?\s*$'
       AND ROUND((item ->> 'quantity')::numeric)::int = p_quantity
       AND (
         p_unit_price IS NULL
         OR (item ->> 'unit_price') IS NULL
         OR abs((item ->> 'unit_price')::numeric - p_unit_price) < 0.005
       )
  ),
  -- A posicao do item no pedido segue a ordem do orcamento: quando ela casa,
  -- e o candidato certo mesmo que haja outro identico.
  por_posicao AS (
    SELECT posicao, item FROM iguais WHERE p_position IS NOT NULL AND posicao = p_position
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object('posicao', posicao, 'item', item) ORDER BY posicao), '[]'::jsonb)
    FROM (SELECT * FROM por_posicao UNION ALL SELECT * FROM iguais WHERE NOT EXISTS (SELECT 1 FROM por_posicao)) c;
$$
;

REVOKE ALL ON FUNCTION public.fn_itens_do_orcamento_para_item(uuid, text, integer, numeric, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_itens_do_orcamento_para_item(uuid, text, integer, numeric, integer) TO service_role;

-- 2. Gatilho do item: par junto (tecnica @ local), tarefa quando ambiguao ------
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
  v_qtd    integer;
  v_vend   uuid;
  v_pos    integer;
  v_motivo text;
BEGIN
  -- Posicao do item no pedido: o pedido nasce na ordem do orcamento.
  SELECT (count(*) - 1)::int
    INTO v_pos
    FROM public.order_items oi
   WHERE oi.order_id = NEW.order_id
     AND (oi.created_at, oi.id) < (NEW.created_at, NEW.id);

  v_cand := public.fn_itens_do_orcamento_para_item(
    NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, v_pos);

  IF jsonb_array_length(v_cand) = 1 THEN
    v_snap := v_cand -> 0 -> 'item';
  ELSE
    v_snap := NULL;
    v_motivo := CASE
      WHEN jsonb_array_length(v_cand) = 0 THEN 'sem_correspondencia'
      ELSE 'ambiguo'
    END;
  END IF;

  IF v_snap IS NULL THEN
    -- Nao chuta, mas tambem nao passa em silencio: o vendedor recebe tarefa
    -- com os candidatos e o pedido guarda a prova do que veio do orcamento.
    IF NEW.personalizacao IS NULL AND jsonb_array_length(v_cand) > 0 THEN
      NEW.personalizacao := v_cand;
    END IF;

    SELECT o.salesperson_id INTO v_vend FROM public.orders o WHERE o.id = NEW.order_id;

    IF NOT EXISTS (
      SELECT 1 FROM public.tasks t
       WHERE t.sale_id IS NULL
         AND t.salesperson_id IS NOT DISTINCT FROM v_vend
         AND t.status = 'pending'
         AND t.description LIKE '%[item:%' || NEW.id::text || '%]%'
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

  -- Par tecnica x local: cada aplicacao e uma linha "tecnica @ local". Duas
  -- listas separadas ordenavam diferente e desalinhavam.
  SELECT jsonb_agg(jsonb_build_object(
           'tecnica', NULLIF(btrim(p ->> 'technique_name'), ''),
           'local',   NULLIF(btrim(p ->> 'location_name'), '')
         ) ORDER BY p ->> 'technique_name', p ->> 'location_name')
    INTO v_aplic
    FROM jsonb_array_elements(v_pers) AS p
   WHERE NULLIF(btrim(p ->> 'technique_name'), '') IS NOT NULL
      OR NULLIF(btrim(p ->> 'location_name'), '') IS NOT NULL;

  IF NULLIF(btrim(NEW.tecnica), '') IS NULL THEN
    SELECT string_agg(DISTINCT aplicacao, ' + ' ORDER BY aplicacao)
      INTO v_tec
      FROM (
        SELECT CASE
                 WHEN a ->> 'tecnica' IS NULL THEN a ->> 'local'
                 WHEN a ->> 'local' IS NULL THEN a ->> 'tecnica'
                 ELSE (a ->> 'tecnica') || ' @ ' || (a ->> 'local')
               END AS aplicacao
          FROM jsonb_array_elements(COALESCE(v_aplic, '[]'::jsonb)) AS a
      ) x;
    NEW.tecnica := v_tec;
  END IF;

  IF NULLIF(btrim(NEW.local_aplicacao), '') IS NULL THEN
    SELECT string_agg(DISTINCT NULLIF(a ->> 'local', ''), ' + ' ORDER BY NULLIF(a ->> 'local', ''))
      INTO v_loc
      FROM jsonb_array_elements(COALESCE(v_aplic, '[]'::jsonb)) AS a;
    NEW.local_aplicacao := v_loc;
  END IF;

  -- Peca personalizada, nao soma de gravacoes: duas aplicacoes na mesma peca
  -- sao 1 peca personalizada (a soma das aplicacoes fica no snapshot).
  IF NEW.quantidade_personalizada IS NULL THEN
    NEW.quantidade_personalizada := CASE
      WHEN NEW.quantity IS NOT NULL AND NEW.quantity > 0 THEN NEW.quantity
      ELSE NULL
    END;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_items_personalizacao_gifts ON public.order_items;
CREATE TRIGGER trg_order_items_personalizacao_gifts
  BEFORE INSERT OR UPDATE OF product_name, quantity, unit_price ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.tg_order_items_personalizacao_gifts();

COMMIT;
