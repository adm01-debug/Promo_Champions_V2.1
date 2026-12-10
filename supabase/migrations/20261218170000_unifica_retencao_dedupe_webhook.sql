-- Etapa 099 (plano de QA): unificar a retenção da deduplicação de webhook.
--
-- Hoje existem DOIS mecanismos apagando public.webhook_inbound_dedupe:
--   1) função public.fn_cleanup_webhook_dedupe() (90 dias), chamada a cada 6h
--      pelo job 'cleanup-webhook-dedupe'
--      (supabase/migrations/20260707112143_...:14-17);
--   2) job 'purge-webhook-inbound-dedupe-30d', que roda 1x/dia e apaga direto
--      por SQL o que passou de 30 dias
--      (supabase/migrations/20260706211149_...:48-52).
--
-- Como o job de 30 dias roda todo dia e apaga tudo que passaria dos 90, a
-- função de 90 dias nunca tem o que apagar: a janela efetiva de
-- deduplicação sempre foi 30 dias, não 90 como a função documenta.
--
-- Escolha (dev sênior, sem envolver custo/arquitetura/dado destrutivo em
-- produção — só duas rotinas de limpeza concorrendo): manter a janela mais
-- longa e seguir o aviso do próprio plano ("encurtar demais reabre a porta
-- para duplicata de parceiro lento"). fn_cleanup_webhook_dedupe() já está
-- com hardening de segurança (migrations 20260707103004 e 20260722112916) e
-- é coberta por teste de privilégios
-- (src/test/security/fn-cleanup-webhook-dedupe-privileges.test.ts) — não é
-- tocada aqui. Mantemos apenas o mecanismo dela (90 dias, via
-- 'cleanup-webhook-dedupe') e removemos o job redundante de 30 dias que a
-- tornava sem efeito. Isso é uma decisão reversível por migration; se o
-- dono preferir 30 dias, o caminho é o inverso (remover
-- fn_cleanup_webhook_dedupe()/'cleanup-webhook-dedupe' e manter o job de
-- 30 dias) — por isso esta PR fica aguardando aprovação humana antes do
-- merge (DDL em produção).
--
-- Não apaga o job 'purge-quote-sync-inbound-log-30d': ele limpa
-- public.quote_sync_inbound_log, uma tabela diferente, fora do escopo
-- desta etapa.
DO $$
DECLARE
  v_jobid bigint;
BEGIN
  SELECT jobid INTO v_jobid FROM cron.job WHERE jobname = 'purge-webhook-inbound-dedupe-30d';
  IF v_jobid IS NOT NULL THEN
    PERFORM cron.unschedule(v_jobid);
  END IF;
END $$;
