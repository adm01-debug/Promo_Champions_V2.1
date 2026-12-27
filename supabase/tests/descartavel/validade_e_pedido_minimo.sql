-- SO EM BANCO DESCARTAVEL (cria orcamentos de teste). Nao entra no run-sql-tests.sh.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270331000000_validade_e_pedido_minimo_do_orcamento.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/validade_e_pedido_minimo.sql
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
CREATE FUNCTION pg_temp.validade(p uuid) RETURNS integer LANGUAGE sql AS $$
  SELECT valid_until - (now() AT TIME ZONE 'America/Sao_Paulo')::date FROM public.quotes WHERE id = p $$;
CREATE FUNCTION pg_temp.igual(a anyelement, b anyelement, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF a IS DISTINCT FROM b THEN RAISE EXCEPTION '%: veio % e esperava %', m, a, b; END IF; END $$;

INSERT INTO auth.users (id, email) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'vend1@teste.local'),
  ('a0000000-0000-4000-8000-000000000002', 'coord@teste.local');
INSERT INTO public.user_roles (user_id, role) VALUES
  ('a0000000-0000-4000-8000-000000000002', 'coordenador_comercial');
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Vendedor 1', 'a0000000-0000-4000-8000-000000000001');

-- a 20270335000000 deixa o minimo em 'bloquear'; aqui a validade e testada antes dele
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000002');
SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'avisar', 'teste');
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'C', 'padrao', 100, 'draft', 'b0000000-0000-4000-8000-000000000001'),
  ('d0000000-0000-4000-8000-000000000002', 'C', 'reduzida', 100, 'draft', 'b0000000-0000-4000-8000-000000000001');
SELECT pg_temp.igual(pg_temp.validade('d0000000-0000-4000-8000-000000000001'), NULL, 'rascunho nasce sem data');
UPDATE public.quotes SET status = 'sent', sent_at = now() WHERE id = 'd0000000-0000-4000-8000-000000000001';
SELECT pg_temp.igual(pg_temp.validade('d0000000-0000-4000-8000-000000000001'), 7, 'padrao no envio');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET valid_until = valid_until + 1 WHERE id = 'd0000000-0000-4000-8000-000000000001'$$, 'VALIDADE_ACIMA_DO_MAXIMO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET sent_at = now() + interval '9 days', valid_until = valid_until + 9 WHERE id = 'd0000000-0000-4000-8000-000000000001'$$, 'VALIDADE_ACIMA_DO_MAXIMO');
UPDATE public.quotes SET valid_until = valid_until - 4 WHERE id = 'd0000000-0000-4000-8000-000000000001';
SELECT pg_temp.igual(pg_temp.validade('d0000000-0000-4000-8000-000000000001'), 3, 'vendedor reduz');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET valid_until = current_date + 30 WHERE id = 'd0000000-0000-4000-8000-000000000002'$$, 'VALIDADE_ACIMA_DO_MAXIMO');
-- so gestao mexe no parametro, e o teto do dono (7) nao sobe
SELECT pg_temp.deve_falhar($$SELECT public.comercial_parametro_orcamento_definir(5, 3500, 'avisar')$$, 'not_authorized');
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000002');
SELECT pg_temp.deve_falhar($$SELECT public.comercial_parametro_orcamento_definir(15, 3500, 'avisar')$$, 'validade_check');
SELECT public.comercial_parametro_orcamento_definir(5, 3500, 'bloquear', 'teste');
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
-- modo bloquear
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'sent' WHERE id = 'd0000000-0000-4000-8000-000000000002'$$, 'ABAIXO_DO_PEDIDO_MINIMO');
SELECT pg_temp.igual((public.orcamento_preparar_envio('d0000000-0000-4000-8000-000000000002')->>'bloqueado')::boolean, true, 'edge ve o bloqueio');
UPDATE public.quotes SET total_value = 3500 WHERE id = 'd0000000-0000-4000-8000-000000000002';
SELECT pg_temp.igual((public.orcamento_preparar_envio('d0000000-0000-4000-8000-000000000002')->>'bloqueado')::boolean, false, 'no minimo passa');
SELECT pg_temp.igual(pg_temp.validade('d0000000-0000-4000-8000-000000000002'), 5, 'edge grava a validade antes do e-mail');
UPDATE public.quotes SET status = 'sent', sent_at = now() WHERE id = 'd0000000-0000-4000-8000-000000000002';
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET total_value = 3499 WHERE id = 'd0000000-0000-4000-8000-000000000002'$$, 'ABAIXO_DO_PEDIDO_MINIMO');
-- sincronizacao do Gifts: apara em vez de perder o orcamento, e reenviar nao empurra o prazo
SELECT pg_temp.logar(NULL);
INSERT INTO public.quotes (id, client_name, title, total_value, status, sent_at, valid_until, source) VALUES
  ('d0000000-0000-4000-8000-000000000003', 'C', 'gifts', 10, 'sent', now(), current_date + 15, 'gift_store');
SELECT pg_temp.igual(pg_temp.validade('d0000000-0000-4000-8000-000000000003'), 5, 'gifts aparado');
UPDATE public.quotes SET sent_at = now() - interval '3 days' WHERE id = 'd0000000-0000-4000-8000-000000000003';
UPDATE public.quotes SET sent_at = now(), valid_until = current_date + 15 WHERE id = 'd0000000-0000-4000-8000-000000000003';
SELECT pg_temp.igual(pg_temp.validade('d0000000-0000-4000-8000-000000000003'), 2, 'reenvio conta do primeiro envio');
-- RLS: vendedor nao le nem escreve a tabela do parametro
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.comercial_parametro_orcamento) THEN RAISE EXCEPTION 'vendedor leu o historico'; END IF;
  IF (SELECT validade_dias FROM public.comercial_parametro_orcamento_vigente()) <> 5 THEN RAISE EXCEPTION 'vigente errado'; END IF;
  BEGIN
    INSERT INTO public.comercial_parametro_orcamento (validade_dias, pedido_minimo, pedido_minimo_modo) VALUES (1, 0, 'avisar');
    RAISE EXCEPTION 'vendedor gravou o parametro';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.orcamento_preparar_envio('d0000000-0000-4000-8000-000000000003');
    RAISE EXCEPTION 'vendedor chamou a funcao da edge';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'OK validade_e_pedido_minimo';
END $$;
ROLLBACK;
