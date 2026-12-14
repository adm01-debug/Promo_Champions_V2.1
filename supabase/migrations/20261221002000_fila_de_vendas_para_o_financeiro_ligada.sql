-- ---------------------------------------------------------------------------
-- Fila de vendas para o Financeiro: existia, mas ninguem drenava (D033/D034)
-- ---------------------------------------------------------------------------
-- POR QUE
-- A migration 20261211120000 criou sales_outbox, o gatilho
-- trg_sales_outbox_from_order e um backfill dos pedidos ja confirmados; a edge
-- function sales-dispatch existe no repo. Faltou o que liga as duas pontas:
--   1. linha em internal_edge_job_allowlist (trigger_internal_edge_job recusa
--      qualquer funcao que nao esteja la');
--   2. agendamento em cron.job.
-- Medido em producao: 241 linhas pending desde 07/12, nenhum cron com
-- sales-dispatch e nenhuma linha de allowlist para ele. A tentativa de correcao
-- anterior (#1150) nasceu com a versao 20261214130000, que o ledger de producao
-- ja tinha reservado para premios_da_roleta_configuraveis, entao o apply pulou o
-- arquivo e a fila seguiu parada (D042). Esta migration usa versao nova.
--
-- D034 - o que NAO pode acontecer: as 241 linhas sao o backfill de pedidos
-- antigos, tratados pelo Financeiro por fora. Envia-las agora abriria titulo em
-- contas_receber para venda que ja foi cobrada, criando recebivel fantasma. Por
-- isso elas saem da fila para o status 'quarentena' (novo valor no CHECK), de
-- onde podem ser liberadas uma a uma por decisao do dono - sem perda de dado:
-- o payload continua na tabela.
-- ---------------------------------------------------------------------------

-- 1. Autoriza a funcao para o dispatcher interno.
INSERT INTO public.internal_edge_job_allowlist (function_name, note)
SELECT 'sales-dispatch', 'drena sales_outbox para o receber-venda-aprovada do Promo Finance'
WHERE NOT EXISTS (
  SELECT 1 FROM public.internal_edge_job_allowlist WHERE function_name = 'sales-dispatch'
);

-- 2. Timeout do dispatcher para 60 s. O fallback e 5000 ms, curto para um lote
--    de 25 entregas com HMAC e fetch (trabalho da 20261214130000, recuperado).
CREATE OR REPLACE FUNCTION public.internal_edge_job_timeout_ms(p_function_name text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $function$
  SELECT CASE p_function_name
    WHEN 'semantic-reindex-batch' THEN 120000
    WHEN 'process-call-recording-ingest' THEN 60000
    WHEN 'cron-failure-alerter' THEN 60000
    WHEN 'wal-health-alert' THEN 60000
    WHEN 'send-alert-notifications' THEN 60000
    WHEN 'access-denied-alerts' THEN 60000
    WHEN 'supply-dispatch' THEN 60000
    WHEN 'credit-dispatch' THEN 60000
    WHEN 'sales-dispatch' THEN 60000
    WHEN 'winloss-webhook-drain' THEN 60000
    WHEN 'webhook-outbox-drain' THEN 60000
    ELSE 5000
  END;
$function$;

REVOKE ALL ON FUNCTION public.internal_edge_job_timeout_ms(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.internal_edge_job_timeout_ms(text)
  TO service_role;

-- 3. Agenda o dreno a cada 5 minutos, com um unico job.
--    A 20261214130000 (orfa, nunca aplicada) previa 'sales-dispatch-1min'; se
--    ela rodar antes desta, o job de 1 minuto e removido aqui para nao drenar
--    a mesma fila duas vezes.
DO $cron$
BEGIN
  PERFORM cron.unschedule('sales-dispatch-1min')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'sales-dispatch-1min');

  PERFORM cron.schedule(
    'sales-dispatch-outbox-5min',
    '4-59/5 * * * *',
    $cmd$SELECT public.trigger_internal_edge_job('sales-dispatch');$cmd$
  );
END;
$cron$;

-- 3. Status 'quarentena' para separar historico de fila viva.
ALTER TABLE public.sales_outbox DROP CONSTRAINT IF EXISTS sales_outbox_status_check;
ALTER TABLE public.sales_outbox ADD CONSTRAINT sales_outbox_status_check
  CHECK (status = ANY (ARRAY['pending', 'processing', 'delivered', 'dead', 'quarentena']));

COMMENT ON COLUMN public.sales_outbox.status IS
  'pending = aguardando envio; processing = em voo; delivered = entregue; dead = desistiu apos tentativas; quarentena = historico anterior ao dispatcher, nao enviar sem decisao.';

-- 4. Parqueia o historico (nao apaga nada; o payload permanece).
UPDATE public.sales_outbox o
   SET status = 'quarentena',
       last_error = 'historico_anterior_ao_dispatcher: pedido de '
         || to_char(o.created_at, 'DD/MM/YYYY')
         || ' ja tratado pelo Financeiro por fora; liberar individualmente se preciso',
       updated_at = now()
 WHERE o.status = 'pending'
   AND o.created_at < now();
