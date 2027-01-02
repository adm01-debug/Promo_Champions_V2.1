-- SO EM BANCO DESCARTAVEL (cria pedido de teste). Nao entra no run-sql-tests.sh.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270332000000_envio_parcial_autorizado_pelo_coordenador.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/envio_parcial.sql
BEGIN;
CREATE FUNCTION pg_temp.logar(p uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true),
         set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true),
         set_config('request.jwt.claim.role', CASE WHEN p IS NULL THEN 'service_role' ELSE 'authenticated' END, true);
$$;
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
CREATE FUNCTION pg_temp.pedir(p_item text, p_qtd text) RETURNS text LANGUAGE sql AS $$
  SELECT format('SELECT public.pedido_envio_parcial_solicitar(%L, %L, %L, true)', 'e0000000-0000-4000-8000-000000000001',
    format('[{"item_id":"f0000000-0000-4000-8000-00000000000%s","quantidade":%s}]', p_item, p_qtd), 'cliente tem evento') $$;

INSERT INTO auth.users (id, email) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'vend1@teste.local'),
  ('a0000000-0000-4000-8000-000000000002', 'coord@teste.local'),
  ('a0000000-0000-4000-8000-000000000003', 'vend2@teste.local');
INSERT INTO public.user_roles (user_id, role) VALUES ('a0000000-0000-4000-8000-000000000002', 'coordenador_comercial');
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Vendedor 1', 'a0000000-0000-4000-8000-000000000001'),
  ('b0000000-0000-4000-8000-000000000003', 'Vendedor 2', 'a0000000-0000-4000-8000-000000000003');
INSERT INTO public.orders (id, order_number, status, salesperson_id, total) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'PED-T1', 'pending', 'b0000000-0000-4000-8000-000000000001', 1000);
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'Caneta', 100, 5),
  ('f0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'Copo', 50, 10);

SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
SELECT pg_temp.deve_falhar(pg_temp.pedir('1', '40'), 'PEDIDO_FORA_DE_FASE');
UPDATE public.orders SET status = 'confirmed' WHERE id = 'e0000000-0000-4000-8000-000000000001';
SELECT pg_temp.deve_falhar(pg_temp.pedir('1', '101'), 'QUANTIDADE_MAIOR_QUE_O_SALDO');
SELECT pg_temp.deve_falhar(pg_temp.pedir('1', '0'), 'ITENS_INVALIDOS');
SELECT pg_temp.deve_falhar(pg_temp.pedir('1', '1.5'), 'ITENS_INVALIDOS');
SELECT pg_temp.deve_falhar(pg_temp.pedir('9', '1'), 'ITENS_INVALIDOS');
-- E376: lista vazia, quantidade nula e item informado como null tambem recusam com ITENS_INVALIDOS
SELECT pg_temp.deve_falhar($$SELECT public.pedido_envio_parcial_solicitar('e0000000-0000-4000-8000-000000000001', '[]'::jsonb, 'sem itens')$$, 'ITENS_INVALIDOS');
SELECT pg_temp.deve_falhar($$SELECT public.pedido_envio_parcial_solicitar('e0000000-0000-4000-8000-000000000001', '[{"item_id":"f0000000-0000-4000-8000-000000000001","quantidade":null}]'::jsonb, 'quantidade nula')$$, 'ITENS_INVALIDOS');
SELECT pg_temp.deve_falhar($$SELECT public.pedido_envio_parcial_solicitar('e0000000-0000-4000-8000-000000000001', '[null]'::jsonb, 'item nulo')$$, 'ITENS_INVALIDOS');
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000003');
SELECT pg_temp.deve_falhar(pg_temp.pedir('1', '40'), 'PEDIDO_NAO_ENCONTRADO');

SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
SET LOCAL ROLE authenticated;
SELECT public.pedido_envio_parcial_solicitar('e0000000-0000-4000-8000-000000000001',
  '[{"item_id":"f0000000-0000-4000-8000-000000000001","quantidade":60}]', 'cliente tem evento', true);
RESET ROLE;
SELECT pg_temp.deve_falhar(pg_temp.pedir('2', '1'), 'JA_EXISTE_PENDENTE');
SELECT pg_temp.deve_falhar('SELECT public.pedido_envio_parcial_decidir((SELECT id FROM public.pedido_envio_parcial), true)', 'not_authorized');
SELECT pg_temp.deve_falhar('SELECT * FROM public.pedido_envio_parcial_fila()', 'not_authorized');
DO $$ BEGIN
  IF (SELECT count(*) FROM public.notifications WHERE type = 'envio_parcial' AND user_id = 'a0000000-0000-4000-8000-000000000002') <> 1 THEN
    RAISE EXCEPTION 'coordenador nao foi avisado'; END IF;
END $$;

SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000002');
SELECT pg_temp.deve_falhar('SELECT public.pedido_envio_parcial_decidir((SELECT id FROM public.pedido_envio_parcial), false)', 'MOTIVO_OBRIGATORIO');
DO $$ BEGIN
  IF (SELECT cliente IS NULL AND vendedor = 'Vendedor 1' AND NOT pedi_eu FROM public.pedido_envio_parcial_fila()) IS NOT TRUE THEN
    RAISE EXCEPTION 'fila errada'; END IF;
END $$;
SELECT public.pedido_envio_parcial_decidir((SELECT id FROM public.pedido_envio_parcial), true);
SELECT pg_temp.deve_falhar('SELECT public.pedido_envio_parcial_decidir((SELECT id FROM public.pedido_envio_parcial), true)', 'JA_DECIDIDO');
-- coordenador pede e nao decide o proprio
SELECT public.pedido_envio_parcial_solicitar('e0000000-0000-4000-8000-000000000001',
  '[{"item_id":"f0000000-0000-4000-8000-000000000002","quantidade":10}]', 'segunda remessa', true);
SELECT pg_temp.deve_falhar($$SELECT public.pedido_envio_parcial_decidir((SELECT id FROM public.pedido_envio_parcial WHERE status = 'pendente'), true)$$, 'NAO_DECIDE_O_PROPRIO');
SELECT public.pedido_envio_parcial_cancelar((SELECT id FROM public.pedido_envio_parcial WHERE status = 'pendente'));

SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
-- desconta o que ja foi autorizado, e o resto inteiro nao e parcial
SELECT pg_temp.deve_falhar(pg_temp.pedir('1', '41'), 'QUANTIDADE_MAIOR_QUE_O_SALDO');
SELECT pg_temp.deve_falhar($$SELECT public.pedido_envio_parcial_solicitar('e0000000-0000-4000-8000-000000000001',
  '[{"item_id":"f0000000-0000-4000-8000-000000000001","quantidade":40},{"item_id":"f0000000-0000-4000-8000-000000000002","quantidade":50}]', 'o resto', true)$$, 'NAO_E_PARCIAL');
-- RLS: dono ve, outro vendedor nao, e ninguem grava direto
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.pedido_envio_parcial) <> 2 THEN RAISE EXCEPTION 'vendedor do pedido nao ve'; END IF;
  BEGIN
    UPDATE public.pedido_envio_parcial SET status = 'autorizado';
    RAISE EXCEPTION 'gravou direto';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000003');
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.pedido_envio_parcial) THEN RAISE EXCEPTION 'outro vendedor ve'; END IF;
  RAISE NOTICE 'OK envio_parcial';
END $$;

RESET ROLE;

-- ---------------------------------------------------------------- E376 / #1932
-- Autorizar o envio parcial avisa a Logistica: pedido.decisao_tomada, assunto envio_parcial, uma vez por decisao.
DO $$
DECLARE
  v_id    uuid;
  v_chave text;
  v_n     integer;
  v_dados jsonb;
BEGIN
  SELECT id INTO v_id FROM public.pedido_envio_parcial WHERE status = 'autorizado' ORDER BY decidido_em DESC LIMIT 1;
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'nenhuma autorizacao de envio parcial para conferir: o bloco acima deixou de autorizar';
  END IF;
  v_chave := 'pedido:' || (SELECT order_id FROM public.pedido_envio_parcial WHERE id = v_id)
             || ':decisao:' || v_id || ':tomada';

  SELECT count(*) INTO v_n FROM public.outbox b WHERE b.chave_unica = v_chave AND b.tipo = 'pedido.decisao_tomada';
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'autorizar gerou % avisos de decisao (esperado 1) para %', v_n, v_chave;
  END IF;

  SELECT b.dados INTO v_dados FROM public.outbox b WHERE b.chave_unica = v_chave;
  IF v_dados->>'assunto' IS DISTINCT FROM 'envio_parcial' OR v_dados->>'decisao' IS DISTINCT FROM 'aprovada' THEN
    RAISE EXCEPTION 'aviso de autorizacao veio sem assunto ou decisao: %', v_dados;
  END IF;
  IF jsonb_array_length(COALESCE(v_dados->'itens', '[]'::jsonb)) = 0 THEN
    RAISE EXCEPTION 'aviso de autorizacao saiu sem os itens que podem ser despachados';
  END IF;

  -- Quem assina o tipo e a Logistica, desligada ate ela saber tratar o aviso.
  IF NOT EXISTS (SELECT 1 FROM public.evento_destinos d WHERE d.nome = 'loggi'
                    AND 'pedido.decisao_tomada' = ANY (d.tipos) AND NOT d.ativo) THEN
    RAISE EXCEPTION 'o destino loggi nao esta declarado desligado para pedido.decisao_tomada';
  END IF;

  -- Recusar nao avisa a Logistica: sem autorizacao ninguem despacha parte.
  RAISE NOTICE 'E376: autorizacao saiu uma vez, com % itens', jsonb_array_length(v_dados->'itens');
END $$;
ROLLBACK;
