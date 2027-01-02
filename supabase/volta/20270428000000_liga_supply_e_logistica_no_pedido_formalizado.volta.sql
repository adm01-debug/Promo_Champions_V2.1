-- Desfaz 20270428000000: desliga `supply` e `logistica` e devolve o endereco provisorio.
-- Nao apaga fato nem historico. O que ja esta na fila desses destinos fica parado enquanto desligados.
BEGIN;
SET LOCAL lock_timeout = '10s';

SELECT public.eventos_destino_salvar('supply', 'https://placeholder.invalid/eventos-inbox', ARRAY['pedido.formalizado'], 'PROMO_EVENTOS_SUPPLY', false, 7);
SELECT public.eventos_destino_salvar('logistica', 'https://placeholder.invalid/eventos-inbox', ARRAY['pedido.formalizado'], 'PROMO_EVENTOS_LOGISTICA', false, 7);

COMMIT;
