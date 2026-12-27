-- pre-migration: SELECT (to_regclass('public.pedido_fato') IS NOT NULL)::int
-- Asserções da migration 20270345000000 (os avisos dos outros setores mudam a etapa do pedido).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/etapas_do_pedido_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.logar(p uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', CASE WHEN p IS NULL THEN '' ELSE json_build_object('sub', p, 'role', 'authenticated')::text END, true),
         set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true),
         set_config('request.jwt.claim.role', CASE WHEN p IS NULL THEN 'service_role' ELSE 'authenticated' END, true) $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a0000000-0000-4000-8000-0000000000f' || n)::uuid $$;
CREATE FUNCTION pg_temp.p(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d2000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.i(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e2000000-0000-4000-8000-00000000000' || n)::uuid $$;
-- o aviso entra pela mesma porta da edge; devolve o erro registrado, ou nulo
CREATE FUNCTION pg_temp.chega(p_tipo text, p_origem text, p_ids jsonb, p_dados jsonb) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v uuid := gen_random_uuid();
BEGIN
  PERFORM public.eventos_receber(v, p_tipo, p_origem, now(), p_ids, p_dados);
  RETURN (SELECT x.erro FROM public.evento_inbox_erros x WHERE x.evento_id = v LIMIT 1);
END $$;
CREATE FUNCTION pg_temp.ids(p int, i int) RETURNS jsonb LANGUAGE sql AS $$
  SELECT jsonb_strip_nulls(jsonb_build_object('champions_pedido_id', pg_temp.p(p), 'champions_item_id', pg_temp.i(i))) $$;
CREATE FUNCTION pg_temp.sit(n int) RETURNS text LANGUAGE sql AS $$
  SELECT status || '/' || COALESCE(etapa, '-') FROM public.orders WHERE id = pg_temp.p(n) $$;

INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'e605-' || n || '@teste.local' FROM generate_series(1, 3) n;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(3), 'admin');
INSERT INTO public.salespeople (id, name, auth_user_id, is_active) VALUES
  ('b0000000-0000-4000-8000-0000000000f1', 'Vendedor E605', pg_temp.u(1), true),
  ('b0000000-0000-4000-8000-0000000000f2', 'Outro E605', pg_temp.u(2), true);
INSERT INTO public.orders (id, order_number, status, total, salesperson_id) VALUES
  (pg_temp.p(1), 'E605-1', 'confirmed', 10, 'b0000000-0000-4000-8000-0000000000f1'),
  (pg_temp.p(2), 'E605-2', 'confirmed', 10, 'b0000000-0000-4000-8000-0000000000f1'),
  (pg_temp.p(3), 'E605-3', 'cancelled', 10, 'b0000000-0000-4000-8000-0000000000f1');
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price, eh_frete) VALUES
  (pg_temp.i(1), pg_temp.p(1), 'Caneca', 100, 1, false), (pg_temp.i(2), pg_temp.p(1), 'Caderno', 50, 1, false),
  (pg_temp.i(3), pg_temp.p(1), 'Frete', 1, 1, true), (pg_temp.i(4), pg_temp.p(2), 'Copo', 10, 1, false),
  (pg_temp.i(5), pg_temp.p(3), 'Copo', 10, 1, false);

-- um aviso de cada tipo, na ordem da producao; a etapa e a do item mais atrasado
SELECT pg_temp.exige(pg_temp.chega('os.fechada', 'design', pg_temp.ids(1, 1), '{"arte_url":"x","mockup_url":"x","cores":[]}') IS NULL, 'arte');
SELECT pg_temp.exige(pg_temp.sit(1) = 'preparing/-', 'so um item andou: ' || pg_temp.sit(1));
SELECT pg_temp.exige(pg_temp.chega('compra.emitida', 'supply', '{"supply_pedido_compra_id":"oc"}', jsonb_build_object('numero', 'OC-1', 'previsao_chegada', '2027-01-10T12:00:00Z',
  'itens', jsonb_build_array(pg_temp.ids(1, 1) || '{"quantidade":103}', pg_temp.ids(1, 2) || '{"quantidade":50}', pg_temp.ids(2, 4) || '{"quantidade":10}'))) IS NULL, 'compra de dois pedidos');
SELECT pg_temp.exige(pg_temp.sit(1) = 'preparing/compra_emitida' AND pg_temp.sit(2) = 'preparing/compra_emitida', 'a compra anda os dois pedidos');
SELECT pg_temp.chega('triagem.ok', 'estoki', pg_temp.ids(1, 1), '{"quantidade_aprovada":60}'), pg_temp.chega('triagem.ok', 'estoki', pg_temp.ids(1, 2), '{"quantidade_aprovada":47}');
SELECT pg_temp.exige(pg_temp.sit(1) = 'preparing/compra_emitida', 'triagem parcial nao anda');
SELECT pg_temp.chega('triagem.ok', 'estoki', pg_temp.ids(1, 1), '{"quantidade_aprovada":40}');
SELECT pg_temp.exige(pg_temp.sit(1) = 'preparing/material_aprovado', 'triagem completa, com perda aceita');
SELECT pg_temp.chega('gravacao.concluida', 'fast', pg_temp.ids(1, n), jsonb_build_object('quantidade', q)) FROM (VALUES (1, 100), (2, 47)) x(n, q);
SELECT pg_temp.exige(pg_temp.sit(1) = 'preparing/gravado', 'gravacao');
SELECT pg_temp.chega('manuseio.concluido', 'fast', pg_temp.ids(1, n), jsonb_build_object('quantidade', q)) FROM (VALUES (1, 100), (2, 47)) x(n, q);
SELECT pg_temp.exige(pg_temp.sit(1) = 'preparing/manuseado', 'manuseio');
SELECT pg_temp.chega('pedido.completo', 'estoki', pg_temp.ids(1, NULL), '{"entrega_total":true,"itens":[]}');
SELECT pg_temp.exige(pg_temp.sit(1) = 'preparing/pronto_para_faturar', 'completo');
SELECT pg_temp.chega('nf.autorizada', 'finance', pg_temp.ids(1, NULL), '{"numero":"123"}');
SELECT pg_temp.exige(pg_temp.sit(1) = 'preparing/faturado', 'nota');
SELECT pg_temp.chega('pedido.despachado', 'loggi_flow', pg_temp.ids(1, NULL), jsonb_build_object('entrega_total', false, 'itens', jsonb_build_array(pg_temp.ids(1, 1) || '{"quantidade":100}')));
SELECT pg_temp.exige(pg_temp.sit(1) = 'preparing/faturado', 'despacho parcial nao fecha');
SELECT pg_temp.chega('pedido.despachado', 'loggi_flow', pg_temp.ids(1, NULL), jsonb_build_object('entrega_total', false, 'itens', jsonb_build_array(pg_temp.ids(1, 2) || '{"quantidade":50}')));
SELECT pg_temp.exige(pg_temp.sit(1) = 'shipped/despachado', 'duas remessas fecham o despacho');
SELECT pg_temp.chega('pedido.entregue', 'loggi_flow', pg_temp.ids(1, NULL), '{"entrega_total":true}');
SELECT pg_temp.exige(pg_temp.sit(1) = 'delivered/entregue', 'entregue');
SELECT pg_temp.chega('triagem.ok', 'estoki', pg_temp.ids(1, 1), '{"quantidade_aprovada":3}');
SELECT pg_temp.exige(pg_temp.sit(1) = 'delivered/entregue', 'aviso atrasado nao volta a etapa');

-- os que nao mudam a etapa ficam na linha do tempo
SELECT pg_temp.exige(bool_and(pg_temp.chega(t, org, pg_temp.ids(2, NULL), d::jsonb) IS NULL), 'avisos sem etapa') FROM (VALUES
  ('primeira_peca.registrada', 'fast', '{}'), ('primeira_peca.decidida', 'supply', '{"decisao":"reprovada","aprovador":"cliente","motivo":"cor"}'),
  ('titulo.pago', 'finance', '{"natureza":"sinal","quitado":false}'), ('pagamento.efetuado', 'finance', '{}'),
  ('despacho.data_confirmada', 'loggi_flow', '{"despacho_limite":"2027-01-20","ajustada":true}'), ('frete_final.apurado', 'loggi_flow', '{}'),
  ('devolucao.recebida', 'estoki', '{"completa":true}'), ('layout.entregue', 'design', '{"situacao":"revisado"}'),
  ('corrida.status', 'lalamove', '{"status":"PICKED_UP"}'), ('credito.decidido', 'finance', '{"decisao":"aprovado"}')) x(t, org, d);
SELECT pg_temp.exige(pg_temp.sit(2) = 'preparing/compra_emitida' AND (SELECT count(*) = 11 FROM public.pedido_fato WHERE order_id = pg_temp.p(2)), 'dez avisos guardados, etapa igual');
SELECT pg_temp.exige((SELECT count(*) >= 5 FROM public.notifications WHERE user_id = pg_temp.u(1) AND type = 'pedido_etapa'), 'vendedor avisado do que pede acao');

-- o que nao vale vira erro visivel e nao muda nada
SELECT pg_temp.exige(pg_temp.chega('triagem.ok', 'finance', pg_temp.ids(2, 4), '{}') LIKE 'origem_nao_e_dono%', 'origem');
SELECT pg_temp.exige(pg_temp.chega('triagem.ok', 'estoki', pg_temp.ids(9, 4), '{}') LIKE 'pedido_inexistente%', 'pedido inexistente');
SELECT pg_temp.exige(pg_temp.chega('triagem.ok', 'estoki', pg_temp.ids(2, 5), '{}') LIKE 'item_fora_do_pedido%', 'item de outro pedido');
SELECT pg_temp.exige(pg_temp.chega('nf.autorizada', 'finance', pg_temp.ids(3, NULL), '{"numero":"9"}') IS NULL AND pg_temp.sit(3) LIKE 'cancelled/%', 'cancelado nao volta');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.notifications WHERE user_id = pg_temp.u(3) AND title LIKE 'Pedido cancelado continua%'), 'gestao avisada');
SELECT pg_temp.exige(pg_temp.chega('tipo.novo', 'supply', '{}', '{}') IS NULL, 'tipo sem tratador nao e erro');
SELECT pg_temp.exige((SELECT quantidade = 1 FROM public.evento_inbox_sem_tratador WHERE tipo = 'tipo.novo'), 'fica na lista');

-- a mesma remessa reenviada com outro evento_id conta uma vez; corrigida, vale a ultima
INSERT INTO public.orders (id, order_number, status, total, salesperson_id) SELECT pg_temp.p(n), 'E605-' || n, CASE n WHEN 5 THEN 'pending' ELSE 'confirmed' END, 10, 'b0000000-0000-4000-8000-0000000000f1' FROM generate_series(4, 6) n;
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price) SELECT pg_temp.i(n + 2), pg_temp.p(n), 'Copo', 100, 1 FROM generate_series(4, 6) n;
CREATE FUNCTION pg_temp.remessa(r text, q numeric) RETURNS text LANGUAGE sql AS $$
  SELECT pg_temp.chega('pedido.despachado', 'loggi_flow', pg_temp.ids(4, NULL), jsonb_build_object('remessa_id', r, 'entrega_total', false, 'itens', jsonb_build_array(pg_temp.ids(4, 6) || jsonb_build_object('quantidade', q)))) $$;
SELECT pg_temp.remessa('R1', 50);
SELECT pg_temp.remessa('R1', 50);
SELECT pg_temp.exige(pg_temp.sit(4) = 'preparing/-' AND (SELECT count(*) = 1 FROM public.pedido_fato WHERE order_id = pg_temp.p(4)), 'remessa repetida nao conta duas vezes');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.notifications WHERE type = 'pedido_etapa' AND metadata->>'order_id' = pg_temp.p(4)::text), 'nem avisa duas vezes');
SELECT pg_temp.remessa('R1', 40);
SELECT pg_temp.remessa('R2', 50);
SELECT pg_temp.exige(pg_temp.sit(4) = 'preparing/-', 'correcao para menos: 40 + 50 nao fecha 100');
SELECT pg_temp.remessa('R2', 60);
SELECT pg_temp.exige(pg_temp.sit(4) = 'shipped/despachado', 'correcao para mais: 40 + 60 fecha');

-- compra que junta pedidos: o inexistente nao segura os outros, item de estoque nao tem pedido
SELECT pg_temp.exige(pg_temp.chega('compra.emitida', 'supply', '{"supply_pedido_compra_id":"oc-mista"}', jsonb_build_object('numero', 'OC-9', 'itens', jsonb_build_array(
  pg_temp.ids(6, 8) || '{"quantidade":100}', pg_temp.ids(9, 1) || '{"quantidade":1}', '{"quantidade":30}'::jsonb))) IS NULL, 'compra mista entra');
SELECT pg_temp.exige(pg_temp.sit(6) = 'preparing/compra_emitida', 'o pedido bom anda');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.notifications WHERE user_id = pg_temp.u(3) AND title = 'Aviso de outro setor nao entrou no pedido' AND message LIKE '%compra.emitida%pedido_inexistente%'), 'gestao sabe do que ficou fora');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.notifications WHERE user_id = pg_temp.u(3) AND message LIKE 'Aviso triagem.ok: pedido_inexistente%'), 'e do aviso de um pedido so');
SELECT pg_temp.exige(pg_temp.chega('triagem.ok', 'estoki', pg_temp.ids(6, 8), '{"quantidade_aprovada":-5}') IS NOT NULL, 'quantidade negativa e recusada');

-- pendente: guarda o aviso, sem status nem etapa; cancelado tambem
SELECT pg_temp.chega('pedido.entregue', 'loggi_flow', pg_temp.ids(5, NULL), '{"remessa_id":"R9","entrega_total":true}');
SELECT pg_temp.exige(pg_temp.sit(5) = 'pending/-' AND (SELECT count(*) = 1 FROM public.pedido_fato WHERE order_id = pg_temp.p(5)), 'pendente nao anda');
SELECT pg_temp.exige(pg_temp.sit(3) = 'cancelled/-', 'cancelado nao muda de etapa');

-- le quem le o pedido; ninguem logado grava
SELECT pg_temp.logar(pg_temp.u(1));
SET LOCAL ROLE authenticated;
SELECT pg_temp.exige((SELECT count(*) > 0 FROM public.pedido_fato WHERE order_id = pg_temp.p(1)), 'vendedor do pedido le');
DO $$ BEGIN
  INSERT INTO public.pedido_fato (evento_id, order_id, tipo, titulo, ocorrido_em) VALUES (gen_random_uuid(), pg_temp.p(1), 'x', 'x', now());
  RAISE EXCEPTION 'usuario logado gravou etapa';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
SELECT pg_temp.logar(pg_temp.u(2));
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.pedido_fato), 'outro vendedor nao le');
RESET ROLE;
UPDATE public.user_roles SET role = 'coordenador_comercial' WHERE user_id = pg_temp.u(3);
SELECT pg_temp.logar(pg_temp.u(3));
SET LOCAL ROLE authenticated;
SELECT pg_temp.exige((SELECT count(*) > 0 FROM public.pedido_fato WHERE order_id = pg_temp.p(1)), 'coordenador le');
RESET ROLE;
SELECT 'etapas_do_pedido: OK' AS result;
ROLLBACK;
