-- types-drift: pre-migration (coluna nova em order_items; types.ts entra no mesmo PR)
-- CORRIGIR do coordenador (bloqueio 1): casar pelo ID do item do orcamento, nao
-- por nome + quantidade + preco.
--
-- O pedido nasce copiando public.quote_items (schema.sql:15036 e :17572). A coluna
-- quote_item_id passa a guardar de qual linha do orcamento o item veio, e e ela
-- que casa: dois itens identicos em nome/preco/quantidade (duas cores) deixam de
-- ser ambiguos, porque cada um aponta para a sua linha.
--
-- Quando o item nao veio do orcamento (importacao/legado), cai no casamento
-- anterior (nome + quantidade + preco); se ficar ambiguo ou sem correspondencia,
-- public.fn_casa_item_do_pedido (migration ...160100) abre tarefa para o vendedor.
BEGIN;

ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS quote_item_id uuid;
COMMENT ON COLUMN public.order_items.quote_item_id IS
  'Linha do orçamento (public.quote_items.id) de onde o item veio. Casar por item, não por nome+quantidade+preço.';

CREATE INDEX IF NOT EXISTS order_items_quote_item_id_idx ON public.order_items (quote_item_id);

UPDATE public.order_items oi
   SET quote_item_id = qi.id
  FROM public.orders o
  JOIN public.quotes q ON q.id = o.quote_id
  JOIN public.quote_items qi ON qi.quote_id = q.id
 WHERE oi.order_id = o.id
   AND oi.quote_item_id IS NULL
   AND qi.product_name = oi.product_name
   AND qi.quantity = oi.quantity
   AND qi.unit_price = oi.unit_price
   AND (SELECT count(*) FROM public.quote_items x
         WHERE x.quote_id = q.id AND x.product_name = oi.product_name
           AND x.quantity = oi.quantity AND x.unit_price = oi.unit_price) = 1;

COMMIT;

-- Duas funcoes do banco copiam quote_items -> order_items; a partir daqui levam
-- o id da linha do orcamento junto (senao o casamento continua por nome).
DO $do$
DECLARE
  v_def text;
  v_novo text;
BEGIN
  v_def := pg_get_functiondef('public.create_order_from_converted_quote()'::regprocedure);
  v_novo := replace(v_def,
    'INSERT INTO public.order_items (order_id, product_name, quantity, unit_price)',
    'INSERT INTO public.order_items (order_id, product_name, quantity, unit_price, quote_item_id)');
  v_novo := replace(v_novo,
    $f$    qi.product_name,
    qi.quantity,
    qi.unit_price$f$,
    $f$    qi.product_name,
    qi.quantity,
    qi.unit_price,
    qi.id$f$);
  IF v_novo = v_def OR position('quote_item_id' in v_novo) = 0 THEN
    RAISE EXCEPTION 'create_order_from_converted_quote: corpo inesperado, revisar a migration';
  END IF;
  EXECUTE v_novo;
END
$do$;

DO $do$
DECLARE
  v_def text;
  v_novo text;
BEGIN
  v_def := pg_get_functiondef('public.create_order_from_quote(uuid)'::regprocedure);
  v_novo := replace(v_def,
    'INSERT INTO public.order_items (order_id, product_name, quantity, unit_price)',
    'INSERT INTO public.order_items (order_id, product_name, quantity, unit_price, quote_item_id)');
  v_novo := replace(v_novo,
    'SELECT v_order_id, product_name, quantity, unit_price',
    'SELECT v_order_id, product_name, quantity, unit_price, id');
  IF v_novo = v_def OR position('quote_item_id' in v_novo) = 0 THEN
    RAISE EXCEPTION 'create_order_from_quote: corpo inesperado, revisar a migration';
  END IF;
  EXECUTE v_novo;
END
$do$;
