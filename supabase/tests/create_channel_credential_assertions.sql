-- pre-migration: SELECT (position('channel_credentials.' in COALESCE(pg_get_functiondef(to_regprocedure('public.create_channel_credential(text,text,text,text,jsonb)')), '')) > 0)::int
-- Assercoes de 20270378000000 (a funcao que so existia no banco de producao) e de
-- 20270392000000 (o separador da chave, que fazia todo cadastro ser recusado).
--
-- A guarda que ela carrega e a razao de existir: o valor sensivel NAO fica na linha
-- de channel_credentials (que o navegador le), vai para _internal_secrets, e o
-- visitante nao consegue chamar.
--
-- Transacional (BEGIN ... ROLLBACK). Feito para Postgres DESCARTavel.
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;

GRANT EXECUTE ON FUNCTION public.create_channel_credential(text, text, text, text, jsonb) TO authenticated;

-- 1. usuario logado cadastra: devolve id, linha sem segredo, segredo no cofre
SELECT set_config('request.jwt.claim.sub', 'a3780000-0000-4000-8000-000000000001', true);
CREATE TEMP TABLE r (id uuid);
INSERT INTO r SELECT public.create_channel_credential('whatsapp', 'evolution', 'principal', '5511999999999',
  '{"api_key":"tok-secreto","instance":"promo"}'::jsonb);
SELECT pg_temp.exige((SELECT count(*) = 1 FROM r), 'devolveu o id da credencial');
SELECT pg_temp.exige((SELECT bool_and(c.credentials = '{}'::jsonb AND NOT c.credentials ? 'api_key') FROM public.channel_credentials c WHERE c.id IN (SELECT id FROM r)), 'jsonb da linha fica vazio: o navegador nao recebe token');
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public._internal_secrets s, r WHERE s.key LIKE 'channel_credentials.' || r.id::text || '.%'), 'os dois campos foram para _internal_secrets');
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.integration_secret_refs ref WHERE ref.credential_id IN (SELECT id FROM r)), 'as duas referencias foram criadas');
SELECT pg_temp.exige((NOT EXISTS (SELECT 1 FROM public.integration_secret_refs WHERE secret_ref LIKE '%tok-secreto%')), 'a referencia nao carrega o valor');

-- 1b. o envio acha o segredo pela referencia, separando no ":" como _shared/secret-refs.ts
SELECT pg_temp.exige((SELECT s.value = 'tok-secreto' FROM public.integration_secret_refs ref JOIN public._internal_secrets s ON s.key = split_part(ref.secret_ref, ':', 2)
  WHERE ref.credential_id IN (SELECT id FROM r) AND ref.key = 'api_key'), 'o envio le o segredo gravado');

-- 1c. excluir o canal apaga o segredo do cofre
DELETE FROM public.channel_credentials WHERE id IN (SELECT id FROM r);
SELECT pg_temp.exige((NOT EXISTS (SELECT 1 FROM public._internal_secrets s, r WHERE s.key LIKE '%' || r.id::text || '%')), 'excluir o canal nao deixa segredo para tras');

-- 2. visitao nao chama
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE anon;
DO $$ BEGIN
  PERFORM public.create_channel_credential('whatsapp','x','y',NULL,'{"k":"v"}'::jsonb);
  RAISE EXCEPTION 'falhou: visitante conseguiu chamar';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
RESET ROLE;

-- 3. segredo vazio e recusado (guarda propria da funcao)
SELECT set_config('request.jwt.claim.sub', 'a3780000-0000-4000-8000-000000000001', true);
DO $$ BEGIN
  PERFORM public.create_channel_credential('whatsapp','x','y',NULL,'{}'::jsonb);
  RAISE EXCEPTION 'falhou: aceitou p_secrets vazio';
EXCEPTION WHEN check_violation THEN NULL; END $$;

SELECT 'create_channel_credential: OK' AS result;
ROLLBACK;
