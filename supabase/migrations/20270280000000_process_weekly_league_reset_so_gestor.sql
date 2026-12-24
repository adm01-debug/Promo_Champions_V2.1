-- [Etapa 072 — 04-PLANO.md] Revogar as funções de gamificação que o vendedor
-- pode chamar sobre si.
--
-- Problema: `process_weekly_league_reset()` não tem parâmetro nenhum e não
-- checa quem chamou. Ela grava em `league_history`, promove e rebaixa
-- `league_members` e zera `weekly_xp` da empresa inteira. O painel
-- (`src/pages/CompetitiveSeasonsAdmin.tsx:116`) fica atrás do guard de rota
-- `<Manager>` (`src/routes/AppRoutes.tsx:934-940`), mas guard de front não
-- protege RPC: qualquer usuário autenticado chama
-- `supabase.rpc('process_weekly_league_reset')` direto pelo console e zera o
-- ranking semanal de todos os vendedores, a qualquer momento.
--
-- Correção: a própria função passa a exigir gestor. A tela continua
-- funcionando (quem chega nela é admin ou manager), e o vendedor que chamar
-- por fora recebe exceção em vez de zerar o ranking.
--
-- O cron `process_weekly_league_reset` (jobid 1, `0 0 * * 1`) roda como
-- `postgres`, dono da função — não é afetado.
--
-- Não altera nenhum dado: só troca o corpo da função.

CREATE OR REPLACE FUNCTION public.process_weekly_league_reset()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    league_record RECORD;
    member_record RECORD;
    next_league_id UUID;
    prev_league_id UUID;
    top_slots INT;
    bottom_slots INT;
    current_rank INT;
BEGIN
    -- Etapa 072: reset de liga vale para a empresa inteira, então quem chama
    -- precisa ser gestor. Sem esta checagem o vendedor zera o próprio placar
    -- (e o de todos) chamando a RPC pelo console.
    IF NOT public.is_admin_or_manager(auth.uid()) THEN
        RAISE EXCEPTION 'Not authorized: apenas admin ou gestor pode resetar as ligas'
          USING ERRCODE = 'insufficient_privilege';
    END IF;

    -- 1. Salvar histórico da semana anterior
    INSERT INTO public.league_history (salesperson_id, league_id, rank_achieved, xp_earned, season_date)
    SELECT salesperson_id, league_id, 0, weekly_xp, (CURRENT_DATE - INTERVAL '1 day')::DATE
    FROM public.league_members;

    -- 2. Processar Ligas Individualmente (Promoção/Rebaixamento)
    FOR league_record IN SELECT * FROM public.leagues ORDER BY tier DESC LOOP
        top_slots := league_record.promotion_slots;
        bottom_slots := league_record.demotion_slots;

        current_rank := 1;
        FOR member_record IN
            SELECT * FROM public.league_members
            WHERE league_id = league_record.id
            ORDER BY weekly_xp DESC
        LOOP
            IF current_rank <= top_slots AND league_record.tier < 5 THEN
                SELECT id INTO next_league_id FROM public.leagues WHERE tier = league_record.tier + 1;
                IF next_league_id IS NOT NULL THEN
                    UPDATE public.league_members SET league_id = next_league_id, promoted_at = now() WHERE id = member_record.id;
                    UPDATE public.league_history SET promoted = true WHERE salesperson_id = member_record.salesperson_id AND season_date = (CURRENT_DATE - INTERVAL '1 day')::DATE;
                END IF;
            ELSIF current_rank > (SELECT count(*) FROM public.league_members WHERE league_id = league_record.id) - bottom_slots AND league_record.tier > 1 THEN
                SELECT id INTO prev_league_id FROM public.leagues WHERE tier = league_record.tier - 1;
                IF prev_league_id IS NOT NULL THEN
                    UPDATE public.league_members SET league_id = prev_league_id, demoted_at = now() WHERE id = member_record.id;
                    UPDATE public.league_history SET demoted = true WHERE salesperson_id = member_record.salesperson_id AND season_date = (CURRENT_DATE - INTERVAL '1 day')::DATE;
                END IF;
            END IF;

            UPDATE public.league_history SET rank_achieved = current_rank
            WHERE salesperson_id = member_record.salesperson_id AND season_date = (CURRENT_DATE - INTERVAL '1 day')::DATE;

            current_rank := current_rank + 1;
        END LOOP;
    END LOOP;

    -- 3. Zerar XP Semanal
    UPDATE public.league_members SET weekly_xp = 0, last_reset_xp = weekly_xp, updated_at = now();
END;
$$;

COMMENT ON FUNCTION public.process_weekly_league_reset() IS
  'Etapa 072: reset semanal das ligas. Exige admin ou gestor (is_admin_or_manager); o cron roda como postgres e nao e afetado.';
