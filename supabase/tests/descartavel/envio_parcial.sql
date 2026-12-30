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
  SELECT format('SELECT public.pedido_envio_parcial_solicitar(%L, %L, %L)', 'e0000000-0000-4000-8000-000000000001',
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
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000003');
SELECT pg_temp.deve_falhar(pg_temp.pedir('1', '40'), 'PEDIDO_NAO_ENCONTRADO');

SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
SET LOCAL ROLE authenticated;
SELECT public.pedido_envio_parcial_solicitar('e0000000-0000-4000-8000-000000000001',
  '[{"item_id":"f0000000-0000-4000-8000-000000000001","quantidade":60}]', 'cliente tem evento');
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
  '[{"item_id":"f0000000-0000-4000-8000-000000000002","quantidade":10}]', 'segunda remessa');
SELECT pg_temp.deve_falhar($$SELECT public.pedido_envio_parcial_decidir((SELECT id FROM public.pedido_envio_parcial WHERE status = 'pendente'), true)$$, 'NAO_DECIDE_O_PROPRIO');
SELECT public.pedido_envio_parcial_cancelar((SELECT id FROM public.pedido_envio_parcial WHERE status = 'pendente'));

SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
-- desconta o que ja foi autorizado, e o resto inteiro nao e parcial
SELECT pg_temp.deve_falhar(pg_temp.pedir('1', '41'), 'QUANTIDADE_MAIOR_QUE_O_SALDO');
SELECT pg_temp.deve_falhar($$SELECT public.pedido_envio_parcial_solicitar('e0000000-0000-4000-8000-000000000001',
  '[{"item_id":"f0000000-0000-4000-8000-000000000001","quantidade":40},{"item_id":"f0000000-0000-4000-8000-000000000002","quantidade":50}]', 'o resto')$$, 'NAO_E_PARCIAL');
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
ROLLBACK;

-- ------------------------------------------------------------------ E376 #2
-- Autorizar publica `pedido.envio_parcial@1` para a Logistica, uma vez so.
-- Repetir nao duplica: a chave e o id da autorizacao, e a segunda decisao e recusada.
DO $$
DECLARE
  v_evento  uuid;
  v_n       integer;
  v_chave   text;
  v_outra   uuid;
BEGIN
  -- 1. Autorizar avisa ao que assina o tipo, e so isso.
  SELECT count(*) INTO v_n FROM public.evento_destinos WHERE 'pedido.envio_parcial' = ANY (tipos);
  IF v_n = 0 THEN
    RAISE EXCEPTION 'a Logistica nao assina pedido.envio_parcial';
  END IF;

  PERFORM pg_temp.logar((SELECT solicitado_por FROM public.pedido_envio_parcial WHERE status = 'pendente' LIMIT 1));
  SELECT id INTO v_outra FROM public.pedido_envio_parcial WHERE status = 'pendente' LIMIT 1;
  IF v_outra IS NOT NULL THEN
    BEGIN
      PERFORM public.pedido_envio_parcial_decidir(v_outra, true, NULL);
      RAISE EXCEPTION 'quem pediu conseguiu autorizar o proprio envio parcial';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END IF;

  -- Autoriza como coordenador (o pedido de teste deixa um administrador logado).
  PERFORM pg_temp.logar((SELECT user_id FROM public.user_roles WHERE role IN ('admin') LIMIT 1));
  SELECT id INTO v_outra FROM public.pedido_envio_parcial WHERE status = 'pendente' LIMIT 1;
  PERFORM public.pedido_envio_parcial_decidir(v_outra, true, 'teste E376');

  SELECT b.id, b.chave_unica INTO v_evento, v_chave
    FROM public.outbox b
   WHERE b.tipo = 'pedido.envio_parcial' AND b.chave_unica = 'envio_parcial:' || v_outra::text;
  IF v_evento IS NULL THEN
    RAISE EXCEPTION 'autorizar nao publicou pedido.envio_parcial (chave %)', 'envio_parcial:' || v_outra::text;
  END IF;
  IF (SELECT count(*) FROM public.outbox b WHERE b.chave_unica = v_chave) <> 1 THEN
    RAISE EXCEPTION 'a autorizacao gerou mais de um evento';
  END IF;

  -- 2. Decidir de novo e recusado: nao gera segundo evento.
  BEGIN
    PERFORM public.pedido_envio_parcial_decidir(v_outra, true, 'de novo');
    RAISE EXCEPTION 'autorizou duas vezes a mesma solicitacao';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  IF (SELECT count(*) FROM public.outbox b WHERE b.chave_unica = v_chave) <> 1 THEN
    RAISE EXCEPTION 'repetir a decisao duplicou o evento';
  END IF;
  RAISE NOTICE 'E376: autorizacao publicada uma vez, com chave %', v_chave;
END $$;
