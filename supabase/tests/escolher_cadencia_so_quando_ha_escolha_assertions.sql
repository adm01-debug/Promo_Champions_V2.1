-- pre-migration: SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version = '20270413000000'
-- Assercoes de 20270413000000: a tarefa "Escolher a cadencia" so nasce quando ha o que escolher, e o
-- follow-up comeca nos tres casos em que ha cadencia. Transacional (BEGIN ... ROLLBACK).
BEGIN;
CREATE FUNCTION pg_temp.enviar(p_cadencia uuid) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v uuid := gen_random_uuid();
BEGIN
  INSERT INTO public.quotes (id, client_name, title, status, cadencia_id) VALUES (v, 'ECE cliente', 'ECE', 'sent', p_cadencia);
  RETURN (SELECT count(*) FROM public.prospect_cadences WHERE quote_id = v AND status = 'active') || ' follow-up, '
      || (SELECT count(*) FROM public.tasks WHERE title LIKE 'Escolher a cad%' AND description LIKE '%' || v || '%') || ' tarefa';
END $$;
CREATE FUNCTION pg_temp.exige(recebido text, esperado text, caso text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF recebido IS DISTINCT FROM esperado THEN RAISE EXCEPTION 'falhou: % (esperado %, veio %)', caso, esperado, recebido; END IF; END $$;

UPDATE public.cadences SET is_active = false WHERE cadence_type = 'quote_followup' AND is_active;
SELECT pg_temp.exige(pg_temp.enviar(NULL), '0 follow-up, 1 tarefa', 'nenhuma cadencia em uso: a tarefa avisa');

INSERT INTO public.cadences (id, name, cadence_type, is_active) VALUES ('ece00000-0000-4000-8000-000000000001', 'ECE unica', 'quote_followup', true);
SELECT pg_temp.exige(pg_temp.enviar(NULL), '1 follow-up, 0 tarefa', 'uma cadencia: aplica e nao pede escolha');

INSERT INTO public.cadences (id, name, cadence_type, is_active) VALUES ('ece00000-0000-4000-8000-000000000002', 'ECE segunda', 'quote_followup', true);
SELECT pg_temp.exige(pg_temp.enviar(NULL), '1 follow-up, 1 tarefa', 'duas cadencias: aplica a padrao e pede a escolha');
SELECT pg_temp.exige(pg_temp.enviar('ece00000-0000-4000-8000-000000000002'), '1 follow-up, 0 tarefa', 'escolhida: nao pede de novo');

SELECT 'escolher_cadencia_so_quando_ha_escolha: OK' AS result;
ROLLBACK;
