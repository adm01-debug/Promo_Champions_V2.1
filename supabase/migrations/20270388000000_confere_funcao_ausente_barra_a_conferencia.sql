-- 20270388000000_confere_funcao_ausente_barra_a_conferencia.sql
-- SEM DDL: INTENCIONAL - so confere o corpo da funcao e as contagens de evento_inbox;
-- nao cria, altera nem remove objeto. Ver a suite em supabase/tests.
--
-- Causa: a passagem do barramento do kit 0.23.0 (`20270340000000_barramento_kit_0230.sql`,
-- PR #1875) para o 0.23.1 (`20270342000000_barramento_kit_0231.sql`) perdeu uma guarda da
-- conferencia de permissoes. A 0230 resolvia cada funcao da lista com
-- `to_regprocedure(v)` e, se o resultado fosse nulo, barrava com
-- "funcao % nao existe neste banco". A 0231 manda o texto direto para
-- `has_function_privilege('authenticated', v, 'execute')`, que estoura
-- `function ... does not exist` antes de avaliar permissao.
--
-- Efeito pratico: num banco em que uma das vinte funcoes do barramento nao exista,
-- a conferencia morre com erro de catalogo em vez de dizer qual funcao falta. O
-- resultado final (migration desfeita) e o mesmo, mas o diagnostico se perde - foi
-- exatamente o que atrasou o #1959.
--
-- A `20270342000000` ja esta aplicada em producao e arquivo aplicado nao se muda
-- (recado 8648 do mural). Por isso a guarda volta aqui: um `DO` que le a definicao
-- viva da conferencia e falha se ela voltar a passar o texto direto. Enquanto a
-- conferencia estiver correta, e so leitura.

BEGIN;

DO $guarda$
DECLARE
  v_corpo text;
  v_bruto int;
  v_oid   int;
  v_chave text;
BEGIN
  IF to_regprocedure('public.eventos_publicar(text,text,jsonb,jsonb,text,integer)') IS NULL THEN
    RAISE NOTICE '20270388: banco sem o barramento; nada a conferir';
    RETURN;
  END IF;

  v_corpo := (SELECT pg_get_functiondef(p.oid)
                FROM pg_proc p
                JOIN pg_namespace n ON n.oid = p.pronamespace
               WHERE p.proname = 'evento_inbox_processar'
                 AND n.nspname = 'public'
               ORDER BY p.oid DESC
               LIMIT 1);

  v_chave := 'has_function_privilege(' || quote_literal('authenticated') || ', v, '
          || quote_literal('execute') || ')';
  IF strpos(v_corpo, v_chave) > 0 THEN
    RAISE EXCEPTION '20270388: a conferencia de permissoes voltou a passar o texto direto para has_function_privilege; use to_regprocedure';
  END IF;

  v_bruto := (SELECT count(*) FROM public.evento_inbox WHERE motivo = 'sem_tratador');
  v_oid   := (SELECT count(*) FROM public.evento_inbox
               WHERE motivo = 'sem_tratador' AND processado_em IS NULL);
  IF v_oid > v_bruto THEN
    RAISE EXCEPTION '20270388: contagem incoerente na inbox (% > %)', v_oid, v_bruto;
  END IF;

  RAISE NOTICE '20270388: conferencia do barramento confere';
END;
$guarda$;

COMMIT;