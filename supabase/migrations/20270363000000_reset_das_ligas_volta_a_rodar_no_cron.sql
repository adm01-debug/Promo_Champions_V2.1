-- types-drift: pre-migration
-- O reset semanal das ligas voltou a rodar no cron.
--
-- CAUSA (medida em producao em 28/12/2026): a migration 20270280000000 pos a
-- guarda `IF NOT is_admin_or_manager(auth.uid())` para impedir que o vendedor
-- zerasse o placar pelo console. A nota dela dizia que o cron "roda como
-- postgres e nao e afetado" -- a suposicao esta errada. SECURITY DEFINER troca
-- o dono da funcao, mas NAO cria usuario: no contexto do cron nao existe JWT,
-- entao auth.uid() e NULL e is_admin_or_manager(NULL) responde false (medido).
-- O job weekly-league-reset (jobid 1, "0 0 * * 1") rodou 20 semanas seguidas
-- com status succeeded, ate 21/12, e falhou em 28/12 com
-- 'Not authorized: apenas admin ou gestor pode resetar as ligas'. Como o reset
-- nunca mais concluiria, o weekly_xp de todo vendedor ficaria acumulando para
-- sempre e promocoes/rebaixamentos de liga parariam.
--
-- CORRECAO: a guarda passa a valer somente quando existe usuario autenticado.
-- Sem usuario (cron, service_role, contexto interno) a funcao executa; com
-- usuario, continua exigindo admin ou gestor -- o vendedor pelo console recebe
-- a mesma excecao de antes. O EXECUTE do anon segue revogado, entao abrir o
-- caminho "sem usuario" nao expoe a RPC pela API.
--
-- Nao altera dado: so troca o corpo da funcao.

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
    -- Reset de liga vale para a empresa inteira: com usuario autenticado, quem
    -- chama precisa ser gestor. Sem usuario (cron/service_role) a funcao roda.
    IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_manager(auth.uid()) THEN
        RAISE EXCEPTION 'Not authorized: apenas admin ou gestor pode resetar as ligas'
          USING ERRCODE = 'insufficient_privilege';
    END IF;

    -- 1. Salvar historico da semana anterior
    INSERT INTO public.league_history (salesperson_id, league_id, rank_achieved, xp_earned, season_date)
    SELECT salesperson_id, league_id, 0, weekly_xp, (CURRENT_DATE - INTERVAL '1 day')::DATE
    FROM public.league_members;

    -- 2. Processar ligas individualmente (promocao/rebaixamento)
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

    -- 3. Zerar XP semanal
    UPDATE public.league_members SET weekly_xp = 0, last_reset_xp = weekly_xp, updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.process_weekly_league_reset() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_weekly_league_reset() TO authenticated, service_role;

COMMENT ON FUNCTION public.process_weekly_league_reset() IS
  'Reset semanal das ligas. Com usuario autenticado exige admin ou gestor; sem usuario (cron/service_role) executa.';