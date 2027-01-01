-- Asserções da migration 20270407000000 (data do evento volta ao pedido).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/data_do_evento_no_pedido_assertions.sql
--
-- Falha se uma migration recriar as 3 funções sem a regra: pedido sem data e sem a marca "sem evento"
-- tem a falta data_evento (no tipo evento, mesmo com a marca); gravar e ler levam os dois campos, junto
-- com os nomes e tamanhos do kit.
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.logar(p uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', CASE WHEN p IS NULL THEN '' ELSE json_build_object('sub', p, 'role', 'authenticated')::text END, true),
         set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true),
         set_config('request.jwt.claim.role', CASE WHEN p IS NULL THEN 'service_role' ELSE 'authenticated' END, true) $$;
CREATE FUNCTION pg_temp.recusa(p_dados jsonb, p_codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN PERFORM public.pedido_setores_gravar('d3960000-0000-4000-8000-000000000001', p_dados);
  EXCEPTION WHEN OTHERS THEN
    IF position('[' || p_codigo || ']' IN SQLERRM) = 0 THEN RAISE; END IF;
    RETURN;
  END;
  RAISE EXCEPTION 'falhou: deveria recusar com %', p_codigo;
END $$;
CREATE FUNCTION pg_temp.ler(n int) RETURNS jsonb LANGUAGE sql AS $$
  SELECT public.pedido_setores_ler(('d3960000-0000-4000-8000-00000000000' || n)::uuid) $$;
CREATE FUNCTION pg_temp.gravar(n int, p jsonb) RETURNS jsonb LANGUAGE sql AS $$
  SELECT public.pedido_setores_gravar(('d3960000-0000-4000-8000-00000000000' || n)::uuid, p) $$;

SELECT pg_temp.logar(NULL);
INSERT INTO auth.users (id, email) VALUES ('a3960000-0000-4000-8000-000000000001', 'vend.evento@teste.local');
INSERT INTO public.salespeople (id, name, auth_user_id, is_active)
VALUES ('b3960000-0000-4000-8000-000000000001', 'Vendedor Evento', 'a3960000-0000-4000-8000-000000000001', true);
-- 1: pedido padrao; 2: pedido do tipo evento, sem data vinda do orcamento
INSERT INTO public.orders (id, order_number, status, total, salesperson_id, tipo_pedido)
SELECT ('d3960000-0000-4000-8000-00000000000' || n)::uuid, 'EVENTO-' || n, 'pending', 50,
       'b3960000-0000-4000-8000-000000000001', CASE n WHEN 1 THEN 'padrao' ELSE 'evento' END
  FROM generate_series(1, 2) n;
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price)
VALUES ('e3960000-0000-4000-8000-000000000001', 'd3960000-0000-4000-8000-000000000001', 'Camiseta', 10, 5);

SELECT pg_temp.logar('a3960000-0000-4000-8000-000000000001');

-- (1) sem data e sem marca: falta, qualquer que seja o tipo
SELECT pg_temp.exige(pg_temp.ler(1)->'faltas' ? 'data_evento', 'pedido padrao sem data e sem marca tem a falta');
SELECT pg_temp.exige(pg_temp.ler(2)->'faltas' ? 'data_evento', 'pedido de evento sem data tem a falta');
SELECT pg_temp.exige(pg_temp.ler(1) ? 'data_evento' AND pg_temp.ler(1)->'data_evento' = 'null'::jsonb
                     AND pg_temp.ler(1)->'sem_evento' = 'false'::jsonb, 'a tela recebe os dois campos');

-- (2) recusas
SELECT pg_temp.recusa(jsonb_build_object('data_evento', (current_date - 1)::text), 'DATA_DO_EVENTO_PASSADA');
SELECT pg_temp.recusa('{"data_evento":"31/02/x"}', 'DATA_DO_EVENTO_INVALIDA');
SELECT pg_temp.recusa('{"sem_evento":"sim"}', 'SEM_EVENTO_INVALIDO');

-- (3) marca "sem evento", gravada junto com os nomes e a grade do kit (o mesmo corpo que a tela envia)
SELECT pg_temp.gravar(1, '{"data_evento":null,"sem_evento":true,"itens":[{"id":"e3960000-0000-4000-8000-000000000001",
  "fornecimento":"liso","pessoas":[{"nome":"Ana","modelo":"Baby look","tamanho":"M"}],"grade_tamanhos":"P, M, G"}]}');
SELECT pg_temp.exige((SELECT sem_evento AND data_evento IS NULL FROM public.orders WHERE id = 'd3960000-0000-4000-8000-000000000001'), 'marca gravada');
SELECT pg_temp.exige(pg_temp.ler(1)->'sem_evento' = 'true'::jsonb AND NOT pg_temp.ler(1)->'faltas' ? 'data_evento', 'marca lida e falta atendida');
SELECT pg_temp.exige(pg_temp.ler(1)->'itens'->0 @> '{"fornecimento":"liso","grade_tamanhos":"P, M, G","pessoas":[{"nome":"Ana","modelo":"Baby look","tamanho":"M"}]}', 'nomes e tamanhos continuam');

-- (4) a data vence a marca
SELECT pg_temp.gravar(1, jsonb_build_object('data_evento', (current_date + 30)::text, 'sem_evento', false));
SELECT pg_temp.exige(pg_temp.ler(1)->>'data_evento' = (current_date + 30)::text AND pg_temp.ler(1)->'sem_evento' = 'false'::jsonb, 'data gravada e marca retirada');
SELECT pg_temp.gravar(1, '{"data_evento":null,"sem_evento":true}');
SELECT pg_temp.exige(pg_temp.ler(1)->>'data_evento' = (current_date + 30)::text AND pg_temp.ler(1)->'sem_evento' = 'false'::jsonb, 'com data, a marca nao volta');
SELECT pg_temp.exige(pg_temp.ler(1)->'itens'->0->'pessoas'->0->>'nome' = 'Ana', 'gravar sem itens nao apaga os nomes');

-- (5) no tipo evento a marca nao dispensa a data (contrato do pedido.formalizado@2)
SELECT pg_temp.gravar(2, '{"data_evento":null,"sem_evento":true}');
SELECT pg_temp.exige(pg_temp.ler(2)->'faltas' ? 'data_evento', 'evento marcado sem evento continua com a falta');

-- (6) pedido do tipo evento destrava pela tela do pedido
SELECT pg_temp.gravar(2, jsonb_build_object('data_evento', (current_date + 10)::text, 'sem_evento', false));
SELECT pg_temp.exige(pg_temp.ler(2)->>'data_evento' = (current_date + 10)::text AND NOT pg_temp.ler(2)->'faltas' ? 'data_evento', 'evento destravado');

SELECT 'data_do_evento_no_pedido: OK' AS result;
ROLLBACK;
