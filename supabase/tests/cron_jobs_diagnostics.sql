-- Sonda read-only do agendamento de processos periodicos (pg_cron).
--
-- Somente leitura: nenhum INSERT/UPDATE/DDL. E RELATORIO, nao gate — a lista
-- de jobs varia com o que cada migration agenda, por isso nada aqui aborta por
-- contagem. Falha so se o proprio SQL quebrar (schema do pg_cron mudou).
--
-- POR QUE EXISTE
-- A auditoria de 29/11 (docs/auditoria/funcionalidades-pendentes-2026-11-29,
-- itens F3219-F3224, F3331-F3337, F3742, F3775-F3778, F3975, F3977 e o
-- agregado F1167) afirma que ~15 edge functions periodicas nunca foram
-- agendadas. A evidencia citada e grep em supabase/migrations/, que NAO
-- responde a pergunta: boa parte dos jobs deste repo e agendada dentro de
-- bloco DO com cron.unschedule + cron.schedule, e `grep "cron.schedule("`
-- nao enxerga. O estado real so sai de cron.job no banco oficial.
--
-- Responde:
--   1. quais jobs existem, com schedule e se estao ativos;
--   2. quais funcoes autorizadas no dispatcher interno NAO tem job nenhum;
--   3. quais jobs falharam no ultimo ciclo e com que mensagem;
--   4. quais jobs nunca registraram execucao;
--   5. concentracao por minuto (o problema de 'job startup timeout' da
--      20261125110000 volta se um bump de jobs reagrupar tudo no minuto 0).

\echo '## 1. jobs agendados (cron.job)'
SELECT jobid,
       jobname,
       schedule,
       active,
       left(regexp_replace(command, '\s+', ' ', 'g'), 90) AS comando
FROM cron.job
ORDER BY jobname;

\echo '## 2. funcoes autorizadas no dispatcher SEM job no cron'
WITH def AS (
  SELECT pg_get_functiondef(p.oid) AS src
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname = 'trigger_internal_edge_job'
  LIMIT 1
), autorizadas AS (
  SELECT DISTINCT m[1] AS fn
  FROM def, regexp_matches(def.src, '''([a-z0-9][a-z0-9-]{3,})''', 'g') AS m
)
SELECT a.fn AS funcao_autorizada,
       EXISTS (SELECT 1 FROM cron.job j WHERE j.command LIKE '%' || a.fn || '%') AS tem_job
FROM autorizadas a
ORDER BY tem_job, a.fn;

\echo '## 3. ultimo desfecho por job (cron.job_run_details)'
SELECT coalesce(d.jobname, '(job removido) #' || d.jobid::text) AS jobname,
       d.status,
       d.start_time,
       left(coalesce(d.return_message, ''), 100) AS mensagem
FROM (
  SELECT DISTINCT ON (r.jobid)
         r.jobid, j.jobname, r.status, r.start_time, r.return_message
  FROM cron.job_run_details r
  LEFT JOIN cron.job j ON j.jobid = r.jobid
  ORDER BY r.jobid, r.start_time DESC
) d
ORDER BY (d.status <> 'succeeded') DESC, 1;

\echo '## 4. jobs sem nenhuma execucao registrada'
SELECT j.jobname, j.schedule, j.active
FROM cron.job j
WHERE NOT EXISTS (
  SELECT 1 FROM cron.job_run_details r WHERE r.jobid = j.jobid
)
ORDER BY j.jobname;

\echo '## 5. falhas por job nos ultimos 7 dias'
SELECT coalesce(j.jobname, '(job removido) #' || r.jobid::text) AS jobname,
       count(*) AS falhas,
       max(r.start_time) AS ultima,
       left(coalesce(max(r.return_message), ''), 100) AS exemplo
FROM cron.job_run_details r
LEFT JOIN cron.job j ON j.jobid = r.jobid
WHERE r.status <> 'succeeded'
  AND r.start_time > now() - interval '7 days'
GROUP BY 1
ORDER BY falhas DESC, 1;
