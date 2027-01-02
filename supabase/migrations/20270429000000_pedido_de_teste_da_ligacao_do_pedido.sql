-- SEM DDL: INTENCIONAL
-- Um pedido de teste, TESTE-E270-3, para provar em producao que `pedido.formalizado` chega aos
-- destinos ligados. Autorizado pelo dono em 02/01/2027.
--
-- Nasce marcado como teste, com o cliente, o vendedor e o produto ficticios ja usados no
-- TESTE-E270-1. E confirmado ainda retido (nada vai para credito, venda nem compra) e so entao a
-- saida dele abre por 2 horas (`private.pedido_teste_abrir_saida`, 20270363000000): sai apenas o
-- aviso de pedido formalizado, pelo barramento. Se qualquer conferencia falhar, nada e gravado.
--
-- Rodar de novo nao cria outro.
--
-- Desfazer: `supabase/volta/20270429000000_pedido_de_teste_da_ligacao_do_pedido.volta.sql`.

BEGIN;
SET LOCAL lock_timeout = '10s';

DO $$
DECLARE
  v_numero   constant text := 'TESTE-E270-3';
  v_vendedor constant uuid := 'e2700000-0000-4000-8000-000000000001';
  v_cliente  constant uuid := 'e2700000-0000-4000-8000-000000000002';
  v_orc      constant uuid := 'e2700000-0000-4000-8000-000000000013';
  v_prova    constant uuid := 'e2700000-0000-4000-8000-000000000023';
  v_pedido   uuid;
  v_destinos text;
BEGIN
  IF EXISTS (SELECT 1 FROM public.quotes WHERE id = v_orc) THEN
    RAISE NOTICE 'o pedido de teste % ja foi criado; nada a fazer', v_numero;
    RETURN;
  END IF;

  -- Quem vai receber: exatamente estes tres. Outro destino ligado para este aviso para tudo.
  SELECT string_agg(d.nome, ',' ORDER BY d.nome) INTO v_destinos
    FROM public.evento_destinos d
   WHERE d.ativo AND ('pedido.formalizado' = ANY (d.tipos) OR '*' = ANY (d.tipos));
  IF v_destinos IS DISTINCT FROM 'estoki,logistica,supply' THEN
    RAISE EXCEPTION 'destinos ligados para pedido.formalizado: %; esperava estoki,logistica,supply', COALESCE(v_destinos, 'nenhum');
  END IF;

  INSERT INTO public.clients (id, name, eh_teste)
  SELECT v_cliente, 'TESTE E270', true WHERE NOT EXISTS (SELECT 1 FROM public.clients WHERE id = v_cliente);
  INSERT INTO public.salespeople (id, name, email, is_active, eh_teste)
  SELECT v_vendedor, 'TESTE E270 vendedor', 'teste.e270@teste.invalid', true, true
   WHERE NOT EXISTS (SELECT 1 FROM public.salespeople WHERE id = v_vendedor);
  INSERT INTO private.vendedor_dp (salesperson_id, dp_colaborador_id, evento_id, ocorrido_em)
  SELECT v_vendedor, 'TESTE-E270-VENDEDOR', gen_random_uuid(), now()
   WHERE NOT EXISTS (SELECT 1 FROM private.vendedor_dp WHERE salesperson_id = v_vendedor);
  IF NOT EXISTS (SELECT 1 FROM public.clients WHERE id = v_cliente AND eh_teste)
     OR NOT EXISTS (SELECT 1 FROM public.salespeople WHERE id = v_vendedor AND eh_teste) THEN
    RAISE EXCEPTION 'o cliente e o vendedor do pedido de teste precisam estar marcados como teste';
  END IF;

  INSERT INTO public.quotes (id, client_name, title, status, client_id, created_by, total_value, eh_teste,
                             singu_empresa_id, singu_contato_id, items, dados_pedido)
  VALUES (v_orc, 'TESTE E270', v_numero, 'draft', v_cliente, v_vendedor, 4000, true,
          'TESTE-E270-EMPRESA', 'TESTE-E270-CONTATO',
          '[{"gifts_item_id":"e2700000-0000-4000-8000-000000000311","gifts_produto_id":"TESTE-E270-PRODUTO-1","gifts_variante_id":"TESTE-E270-VARIANTE-1","product_name":"TESTE Caneca lisa","quantity":100,"unit_price":40,"subtotal":4000,"ncm":"69120000","fornecimento":"liso","gravacao_externa":false}]'::jsonb,
          '{"tipo":"padrao","entregas":[{"logradouro":"Rua de Teste","numero":"1","bairro":"Teste","cidade":"Sao Paulo","uf":"SP","cep":"01000000"}],"cliente":{"razao_social":"TESTE E270 NAO FATURAR","cnpj":"11222333000181"},"pagamento":{"condicao":"TESTE nao cobrar"}}'::jsonb);
  INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price)
  VALUES (v_orc, 'TESTE Caneca lisa', 100, 40, 4000);
  INSERT INTO public.quote_client_approval_evidence (id, quote_id, source, sender_email)
  VALUES (v_prova, v_orc, 'fuxico', 'teste@cliente.example');
  UPDATE public.quotes SET status = 'approved', approval_evidence_id = v_prova WHERE id = v_orc;

  SELECT id INTO v_pedido FROM public.orders WHERE quote_id = v_orc;
  IF v_pedido IS NULL THEN
    RAISE EXCEPTION 'o orcamento de teste nao virou pedido';
  END IF;
  UPDATE public.orders SET order_number = v_numero, prazo_prometido = current_date + 30, sem_evento = true WHERE id = v_pedido;
  UPDATE public.orders SET status = 'confirmed' WHERE id = v_pedido;

  IF NOT private.pedido_de_teste_retido(v_pedido)
     OR EXISTS (SELECT 1 FROM public.outbox WHERE ids->>'champions_pedido_id' = v_pedido::text) THEN
    RAISE EXCEPTION 'o pedido de teste devia estar retido antes de abrir a saida';
  END IF;

  PERFORM private.pedido_teste_abrir_saida(v_numero, 2, 'dono, 02/01/2027', 'prova da ligacao com Supply e Logistica');

  -- O que so rodaria no fim da transacao roda ja, para a conferencia de baixo enxergar.
  SET CONSTRAINTS ALL IMMEDIATE;

  SELECT string_agg(e.destino, ',' ORDER BY e.destino) INTO v_destinos
    FROM public.outbox o JOIN public.outbox_entregas e ON e.evento_id = o.evento_id
   WHERE o.tipo = 'pedido.formalizado' AND o.ids->>'champions_pedido_id' = v_pedido::text;
  IF v_destinos IS DISTINCT FROM 'estoki,logistica,supply' THEN
    RAISE EXCEPTION 'o aviso do pedido de teste nao ficou na fila dos tres destinos (ficou: %)', COALESCE(v_destinos, 'nenhum');
  END IF;
  IF EXISTS (SELECT 1 FROM public.credit_outbox WHERE order_id = v_pedido)
     OR EXISTS (SELECT 1 FROM public.sales_outbox WHERE order_id = v_pedido)
     OR EXISTS (SELECT 1 FROM public.supply_outbox WHERE order_id = v_pedido)
     OR EXISTS (SELECT 1 FROM public.commissions WHERE pedido_id = v_pedido)
     OR EXISTS (SELECT 1 FROM public.quotes WHERE id = v_orc AND sale_id IS NOT NULL) THEN
    RAISE EXCEPTION 'o pedido de teste entrou em credito, venda, compra antiga ou comissao; nada foi gravado';
  END IF;
  IF EXISTS (SELECT 1 FROM public.notifications WHERE metadata->>'order_id' = v_pedido::text) THEN
    RAISE EXCEPTION 'o pedido de teste geraria aviso para alguem; nada foi gravado';
  END IF;
END $$;

COMMIT;
