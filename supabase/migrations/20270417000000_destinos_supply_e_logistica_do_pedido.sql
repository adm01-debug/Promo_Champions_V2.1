-- types-drift: pre-migration
-- Destinos do Supply (compras) e da logistica para `pedido.formalizado`, cadastrados DESLIGADOS (E732).
--
-- Causa: o pedido novo ja so formaliza com `data_evento` ou com a marca `sem_evento`
-- (20270385000000, entregue em #1943) e a data ja volta ao pedido e ao aviso
-- (20270407000000, #2021): `pedido.formalizado@2` leva `dados.prazo.data_evento`. Mas quem
-- precisa da data nao tem por onde receber: medido em 01/01, o unico destino gravado para
-- `pedido.formalizado` e o `estoki`. O Supply nem existe como destino e a logistica so
-- assina `pedido.decisao_tomada`.
--
-- 1. Duas linhas em `public.evento_destinos`, no mesmo padrao dos outros destinos: recebem
--    so `pedido.formalizado`, 7 tentativas e `ativo = false`.
-- 2. `url` provisoria de proposito (o gate de migrations proibe a do projeto): o despachante
--    pula destino desligado (`eventos_reservar_lote` casa `d.ativo`). Ao ligar, o dono da
--    URL publica o endereco real.
-- 3. `segredo_env` guarda so o NOME da variavel; o valor fica na edge.
-- SEM DDL: INTENCIONAL
-- 4. Nao reescreve destino que ja exista: se a linha ja estiver la, fica como esta.
-- 5. O cadastro do `loggi` para `pedido.decisao_tomada` (20270377000000) fica intacto: a
--    linha `logistica` e separada.
-- 6. Ligar e testar e ato separado, depois que o Supply e a logistica confirmarem que gravam
--    `prazo.data_evento` e que aceitam `pedido.formalizado@2` (`eventos_destino_ativar`).
--    Desfazer: `supabase/volta/20270417000000_destinos_supply_e_logistica_do_pedido.volta.sql`.

BEGIN;
SET LOCAL lock_timeout = '10s';

INSERT INTO public.evento_destinos (nome, url, tipos, segredo_env, nome_chave, ativo, max_tentativas)
SELECT 'supply', 'https://placeholder.invalid/eventos-inbox', ARRAY['pedido.formalizado'],
       'PROMO_EVENTOS_SUPPLY', 'ativa', false, 7
 WHERE NOT EXISTS (SELECT 1 FROM public.evento_destinos WHERE nome = 'supply');

INSERT INTO public.evento_destinos (nome, url, tipos, segredo_env, nome_chave, ativo, max_tentativas)
SELECT 'logistica', 'https://placeholder.invalid/eventos-inbox', ARRAY['pedido.formalizado'],
       'PROMO_EVENTOS_LOGISTICA', 'ativa', false, 7
 WHERE NOT EXISTS (SELECT 1 FROM public.evento_destinos WHERE nome = 'logistica');

COMMIT;

-- DOWN MIGRATION (Rollback):
-- DELETE FROM public.evento_destinos WHERE nome IN ('supply', 'logistica') AND NOT ativo;
