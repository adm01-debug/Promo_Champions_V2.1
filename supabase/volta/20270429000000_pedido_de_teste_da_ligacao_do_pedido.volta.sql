-- Desfaz 20270429000000: fecha a saida e cancela o pedido TESTE-E270-3. Nao apaga nada.
-- Fecha antes de cancelar: assim o cancelamento fica retido e nao vai para nenhum sistema.
-- As tarefas que nasceram nos outros sistemas se encerram pela tela de cada um.
BEGIN;
SET LOCAL lock_timeout = '10s';

SELECT private.pedido_teste_fechar_saida('TESTE-E270-3', 'desfazer 20270429000000');
UPDATE public.orders SET status = 'cancelled', cancellation_reason = 'Pedido de teste encerrado'
 WHERE quote_id = 'e2700000-0000-4000-8000-000000000013' AND status <> 'cancelled';

COMMIT;
