-- Desfazer de 20270425000000_destino_loggi_recebe_cancelamento.sql
-- So tira o tipo da assinatura. Nao apaga evento nem entrega.

BEGIN;
SET LOCAL lock_timeout = '10s';

UPDATE public.evento_destinos SET tipos = array_remove(tipos, 'pedido.cancelado') WHERE nome = 'loggi';

COMMIT;
