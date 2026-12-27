-- SO EM BANCO DESCARTAVEL (cria pedido de teste). Nao entra no run-sql-tests.sh.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270333000000_alteracao_de_pedido_formalizado.sql
--   psql <url> -f supabase/migrations/20270336000000_prazo_das_aprovacoes_de_alteracao.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/alteracao_de_pedido.sql
BEGIN;
CREATE FUNCTION pg_temp.logar(p uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true),
         set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true),
         set_config('request.jwt.claim.role', CASE WHEN p IS NULL THEN 'service_role' ELSE 'authenticated' END, true);
$$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a0000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.deve_falhar(p_sql text, p_trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE p_sql;
  EXCEPTION WHEN OTHERS THEN
    IF position(p_trecho IN SQLERRM) = 0 THEN
      RAISE EXCEPTION 'erro inesperado em [%]: %', p_sql, SQLERRM;
    END IF;
    RETURN;
  END;
  RAISE EXCEPTION 'deveria ter falhado: %', p_sql;
END $$;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.aberta() RETURNS uuid LANGUAGE sql AS $$
  SELECT id FROM public.alteracao_pedido WHERE status IN ('em_aprovacao', 'aguardando_cliente') $$;

-- 1 vendedor · 2 comercial · 3 compras · 4 financeiro · 5 arte-final · 6 admin · 7 outro vendedor
INSERT INTO auth.users (id, email, email_confirmed_at) SELECT pg_temp.u(n), 'u' || n || '@teste.local', now() FROM generate_series(1, 7) n;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(2), 'coordenador_comercial'), (pg_temp.u(6), 'admin');
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Vendedor 1', pg_temp.u(1)),
  ('b0000000-0000-4000-8000-000000000007', 'Vendedor 7', pg_temp.u(7));
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'Cliente X', 'Orc', 950, 'sent', 'b0000000-0000-4000-8000-000000000001');
INSERT INTO public.quote_client_approval_evidence (id, quote_id, source, sender_email, created_at) VALUES
  ('90000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', 'fuxico', 'c@empresa.com.br', now() - interval '9 days');
INSERT INTO public.orders (id, order_number, status, salesperson_id, quote_id, subtotal, total, prazo_prometido) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'PED-T1', 'pending', 'b0000000-0000-4000-8000-000000000001',
   'd0000000-0000-4000-8000-000000000001', 1000, 950, '2027-01-20');
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price, created_at) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'Caneta', 100, 5, now() - interval '1 day'),
  ('f0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'Copo', 50, 10, now() - interval '1 day');

-- antes de formalizar, admin ajusta direto; depois, nem admin
SELECT pg_temp.logar(pg_temp.u(6));
UPDATE public.orders SET total = 951 WHERE order_number = 'PED-T1';
UPDATE public.orders SET total = 950, status = 'confirmed' WHERE order_number = 'PED-T1';
SELECT pg_temp.deve_falhar($$UPDATE public.orders SET total = 1 WHERE order_number = 'PED-T1'$$, 'PEDIDO_FORMALIZADO');
SELECT pg_temp.deve_falhar($$UPDATE public.orders SET prazo_prometido = '2027-02-20' WHERE order_number = 'PED-T1'$$, 'PEDIDO_FORMALIZADO');
SELECT pg_temp.deve_falhar($$UPDATE public.orders SET status = 'pending' WHERE order_number = 'PED-T1'$$, 'PEDIDO_FORMALIZADO');
SELECT pg_temp.deve_falhar($$UPDATE public.order_items SET quantity = 1 WHERE product_name = 'Copo'$$, 'PEDIDO_FORMALIZADO');
SELECT pg_temp.deve_falhar($$DELETE FROM public.order_items WHERE product_name = 'Copo'$$, 'PEDIDO_FORMALIZADO');
SELECT pg_temp.deve_falhar($$INSERT INTO public.order_items (order_id, product_name, quantity, unit_price)
  VALUES ('e0000000-0000-4000-8000-000000000001', 'Boné', 1, 1)$$, 'PEDIDO_FORMALIZADO');
-- andar na esteira e observacao seguem livres; pedido novo formalizado recebe os itens
UPDATE public.orders SET notes = 'nota antiga', status = 'preparing' WHERE order_number = 'PED-T1';
INSERT INTO public.orders (id, order_number, status) VALUES ('e0000000-0000-4000-8000-000000000002', 'PED-T2', 'confirmed');
INSERT INTO public.order_items (order_id, product_name, quantity, unit_price) VALUES
  ('e0000000-0000-4000-8000-000000000002', 'A', 1, 1), ('e0000000-0000-4000-8000-000000000002', 'B', 1, 1);
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_solicitar('e0000000-0000-4000-8000-000000000002', '[]', 'motivo x', NULL, 'texto')$$, 'PEDIDO_SEM_ORCAMENTO');
-- integracao nao e barrada
SELECT pg_temp.logar(NULL);
UPDATE public.orders SET shipping = 0, total = 950 WHERE order_number = 'PED-T1';

-- cadastro de aprovadores: so admin
SELECT pg_temp.logar(pg_temp.u(2));
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_aprovador_definir('compras', 'u3@teste.local', true)$$, 'not_authorized');
SELECT pg_temp.logar(pg_temp.u(6));
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_aprovador_definir('compras', 'ninguem', true)$$, 'EMAIL_INVALIDO');
SELECT public.alteracao_pedido_aprovador_definir('compras', 'U3@teste.local', true),
       public.alteracao_pedido_aprovador_definir('financeiro', 'u4@teste.local', true);

-- pedir
SELECT pg_temp.logar(pg_temp.u(7));
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_solicitar('e0000000-0000-4000-8000-000000000001', '[]', 'motivo x', NULL, 'texto')$$, 'PEDIDO_NAO_ENCONTRADO');
SELECT pg_temp.logar(pg_temp.u(1));
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_solicitar('e0000000-0000-4000-8000-000000000001',
  '[{"item_id":"f0000000-0000-4000-8000-000000000001","quantidade":100,"preco":5}]', 'motivo x', '2027-01-20', ' ')$$, 'NADA_MUDOU');
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_solicitar('e0000000-0000-4000-8000-000000000001',
  '[{"item_id":"f0000000-0000-4000-8000-000000000001","quantidade":0,"preco":5},{"item_id":"f0000000-0000-4000-8000-000000000002","quantidade":0,"preco":10}]', 'motivo x')$$, 'PEDIDO_VAZIO');
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_solicitar('e0000000-0000-4000-8000-000000000001',
  '[{"item_id":"f0000000-0000-4000-8000-000000000001","quantidade":-1,"preco":5}]', 'motivo x')$$, 'ITENS_INVALIDOS');
SET LOCAL ROLE authenticated;
SELECT public.alteracao_pedido_solicitar('e0000000-0000-4000-8000-000000000001',
  '[{"item_id":"f0000000-0000-4000-8000-000000000001","quantidade":200,"preco":4.5},{"item_id":"f0000000-0000-4000-8000-000000000002","quantidade":0,"preco":10}]',
  'cliente trocou copo por caneta', '2027-01-30', 'entregar na filial');
RESET ROLE;
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_solicitar('e0000000-0000-4000-8000-000000000001', '[]', 'motivo x', NULL, 'texto')$$, 'JA_EXISTE_ABERTA');
-- 950 + (200*4,5 - 100*5) + (0 - 50*10) = 850
SELECT pg_temp.exige((SELECT valor_novo = 850 AND valor_anterior = 950 FROM public.alteracao_pedido), 'valor novo');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.notifications WHERE user_id = pg_temp.u(6) AND title LIKE '%falta aprovador%' AND message LIKE '%arte_final%'), 'admin avisado da area vazia');
SELECT pg_temp.exige((SELECT count(*) = 3 FROM public.notifications WHERE type = 'alteracao_pedido' AND title LIKE '%sua aprovacao%'), 'tres aprovadores avisados');
SELECT pg_temp.logar(pg_temp.u(6));
SELECT public.alteracao_pedido_aprovador_definir('arte_final', 'u5@teste.local', true),
       public.alteracao_pedido_aprovador_definir('arte_final', 'u4@teste.local', true),
       public.alteracao_pedido_aprovador_definir('comercial', 'u1@teste.local', true);

-- decidir
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_decidir(pg_temp.aberta(), 'compras', true)$$, 'not_authorized'); -- admin nao decide por area alheia
SELECT pg_temp.logar(pg_temp.u(1));
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_decidir(pg_temp.aberta(), 'comercial', true)$$, 'NAO_DECIDE_A_PROPRIA');
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_confirmar_cliente(pg_temp.aberta(), '90000000-0000-4000-8000-000000000001')$$, 'FALTA_APROVACAO_INTERNA');
SELECT pg_temp.logar(pg_temp.u(2)); SELECT public.alteracao_pedido_decidir(pg_temp.aberta(), 'comercial', true);
SELECT pg_temp.logar(pg_temp.u(3)); SELECT public.alteracao_pedido_decidir(pg_temp.aberta(), 'compras', true);
SELECT pg_temp.logar(pg_temp.u(4));
SELECT pg_temp.exige((SELECT areas_para_decidir @> '{financeiro,arte_final}' FROM public.alteracao_pedido_listar()), 'areas de quem acumula');
SELECT public.alteracao_pedido_decidir(pg_temp.aberta(), 'financeiro', true);
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_decidir(pg_temp.aberta(), 'arte_final', true)$$, 'JA_DECIDIU');
SELECT pg_temp.exige((SELECT status = 'em_aprovacao' FROM public.alteracao_pedido), 'tres nao bastam');
-- prazo de 4 h uteis: cobra uma vez, e so quem ainda pode decidir
SELECT pg_temp.exige((SELECT prazo_em = public.comercial_horas_uteis_somar(solicitado_em, 4) FROM public.alteracao_pedido), 'prazo de 4 h uteis');
SELECT pg_temp.exige((SELECT NOT atrasada AND prazo_em IS NOT NULL FROM public.alteracao_pedido_listar()), 'lista mostra o prazo');
SELECT pg_temp.exige(private.alteracao_pedido_cobrar_atraso(now()) = 0, 'no prazo nao cobra');
SELECT pg_temp.exige(private.alteracao_pedido_cobrar_atraso(now() + interval '10 days') = 1, 'passou do prazo');
SELECT pg_temp.exige(private.alteracao_pedido_cobrar_atraso(now() + interval '11 days') = 0, 'uma cobranca so');
SELECT pg_temp.exige((SELECT array_agg(user_id ORDER BY user_id) = ARRAY[pg_temp.u(5), pg_temp.u(6)] FROM public.notifications
  WHERE title LIKE '%fora do prazo%' AND message LIKE '%falta decidir: arte-final'
    AND user_id IN (SELECT pg_temp.u(n) FROM generate_series(1, 7) n)), 'cobrados: arte-final e gestao');
-- o prazo e parametro de tela, e gravar outra regra nao o apaga
SELECT pg_temp.logar(pg_temp.u(2));
SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'bloquear', 'teste', 6);
SELECT public.comercial_parametro_orcamento_definir(6, 3500, 'bloquear', 'teste');
SELECT pg_temp.exige((SELECT alteracao_aprovacao_horas = 6 AND validade_dias = 6 FROM public.comercial_parametro_orcamento_vigente()), 'horas mantidas');
SELECT pg_temp.deve_falhar($$SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'bloquear', 'teste', 0)$$, 'aprovacao_horas_check');
-- feriado nao conta: 31/12 (quinta) as 16h + 4 h uteis = segunda, 04/01, as 10h
INSERT INTO public.calendario_feriado (data, nome) SELECT '2027-01-01', 'Confraternizacao'
 WHERE NOT EXISTS (SELECT 1 FROM public.calendario_feriado WHERE data = '2027-01-01' AND uf IS NULL);
SELECT pg_temp.exige(public.comercial_horas_uteis_somar('2026-12-31 16:00-03', 4) = '2027-01-04 10:00-03', 'feriado nao conta como hora util');
SELECT pg_temp.exige(public.comercial_horas_uteis_somar('2026-12-28 16:00-03', 4) = '2026-12-29 10:00-03', 'dia comum segue igual');
-- modo do prazo: nasce em avisar; em bloquear, fora do prazo a area recusa mas nao aprova
SELECT pg_temp.exige((SELECT alteracao_aprovacao_modo = 'avisar' FROM public.comercial_parametro_orcamento_vigente()), 'prazo nasce so avisando');
UPDATE public.alteracao_pedido SET prazo_em = now() - interval '1 minute' WHERE id = pg_temp.aberta();
SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'avisar', 'teste', 4, 'bloquear');
SELECT pg_temp.logar(pg_temp.u(5));
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_decidir(pg_temp.aberta(), 'arte_final', true)$$, 'PRAZO_VENCIDO');
SELECT pg_temp.logar(pg_temp.u(2));
SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'avisar', 'teste', 4, 'avisar');
SELECT pg_temp.logar(pg_temp.u(5));
SELECT pg_temp.exige(public.alteracao_pedido_decidir(pg_temp.aberta(), 'arte_final', true) = 'aguardando_cliente', 'quarta aprovacao');
SELECT pg_temp.exige((SELECT total = 950 FROM public.orders WHERE order_number = 'PED-T1'), 'pedido intacto ate o cliente aprovar');

-- cliente
SELECT pg_temp.logar(pg_temp.u(1));
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_confirmar_cliente(pg_temp.aberta(), '90000000-0000-4000-8000-000000000001')$$, 'PROVA_ANTIGA');
INSERT INTO public.quote_client_approval_evidence (id, quote_id, source, sender_email) VALUES
  ('90000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000001', 'fuxico', 'c@gmail.com'),
  ('90000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000001', 'fuxico', 'c@empresa.com.br');
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_confirmar_cliente(pg_temp.aberta(), '90000000-0000-4000-8000-000000000002')$$, 'EMAIL_GRATUITO');
SET LOCAL ROLE authenticated;
SELECT public.alteracao_pedido_confirmar_cliente((SELECT id FROM public.alteracao_pedido_listar()), '90000000-0000-4000-8000-000000000003');
RESET ROLE;
SELECT pg_temp.exige((SELECT total = 850 AND subtotal = 900 AND prazo_prometido = '2027-01-30' AND status = 'preparing'
  AND notes LIKE 'nota antiga%entregar na filial' FROM public.orders WHERE order_number = 'PED-T1'), 'pedido alterado');
SELECT pg_temp.exige((SELECT quantity = 200 AND unit_price = 4.5 FROM public.order_items WHERE product_name = 'Caneta'), 'item alterado');
SELECT pg_temp.exige((SELECT quantity = 0 FROM public.order_items WHERE product_name = 'Copo'), 'item retirado continua na tabela');
SELECT pg_temp.logar(pg_temp.u(6));
SELECT pg_temp.deve_falhar($$UPDATE public.orders SET total = 1 WHERE order_number = 'PED-T1'$$, 'PEDIDO_FORMALIZADO'); -- a porta fechou de novo

-- recusa encerra; cancelar; visibilidade
SELECT pg_temp.logar(pg_temp.u(1));
SELECT public.alteracao_pedido_solicitar('e0000000-0000-4000-8000-000000000001', NULL, 'outro motivo', NULL, 'mudar cor');
SELECT pg_temp.logar(pg_temp.u(3));
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_decidir(pg_temp.aberta(), 'compras', false)$$, 'MOTIVO_OBRIGATORIO');
SELECT pg_temp.exige(public.alteracao_pedido_decidir(pg_temp.aberta(), 'compras', false, 'ja comprado') = 'recusada', 'recusa');
SELECT pg_temp.logar(pg_temp.u(1));
SELECT public.alteracao_pedido_solicitar('e0000000-0000-4000-8000-000000000001', NULL, 'outro motivo', NULL, 'mudar cor');
SELECT pg_temp.logar(pg_temp.u(7));
SELECT pg_temp.deve_falhar($$SELECT public.alteracao_pedido_cancelar(pg_temp.aberta())$$, 'NAO_CANCELA');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.alteracao_pedido_listar()), 'outro vendedor nao ve');
SET LOCAL ROLE authenticated;
SELECT pg_temp.deve_falhar('SELECT * FROM public.alteracao_pedido', 'permission denied');
RESET ROLE;
SELECT pg_temp.logar(pg_temp.u(1));
SELECT public.alteracao_pedido_cancelar(pg_temp.aberta());
SELECT pg_temp.exige((SELECT count(*) = 3 FROM public.alteracao_pedido_listar('e0000000-0000-4000-8000-000000000001')), 'vendedor ve as tres');
DO $$ BEGIN RAISE NOTICE 'OK alteracao_de_pedido'; END $$;
ROLLBACK;
