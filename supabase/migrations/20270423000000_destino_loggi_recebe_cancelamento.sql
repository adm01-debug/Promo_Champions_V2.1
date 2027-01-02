-- types-drift: pre-migration
-- E376: a Logistica tambem precisa saber do cancelamento, ou a parcial ja autorizada continua valendo la.
--
-- O cancelamento ja publica pedido.cancelado (20270353000000), mas o destino `loggi` so assinava a decisao.
-- So acrescenta o tipo: o destino continua como esta (desligado), sem url nem senha novas.
-- SEM DDL: INTENCIONAL
--
-- Volta: supabase/volta/20270423000000_destino_loggi_recebe_cancelamento.volta.sql

BEGIN;
SET LOCAL lock_timeout = '10s';

UPDATE public.evento_destinos
   SET tipos = array_append(tipos, 'pedido.cancelado')
 WHERE nome = 'loggi' AND NOT ('pedido.cancelado' = ANY (tipos));

COMMIT;
