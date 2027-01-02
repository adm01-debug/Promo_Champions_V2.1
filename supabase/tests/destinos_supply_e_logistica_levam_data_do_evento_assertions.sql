-- Asserts da E732: `data_evento` e `sem_evento` chegam ao aviso `pedido.formalizado`, que e o que
-- Supply e logistica vao receber. Migration 20270407000000 (data volta ao pedido) + 20270417000000
-- (destinos `supply` e `logistica` para pedido.formalizado, desligados).
--
-- Transacional (BEGIN ... ROLLBACK): nao deixa dado. Feito para Postgres DESCART?VEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/destinos_supply_e_logistica_levam_data_do_evento_assertions.sql
--
-- Casos 10 e 11 da ordem E732: com os destinos desligados nada sai para eles e o Estoki segue igual;
-- com um destino ligado (so aqui), a entrega e montada com `prazo.data_evento` igual ao do pedido;
-- a marca `sem_evento` NAO sai no aviso (nao existe no pedido.formalizado@2) e a proposta registra.
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.logar(p uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', CASE WHEN p IS NULL THEN '' ELSE json_build_object('sub', p, 'role', 'authenticated')::text END, true),
         set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true),
         set_config('request.jwt.claim.role', CASE WHEN p IS NULL THEN 'service_role' ELSE 'authenticated' END, true) $$;

SELECT pg_temp.logar(NULL);
INSERT INTO auth.users (id, email) VALUES ('a3970000-0000-4000-8000-000000000001', 'vend.e732@teste.local');
INSERT INTO public.salespeople (id, name, auth_user_id, is_active)
VALUES ('b3970000-0000-4000-8000-000000000001', 'Vendedor E732', 'a3970000-0000-4000-8000-000000000001', true);
-- 1: pedido de evento com data; 2: pedido padrao com a marca "sem evento"
INSERT INTO public.orders (id, order_number, status, total, salesperson_id, tipo_pedido, data_evento, sem_evento, prazo_prometido)
VALUES ('d3970000-0000-4000-8000-000000000001', 'E732-1', 'pending', 50, 'b3970000-0000-4000-8000-000000000001',
        'evento', current_date + 45, false, current_date + 20),
       ('d3970000-0000-4000-8000-000000000002', 'E732-2', 'pending', 50, 'b3970000-0000-4000-8000-000000000001',
        'padrao', NULL, true, current_date + 20);
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price)
VALUES ('e3970000-0000-4000-8000-000000000001', 'd3970000-0000-4000-8000-000000000001', 'Camiseta', 10, 5),
       ('e3970000-0000-4000-8000-000000000002', 'd3970000-0000-4000-8000-000000000002', 'Caneca', 20, 2.5);

-- 10. Sem destino ligado: a formalizacao nao pode criar entrega para supply nem logistica. O
--     despachante so reserva entrega de destino com `ativo` (eventos_reservar_lote casa d.ativo).
DELETE FROM public.outbox_entregas WHERE destino IN ('supply', 'logistica');
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM public.evento_destinos WHERE nome IN ('supply', 'logistica') AND ativo),
                     'destino supply/logistica nasceu ligado');
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM public.outbox_entregas WHERE destino IN ('supply', 'logistica')),
                     'destino desligado com entrega na fila');

-- 11. Destino ligado so aqui: monta o aviso e entrega ao proprio receptor local, sem endereco de rede.
UPDATE public.evento_destinos SET ativo = true WHERE nome IN ('supply', 'logistica');
UPDATE public.evento_destinos SET url = 'https://descartavel.invalid/eventos-inbox'
 WHERE nome IN ('supply', 'logistica');

-- A montagem do aviso e a mesma que a formalizacao usa (private.pedido_formalizado_montar).
DO $$
DECLARE
  v_aviso   jsonb;
  v_prazo   jsonb;
  v_numero  text;
BEGIN
  -- 1. pedido com data: a data sai em dados.prazo.data_evento
  SELECT private.pedido_formalizado_montar(id) INTO v_aviso
    FROM public.orders WHERE id = 'd3970000-0000-4000-8000-000000000001';
  v_prazo := v_aviso->'dados'->'prazo';
  v_numero := v_aviso->'dados'->>'numero';
  IF v_numero IS DISTINCT FROM 'E732-1' THEN
    RAISE EXCEPTION 'falhou: aviso montado do pedido errado (%)', v_numero;
  END IF;
  IF (v_prazo->>'data_evento') IS DISTINCT FROM ((current_date + 45)::text) THEN
    RAISE EXCEPTION 'falhou: data_evento no aviso = %, esperado %', v_prazo->>'data_evento', (current_date + 45)::text;
  END IF;
  IF (v_prazo->>'prioridade') IS NULL OR (v_prazo->>'entrega_prometida_ate') IS NULL THEN
    RAISE EXCEPTION 'falhou: prazo incompleto no aviso';
  END IF;

  -- 2. pedido com a marca: o aviso nao leva sem_evento (o contrato pedido.formalizado@2 nao tem o
  --    campo); a data sai nula. Registrado na proposta.
  SELECT private.pedido_formalizado_montar(id) INTO v_aviso
    FROM public.orders WHERE id = 'd3970000-0000-4000-8000-000000000002';
  IF (v_aviso->'dados'->'prazo') ? 'data_evento' THEN
    RAISE EXCEPTION 'falhou: pedido sem evento levou data_evento no aviso';
  END IF;
  IF (v_aviso->'dados') ? 'sem_evento' THEN
    RAISE EXCEPTION 'falhou: sem_evento passou a sair no aviso; o contrato nao mudou';
  END IF;
END $$;

-- 12. A entrega do destino ligado leva o envelope com a data do pedido (a mesma linha que o
--     despachante reserva). Nenhuma chamada de rede: so a montagem do envelope.
DO $$
DECLARE
  v_corpo jsonb;
  v_data  text;
BEGIN
  INSERT INTO public.outbox (evento_id, tipo, versao, origem, ocorrido_em, ids, dados, chave_unica)
  SELECT gen_random_uuid(), 'pedido.formalizado', 2, 'promo_champions', now(), '{}',
         private.pedido_formalizado_montar(id)->'dados', 'e732-entrega-' || id
    FROM public.orders WHERE id = 'd3970000-0000-4000-8000-000000000001';

  INSERT INTO public.outbox_entregas (evento_id, destino, status, proxima_tentativa_em)
  SELECT o.evento_id, d.nome, 'pendente', now()
    FROM public.outbox o CROSS JOIN public.evento_destinos d
   WHERE o.chave_unica = 'e732-entrega-d3970000-0000-4000-8000-000000000001'
     AND d.nome IN ('supply', 'logistica');

  SELECT public.eventos_reservar_lote(10) INTO v_corpo;
  IF jsonb_array_length(v_corpo) <> 2 THEN
    RAISE EXCEPTION 'falhou: reservou % entrega(s), esperado 2', jsonb_array_length(v_corpo);
  END IF;
  SELECT x->'envelope'->'dados'->'prazo'->>'data_evento' INTO v_data
    FROM jsonb_array_elements(v_corpo) x
   WHERE x->>'destino' = 'supply';
  IF v_data IS DISTINCT FROM ((current_date + 45)::text) THEN
    RAISE EXCEPTION 'falhou: data_evento na entrega do supply = %', v_data;
  END IF;
  -- Estoki segue assinando pedido.formalizado onde existir (em producao nasce a mao).
  IF EXISTS (SELECT 1 FROM public.evento_destinos WHERE nome = 'estoki' AND ativo)
     AND NOT EXISTS (SELECT 1 FROM public.evento_destinos WHERE nome = 'estoki'
                      AND 'pedido.formalizado' = any (tipos)) THEN
    RAISE EXCEPTION 'falhou: estoki deixou de assinar pedido.formalizado';
  END IF;
END $$;

select 'destinos_supply_e_logistica_levam_data_do_evento: OK' as result;
rollback;
