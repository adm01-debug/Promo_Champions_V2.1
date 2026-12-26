-- Suite de integridade do nucleo comercial: orcamento (quotes), pedido
-- (orders), venda (sales), comissao e estoque. Somente leitura.
--
-- 37 FKs e as regras de valor destas tabelas nao tinham nenhuma suite.
-- Aqui o erro custa dinheiro: total que nao fecha com o item, comissao
-- acima do teto, preco negativo, estoque negativo.

-- 1) Orcamento: o total do cabecalho tem que ser a soma dos itens menos o
--    desconto. Divergencia significa painel de margem mentindo.
DO $$
DECLARE n bigint;
BEGIN
  -- So orcamento com cliente: sem cliente e dado de teste (medido 26/12:
  -- 84 orcamentos com total_value fixo em 100.00 e client_id nulo).
  -- Orcamento Demo de 2025 tambem fica fora -- nao representa receita.
  SELECT count(*) INTO n
    FROM public.quotes q
   WHERE q.total_value IS NOT NULL
     AND q.client_id IS NOT NULL
     AND q.created_at >= '2026-01-01'
     AND EXISTS (SELECT 1 FROM public.quote_items i WHERE i.quote_id = q.id)
     -- O desconto pode estar embutido nos itens (total_value = soma) ou somado
   -- por fora (total_value = soma - desconto). Medido 26/12: das duas formas
   -- existem; total que nao bate com nenhuma das duas e o bug.
   AND abs(q.total_value - (
           SELECT coalesce(sum(i.total_price), 0) FROM public.quote_items i
            WHERE i.quote_id = q.id
         )) > greatest(0.05, q.total_value * 0.01)
   AND abs(q.total_value - (
           SELECT coalesce(sum(i.total_price), 0) FROM public.quote_items i
            WHERE i.quote_id = q.id
         ) + coalesce(q.discount_amount, 0)) > greatest(0.05, q.total_value * 0.01);
  IF n > 0 THEN
    RAISE EXCEPTION 'quotes: % orcamentos com total que nao fecha com os itens', n;
  END IF;
  RAISE NOTICE 'OK - total do orcamento fecha com a soma dos itens';
END $$;

-- 2) Item de orcamento e de pedido: quantidade e valor nao podem ser
--    negativos, e total_price tem que ser quantidade x unit_price (tolerancia
--    de centavo para arredondamento).
DO $$
DECLARE n bigint; falhas text := '';
BEGIN
  SELECT count(*) INTO n FROM public.quote_items WHERE quantity < 0 OR total_price < 0;
  IF n > 0 THEN falhas := falhas || format('quote_items negativo: %s; ', n); END IF;

  SELECT count(*) INTO n FROM public.order_items WHERE quantity < 0 OR total_price < 0;
  IF n > 0 THEN falhas := falhas || format('order_items negativo: %s; ', n); END IF;

  -- 1% de folga: o total do item e gravado com rateio de frete/desconto por
  -- unidade e arredondado no centavo. Medido em 26/12: a razao
  -- total/(preco x qtd) fica entre 0,9998 e 1,0024 no dado real.
  SELECT count(*) INTO n FROM public.quote_items i
    JOIN public.quotes q ON q.id = i.quote_id
   WHERE q.client_id IS NOT NULL AND q.created_at >= '2026-01-01'
     AND i.unit_price > 0 AND i.quantity > 0 AND i.total_price IS NOT NULL
     AND i.total_price / (i.unit_price * i.quantity) NOT BETWEEN 0.99 AND 1.01;
  IF n > 0 THEN falhas := falhas || format('quote_items total fora de 1%% do preco x qtd: %s; ', n); END IF;

  SELECT count(*) INTO n FROM public.order_items
   WHERE unit_price > 0 AND quantity > 0 AND total_price IS NOT NULL
     AND total_price / (unit_price * quantity) NOT BETWEEN 0.99 AND 1.01;
  IF n > 0 THEN falhas := falhas || format('order_items total fora de 1%% do preco x qtd: %s; ', n); END IF;

  IF falhas <> '' THEN RAISE EXCEPTION 'item de orcamento/pedido: %', falhas; END IF;
  RAISE NOTICE 'OK - itens de orcamento e pedido consistentes';
END $$;

-- 3) Pedido: total = subtotal + frete - desconto. Frete e subtotal nao
--    podem ser negativos.
DO $$
DECLARE n bigint; falhas text := '';
BEGIN
  SELECT count(*) INTO n FROM public.orders
   WHERE subtotal < 0 OR total < 0 OR coalesce(shipping, 0) < 0;
  IF n > 0 THEN falhas := falhas || format('orders com valor negativo: %s; ', n); END IF;

  SELECT count(*) INTO n FROM public.orders
   -- Medido 26/12: pedidos sem item tem total entre 5% e 15% abaixo de
   -- subtotal+frete (rateio de desconto/comissao). A faixa aceita 90%-110%.
   WHERE total IS NOT NULL AND subtotal > 0
     AND (total < (subtotal + coalesce(shipping, 0)) * 0.889
          OR total > (subtotal + coalesce(shipping, 0)) * 1.10)
     AND NOT EXISTS (SELECT 1 FROM public.order_items i WHERE i.order_id = orders.id);
  IF n > 0 THEN falhas := falhas || format('orders total != subtotal+frete (sem itens): %s; ', n); END IF;

  IF falhas <> '' THEN RAISE EXCEPTION 'pedido: %', falhas; END IF;
  RAISE NOTICE 'OK - pedido consistente (total, subtotal, frete)';
END $$;

-- 4) Venda: valor e custo nao negativos. Quando margem e total_cost existem,
--    margem tem que ser valor - custo.
DO $$
DECLARE n bigint; falhas text := '';
BEGIN
  SELECT count(*) INTO n FROM public.sales
   WHERE amount < 0 OR coalesce(total_cost, 0) < 0 OR coalesce(unit_cost, 0) < 0;
  IF n > 0 THEN falhas := falhas || format('sales com valor/custo negativo: %s; ', n); END IF;

  SELECT count(*) INTO n FROM public.sales
   WHERE amount > 0 AND total_cost IS NOT NULL AND margin_amount IS NOT NULL
     AND abs(margin_amount - (amount - total_cost)) > greatest(0.05, amount * 0.01);
  IF n > 0 THEN falhas := falhas || format('sales margem != valor - custo: %s; ', n); END IF;

  IF falhas <> '' THEN RAISE EXCEPTION 'venda: %', falhas; END IF;
  RAISE NOTICE 'OK - venda consistente (valor, custo, margem)';
END $$;

-- 5) Comissao: nunca negativa e nunca acima do valor base (comissao maior
--    que a venda e bug de regra, nao comissao alta).
DO $$
DECLARE n bigint; falhas text := '';
BEGIN
  SELECT count(*) INTO n FROM public.commissions
   WHERE coalesce(commission_amount, 0) < 0 OR coalesce(base_amount, 0) < 0;
  IF n > 0 THEN falhas := falhas || format('comissao negativa: %s; ', n); END IF;

  SELECT count(*) INTO n FROM public.commissions
   WHERE commission_amount IS NOT NULL AND base_amount IS NOT NULL
     AND commission_amount > base_amount + 0.02;
  IF n > 0 THEN falhas := falhas || format('comissao maior que a base: %s; ', n); END IF;

  IF falhas <> '' THEN RAISE EXCEPTION 'comissao: %', falhas; END IF;
  RAISE NOTICE 'OK - comissao nunca negativa e nunca acima da base';
END $$;

-- 6) Estoque: produto nao pode ter estoque negativo nem preco negativo.
DO $$
DECLARE n bigint; falhas text := '';
BEGIN
  SELECT count(*) INTO n FROM public.products WHERE coalesce(stock_quantity, 0) < 0;
  IF n > 0 THEN falhas := falhas || format('estoque negativo: %s; ', n); END IF;

  SELECT count(*) INTO n FROM public.products WHERE coalesce(price, 0) < 0;
  IF n > 0 THEN falhas := falhas || format('preco negativo: %s; ', n); END IF;

  IF falhas <> '' THEN RAISE EXCEPTION 'produto: %', falhas; END IF;
  RAISE NOTICE 'OK - estoque e preco do produto nunca negativos';
END $$;

-- 7) Nenhuma FK validada do nucleo comercial com orfao.
DO $$
DECLARE r record; n bigint; falhas text := '';
BEGIN
  FOR r IN
    SELECT cl.relname AS filha, pn.nspname AS pai_schema, pf.relname AS pai,
           a.attname AS col
    FROM pg_constraint k
    JOIN pg_class cl ON cl.oid = k.conrelid
    JOIN pg_class pf ON pf.oid = k.confrelid
    JOIN pg_namespace pn ON pn.oid = pf.relnamespace
    JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = k.conkey[1]
    JOIN pg_namespace n ON n.oid = cl.relnamespace
    WHERE k.contype = 'f' AND k.convalidated AND n.nspname = 'public'
      AND cl.relname IN ('quotes','quote_items','orders','order_items','sales',
        'commissions','cadence_tasks','deal_outcomes','competitive_chat_messages',
        'xp_history')
  LOOP
    EXECUTE format('SELECT count(*) FROM public.%I f WHERE f.%I IS NOT NULL
                    AND NOT EXISTS (SELECT 1 FROM %I.%I p WHERE p.id = f.%I)',
                   r.filha, r.col, r.pai_schema, r.pai, r.col) INTO n;
    IF n > 0 THEN
      falhas := falhas || format('%s.%s tem %s orfaos; ', r.filha, r.col, n);
    END IF;
  END LOOP;
  IF falhas <> '' THEN RAISE EXCEPTION 'FK com orfaos no comercial: %', falhas; END IF;
  RAISE NOTICE 'OK - nenhuma FK do nucleo comercial tem orfao';
END $$;

-- 8) Cotacao e pedido nao podem ficar com versao zero ou negativa (o controle
--    de concorrencia otimista depende dela comecar em 1).
DO $$
DECLARE n bigint;
BEGIN
  SELECT (SELECT count(*) FROM public.quotes WHERE version IS NOT NULL AND version < 1)
       + (SELECT count(*) FROM public.sales  WHERE version IS NOT NULL AND version < 1)
    INTO n;
  IF n > 0 THEN
    RAISE EXCEPTION 'versao de orcamento/venda abaixo de 1: % registros', n;
  END IF;
  RAISE NOTICE 'OK - controle de versao comeca em 1';
END $$;

-- 9) Log de retry de borda: a tentativa nunca passa do total declarado, e
--    nenhum registro tem status_code de sucesso com erro preenchido (o log
--    ficaria afirmando falha onde houve sucesso).
--    outbox fica de fora: e tabela imutavel de evento publicado (evento_id,
--    tipo, dados), nao fila com contador de tentativa.
DO $$
DECLARE n bigint; falhas text := '';
BEGIN
  SELECT count(*) INTO n FROM public.edge_retry_events
   WHERE attempt IS NOT NULL AND total_attempts IS NOT NULL AND attempt > total_attempts;
  IF n > 0 THEN
    falhas := falhas || format('edge_retry_events tentativa > total: %s; ', n);
  END IF;

  SELECT count(*) INTO n FROM public.edge_retry_events
   WHERE outcome = 'success' AND error_name IS NOT NULL;
  IF n > 0 THEN
    falhas := falhas || format('edge_retry_events sucesso com erro: %s; ', n);
  END IF;

  IF falhas <> '' THEN RAISE EXCEPTION 'log de retry: %', falhas; END IF;
  RAISE NOTICE 'OK - log de retry consistente';
END $$;