-- types-drift: pre-migration
-- Destino do Departamento Pessoal para o percentual de comissao, cadastrado DESLIGADO (E264).
--
-- Causa: o Champions ja sabe ler o percentual por vigencia (`private.comissao_percentual_dp`,
-- 20270338000000 e 20270341000000) e ja trata `comissao.percentual.definido` e
-- `colaborador.*`, mas os eventos do DP nao tem por onde chegar: nao existe destino
-- `dp` em `public.evento_destinos`. O DP publica 8% a 12% por pessoa/cargo; sem este
-- canal, todo mundo fica no padrao de 4%.
--
-- 1. Uma linha em `public.evento_destinos` com os mesmos campos dos outros destinos: recebe
--    os avisos de colaborador, de comissao e de acesso, 7 tentativas e `ativo = false`.
-- 2. `url` provisoria de proposito (o gate de migrations proibe a do projeto): o despachante
--    pula destino desligado. Ao ligar, o dono da URL publica o endereco real.
-- 3. `segredo_env` guarda so o NOME da variavel (`PROMO_EVENTOS_DP`); o valor fica na edge.
-- SEM DDL: INTENCIONAL
-- 4. Nao reescreve destino que ja exista: se a linha ja estiver la, fica como esta.
-- 5. Ligar e testar e ato separado, depois que o DP confirmar que publica estes tipos para o
--    Champions (`eventos_destino_ativar('dp', true)` e `eventos_rota_testar('promo_champions','dp')`).
--    Desfazer: `supabase/volta/20270388000000_destino_dp_da_comissao.volta.sql`.

BEGIN;
SET LOCAL lock_timeout = '10s';

INSERT INTO public.evento_destinos (nome, url, tipos, segredo_env, nome_chave, ativo, max_tentativas)
SELECT 'dp', 'https://placeholder.invalid/eventos-inbox',
       ARRAY['colaborador.criado', 'colaborador.atualizado', 'colaborador.desligado',
             'comissao.percentual.definido', 'acesso.revogar', 'acesso.provisionar'],
       'PROMO_EVENTOS_DP', 'ativa', false, 7
 WHERE NOT EXISTS (SELECT 1 FROM public.evento_destinos WHERE nome = 'dp');

COMMIT;

-- DOWN MIGRATION (Rollback):
-- DELETE FROM public.evento_destinos WHERE nome = 'dp' AND NOT ativo;