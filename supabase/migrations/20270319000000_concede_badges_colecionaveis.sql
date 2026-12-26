-- Concede os badges colecionaveis pelo unlock_condition de collectible_badges.
--
-- Causa: nenhum codigo, funcao ou gatilho gravava em salesperson_badges, entao a
-- Colecao de Badges e o Perfil Gamer ficavam zerados para todo mundo.
--
-- Regras:
--   * so conta o que acontecer a partir da aplicacao desta migration (marco em
--     app_config 'badges.ativacao'): sem badge nem XP retroativo;
--   * o XP do badge (xp_reward) entra em xp_history uma unica vez, junto da
--     concessao feita aqui;
--   * quem grava badge e o banco: o cliente so le salesperson_badges e nao
--     escolhe a data das atividades que grava;
--   * falha na concessao nunca derruba a venda, atividade etc. que a disparou.

INSERT INTO public.app_config (key, value, description)
VALUES (
  'badges.ativacao',
  to_jsonb(now()),
  'Inicio da concessao automatica de badges: nada anterior a este momento conta.'
)
ON CONFLICT (key) DO NOTHING;

-- Catalogo original (20260317213028), so quando a tabela estiver vazia.
INSERT INTO public.collectible_badges
  (name, description, icon, category, rarity, unlock_condition, unlock_threshold, xp_reward)
SELECT v.* FROM (VALUES
  ('Primeiro Sangue', 'Feche sua primeira venda', '🩸', 'vendas', 'common', 'first_sale', 1, 50),
  ('Máquina de Vendas', 'Feche 10 vendas em um mês', '⚙️', 'vendas', 'rare', 'monthly_sales', 10, 150),
  ('Streak de Fogo', 'Mantenha um streak de 5 dias', '🔥', 'streak', 'rare', 'streak_days', 5, 200),
  ('Imbatível', 'Mantenha um streak de 10 dias', '💎', 'streak', 'epic', 'streak_days', 10, 500),
  ('Rei do Mês', 'Termine em #1 no ranking mensal', '👑', 'ranking', 'legendary', 'monthly_rank_1', 1, 1000),
  ('Top 3', 'Termine no top 3 do ranking mensal', '🥇', 'ranking', 'epic', 'monthly_top_3', 1, 300),
  ('Gladiador', 'Vença 5 duelos 1v1', '⚔️', 'duelos', 'rare', 'h2h_wins', 5, 250),
  ('Campeão de Liga', 'Alcance a liga Diamante', '💠', 'ligas', 'legendary', 'diamond_league', 1, 1500),
  ('Missão Cumprida', 'Complete 20 missões diárias', '✅', 'missoes', 'rare', 'daily_missions', 20, 200),
  ('Sortudo', 'Ganhe 10 prêmios na roda', '🎰', 'roda', 'common', 'wheel_prizes', 10, 100),
  ('Social Butterfly', 'Reaja a 50 vitórias no feed', '🦋', 'social', 'rare', 'feed_reactions', 50, 150),
  ('Veterano', 'Esteja ativo por 30 dias consecutivos', '🎖️', 'streak', 'epic', 'active_days', 30, 800)
) AS v(name, description, icon, category, rarity, unlock_condition, unlock_threshold, xp_reward)
WHERE NOT EXISTS (SELECT 1 FROM public.collectible_badges);

-- Marco da concessao. Sem a chave devolve NULL e nada e concedido.
CREATE OR REPLACE FUNCTION private.badges_desde()
RETURNS timestamptz
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT (value #>> '{}')::timestamptz FROM public.app_config WHERE key = 'badges.ativacao';
$function$;

-- Ponto unico de concessao: grava o badge e o XP so quando o badge e novo.
CREATE OR REPLACE FUNCTION private.conceder_badges(
  p_salesperson_id uuid,
  p_condicao text,
  p_valor bigint
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_total integer;
BEGIN
  WITH novos AS (
    INSERT INTO public.salesperson_badges (salesperson_id, badge_id)
    SELECT p_salesperson_id, cb.id
      FROM public.collectible_badges cb
     WHERE cb.unlock_condition = p_condicao
       AND cb.unlock_threshold <= p_valor
    ON CONFLICT (salesperson_id, badge_id) DO NOTHING
    RETURNING badge_id
  ), xp AS (
    INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
    SELECT p_salesperson_id, cb.xp_reward, 'badge', cb.id::text, 'Badge: ' || cb.name
      FROM novos n
      JOIN public.collectible_badges cb ON cb.id = n.badge_id
     WHERE cb.xp_reward > 0
  )
  SELECT count(*) INTO v_total FROM novos;
  RETURN v_total;
END;
$function$;

-- first_sale e monthly_sales
CREATE OR REPLACE FUNCTION private.trg_badges_venda()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_desde timestamptz;
  v_mes timestamp;
  v_total bigint;
BEGIN
  v_desde := private.badges_desde();
  IF v_desde IS NULL OR NEW.closed_at IS NULL OR NEW.closed_at < v_desde THEN
    RETURN NEW;
  END IF;

  -- Primeira venda de verdade: quem ja tinha venda ganha antes do marco nao leva.
  IF NOT EXISTS (
    SELECT 1 FROM public.sales s
     WHERE s.salesperson_id = NEW.salesperson_id
       AND s.id <> NEW.id
       AND s.deleted_at IS NULL
       AND s.status IN ('completed', 'won', 'closed')
       AND (s.closed_at IS NULL OR s.closed_at < v_desde)
  ) THEN
    PERFORM private.conceder_badges(NEW.salesperson_id, 'first_sale', 1);
  END IF;

  v_mes := date_trunc('month', NEW.closed_at AT TIME ZONE 'America/Sao_Paulo');
  SELECT count(*) INTO v_total
    FROM public.sales s
   WHERE s.salesperson_id = NEW.salesperson_id
     AND s.deleted_at IS NULL
     AND s.status IN ('completed', 'won', 'closed')
     AND s.closed_at >= GREATEST(v_mes AT TIME ZONE 'America/Sao_Paulo', v_desde)
     AND s.closed_at < (v_mes + interval '1 month') AT TIME ZONE 'America/Sao_Paulo';
  PERFORM private.conceder_badges(NEW.salesperson_id, 'monthly_sales', v_total);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badges de venda falharam para %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$;

-- Os dias seguidos saem de activities.created_at: para quem grava pelo cliente a
-- data e a do servidor, senao um lote retroativo forja 30 dias numa chamada.
-- SECURITY INVOKER de proposito: current_user e quem esta gravando.
CREATE OR REPLACE FUNCTION private.fixar_data_atividade()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $function$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.created_at := OLD.created_at;
    ELSE
      NEW.created_at := now();
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- streak_days e active_days: dias seguidos com atividade, ate hoje, desde o marco.
-- Calculado das atividades (e nao de sales_streaks, que o proprio vendedor pode
-- inserir ou incrementar direto).
CREATE OR REPLACE FUNCTION private.trg_badges_atividade()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_desde timestamptz;
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_dias bigint;
BEGIN
  v_desde := private.badges_desde();

  WITH dias AS (
    SELECT DISTINCT (a.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia
      FROM public.activities a
     WHERE a.salesperson_id = NEW.salesperson_id
       AND a.deleted_at IS NULL
       AND a.created_at >= v_desde
       AND (a.created_at AT TIME ZONE 'America/Sao_Paulo')::date <= v_hoje
  ), numerados AS (
    SELECT dia, (row_number() OVER (ORDER BY dia DESC))::int AS n FROM dias
  )
  SELECT count(*) INTO v_dias FROM numerados WHERE dia = v_hoje - (n - 1);

  PERFORM private.conceder_badges(NEW.salesperson_id, 'streak_days', v_dias);
  PERFORM private.conceder_badges(NEW.salesperson_id, 'active_days', v_dias);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badges de atividade falharam para %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$;

-- h2h_wins: duelos de semanas iniciadas a partir do marco.
CREATE OR REPLACE FUNCTION private.trg_badges_duelo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_total bigint;
BEGIN
  SELECT count(*) INTO v_total
    FROM public.weekly_matchups m
   WHERE m.winner_id = NEW.winner_id
     AND m.status = 'completed'
     AND m.week_start >= (private.badges_desde() AT TIME ZONE 'America/Sao_Paulo')::date;
  PERFORM private.conceder_badges(NEW.winner_id, 'h2h_wins', v_total);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badges de duelo falharam para %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$;

-- diamond_league: subiu de uma liga abaixo para Diamante (tier 4) ou acima.
-- So no UPDATE: a inscricao (INSERT) e feita pelo proprio vendedor.
CREATE OR REPLACE FUNCTION private.trg_badges_liga()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF private.badges_desde() IS NOT NULL
     AND (SELECT tier FROM public.leagues WHERE id = NEW.league_id) >= 4
     AND (SELECT tier FROM public.leagues WHERE id = OLD.league_id) < 4 THEN
    PERFORM private.conceder_badges(NEW.salesperson_id, 'diamond_league', 1);
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badge de liga falhou para %: % (%)', NEW.salesperson_id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$;

-- daily_missions
CREATE OR REPLACE FUNCTION private.trg_badges_missao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_total bigint;
BEGIN
  SELECT count(*) INTO v_total
    FROM public.daily_challenge_progress p
   WHERE p.salesperson_id = NEW.salesperson_id
     AND p.completed_at >= private.badges_desde();
  PERFORM private.conceder_badges(NEW.salesperson_id, 'daily_missions', v_total);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badge de missoes falhou para %: % (%)', NEW.salesperson_id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$;

-- wheel_prizes
CREATE OR REPLACE FUNCTION private.trg_badges_roleta()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_total bigint;
BEGIN
  SELECT count(*) INTO v_total
    FROM public.prize_wheel_spins g
   WHERE g.salesperson_id = NEW.salesperson_id
     AND g.spun_at >= private.badges_desde();
  PERFORM private.conceder_badges(NEW.salesperson_id, 'wheel_prizes', v_total);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badge da roleta falhou para %: % (%)', NEW.salesperson_id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$;

-- Giro so entra pela RPC spin_prize_wheel. A tela nunca gravou direto na tabela,
-- e um giro inventado passaria a valer badge e XP. SECURITY INVOKER de
-- proposito: current_user e quem esta gravando.
CREATE OR REPLACE FUNCTION private.bloquear_giro_direto()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $function$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    RAISE EXCEPTION 'Giro da roleta so pode ser registrado pelo proprio giro'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$function$;

-- feed_reactions (uma reacao por vitoria: a tabela e unica por item e vendedor)
CREATE OR REPLACE FUNCTION private.trg_badges_reacao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_total bigint;
BEGIN
  SELECT count(*) INTO v_total
    FROM public.feed_reactions r
   WHERE r.salesperson_id = NEW.salesperson_id
     AND r.created_at >= private.badges_desde();
  PERFORM private.conceder_badges(NEW.salesperson_id, 'feed_reactions', v_total);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badge de reacoes falhou para %: % (%)', NEW.salesperson_id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$;

-- monthly_rank_1 e monthly_top_3: fecha o mes anterior. Mesma regra de
-- public.mv_competitive_ranking. So meses que comecaram depois do marco.
CREATE OR REPLACE FUNCTION private.conceder_badges_ranking_mensal(p_mes date DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_mes timestamp;
  v_inicio timestamptz;
  v_fim timestamptz;
  v_total integer := 0;
  r record;
BEGIN
  v_mes := COALESCE(
    date_trunc('month', p_mes::timestamp),
    date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') - interval '1 month'
  );
  v_inicio := v_mes AT TIME ZONE 'America/Sao_Paulo';
  v_fim := (v_mes + interval '1 month') AT TIME ZONE 'America/Sao_Paulo';

  IF private.badges_desde() IS NULL OR v_inicio < private.badges_desde() OR v_fim > now() THEN
    RETURN 0;
  END IF;

  FOR r IN
    SELECT s.salesperson_id,
           rank() OVER (ORDER BY sum(s.amount) DESC, count(*) DESC) AS posicao
      FROM public.sales s
      JOIN public.salespeople p ON p.id = s.salesperson_id AND p.is_active
     WHERE s.status IN ('completed', 'won', 'closed')
       AND s.deleted_at IS NULL
       AND COALESCE(s.closed_at, s.updated_at) >= v_inicio
       AND COALESCE(s.closed_at, s.updated_at) < v_fim
     GROUP BY s.salesperson_id
  LOOP
    IF r.posicao = 1 THEN
      v_total := v_total + private.conceder_badges(r.salesperson_id, 'monthly_rank_1', 1);
    END IF;
    IF r.posicao <= 3 THEN
      v_total := v_total + private.conceder_badges(r.salesperson_id, 'monthly_top_3', 1);
    END IF;
  END LOOP;

  RETURN v_total;
END;
$function$;

REVOKE ALL ON FUNCTION private.badges_desde() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.conceder_badges(uuid, text, bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.trg_badges_venda() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.trg_badges_atividade() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.fixar_data_atividade() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.trg_badges_duelo() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.trg_badges_liga() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.trg_badges_missao() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.trg_badges_roleta() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.bloquear_giro_direto() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.trg_badges_reacao() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.conceder_badges_ranking_mensal(date) FROM PUBLIC, anon, authenticated;

-- Trocando o badge_id de uma linha ganha, o vendedor exibia um badge que nao
-- conquistou e recebia o mesmo XP de novo no evento seguinte.
REVOKE INSERT, UPDATE ON public.salesperson_badges FROM anon, authenticated;

DROP TRIGGER IF EXISTS trg_fixar_data_atividade ON public.activities;
CREATE TRIGGER trg_fixar_data_atividade
  BEFORE INSERT OR UPDATE OF created_at ON public.activities
  FOR EACH ROW
  EXECUTE FUNCTION private.fixar_data_atividade();

DROP TRIGGER IF EXISTS trg_badges_venda ON public.sales;
CREATE TRIGGER trg_badges_venda
  AFTER INSERT OR UPDATE OF status, salesperson_id ON public.sales
  FOR EACH ROW
  WHEN (NEW.salesperson_id IS NOT NULL AND NEW.status IN ('completed', 'won', 'closed'))
  EXECUTE FUNCTION private.trg_badges_venda();

DROP TRIGGER IF EXISTS trg_badges_atividade ON public.activities;
CREATE TRIGGER trg_badges_atividade
  AFTER INSERT ON public.activities
  FOR EACH ROW
  WHEN (NEW.salesperson_id IS NOT NULL)
  EXECUTE FUNCTION private.trg_badges_atividade();

DROP TRIGGER IF EXISTS trg_badges_duelo ON public.weekly_matchups;
CREATE TRIGGER trg_badges_duelo
  AFTER INSERT OR UPDATE OF winner_id, status ON public.weekly_matchups
  FOR EACH ROW
  WHEN (NEW.winner_id IS NOT NULL AND NEW.status = 'completed')
  EXECUTE FUNCTION private.trg_badges_duelo();

DROP TRIGGER IF EXISTS trg_badges_liga ON public.league_members;
CREATE TRIGGER trg_badges_liga
  AFTER UPDATE OF league_id ON public.league_members
  FOR EACH ROW
  WHEN (OLD.league_id IS DISTINCT FROM NEW.league_id)
  EXECUTE FUNCTION private.trg_badges_liga();

DROP TRIGGER IF EXISTS trg_badges_missao ON public.daily_challenge_progress;
CREATE TRIGGER trg_badges_missao
  AFTER INSERT OR UPDATE OF completed_at ON public.daily_challenge_progress
  FOR EACH ROW
  WHEN (NEW.completed_at IS NOT NULL)
  EXECUTE FUNCTION private.trg_badges_missao();

DROP TRIGGER IF EXISTS trg_bloquear_giro_direto ON public.prize_wheel_spins;
CREATE TRIGGER trg_bloquear_giro_direto
  BEFORE INSERT ON public.prize_wheel_spins
  FOR EACH ROW
  EXECUTE FUNCTION private.bloquear_giro_direto();

DROP TRIGGER IF EXISTS trg_badges_roleta ON public.prize_wheel_spins;
CREATE TRIGGER trg_badges_roleta
  AFTER INSERT ON public.prize_wheel_spins
  FOR EACH ROW
  EXECUTE FUNCTION private.trg_badges_roleta();

DROP TRIGGER IF EXISTS trg_badges_reacao ON public.feed_reactions;
CREATE TRIGGER trg_badges_reacao
  AFTER INSERT ON public.feed_reactions
  FOR EACH ROW
  EXECUTE FUNCTION private.trg_badges_reacao();

-- Dia 1 de cada mes, 01h17 de Brasilia. Sem pg_cron (banco local/CI) nao agenda.
DO $cron$
BEGIN
  IF to_regclass('cron.job') IS NOT NULL THEN
    PERFORM cron.schedule(
      'conceder-badges-ranking-mensal',
      '17 4 1 * *',
      'SELECT private.conceder_badges_ranking_mensal();'
    );
  END IF;
END
$cron$;
