-- ============================================================================
-- Remove as oito funções que consultam public.deals — tabela que não existe
-- neste banco. Achado: varredura de funções x relações reais, 2026-12-06.
--
-- CAUSA
-- O CRM guarda venda/lead em public.sales. Não há (e nunca houve, no histórico
-- de migrations deste repo) uma tabela public.deals. As funções abaixo vieram
-- de pacotes genéricos de "stored procedures" de janeiro/2026 e referenciam
-- deals em instrução incondicional: qualquer chamada aborta com
-- 42P01 (undefined_table) antes de tocar uma linha. Várias também citam
-- outras relações/colunas inexistentes (public.users, public.team_members,
-- activities.deal_id, clients.health_score, clients.lead_score).
--
-- Isto não é uma suposição nova: a migration
-- 20261112190200_funcoes_activities_ignoram_soft_delete.sql, linhas 24-28, já
-- registrou que calculate_deal_health_score, calculate_deal_probability e
-- update_lead_score "referenciam objetos que não existem no banco ... falham
-- em qualquer chamada e não têm chamador no código". Esta migration conclui a
-- limpeza para oito delas.
--
-- SEM CHAMADOR
-- Nenhuma delas é chamada por src/, por supabase/functions/, por cron.job, por
-- trigger (nenhuma retorna trigger) ou por outra função do banco. O que
-- aparecia em outras migrations eram comentários, não chamadas.
--
-- O QUE JÁ FAZ O TRABALHO DE VERDADE (nada se perde ao remover)
--   aggregate_sales_stats        → public.get_dashboard_kpis(start,end)
--                                  (20261201021500, usa sales.deal_status)
--   calculate_deal_health_score  → public.calculate_deal_health(_sale_id)
--                                  (20261112190200, usa sales + activities)
--   calculate_deal_probability   → edge function calibrate-win-probability
--   generate_sales_forecast      → edge functions snapshot-forecast e
--                                  compute-forecast-accuracy (cron diário)
--   update_client_score          → clients.total_value, mantido pelo trigger
--                                  public.update_client_total_value()
--   archive_old_data,
--   cleanup_deleted_records      → soft delete de clients/activities/products/
--                                  suppliers/teams com soft_delete_record,
--                                  get_deleted_records e restore_deleted_record
--                                  (20260831130000)
--   calculate_team_performance   → sem equivalente; escrevia em coluna/tabela
--                                  inexistente, então nunca produziu número
--                                  algum para ninguém.
--
-- FORA DO ESCOPO: update_lead_score
-- Update_lead_score NÃO é removida aqui. Ela ganhou chamador no código
-- (src/hooks/crm/useRecalculateLeadScore.ts, card de lead score e a tool do
-- ai-agent-orchestrator) e foi reescrita para usar sales/activities/clients em
-- 20261214120000 e 20261216030000. Como esta migration ainda não estava
-- aplicada no projeto real, um DROP aqui rodaria DEPOIS das duas reescritas e
-- apagaria a função viva. Fica preservada; a limpeza vale só para as oito.
--
-- RISCO
-- Nenhuma mudança de tabela, coluna, policy, índice ou dado.
-- cleanup_deleted_records era o único DELETE físico do conjunto e também
-- abortava na primeira instrução (DELETE FROM deals), ou seja nunca expurgou
-- nada: remover não muda retenção de dado.
-- ============================================================================

DROP FUNCTION IF EXISTS public.aggregate_sales_stats(uuid, date, date);
DROP FUNCTION IF EXISTS public.archive_old_data(integer);
DROP FUNCTION IF EXISTS public.calculate_deal_health_score(uuid);
DROP FUNCTION IF EXISTS public.calculate_deal_probability(uuid);
DROP FUNCTION IF EXISTS public.calculate_team_performance(uuid, timestamp without time zone, timestamp without time zone);
DROP FUNCTION IF EXISTS public.cleanup_deleted_records();
DROP FUNCTION IF EXISTS public.generate_sales_forecast(uuid, integer);
DROP FUNCTION IF EXISTS public.update_client_score(uuid);

-- Guarda: se alguma sobreviver (assinatura diferente da esperada), a migration
-- falha em vez de passar em silêncio deixando função quebrada no schema.
DO $$
DECLARE
  v_restantes text;
BEGIN
  SELECT string_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', ', ')
    INTO v_restantes
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.proname IN (
       'aggregate_sales_stats',
       'archive_old_data',
       'calculate_deal_health_score',
       'calculate_deal_probability',
       'calculate_team_performance',
       'cleanup_deleted_records',
       'generate_sales_forecast',
       'update_client_score'
     );

  IF v_restantes IS NOT NULL THEN
    RAISE EXCEPTION 'funcoes que citam deals ainda existem em public: %', v_restantes;
  END IF;
END $$;
