-- pre-migration: SELECT (position('E270' in prosrc) > 0)::int FROM pg_proc WHERE oid = 'public.eventos_reservar_lote(integer)'::regprocedure
-- Assercoes da 20270426000000 (E270): so o envelope do `supply` sai com origem `champions`; o
-- identificador e os `ids` sao os mesmos para todos; repetir a publicacao nao duplica; recusa do
-- destino nao conta como entrega; usuario comum nao reserva lote.
-- O id do pedido aqui nao tem formato de uuid de proposito: aviso de pedido inexistente fica retido.
--
-- Transacional (BEGIN ... ROLLBACK): nao deixa dado. Feito para Postgres DESCARTAVEL com a
-- estrutura real. Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/origem_do_envelope_para_o_supply_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;

-- So os destinos desta suite ficam ligados; o ROLLBACK devolve o estado anterior.
UPDATE public.evento_destinos SET ativo = false;
SELECT public.eventos_destino_salvar(n, 'https://descartavel.invalid/' || n, ARRAY['teste.e270'],
       'PROMO_EVENTOS_' || upper(n), true, 7) FROM unnest(ARRAY['supply', 'logistica', 'estoki']) n;
UPDATE public.outbox_entregas SET proxima_tentativa_em = now() + interval '1 day' WHERE status IN ('pendente', 'erro');

CREATE TEMP TABLE ev AS
SELECT o.origem, public.eventos_publicar('teste.e270', o.origem, '{"numero":"TESTE-E270"}'::jsonb,
       '{"champions_pedido_id":"pedido-da-suite-e270"}'::jsonb, 'teste:e270:' || o.origem, 2)::uuid AS id
  FROM unnest(ARRAY['promo_champions', 'outra_origem']) o(origem);

-- Repetir: mesmo evento, uma entrega por destino.
SELECT pg_temp.exige((SELECT public.eventos_publicar('teste.e270', 'promo_champions', '{}'::jsonb, '{}'::jsonb,
       'teste:e270:promo_champions', 2)::uuid = id FROM ev WHERE origem = 'promo_champions'), 'repetir devolve o mesmo evento');
SELECT pg_temp.exige((SELECT count(*) = 6 FROM public.outbox_entregas WHERE evento_id IN (SELECT id FROM ev)),
       'uma entrega por evento e destino');

CREATE TEMP TABLE lote AS
SELECT x->>'destino' AS destino, (x->>'evento_id')::uuid AS evento_id, x->'envelope' AS env
  FROM jsonb_array_elements(public.eventos_reservar_lote(100)) x
 WHERE (x->>'evento_id')::uuid IN (SELECT id FROM ev);

SELECT pg_temp.exige((SELECT count(*) = 6 FROM lote), 'reserva as seis entregas');
SELECT pg_temp.exige((SELECT l.env->>'origem' = 'champions' FROM lote l JOIN ev ON ev.id = l.evento_id
 WHERE l.destino = 'supply' AND ev.origem = 'promo_champions'), 'supply recebe champions');
SELECT pg_temp.exige((SELECT count(*) = 2 AND bool_and(l.env->>'origem' = 'promo_champions') FROM lote l JOIN ev ON ev.id = l.evento_id
 WHERE l.destino <> 'supply' AND ev.origem = 'promo_champions'), 'logistica e estoki seguem com promo_champions');
SELECT pg_temp.exige((SELECT bool_and(l.env->>'origem' = 'outra_origem') FROM lote l JOIN ev ON ev.id = l.evento_id
 WHERE ev.origem = 'outra_origem'), 'outra origem nao muda');
SELECT pg_temp.exige((SELECT count(DISTINCT (l.env - 'origem')) = 1 FROM lote l JOIN ev ON ev.id = l.evento_id
 WHERE ev.origem = 'promo_champions'), 'o resto do envelope e igual nos tres destinos');
SELECT pg_temp.exige((SELECT o.origem = 'promo_champions' FROM public.outbox o JOIN ev ON ev.id = o.evento_id
 WHERE ev.origem = 'promo_champions'), 'a outbox nao muda');

-- Recusa de um destino: fica em erro, com motivo e nova tentativa; os outros seguem.
SELECT public.eventos_finalizar(l.evento_id, l.destino, l.destino <> 'supply',
       CASE WHEN l.destino = 'supply' THEN 'http_422:{"erro":"recusado"}' END) FROM lote l;
SELECT pg_temp.exige((SELECT bool_and(e.status = 'erro' AND e.entregue_em IS NULL AND e.ultimo_erro LIKE 'http_422%'
       AND e.proxima_tentativa_em > now()) FROM public.outbox_entregas e WHERE e.destino = 'supply' AND e.evento_id IN (SELECT id FROM ev)),
       'recusa nao conta como entrega');
SELECT pg_temp.exige((SELECT bool_and(e.status = 'entregue') FROM public.outbox_entregas e
 WHERE e.destino <> 'supply' AND e.evento_id IN (SELECT id FROM ev)), 'os outros destinos seguem');

-- Destino desligado nao sai, mesmo com entrega vencida.
UPDATE public.outbox_entregas SET proxima_tentativa_em = now() WHERE destino = 'supply' AND evento_id IN (SELECT id FROM ev);
UPDATE public.evento_destinos SET ativo = false WHERE nome = 'supply';
SELECT pg_temp.exige((SELECT NOT EXISTS (SELECT 1 FROM jsonb_array_elements(public.eventos_reservar_lote(100)) x
 WHERE x->>'destino' = 'supply')), 'desligado nao sai');

-- Sem permissao.
SELECT pg_temp.exige(NOT has_function_privilege('authenticated', 'public.eventos_reservar_lote(integer)', 'EXECUTE')
   AND NOT has_function_privilege('anon', 'public.eventos_reservar_lote(integer)', 'EXECUTE')
   AND has_function_privilege('service_role', 'public.eventos_reservar_lote(integer)', 'EXECUTE'), 'so o service_role reserva');

SELECT 'origem_do_envelope_para_o_supply: OK' AS result;
ROLLBACK;
