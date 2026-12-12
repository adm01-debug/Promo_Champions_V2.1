-- Contrato: a allowlist de trigger_internal_edge_job mora na tabela.
--
-- Este teste impede a regressao que derrubou 12 jobs em producao duas vezes:
-- uma migration recriar a funcao com lista literal copiada de outra. Se a
-- funcao voltar a ter os nomes no corpo em vez de consultar
-- public.internal_edge_job_allowlist, o teste falha.
--
-- pre-migration: SELECT CASE WHEN to_regclass('public.internal_edge_job_allowlist') IS NOT NULL AND to_regprocedure('public.post_internal_edge_job(text,integer,integer)') IS NOT NULL THEN 1 ELSE 0 END
DO $t$
DECLARE
  v_def text;
  v_dispatch text;
BEGIN
  v_def := pg_get_functiondef('public.trigger_internal_edge_job(text)'::regprocedure);
  v_dispatch := pg_get_functiondef('public.post_internal_edge_job(text, integer, integer)'::regprocedure);

  IF position('internal_edge_job_allowlist' in v_def) = 0 THEN
    RAISE EXCEPTION 'trigger_internal_edge_job voltou a carregar a allowlist literal';
  END IF;

  -- Desde 20261219310000 o disparo e delegado ao dispatcher com retry, entao o
  -- http_post mora em post_internal_edge_job. O contrato aqui e que o caminho
  -- do trigger leve ao despacho — direto ou delegado —, nunca que ele suma.
  IF v_def !~* 'net\.http_post|post_internal_edge_job' THEN
    RAISE EXCEPTION 'trigger_internal_edge_job perdeu o despacho http_post';
  END IF;

  IF v_def !~* 'internal_edge_job_secrets_missing'
     AND v_dispatch !~* 'internal_edge_job_secrets_missing' THEN
    RAISE EXCEPTION 'trigger_internal_edge_job perdeu a checagem de segredos';
  END IF;

  IF v_dispatch !~* 'net\.http_post' THEN
    RAISE EXCEPTION 'post_internal_edge_job perdeu o despacho http_post';
  END IF;

  -- Todo job ativo que chama a funcao precisa estar na allowlist, senao o
  -- proximo disparo aborta com internal_edge_job_not_allowed.
  IF EXISTS (
    SELECT 1
    FROM cron.job j
    CROSS JOIN LATERAL regexp_matches(j.command, 'trigger_internal_edge_job\(''([^'']+)''\)') AS m
    LEFT JOIN public.internal_edge_job_allowlist a ON a.function_name = m[1]
    WHERE j.active AND a.function_name IS NULL
  ) THEN
    RAISE EXCEPTION 'job ativo fora da allowlist: %',
      (SELECT string_agg(m[1], ', ')
       FROM cron.job j
       CROSS JOIN LATERAL regexp_matches(j.command, 'trigger_internal_edge_job\(''([^'']+)''\)') AS m
       LEFT JOIN public.internal_edge_job_allowlist a ON a.function_name = m[1]
       WHERE j.active AND a.function_name IS NULL);
  END IF;

  RAISE NOTICE 'OK: allowlist vem da tabela e cobre todos os jobs ativos';
END
$t$;
