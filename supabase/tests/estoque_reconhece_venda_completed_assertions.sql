-- pre-migration: SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version = '20270399000000'
--
-- Estoque e venda 'completed': 'completed', 'won' e 'closed' sao a mesma venda
-- ganha. A unidade sai uma unica vez (os dois gatilhos de sales disparam), nao
-- volta ao trocar entre os tres e volta uma unica vez ao sair deles.
-- Roda em transacao propria e desfaz tudo no ROLLBACK.

BEGIN;

CREATE FUNCTION pg_temp.confere(p_venda uuid, p_estoque int, p_vendidos int, p_baixada boolean, p_passo text)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v record;
BEGIN
  SELECT p.stock_quantity, p.sales_count, s.stock_reduced INTO v
    FROM public.sales s JOIN public.products p ON p.id = s.product_id
   WHERE s.id = p_venda;
  IF (v.stock_quantity, v.sales_count, v.stock_reduced) IS DISTINCT FROM (p_estoque, p_vendidos, p_baixada) THEN
    RAISE EXCEPTION 'estoque [%]: veio estoque=% vendidos=% baixada=%, esperava % % %',
      p_passo, v.stock_quantity, v.sales_count, v.stock_reduced, p_estoque, p_vendidos, p_baixada;
  END IF;
END $$;

-- Cria um produto com 10 unidades e uma venda dele no status pedido.
CREATE FUNCTION pg_temp.vender(p_status text) RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE
  v_produto uuid;
  v_venda uuid;
BEGIN
  INSERT INTO public.products (name, stock_quantity, sales_count)
  VALUES ('Produto do teste de estoque', 10, 0) RETURNING id INTO v_produto;
  INSERT INTO public.sales (client_name, product_name, amount, status, product_id, eh_teste)
  VALUES ('Cliente do teste de estoque', 'Produto do teste de estoque', 100, p_status, v_produto, true)
  RETURNING id INTO v_venda;
  RETURN v_venda;
END $$;

CREATE FUNCTION pg_temp.mudar(p_venda uuid, p_status text) RETURNS void LANGUAGE sql AS $$
  UPDATE public.sales SET status = p_status WHERE id = p_venda;
$$;

DO $t$
DECLARE
  v uuid;
  f text;
BEGIN
  -- Os dois gatilhos precisam estar ligados para "baixou uma vez so" valer.
  IF (SELECT count(*) FROM pg_trigger
       WHERE tgrelid = 'public.sales'::regclass AND tgenabled <> 'D'
         AND tgname IN ('tr_manage_stock', 'tr_handle_stock_on_sale')) <> 2 THEN
    RAISE EXCEPTION 'estoque: gatilho de sales ausente ou desligado';
  END IF;

  -- (1) venda que ja nasce 'completed'
  v := pg_temp.vender('completed');
  PERFORM pg_temp.confere(v, 9, 1, true, 'nasce completed');
  UPDATE public.sales SET amount = 150 WHERE id = v;
  PERFORM pg_temp.confere(v, 9, 1, true, 'edicao de completed');
  PERFORM pg_temp.mudar(v, 'closed');
  PERFORM pg_temp.confere(v, 9, 1, true, 'completed -> closed');
  PERFORM pg_temp.mudar(v, 'completed');
  PERFORM pg_temp.confere(v, 9, 1, true, 'closed -> completed');
  PERFORM pg_temp.mudar(v, 'won');
  PERFORM pg_temp.confere(v, 9, 1, true, 'completed -> won');

  -- (2) pending -> completed -> cancelled -> completed -> lost
  v := pg_temp.vender('pending');
  PERFORM pg_temp.confere(v, 10, 0, false, 'pending nao baixa');
  PERFORM pg_temp.mudar(v, 'completed');
  PERFORM pg_temp.confere(v, 9, 1, true, 'pending -> completed');
  PERFORM pg_temp.mudar(v, 'cancelled');
  PERFORM pg_temp.confere(v, 10, 0, false, 'completed -> cancelled');
  UPDATE public.sales SET amount = 150 WHERE id = v;
  PERFORM pg_temp.confere(v, 10, 0, false, 'edicao de cancelled');
  PERFORM pg_temp.mudar(v, 'completed');
  PERFORM pg_temp.confere(v, 9, 1, true, 'reabertura em completed');
  PERFORM pg_temp.mudar(v, 'lost');
  PERFORM pg_temp.confere(v, 10, 0, false, 'completed -> lost');

  -- (3) won -> completed nao devolve a unidade
  v := pg_temp.vender('won');
  PERFORM pg_temp.confere(v, 9, 1, true, 'nasce won');
  PERFORM pg_temp.mudar(v, 'completed');
  PERFORM pg_temp.confere(v, 9, 1, true, 'won -> completed');
  PERFORM pg_temp.mudar(v, 'cancelled');
  PERFORM pg_temp.confere(v, 10, 0, false, 'won -> completed -> cancelled');

  -- (4) venda ganha antiga, sem marca de baixa: trocar entre os tres status nao
  -- baixa (sem retroativo) e cancelar nao devolve o que nunca saiu.
  v := pg_temp.vender('completed');
  UPDATE public.sales SET stock_reduced = false WHERE id = v;
  UPDATE public.products SET stock_quantity = 10, sales_count = 0
   WHERE id = (SELECT product_id FROM public.sales WHERE id = v);
  PERFORM pg_temp.mudar(v, 'closed');
  PERFORM pg_temp.confere(v, 10, 0, false, 'antiga completed -> closed');
  PERFORM pg_temp.mudar(v, 'completed');
  PERFORM pg_temp.confere(v, 10, 0, false, 'antiga closed -> completed');
  PERFORM pg_temp.mudar(v, 'cancelled');
  PERFORM pg_temp.confere(v, 10, 0, false, 'antiga completed -> cancelled');

  -- (5) nenhum predicado ficou com a lista antiga (o ramo de baixa de
  -- handle_stock_management so e alcancado se tr_manage_stock nao baixar).
  FOREACH f IN ARRAY ARRAY['public.manage_stock_on_sale()', 'public.handle_stock_management()'] LOOP
    IF position('(''won'', ''closed'')' in pg_get_functiondef(f::regprocedure)) > 0 THEN
      RAISE EXCEPTION 'estoque: % ainda ignora completed em algum predicado', f;
    END IF;
  END LOOP;

  RAISE NOTICE 'estoque_reconhece_venda_completed: ok';
END
$t$;

ROLLBACK;
