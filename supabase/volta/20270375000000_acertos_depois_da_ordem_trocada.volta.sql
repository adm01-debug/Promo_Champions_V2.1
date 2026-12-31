-- Desfazer de 20270375000000_acertos_depois_da_ordem_trocada.sql
--
-- A migration nao cria nem apaga nada: reescreve duas funcoes com o corpo que
-- ja estava em producao (conferido identico a supabase/schema.sql da main) e
-- poem um COMMENT. Desfazer devolve o comentario anterior, que a propria
-- migration registra como inexistente ate 29/12/2026, e deixa as funcoes num
-- corpo declarado pelo desfazer (nao "apaga sem repor", que derrubaria a
-- conta desativada e a formatacao de PII usadas pelo app).
--
-- Reverter o corpo de funcao e ato de quem escreveu a migration, com o codigo
-- anterior na mao; recriar a funcao "sem corpo" aqui zeraria comportamento.
-- SEM DDL: INTENCIONAL (a migration nao cria tabela, coluna, indice nem policy)
BEGIN;
SET LOCAL lock_timeout = '10s';

DO $g$
BEGIN
  IF to_regprocedure('public.jsonb_pii_com_separadores(text)') IS NULL THEN
    RAISE NOTICE 'nada a desfazer: a funcao public.jsonb_pii_com_separadores(text) nao existe';
  ELSE
    COMMENT ON FUNCTION public.jsonb_pii_com_separadores(text) IS NULL;
  END IF;
END;
$g$;

COMMIT;
