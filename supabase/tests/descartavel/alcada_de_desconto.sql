-- SO EM BANCO DESCARTAVEL (cria usuarios, vendedor, orcamento e alcada). Nao entra
-- no run-sql-tests.sh, que roda contra producao.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20261230220000_papel_coordenador_comercial.sql
--   psql <url> -f supabase/migrations/20261230170000_alcada_desconto_parametrizada.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/alcada_de_desconto.sql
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
CREATE FUNCTION pg_temp.conferir(p_ok boolean, p_msg text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF p_ok IS NOT TRUE THEN RAISE EXCEPTION 'CONFERENCIA FALHOU: %', p_msg; END IF;
  RAISE NOTICE 'ok: %', p_msg;
END $$;

-- Vendedor comum e coordenador comercial.
INSERT INTO auth.users (id, email) VALUES
  ('a0000000-0000-4000-8000-0000000000c1', 'vend@alcada.local'),
  ('a0000000-0000-4000-8000-0000000000c2', 'coord@alcada.local');
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES
  ('b0000000-0000-4000-8000-0000000000c1', 'Vendedor da Alcada', 'a0000000-0000-4000-8000-0000000000c1');
INSERT INTO public.user_roles (user_id, role) VALUES
  ('a0000000-0000-4000-8000-0000000000c2', 'coordenador_comercial');
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by) VALUES
  ('d0000000-0000-4000-8000-0000000000c1', 'Cliente Alcada', 'Orc alcada', 1000, 'sent',
   'b0000000-0000-4000-8000-0000000000c1');

-- 1. Sem coordenador gravado, o padrao do dono e 10%.
SELECT pg_temp.conferir(
  (SELECT percentual = 10 AND origem = 'padrao' FROM public.comercial_alcada_vigente(NULL)),
  'sem alcada gravada, vale o padrao de 10%');

-- 2. Vendedor comum nao ajusta alcada (nem a propria).
SELECT pg_temp.logar('a0000000-0000-4000-8000-0000000000c1');
SELECT pg_temp.deve_falhar($$SELECT public.comercial_alcada_definir(20)$$, 'not_authorized');
SELECT pg_temp.deve_falhar(
  $$SELECT public.comercial_alcada_definir(25, 'b0000000-0000-4000-8000-0000000000c1')$$, 'not_authorized');

-- 3. Coordenador ajusta a geral e a de um vendedor especifico.
SELECT pg_temp.logar('a0000000-0000-4000-8000-0000000000c2');
SELECT public.comercial_alcada_definir(15, NULL, CURRENT_DATE - 1, NULL, 'geral da coord');
SELECT public.comercial_alcada_definir(20, 'b0000000-0000-4000-8000-0000000000c1', CURRENT_DATE - 1, NULL, 'vendedor da coord');
SELECT pg_temp.conferir(
  (SELECT percentual = 15 AND origem = 'geral' FROM public.comercial_alcada_vigente(NULL)),
  'alcada geral ajustada para 15% pelo coordenador');
SELECT pg_temp.conferir(
  (SELECT percentual = 20 AND origem = 'vendedor' FROM public.comercial_alcada_vigente('b0000000-0000-4000-8000-0000000000c1')),
  'alcada do vendedor em 20% vence a geral');

-- 4. Vendedor comum pede 22% (acima dos 20% dele): abre pedido ao coordenador
--    com a margem abaixo de 2x do custo marcada.
SELECT pg_temp.logar('a0000000-0000-4000-8000-0000000000c1');
SELECT pg_temp.conferir(
  (SELECT (public.comercial_desconto_solicitar(
            'd0000000-0000-4000-8000-0000000000c1', 22, 'cliente pediu', 500, 1000) ->> 'status') = 'pendente'),
  'pedido acima da alcada abre solicitacao pendente');
SELECT pg_temp.conferir(
  (SELECT alcada_percentual = 20 AND alcada_origem = 'vendedor'
          AND percentual_pedido = 22 AND custo_total = 500
          AND abaixo_de_2x_custo IS TRUE
          AND status = 'pending' AND expires_at > now()
     FROM public.approval_requests WHERE quote_id = 'd0000000-0000-4000-8000-0000000000c1'),
  'solicitacao registra alcada 20%, pedido 22%, custo 500 e aviso de margem abaixo de 2x');
SELECT pg_temp.conferir(
  (SELECT (public.comercial_desconto_solicitar(
            'd0000000-0000-4000-8000-0000000000c1', 22, 'de novo', 500, 1000) ->> 'status') = 'pendente'
      AND (SELECT count(*) FROM public.approval_requests WHERE quote_id = 'd0000000-0000-4000-8000-0000000000c1') = 1),
  'repetir o pedido nao duplica a solicitacao');

-- 5. Dentro da alcada nao gera solicitacao.
SELECT pg_temp.conferir(
  (SELECT (public.comercial_desconto_solicitar(
            'd0000000-0000-4000-8000-0000000000c1', 18, 'cabe') ->> 'status') = 'dentro_da_alcada'),
  'desconto dentro da alcada do vendedor passa direto');

-- 6. Vendedor comum nao decide a propria solicitacao.
SELECT pg_temp.deve_falhar(
  $$SELECT public.comercial_desconto_decidir(
      (SELECT id FROM public.approval_requests WHERE quote_id = 'd0000000-0000-4000-8000-0000000000c1' AND status = 'pending'),
      'approved', 'eu mesmo')$$,
  'not_authorized');

-- 7. Coordenador aprova 21%: registra a decisao, aplica no orcamento e guarda a margem.
SELECT pg_temp.logar('a0000000-0000-4000-8000-0000000000c2');
SELECT public.comercial_desconto_decidir(
  (SELECT id FROM public.approval_requests WHERE quote_id = 'd0000000-0000-4000-8000-0000000000c1' AND status = 'pending'),
  'approved', 'liberado para fechar', NULL, 21);
SELECT pg_temp.conferir(
  (SELECT status = 'approved' AND percentual_concedido = 21 AND resolved_at IS NOT NULL
     FROM public.approval_requests WHERE quote_id = 'd0000000-0000-4000-8000-0000000000c1'),
  'aprovacao do coordenador registrada com 21% concedido');
SELECT pg_temp.conferir(
  (SELECT discount_percent = 21 AND discount_amount = 210 FROM public.quotes
     WHERE id = 'd0000000-0000-4000-8000-0000000000c1'),
  'orcamento ficou com os 21% aprovados (210 de 1000)');
SELECT pg_temp.conferir(
  (SELECT count(*) = 1 FROM public.audit_logs
     WHERE action = 'desconto_approved'
       AND metadata ->> 'approval_request_id' IS NOT NULL
       AND (changes -> 'abaixo_de_2x_custo') = 'true'::jsonb
       AND (changes -> 'percentual_concedido')::numeric = 21),
  'auditoria guarda quem decidiu, o concedido e o aviso de margem');
SELECT pg_temp.conferir(
  (SELECT count(*) = 0 FROM public.comercial_desconto_fila('pending')
     WHERE quote_id = 'd0000000-0000-4000-8000-0000000000c1'),
  'solicitacao decidida sai da fila do coordenador');

DO $$ BEGIN RAISE NOTICE 'OK alcada_de_desconto'; END $$;
ROLLBACK;
