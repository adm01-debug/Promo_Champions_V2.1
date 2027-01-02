-- Desfazer de 20270427000000_devolucao_ou_troca_do_cliente.sql (E491).
--
-- Casos registrados NUNCA sao apagados: se houver qualquer linha nas tabelas novas, o
-- desfazer para com mensagem e deixa tudo como esta. Sem dados, tira funcoes, policies e
-- tabelas. Para desfazer mesmo com casos, o dono decide a mao (exportar/arquivar antes).
BEGIN;
SET LOCAL lock_timeout = '10s';

DO $g$
DECLARE
  v_casos   bigint;
  v_itens   bigint;
  v_frentes bigint;
  v_hist    bigint;
BEGIN
  IF to_regclass('public.devolucao_caso') IS NULL THEN
    RAISE NOTICE 'nada a desfazer: tabelas da E491 nao existem';
    RETURN;
  END IF;
  -- Trava antes de contar: caso em gravacao termina primeiro, e nenhum novo entra ate o COMMIT.
  LOCK TABLE public.pedido_fato, public.devolucao_caso, public.devolucao_item,
             public.devolucao_frente, public.devolucao_historico IN ACCESS EXCLUSIVE MODE;
  SELECT count(*) INTO v_casos FROM public.devolucao_caso;
  SELECT count(*) INTO v_itens FROM public.devolucao_item;
  SELECT count(*) INTO v_frentes FROM public.devolucao_frente;
  SELECT count(*) INTO v_hist FROM public.devolucao_historico;
  IF v_casos + v_itens + v_frentes + v_hist > 0 THEN
    RAISE EXCEPTION '[COM_HISTORICO] Existem casos de devolucao/troca registrados (% casos, % itens, % frentes, % historico). O desfazer para para preservar os dados.',
      v_casos, v_itens, v_frentes, v_hist USING ERRCODE = 'check_violation';
  END IF;
END;
$g$;

DROP FUNCTION IF EXISTS public.devolucao_detalhar(uuid);
DROP FUNCTION IF EXISTS public.devolucao_listar(uuid);
DROP FUNCTION IF EXISTS public.devolucao_mudar_situacao(uuid, text, text, integer, text);
DROP TRIGGER IF EXISTS trg_devolucao_recebida_do_estoque ON public.pedido_fato;
DROP FUNCTION IF EXISTS private.tg_devolucao_recebida_do_estoque();
DROP FUNCTION IF EXISTS private.devolucao_encerrar_se_pronta(uuid, uuid);
DROP FUNCTION IF EXISTS public.devolucao_abrir(uuid, text, jsonb, text, text, text, boolean);
DROP FUNCTION IF EXISTS private.devolucao_situacoes_validas(text, text);
DROP TABLE IF EXISTS public.devolucao_historico;
DROP TABLE IF EXISTS public.devolucao_frente;
DROP TABLE IF EXISTS public.devolucao_item;
DROP TABLE IF EXISTS public.devolucao_caso;

COMMIT;
