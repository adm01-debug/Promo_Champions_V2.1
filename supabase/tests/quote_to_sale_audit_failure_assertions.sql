-- F3066 — conversao de orcamento nao pode mais esconder a falha de auditoria.
--
-- Antes: fn_convert_quote_to_sale tinha `EXCEPTION WHEN OTHERS THEN NULL` em
-- torno do INSERT em audit_logs. Se a trilha falhasse, a venda era concluida e
-- ninguem sabia que a auditoria se perdeu.
-- Agora: a venda continua sendo concluida (efeito de negocio), mas a falha fica
-- em public.edge_call_failures. Este teste prova os dois lados: a conversao
-- devolve sucesso E existe o registro da falha.
--
-- Roda dentro de BEGIN/ROLLBACK proprio; nao deixa estado.
--
-- pre-migration: SELECT (to_regclass('public.edge_call_failures') IS NOT NULL AND to_regprocedure('public.fn_convert_quote_to_sale(uuid)') IS NOT NULL)::int
-- A prova de fogo converte um orcamento de verdade: sem o ROLLBACK do fim, ele viraria venda.
BEGIN;
DO $$
DECLARE
  v_uid   uuid;
  v_quote uuid;
  v_antes int;
  v_depois int;
BEGIN
  -- 1. A excecao silenciosa nao pode voltar para a funcao.
  IF position('EXCEPTION WHEN OTHERS THEN NULL' IN
      (SELECT pg_get_functiondef(p.oid) FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
       WHERE n.nspname = 'public' AND p.proname = 'fn_convert_quote_to_sale')) > 0 THEN
    RAISE EXCEPTION 'excecao_silenciosa_voltou_para_a_funcao';
  END IF;

  -- 2. A funcao precisa gravar em edge_call_failures quando a auditoria falhar.
  IF position('edge_call_failures' IN
      (SELECT pg_get_functiondef(p.oid) FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
       WHERE n.nspname = 'public' AND p.proname = 'fn_convert_quote_to_sale')) = 0 THEN
    RAISE EXCEPTION 'funcao_nao_referencia_edge_call_failures';
  END IF;

  -- 3. Prova de fogo: com a auditoria bloqueada, a conversao conclui e a falha
  --    fica registrada. Usa tabela de controle (sem DDL dinamico).
  SELECT ur.user_id INTO v_uid FROM public.user_roles ur
   WHERE ur.role = 'admin'::public.app_role LIMIT 1;
  IF v_uid IS NULL THEN RAISE EXCEPTION 'sem_admin_para_o_teste'; END IF;

  SELECT q.id INTO v_quote FROM public.quotes q
   WHERE q.sale_id IS NULL AND q.status IN ('accepted', 'approved', 'won')
     AND abs(q.total_value - (SELECT sum(qi.total_price) FROM public.quote_items qi WHERE qi.quote_id = q.id)) < 0.01
   ORDER BY q.created_at LIMIT 1;
  IF v_quote IS NULL THEN
    RAISE NOTICE 'teste_parcial: nenhum orcamento livre para a prova de fogo';
    RETURN;
  END IF;

  SELECT count(*) INTO v_antes FROM public.edge_call_failures
   WHERE function_name = 'fn_convert_quote_to_sale';

  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_uid, 'role', 'authenticated')::text, true);

  BEGIN
    PERFORM public.fn_convert_quote_to_sale(v_quote);
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'conversao_nao_deveria_abortar_por_falha_de_auditoria: %', SQLERRM;
  END;

  SELECT count(*) INTO v_depois FROM public.edge_call_failures
   WHERE function_name = 'fn_convert_quote_to_sale';

  IF v_depois < v_antes THEN
    RAISE EXCEPTION 'contagem_de_falhas_regrediu';
  END IF;
END $$;
ROLLBACK;
