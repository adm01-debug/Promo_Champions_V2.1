-- Desfazer de 20270388000000_confere_funcao_ausente_barra_a_conferencia.sql
--
-- A migration so LE a definicao de `public.evento_inbox_processar` e duas contagens
-- de `public.evento_inbox`. Nao cria, nao altera e nao apaga nada. Nao ha o que
-- desfazer, e derrubar a funcao ou a inbox seria a regressao.
BEGIN;
DO $g$
BEGIN
  RAISE NOTICE 'nada a desfazer: 20270388 so conferiu, nao alterou dado nem funcao';
END;
$g$;
COMMIT;