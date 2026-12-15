-- ============================================================================
-- D080: o botao "Reiniciar" do painel de queries dizia "estatisticas
-- reiniciadas" mesmo quando o reset falhava.
--
-- CAUSA
-- public.admin_reset_query_stats() (20261219330000) envolve o
-- pg_stat_statements_reset() num bloco BEGIN/EXCEPTION que grava 'failed'
-- em maintenance_log e RETORNA normalmente. Isso e correto para um job de
-- cron anonimo, mas esta funcao e chamada por botao de admin: o RPC volta
-- `data: null, error: null` mesmo na falha, e TopQueriesPanel.tsx:63-66
-- exibe o toast de sucesso. O admin acha que zerou o contador e continua
-- vendo o acumulado.
--
-- O QUE MUDA
-- Só para esta funcao: continua gravando a linha 'failed' em
-- maintenance_log (o registro que o painel de saude operacional le) e
-- passa a RELANCAR a excecao com RAISE, para o usuario receber o erro.
-- Aqui o RE-RAISE funciona: a excecao e levantada FORA do bloco de
-- excecao, depois do INSERT, entao o statement aborta apenas o trabalho
-- do reset — a linha em maintenance_log pertence a transacao do chamador
-- (RPC autenticado, que faz commit) e e preservada.
-- As outras 3 funcoes (detect_slow_queries, fn_cleanup_webhook_dedupe,
-- purge_old_telemetry) ficam como estao: sao chamadas por cron.
--
-- RISCO
-- Baixo. Mesma assinatura (RETURNS void), mesmas permissoes. Mudanca de
-- comportamento apenas no caminho de falha, que hoje e silencioso.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_reset_query_stats()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_erro text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'access denied' USING ERRCODE = '42501';
  END IF;

  BEGIN
    PERFORM extensions.pg_stat_statements_reset();
    INSERT INTO public.maintenance_log(job_name, status, completed_at, metadata)
    VALUES ('pg_stat_statements_reset', 'completed', now(),
            jsonb_build_object('reset_by', auth.uid()));
  EXCEPTION WHEN OTHERS THEN
    v_erro := SQLERRM;
    INSERT INTO public.maintenance_log(job_name, status, completed_at, error_message, metadata)
    VALUES ('pg_stat_statements_reset', 'failed', now(), v_erro,
            jsonb_build_object('reset_by', auth.uid()));
  END;

  -- Fora do bloco: o chamador precisa saber que o reset nao aconteceu.
  IF v_erro IS NOT NULL THEN
    RAISE EXCEPTION 'falha ao reiniciar as estatisticas de queries: %', v_erro;
  END IF;
END;
$function$;

COMMENT ON FUNCTION public.admin_reset_query_stats() IS
  'Zera pg_stat_statements. Diferente dos jobs de cron, propaga a falha ao chamador (D080) depois de registrar em maintenance_log.';