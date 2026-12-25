-- Fecha a escrita direta de combo e de XP de liga pelo proprio vendedor.
--
-- PROBLEMA
-- 20261219680000 revogou add_league_weekly_xp() e increment_combo() de
-- `authenticated`, mas as tabelas continuaram gravaveis pelo PostgREST:
--   * combo_tracking: o vendedor inseria e atualizava a propria linha, com
--     qualquer current_multiplier / current_tier.
--   * league_members: o vendedor sem inscricao inseria a propria linha ja com
--     weekly_xp arbitrario e em qualquer liga, inclusive a mais alta.
--
-- QUEM CONTINUA ESCREVENDO
--   * combo: trigger tr_sync_combo_activities (sync_combo_on_activity,
--     SECURITY DEFINER), que nao depende destas policies.
--   * XP de liga: trigger tr_sync_weekly_xp em xp_history (SECURITY DEFINER).
--   * entrada em liga: a tela (useJoinLeague), so na liga de menor tier e com
--     tudo zerado, que e o que a policy passa a exigir.

DROP POLICY IF EXISTS "Users can insert own combo_tracking" ON public.combo_tracking;
DROP POLICY IF EXISTS "Users can update own combo_tracking" ON public.combo_tracking;

DROP POLICY IF EXISTS "Users can insert own league_members" ON public.league_members;
CREATE POLICY "Users can insert own league_members" ON public.league_members
  FOR INSERT TO authenticated
  WITH CHECK (
    salesperson_id = (SELECT public.get_current_salesperson_id())
    AND league_id IN (
      SELECT l.id FROM public.leagues l
       WHERE l.tier = (SELECT min(m.tier) FROM public.leagues m)
    )
    AND weekly_xp = 0
    AND coalesce(last_reset_xp, 0) = 0
    AND coalesce(current_streak, 0) = 0
    AND coalesce(max_streak, 0) = 0
    AND promoted_at IS NULL
    AND demoted_at IS NULL
  );
