-- Dois crons falham 100% das execucoes com 401 — e um deles desde 25/11.
--
-- CAUSA (medida em producao em 02/12/2026)
--
-- Dos 50 jobs em cron.job, exatamente DOIS chamam a edge function direto por
-- net.http_post mandando so `Content-Type` e `apikey` (a anon_key):
--
--   job 21  deal-risk-digest-daily   '0 11 * * *'
--   job 26  email-bulk-retry-15min   '1-59/15 * * * *'
--
-- Sem `Authorization: Bearer <service_role>` e sem `X-Cron-Secret`, as duas
-- functions recusam: `_shared/cron-request-auth.ts:11-22` autoriza por
-- service_role no Authorization OU pelo X-Cron-Secret conferido contra
-- `_internal_secrets.coaching_cron_secret`; sem nenhum dos dois devolve false, e
-- dai `deal-risk-digest/index.ts:105-117` responde 401 {"error":"unauthorized"}.
-- A `email-bulk-retry` cai no fallback de admin e o getUserClient lanca
-- `missing_bearer_token`, com o mesmo 401. `config.toml:27-31` tem
-- verify_jwt=false nas duas, ou seja o 401 e do codigo, nao do gateway.
--
-- PROVA, nao inferencia: na janela de retencao do pg_net de hoje (07:25–13:24
-- UTC), `net._http_response` tem 25 respostas 401, todas com corpo
-- {"error":"unauthorized"}. Delas, 24 caem em minuto ≡ 1 (mod 15) — exatamente
-- a agenda '1-59/15' do job 26 — e 1 as 11:00:00.166, doze milissegundos depois
-- do run do job 21 registrado em cron.job_run_details as 11:00:00.154. Nenhum
-- outro job do sistema produz 401. O `succeeded` do pg_cron e falso-positivo:
-- net.http_post so enfileira; o desfecho real esta em net._http_response.
--
-- COMO O JOB 26 REGREDIU
-- `20260910153000_reconcile_operational_edge_crons.sql:109-115` ja o agendava
-- com trigger_internal_edge_job. A `20261125110000` (espalhar schedules) diz no
-- comentario que "o comando original de cada job e preservado abaixo", mas
-- colou de volta o net.http_post antigo nas linhas 27-32 — enquanto os vizinhos
-- do mesmo arquivo usam trigger_internal_edge_job. Como cron.schedule com
-- jobname existente ATUALIZA no lugar, a regressao entrou sem erro nenhum. Foi
-- o mesmo mecanismo que preservou o jobid 26, o que tambem prova que este
-- conserto pode ser um cron.schedule simples.
-- Para o job 21, o caminho pelo qual producao divergiu do repo NAO foi
-- reconstruido: a 20260910153000 o agenda certo e nunca foi emendada.
--
-- O QUE ESTE ARQUIVO **NAO** FAZ, DE PROPOSITO
--
-- 1. Nao mexe na allowlist. `public.trigger_internal_edge_job` em producao tem
--    28 nomes e JA inclui 'deal-risk-digest' e 'email-bulk-retry' (ultima
--    definicao na main: 20261201234500_winloss_webhook_outbox.sql:284-285).
--    Basta os crons passarem a chamar a funcao, que monta Authorization +
--    X-Cron-Secret dentro de post_internal_edge_job.
-- 2. Nao recria `internal_edge_job_timeout_ms`. Recriar essa funcao aqui
--    apagaria clausulas WHEN que outras PRs abertas acrescentam — a #884 soma
--    'webhook-outbox-drain' na versao 20261202130000, que aplica ANTES desta.
--    Um CREATE OR REPLACE com a lista de hoje seria lost update silencioso, e o
--    job que a propria #884 cria passaria a estourar o timeout padrao. As duas
--    functions deste conserto ficam no ELSE de 5000 ms, que e o suficiente:
--    post_internal_edge_job dispara por pg_net e nao espera a resposta.
--
-- EFEITO ESPERADO, SEM PROMETER MAIS DO QUE ENTREGA
-- O alerta diario de negocios em risco nunca chegou a ninguem: zero
-- notificacoes do tipo 'deal_risk_digest' em 9.693 notificacoes na tabela. Ha
-- conteudo para alertar — 73 negocios com health_score < 50 fora de won/lost,
-- de 6 vendedores, somando R$ 362.391,81 de pipeline. Mas o 401 nao era o unico
-- defeito: `deal-risk-digest/index.ts` pedia a coluna `salespeople.user_id`,
-- que NAO EXISTE (e `auth_user_id`), e o chunkedIn com parallel:true lanca
-- nesse erro, fora de try/catch — o digest quebrava com 500 antes de criar
-- notificacao. O conserto da function vai no mesmo PR deste arquivo; sem ele
-- este cron passaria a autenticar e continuaria entregando nada.
-- Para a email-bulk-retry o dano e latente, nao realizado:
-- `public.email_bulk_drafts` tem 0 linhas, entao hoje nao ha e-mail preso.
-- E o digest sai como notificacao no app, nao no Slack:
-- SLACK_DIGEST_WEBHOOK_URL nao esta entre os 19 secrets do projeto e
-- `deal-risk-digest/index.ts:35-36` retorna sem tentar quando ela falta.
--
-- Os minutos sao os mesmos de hoje, para nao somar ao pico de startup que a
-- 20261125110000 justamente espalhou.
--
-- Verificacao depois de aplicar:
--   select jobid, jobname, schedule, command from cron.job
--    where jobname in ('deal-risk-digest-daily','email-bulk-retry-15min');
--   -- esperado: command = SELECT public.trigger_internal_edge_job('<nome>');
--
--   -- e, apos o proximo ciclo (minuto :01, :16, :31 ou :46):
--   select status_code, count(*) from net._http_response
--    where created > now() - interval '20 minutes' group by 1;
--   -- esperado: nenhum 401 novo
--   select count(*) from public.notifications where type = 'deal_risk_digest';
--   select now() as server_time;

DO $$
BEGIN
  PERFORM cron.unschedule('deal-risk-digest-daily')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'deal-risk-digest-daily');
  PERFORM cron.schedule(
    'deal-risk-digest-daily',
    '0 11 * * *',
    'SELECT public.trigger_internal_edge_job(''deal-risk-digest'');'
  );

  PERFORM cron.unschedule('email-bulk-retry-15min')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'email-bulk-retry-15min');
  PERFORM cron.schedule(
    'email-bulk-retry-15min',
    '1-59/15 * * * *',
    'SELECT public.trigger_internal_edge_job(''email-bulk-retry'');'
  );
END;
$$;
