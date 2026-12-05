-- Bitrix24 não faz parte do ecossistema: nenhum job do pg_cron pode chamá-lo.
-- pre-migration: SELECT CASE WHEN (SELECT count(*) FROM cron.job WHERE command ILIKE '%bitrix%') = 0 THEN 1 ELSE 0 END
-- Somente leitura.
DO $t$
DECLARE
  v_n integer;
BEGIN
  SELECT count(*) INTO v_n FROM cron.job WHERE command ILIKE '%bitrix%';
  IF v_n <> 0 THEN
    RAISE EXCEPTION 'cron_ainda_chama_bitrix_%_job', v_n;
  END IF;

  -- A allowlist vive em public.internal_edge_job_allowlist desde a
  -- 20261209015000; checar a definicao da funcao nao prova mais nada.
  SELECT count(*) INTO v_n
  FROM public.internal_edge_job_allowlist
  WHERE function_name = 'bitrix24-sync';
  IF v_n <> 0 THEN
    RAISE EXCEPTION 'allowlist_de_jobs_internos_ainda_aceita_bitrix24_sync';
  END IF;
END
$t$;
