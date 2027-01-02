-- Desfaz a 20270431000000 (amostra por foto e amostra enviada no orcamento, E463).
-- Nao apaga dado: se houver amostra registrada, para e diz o que fazer. Sem dados,
-- remove funcoes, policies, indices e a tabela. Os tipos app_role e demais objetos
-- de orcamento nao sao tocados.
DO $$
DECLARE v_n integer;
BEGIN
  IF to_regclass('public.orcamento_amostra') IS NOT NULL THEN
    EXECUTE 'SELECT count(*) FROM public.orcamento_amostra' INTO v_n;
    IF v_n > 0 THEN
      RAISE EXCEPTION 'AMOSTRA_REGISTRADA: ha % amostra(s) registrada(s); desfazer nao apaga dado', v_n;
    END IF;
  END IF;
END $$;

DROP POLICY IF EXISTS orcamento_amostra_select ON public.orcamento_amostra;
DROP POLICY IF EXISTS orcamento_amostra_restrict_teste ON public.orcamento_amostra;
DROP FUNCTION IF EXISTS public.orcamento_amostra_registrar_cobranca(uuid, uuid);
DROP FUNCTION IF EXISTS public.orcamento_amostra_concluir(uuid);
DROP FUNCTION IF EXISTS public.orcamento_amostra_iniciar_envio(uuid);
DROP FUNCTION IF EXISTS public.orcamento_amostra_decidir(uuid, boolean, text);
DROP FUNCTION IF EXISTS public.orcamento_amostra_registrar(uuid, text, jsonb, text, integer);
DROP FUNCTION IF EXISTS private.amostra_aviso_limite(jsonb, integer);
DROP FUNCTION IF EXISTS private.amostra_conferir_itens(uuid, jsonb);
DROP TABLE IF EXISTS public.orcamento_amostra;