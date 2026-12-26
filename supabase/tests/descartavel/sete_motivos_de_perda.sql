-- SO EM BANCO DESCARTAVEL (cria venda e orcamento de teste). Nao entra no
-- run-sql-tests.sh, que roda contra producao.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270330000000_sete_motivos_de_perda_no_banco.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/sete_motivos_de_perda.sql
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

INSERT INTO auth.users (id, email) VALUES ('a0000000-0000-4000-8000-000000000001', 'vend1@teste.local');
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Vendedor 1', 'a0000000-0000-4000-8000-000000000001');
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'Cliente', 'Caneta', 100, 'proposal', 'b0000000-0000-4000-8000-000000000001');
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, sale_id) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'Cliente', 'Orc', 100, 'sent', 'b0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000001');

SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
-- rejeitar sem motivo, ou com texto livre, nao passa
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'rejected' WHERE id = 'd0000000-0000-4000-8000-000000000001'$$, 'MOTIVO_DE_PERDA_INVALIDO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'rejected', rejection_reason = 'caro' WHERE id = 'd0000000-0000-4000-8000-000000000001'$$, 'MOTIVO_DE_PERDA_INVALIDO');
SELECT pg_temp.deve_falhar($$UPDATE public.sales SET loss_reason = 'caro' WHERE id = 'c0000000-0000-4000-8000-000000000001'$$, 'MOTIVO_DE_PERDA_INVALIDO');
-- cada um dos 7 grava na venda
DO $$ DECLARE m text; BEGIN
  FOREACH m IN ARRAY ARRAY['Valor','Prazo','Atendimento','Desistiu da compra','Perdeu para concorrente','Sem resposta','Sem estoque/produto'] LOOP
    UPDATE public.sales SET loss_reason = m WHERE id = 'c0000000-0000-4000-8000-000000000001';
  END LOOP;
  UPDATE public.sales SET loss_reason = NULL WHERE id = 'c0000000-0000-4000-8000-000000000001';
END $$;
-- rejeitar com motivo novo grava e o motivo chega na venda
UPDATE public.quotes SET status = 'rejected', rejection_reason = 'Sem estoque/produto' WHERE id = 'd0000000-0000-4000-8000-000000000001';
DO $$ BEGIN
  IF (SELECT loss_reason FROM public.sales WHERE id = 'c0000000-0000-4000-8000-000000000001') IS DISTINCT FROM 'Sem estoque/produto' THEN
    RAISE EXCEPTION 'motivo do orcamento nao chegou na venda';
  END IF;
END $$;
-- integracao (sem usuario) nao e barrada, e linha antiga pode ser editada em outro campo
SELECT pg_temp.logar(NULL);
UPDATE public.sales SET loss_reason = 'texto antigo' WHERE id = 'c0000000-0000-4000-8000-000000000001';
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
UPDATE public.sales SET notes = 'obs' WHERE id = 'c0000000-0000-4000-8000-000000000001';
DO $$ BEGIN RAISE NOTICE 'OK sete_motivos_de_perda'; END $$;
ROLLBACK;
