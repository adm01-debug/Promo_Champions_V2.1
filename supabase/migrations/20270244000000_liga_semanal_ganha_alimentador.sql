-- Liga semanal: liga o XP real ao ranking da tela /arena.
--
-- SINTOMA: a aba "Ligas" de /arena (src/routes/AppRoutes.tsx:859 -> /arena ->
-- src/pages/ArenaCompetitiva.tsx:312 <LeagueSystem />) mostra todo vendedor com
-- 0 ponto, para sempre. O hook src/hooks/gamification/useLeagues.ts le
-- league_members (:150) e usa `member?.weekly_xp || 0` como pontuacao (:162),
-- ordenando o ranking por esse campo (:181).
--
-- CAUSA: nada no banco soma weekly_xp. O unico trigger vivo de
-- public.xp_history e tr_sync_total_xp (supabase/schema.sql:29033), cujo corpo
-- (public.sync_total_xp, supabase/schema.sql:26507-26521) so grava em
-- public.salesperson_xp e nunca toca league_members. A funcao gemea que faria
-- este trabalho, private.sync_weekly_xp (supabase/schema.sql:10392-10407),
-- esta ORFA: o trigger dela foi criado dentro de um `IF EXISTS (... table_name
-- = 'xp_logs')` em
-- supabase/migrations/20260512143013_d0ee44c6-25d4-42a1-8f86-4492bda7491c.sql:118-128
-- e public.xp_logs nunca existiu neste schema (o XP mora em public.xp_history,
-- supabase/schema.sql:5459-5467), entao tr_sync_weekly_xp jamais foi criado.
-- Os outros dois escritores de weekly_xp sao public.add_league_weekly_xp
-- (supabase/schema.sql:10923, sem nenhum chamador em src/ ou
-- supabase/functions/) e o reset semanal, que ZERA a coluna
-- (supabase/schema.sql:23848). Consequencia: a promocao/rebaixamento
-- (supabase/schema.sql:23809-23848, que ordena por weekly_xp DESC em :23823)
-- sempre decide sobre zeros.
--
-- POR QUE UMA FUNCAO NOVA, E NAO AS DUAS QUE JA EXISTEM:
--   1. private.sync_weekly_xp() nao pode ser pendurada verbatim. O ramo INSERT
--      dela (schema.sql:10399-10401) nao informa league_id, que e NOT NULL sem
--      default (schema.sql:2756). Medido no Postgres 16 local: vendedor sem
--      inscricao em liga levanta 23502 (null value in column "league_id"), e
--      como o INSERT em xp_history nasce dentro de award_sale_xp, o erro desfaz
--      a gravacao de XP inteira - o vendedor sem liga ficaria com total_xp
--      ZERO. O remedio apagaria o XP de quem ainda nao entrou em liga.
--   2. public.add_league_weekly_xp() nao pode ser chamada de dentro de trigger:
--      a guarda dela (schema.sql:10912-10916) exige is_admin_or_manager(
--      auth.uid()) OU get_current_salesperson_id() = p_salesperson_id, entao XP
--      creditado para OUTRO vendedor (venda fechada por gestor, cron,
--      service_role sem auth.uid()) levantaria 'Not authorized'.
--   3. Clausula WHEN de trigger nao aceita subconsulta, logo nao ha como
--      filtrar "so quem tem inscricao" sem corpo proprio.
-- Por isso: funcao nova, estreita, em private - so UPDATE, sem INSERT, sem
-- criar inscricao e sem poder abortar o XP. Os corpos de
-- public.add_league_weekly_xp e de private.sync_weekly_xp ficam INTOCADOS.
--
-- CUSTO: AFTER INSERT em tabela append-only, sem clausula de UPDATE. Nao entra
-- na conta dos 87,6 ms por UPDATE em sales com 40 triggers medida em
-- 20261209011000. E um UPDATE de uma linha por insercao de XP.
--
-- SECURITY DEFINER e obrigatorio: a RLS de league_members so permite UPDATE a
-- admin/gestor (ver src/hooks/gamification/useLeagues.ts:245-246), e quem
-- insere XP e o proprio vendedor. Mesmo desenho do irmao tr_sync_total_xp
-- (schema.sql:26507) e dos demais triggers de gamificacao.
--
-- Rollback:
--   DROP TRIGGER IF EXISTS tr_sync_weekly_xp ON public.xp_history;
--   DROP FUNCTION IF EXISTS private.sync_weekly_xp_from_history();

CREATE OR REPLACE FUNCTION private.sync_weekly_xp_from_history()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Só soma na inscrição que já existe. Vendedor fora de liga não gera linha e
  -- não levanta erro: o XP dele não pode ser desfeito por causa do ranking.
  UPDATE public.league_members
     SET weekly_xp = weekly_xp + NEW.xp_amount,
         updated_at = now()
   WHERE salesperson_id = NEW.salesperson_id;

  RETURN NEW;
END;
$function$;

-- Função de trigger não é chamada por usuário final.
REVOKE ALL ON FUNCTION private.sync_weekly_xp_from_history() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tr_sync_weekly_xp ON public.xp_history;
CREATE TRIGGER tr_sync_weekly_xp
  AFTER INSERT ON public.xp_history
  FOR EACH ROW
  EXECUTE FUNCTION private.sync_weekly_xp_from_history();

COMMENT ON FUNCTION private.sync_weekly_xp_from_history() IS
  'Alimenta public.league_members.weekly_xp a cada linha de public.xp_history (trigger tr_sync_weekly_xp). Só UPDATE: vendedor sem inscrição em liga é ignorado de propósito, para que o ranking nunca desfaça a gravação de XP.';

COMMENT ON FUNCTION private.sync_weekly_xp() IS
  'ÓRFÃ desde 2026-05-12: o trigger dela foi criado dentro de um IF EXISTS sobre public.xp_logs (migration 20260512143013, linhas 118-128) e essa tabela nunca existiu neste schema — tr_sync_weekly_xp jamais foi criado. Não pode ser pendurada em public.xp_history verbatim: o ramo INSERT não informa league_id (NOT NULL sem default) e levanta 23502 para vendedor sem inscrição, desfazendo a gravação de XP. Substituída por private.sync_weekly_xp_from_history() em 20270128000000.';

COMMENT ON FUNCTION public.add_league_weekly_xp(p_salesperson_id uuid, p_xp integer) IS
  'Caminho MANUAL de admin/gestor para creditar XP de liga (grant só para service_role). O caminho automático passou a ser o trigger tr_sync_weekly_xp em public.xp_history (20270128000000); esta função seguia sem nenhum chamador em src/ e supabase/functions/.';

COMMENT ON FUNCTION public.increment_combo(p_salesperson_id uuid) IS
  'OBSOLETA, mantida sem DROP. Quem alimenta public.combo_tracking hoje é o trigger vivo tr_sync_combo_activities -> public.sync_combo_on_activity() (migration 20261117001000). Esta função diverge do front em três pontos (escada linear até tier 10, nenhum INSERT no primeiro combo do dia, CURRENT_DATE em UTC). Ver docs/decisions/ADR-023-increment-combo-obsoleta.md.';
