-- award_sale_xp gravava o historico e NAO o total. Conserta e faz o backfill.
--
-- DEFEITO
-- public.award_sale_xp (20261027140000:812-928) termina com
--
--     UPDATE public.salesperson_xp
--        SET current_level = GREATEST(current_level, v_new_level), updated_at = now()
--      WHERE salesperson_id = v_sale.salesperson_id;
--
-- UPDATE puro, sem INSERT. Com `salesperson_xp` VAZIA — medido em
-- 2026-12-01: 0 linhas — esse UPDATE nao afeta nada:
--   - xp_history recebe a linha;
--   - salesperson_xp.total_xp e current_level continuam inexistentes.
--
-- E a funcao ainda devolve `{"awarded": true, "total_xp": 50}`, calculado em
-- memoria a partir de v_old_xp (que le a mesma tabela vazia e da 0). Ou seja,
-- ela afirma ter creditado um total que nunca foi gravado.
--
-- Reproduzido em PostgreSQL 16.15 com a funcao vigente copiada byte a byte:
--   award_sale_xp(venda de R$ 5.000) -> {"awarded": true, "total_xp": 50}
--   xp_history        -> 1 linha, 50 XP
--   salesperson_xp    -> 0 linhas, total 0
--
-- Consequencia no produto: a UI de gamificacao le salesperson_xp
-- (src/hooks/gamification/useGamificationData.ts:46-47 seleciona
-- total_xp e current_level), entao nivel, liga e progresso ficam em zero para
-- todo mundo para sempre, mesmo com o gatilho de servidor
-- (20261201200000) creditando corretamente no historico. v_old_xp tambem le
-- dessa tabela, logo cada venda recalcularia o nivel como se fosse a primeira.
--
-- A funcao irma award_salesperson_xp (20261019153000:67-71) ja faz a coisa
-- certa com INSERT ... ON CONFLICT (salesperson_id) DO UPDATE. Esta migration
-- traz o mesmo padrao para award_sale_xp.
--
-- Esta e a razao de 63 duelos semanais terminarem 0 a 0 continuar visivel
-- mesmo depois do gatilho: resolve_weekly_matchups soma xp_history (que agora
-- enche), mas o resto da tela le o agregado (que nao enchia).

-- ============================================================================
-- 1. award_sale_xp: UPSERT em vez de UPDATE
-- ============================================================================
-- Corpo identico ao de 20261027140000, com UMA mudanca: o write final em
-- salesperson_xp passa a ser INSERT ... ON CONFLICT. Nada mais muda —
-- autorizacao, idempotencia por advisory lock + xp_history, status ganho
-- canonico, thresholds do app_config e o retorno reduzido para caller sem
-- posse continuam como estao.
CREATE OR REPLACE FUNCTION public.award_sale_xp(p_sale_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sale record;
  v_per_1000 numeric;
  v_xp integer;
  v_old_xp integer;
  v_new_xp integer;
  v_thresholds jsonb;
  v_prev_level integer;
  v_new_level integer;
  v_full_result boolean;
BEGIN
  -- service_role não carrega uid de usuário: o GRANT já é a fronteira —
  -- a concessão é feita em nome do dono da venda, nunca do caller.
  IF auth.role() IS DISTINCT FROM 'service_role' AND auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória' USING ERRCODE = '28000';
  END IF;

  SELECT id, salesperson_id, amount, status, client_name
    INTO v_sale
    FROM public.sales
   WHERE id = p_sale_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada' USING ERRCODE = 'P0002';
  END IF;

  v_full_result := auth.role() = 'service_role'
    OR public.is_admin_or_manager(auth.uid())
    OR v_sale.salesperson_id = public.get_current_salesperson_id();

  IF v_sale.status IS NULL
     OR NOT (v_sale.status = ANY (ARRAY['completed','won','closed'])) THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'sale_not_won');
  END IF;

  IF v_sale.salesperson_id IS NULL THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'no_salesperson');
  END IF;

  v_per_1000 := COALESCE(
    (SELECT (value ->> 'SALE_PER_1000')::numeric
       FROM public.app_config WHERE key = 'xp.rewards'),
    10
  );
  v_xp := (floor(v_sale.amount / 1000) * v_per_1000)::int;
  IF v_xp <= 0 THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'no_xp', 'xp_awarded', 0);
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('award_sale_xp:' || p_sale_id::text));

  IF EXISTS (
    SELECT 1 FROM public.xp_history
     WHERE source_type = 'sale' AND source_id = p_sale_id::text
  ) THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'already_awarded', 'xp_awarded', 0);
  END IF;

  SELECT total_xp INTO v_old_xp
    FROM public.salesperson_xp
   WHERE salesperson_id = v_sale.salesperson_id;
  v_old_xp := COALESCE(v_old_xp, 0);
  v_new_xp := v_old_xp + v_xp;

  INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
  VALUES (
    v_sale.salesperson_id, v_xp, 'sale', p_sale_id::text,
    'Venda de R$ ' || to_char(v_sale.amount, 'FM999G999G990D00')
      || CASE WHEN v_sale.client_name IS NOT NULL
              THEN ' — ' || v_sale.client_name ELSE '' END
  );

  SELECT value INTO v_thresholds
    FROM public.app_config WHERE key = 'xp.level_thresholds';
  v_thresholds := COALESCE(v_thresholds,
    '[0,100,250,500,850,1300,1900,2700,3700,5000,6500,8500,11000,14000,18000,23000,30000,40000,55000,75000]'::jsonb);

  SELECT count(*) INTO v_new_level
    FROM jsonb_array_elements_text(v_thresholds) AS t(v)
   WHERE v::numeric <= v_new_xp;
  v_new_level := GREATEST(v_new_level, 1);
  SELECT count(*) INTO v_prev_level
    FROM jsonb_array_elements_text(v_thresholds) AS t(v)
   WHERE v::numeric <= v_old_xp;
  v_prev_level := GREATEST(v_prev_level, 1);

  -- AQUI ESTA A CORRECAO: era UPDATE puro, que nao fazia nada quando o
  -- vendedor ainda nao tinha linha no agregado.
  INSERT INTO public.salesperson_xp (salesperson_id, total_xp, current_level, updated_at)
  VALUES (v_sale.salesperson_id, v_new_xp, v_new_level, now())
  ON CONFLICT (salesperson_id) DO UPDATE
    SET total_xp = EXCLUDED.total_xp,
        current_level = GREATEST(public.salesperson_xp.current_level, EXCLUDED.current_level),
        updated_at = now();

  IF NOT v_full_result THEN
    RETURN jsonb_build_object('awarded', true);
  END IF;

  RETURN jsonb_build_object(
    'awarded', true,
    'xp_awarded', v_xp,
    'leveled_up', v_new_level > v_prev_level,
    'new_level', v_new_level,
    'previous_level', v_prev_level,
    'total_xp', v_new_xp
  );
END;
$$;

REVOKE ALL ON FUNCTION public.award_sale_xp(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_sale_xp(uuid) TO authenticated, service_role;

COMMENT ON FUNCTION public.award_sale_xp(uuid) IS
  'Credita XP de venda com amount derivado do banco (nunca do cliente). Idempotente por sale_id. '
  'Grava historico em xp_history E o agregado em salesperson_xp (UPSERT: antes era UPDATE puro e '
  'nao criava a linha do vendedor sem agregado). Caller que nao e dono/admin recebe retorno minimo; '
  'service_role chama em nome do dono.';

-- ============================================================================
-- 2. Backfill das vendas ganhas que ja existem
-- ============================================================================
-- Medido em 2026-12-01 no banco oficial: 550 vendas com status ganho,
-- xp_history com 0 linhas, salesperson_xp com 0 linhas, 63 weekly_matchups
-- 'finished' com winner_id NULL de 07/09 a 23/11. O gatilho de servidor
-- (20261201200000) resolve a venda NOVA; a historia continuaria em zero, e com
-- ela nivel, liga, ranking e o premio dos duelos.
--
-- DECISAO: rodar o backfill. A alternativa e um modulo de gamificacao inteiro
-- mostrando zero para todos — o dono le isso como sistema quebrado, e nao e
-- isso que o dado diz. O credito e idempotente (advisory lock por sale_id +
-- checagem em xp_history), entao rodar de novo nao duplica.
--
-- O que NAO muda: os 63 duelos ja encerrados continuam encerrados —
-- resolve_weekly_matchups so apura matchup com status proprio, e esta migration
-- nao mexe em weekly_matchups. O XP retroativo entra no total e no nivel, nao
-- reabre duelo.
--
-- Por que o set_config: award_sale_xp exige auth.role() = 'service_role' ou
-- auth.uid() nao nulo, e o apply-migration.yml roda via psql como `postgres`,
-- onde os dois sao nulos — sem isto, o backfill levantaria 28000 em toda
-- venda. O mesmo recurso e usado pelas suites do repo
-- (supabase/tests/canonical_role_simulation.sql:9).
DO $$
DECLARE
  v_sale record;
  v_resultado jsonb;
  v_creditadas integer := 0;
  v_ja_tinham integer := 0;
  v_sem_xp integer := 0;
  v_sem_vendedor integer := 0;
BEGIN
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);

  FOR v_sale IN
    SELECT id
      FROM public.sales
     WHERE status = ANY (ARRAY['completed', 'won', 'closed'])
       AND salesperson_id IS NOT NULL
       AND deleted_at IS NULL
     ORDER BY created_at
  LOOP
    v_resultado := public.award_sale_xp(v_sale.id);

    IF (v_resultado ->> 'awarded')::boolean THEN
      v_creditadas := v_creditadas + 1;
    ELSIF v_resultado ->> 'reason' = 'already_awarded' THEN
      v_ja_tinham := v_ja_tinham + 1;
    ELSIF v_resultado ->> 'reason' = 'no_xp' THEN
      v_sem_xp := v_sem_xp + 1;
    ELSIF v_resultado ->> 'reason' = 'no_salesperson' THEN
      v_sem_vendedor := v_sem_vendedor + 1;
    END IF;
  END LOOP;

  RAISE NOTICE 'backfill de XP: % creditadas, % ja tinham, % sem XP (valor < R$ 1.000), % sem vendedor',
    v_creditadas, v_ja_tinham, v_sem_xp, v_sem_vendedor;
  RAISE NOTICE 'estado final: % linhas em salesperson_xp, % XP somado, % linhas em xp_history',
    (SELECT count(*) FROM public.salesperson_xp),
    (SELECT COALESCE(sum(total_xp), 0) FROM public.salesperson_xp),
    (SELECT count(*) FROM public.xp_history);
END;
$$;

-- ============================================================================
-- 3. Reconciliacao: salesperson_xp = soma de xp_history
-- ============================================================================
-- O defeito da secao 1 pode ter deixado agregado DIVERGENTE do historico em
-- qualquer banco onde award_sale_xp rodou com a tabela vazia: a linha entrou em
-- xp_history e o total nunca foi gravado. Reproduzido no teste local — depois do
-- backfill o historico somava 80 XP e o agregado 30, porque uma das vendas ja
-- tinha historico (gravado pela versao defeituosa) e o caminho
-- 'already_awarded' nao toca o agregado, por desenho.
--
-- Em vez de somar incrementos, esta secao RECALCULA o agregado a partir do
-- historico, que e a fonte de verdade (resolve_weekly_matchups tambem soma
-- xp_history). Fica correto independentemente de quantas vezes a versao antiga
-- rodou, e e idempotente: rodar de novo chega no mesmo numero.
--
-- O nivel sai dos mesmos thresholds do app_config que award_sale_xp usa, com o
-- mesmo fallback — nao se inventa escala aqui.
DO $$
DECLARE
  v_thresholds jsonb;
  v_ajustadas integer;
BEGIN
  SELECT value INTO v_thresholds FROM public.app_config WHERE key = 'xp.level_thresholds';
  v_thresholds := COALESCE(v_thresholds,
    '[0,100,250,500,850,1300,1900,2700,3700,5000,6500,8500,11000,14000,18000,23000,30000,40000,55000,75000]'::jsonb);

  WITH do_historico AS (
    SELECT h.salesperson_id, SUM(h.xp_amount)::int AS total
      FROM public.xp_history h
     GROUP BY h.salesperson_id
  ), com_nivel AS (
    SELECT d.salesperson_id,
           d.total,
           GREATEST(
             (SELECT count(*)
                FROM jsonb_array_elements_text(v_thresholds) AS t(v)
               WHERE v::numeric <= d.total),
             1
           )::int AS nivel
      FROM do_historico d
  )
  INSERT INTO public.salesperson_xp (salesperson_id, total_xp, current_level, updated_at)
  SELECT c.salesperson_id, c.total, c.nivel, now() FROM com_nivel c
  ON CONFLICT (salesperson_id) DO UPDATE
    SET total_xp = EXCLUDED.total_xp,
        current_level = EXCLUDED.current_level,
        updated_at = now();

  GET DIAGNOSTICS v_ajustadas = ROW_COUNT;

  RAISE NOTICE 'reconciliacao: % vendedores com agregado igual ao historico', v_ajustadas;
  RAISE NOTICE 'conferencia: historico soma %, agregado soma %',
    (SELECT COALESCE(sum(xp_amount), 0) FROM public.xp_history),
    (SELECT COALESCE(sum(total_xp), 0) FROM public.salesperson_xp);
END;
$$;
