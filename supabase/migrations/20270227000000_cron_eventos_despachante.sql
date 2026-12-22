-- Liga o despachante do barramento de eventos: allowlist + cron de 1 minuto.
--
-- O QUE ESTAVA PELA METADE
-- A entrada do barramento (`eventos-inbox`) esta no ar desde 2027-01-01 e todo
-- o lado de banco ja esta em producao: public.outbox, public.outbox_entregas,
-- public.evento_destinos e as RPCs eventos_publicar / eventos_reservar_lote /
-- eventos_finalizar / eventos_receber / eventos_reenfileirar. A biblioteca do
-- despachante tambem esta pronta e testada em
-- supabase/functions/_shared/promo-tarefas/eventos.ts (despacharLote,
-- criarFilaSupabase). O que nunca foi escrito foi a edge que junta as duas
-- pontas: sem ela, todo fato publicado em public.outbox fica parado na fila
-- para sempre. Esta migration agenda a edge nova
-- `supabase/functions/eventos-despachante`, entregue no mesmo PR.
--
-- POR QUE E SEGURO AGENDAR AGORA
-- O unico destino cadastrado (`zapp`, migration 20270101000100) esta
-- `ativo = false` com URL de placeholder, entao o lote reservado vem vazio e o
-- despachante nao manda nada para lugar nenhum ate alguem ativar um destino de
-- verdade. Agendar antes evita o inverso — destino ativado e fila sem quem
-- drena, que foi exatamente o incidente do sales_outbox (20261221020000).
--
-- COMO A EDGE E AUTENTICADA
-- public.trigger_internal_edge_job valida o nome contra
-- public.internal_edge_job_allowlist e chama public.post_internal_edge_job, que
-- manda o header X-Cron-Secret com _internal_secrets.coaching_cron_secret. A
-- edge confere esse mesmo segredo via _shared/cron-request-auth.ts. Nenhum
-- segredo novo precisa ser criado.

-- ---------------------------------------------------------------------------
-- 1. Allowlist (SSOT dos nomes que trigger_internal_edge_job aceita)
-- ---------------------------------------------------------------------------
-- A linha da allowlist (abaixo) já está em produção desde o deploy manual do
-- despachante. Mantida idempotente (ON CONFLICT DO NOTHING) porque é a SSOT
-- versionada do nome aceito por trigger_internal_edge_job.

INSERT INTO public.internal_edge_job_allowlist (function_name, note)
VALUES ('eventos-despachante', 'drena public.outbox_entregas e assina o POST para cada destino ativo')
ON CONFLICT (function_name) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 2. Cron de 1 minuto (docs/integracoes/outbox-kit-champions.md, secao 3)
-- ---------------------------------------------------------------------------
DO $cron$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('eventos-despachante-1min')
    WHERE EXISTS (
      SELECT 1 FROM cron.job WHERE jobname = 'eventos-despachante-1min'
    );
    PERFORM cron.schedule(
      'eventos-despachante-1min',
      '* * * * *',
      'SELECT public.trigger_internal_edge_job(''eventos-despachante'');'
    );
  END IF;
END $cron$;

-- ---------------------------------------------------------------------------
-- 3. Prova
-- ---------------------------------------------------------------------------
DO $prova$
DECLARE
  v_faltando text := '';
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.internal_edge_job_allowlist
     WHERE function_name = 'eventos-despachante'
  ) THEN
    v_faltando := v_faltando || ' allowlist';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron')
     AND NOT EXISTS (
       SELECT 1 FROM cron.job WHERE jobname = 'eventos-despachante-1min'
     ) THEN
    v_faltando := v_faltando || ' cron';
  END IF;

  IF v_faltando <> '' THEN
    RAISE EXCEPTION 'prova do despachante de eventos falhou:%', v_faltando;
  END IF;
  RAISE NOTICE 'prova do despachante de eventos: OK (server_time=%)', now();
END $prova$;
