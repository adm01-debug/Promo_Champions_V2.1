-- types-drift: pre-migration
-- Destino do Financeiro para `pedido.formalizado`, cadastrado DESLIGADO (E270, roteiro 20).
--
-- Causa: o aviso de pedido formalizado nao tem para onde ir no Finance; o destino nem existe.
-- O roteiro 20 do E270 fazia isto por SELECT no banco de producao, o que deixa a regra fora do
-- repositorio. Aqui ela nasce versionada, desligada e sem tocar em nada que ja esteja no ar.
--
-- 1. Uma linha em `public.evento_destinos` com os mesmos campos do roteiro: recebe so
--    `pedido.formalizado`, 7 tentativas (o padrao do kit) e `ativo = false`.
-- 2. `url` e provisoria de proposito (o gate de migrations proibe a do projeto): o despachante
--    pula destino desligado. Ao ligar, o dono da URL publica o endereco real.
-- 3. `segredo_env` guarda so o NOME da variavel (`PROMO_EVENTOS_FINANCE`); o valor fica na edge.
-- SEM DDL: INTENCIONAL
-- 4. Nao reescreve destino que ja exista: se a linha ja estiver la, fica como esta.
-- 5. Ligar e testar a rota e ato separado, depois que o Finance confirmar a regra R-13
--    (`eventos_destino_ativar('finance', true)` e `eventos_rota_testar('promo_champions','finance')`,
--    roteiro 21). Desfazer: `supabase/volta/20270387000000_...`.

BEGIN;
SET LOCAL lock_timeout = '10s';

INSERT INTO public.evento_destinos (nome, url, tipos, segredo_env, nome_chave, ativo, max_tentativas)
SELECT 'finance', 'https://placeholder.invalid/eventos-inbox', ARRAY['pedido.formalizado'],
       'PROMO_EVENTOS_FINANCE', 'ativa', false, 7
 WHERE NOT EXISTS (SELECT 1 FROM public.evento_destinos WHERE nome = 'finance');

COMMIT;

-- DOWN MIGRATION (Rollback):
-- DELETE FROM public.evento_destinos WHERE nome = 'finance' AND NOT ativo;
