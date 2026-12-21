-- Liga o produtor que faltava em public.product_usage_summary.
--
-- CAUSA: a tabela tem TRES leitores em producao e ZERO escritores em todo o
-- repositorio (grep de INSERT/UPDATE em supabase/ e de .from() em src/ e
-- supabase/functions/ so devolve CREATE TABLE, FK, RLS, policies e grants):
--   1. supabase/functions/customer-success-360/index.ts:71 (dau/wau/mau/
--      last_login_at/top_features/adoption_score -> aba de adocao do CS 360);
--   2. supabase/functions/expansion-detector/index.ts:138 (adoption_score);
--   3. private.compute_customer_health_v2 (supabase/schema.sql:9097), chamada
--      pelo front via RPC public.compute_customer_health_v2.
--
-- Os dois ultimos MENTEM EM SILENCIO em vez de falhar: schema.sql:9098 faz
-- COALESCE(_adoption, 50), entao o fator de uso do health score v2 vale 50
-- fixo para toda conta, e o expansion-detector le adoption_score 0 para todas.
--
-- A fonte ja existe e ja e alimentada de verdade: public.product_usage_events
-- recebe escrita de trackProductUsage (src/hooks/customer-success/
-- useProductUsage.ts:110, chamada de src/pages/AccountDetail.tsx:20). Faltava
-- apenas consolidar evento -> resumo. Nenhuma tela nova: os consumidores ja
-- estao ligados ponta a ponta.
--
-- REGRA DE AGREGACAO (a mesma de agruparAdocaoPorConta,
-- src/hooks/customer-success/useProductUsage.ts:28, agora em SQL):
--   - dau/wau/mau  = usuarios distintos (lower(user_email)) em 1 / 7 / 30 dias;
--   - top_features = top 5 feature_key por eventos, com usuarios distintos e
--     ultimo uso -- mesmos tres numeros que o painel ja mostra;
--   - last_login_at = ultimo evento de login observado (event_type 'login' ou
--     'session_start'); NULL quando nao ha nenhum, em vez de fingir um valor;
--   - adoption_score = 60% amplitude + 40% frequencia, em 0..100:
--       amplitude  = feature_key distintas da conta / feature_key distintas
--                    vistas no sistema na mesma janela de 30 dias;
--       frequencia = dias distintos com evento / 30.
--
-- CONTA SEM EVENTO NA JANELA NAO RECEBE LINHA ZERADA, de proposito: o
-- COALESCE(_adoption, 50) do health score trata "sem linha" como neutro, e
-- gravar 0 derrubaria em silencio o score de toda conta que ainda nao e
-- instrumentada. Linha de conta que saiu da janela e apagada (escopo pelo
-- account_id), para o resumo nao mostrar numero velho como se fosse de hoje.
--
-- Idempotente: CREATE OR REPLACE + upsert por account_id + job de cron criado
-- so se ainda nao existir.

CREATE OR REPLACE FUNCTION public.refresh_product_usage_summary()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO 'public'
AS $function$
DECLARE
  _janela_inicio timestamptz := now() - interval '30 days';
  _features_catalogo integer;
  _contas_afetadas integer;
BEGIN
  -- Denominador da amplitude: superficie de funcionalidades realmente usada no
  -- sistema na janela. Minimo 1 para nunca dividir por zero.
  SELECT GREATEST(COUNT(DISTINCT feature_key), 1) INTO _features_catalogo
  FROM public.product_usage_events
  WHERE occurred_at >= _janela_inicio;

  WITH eventos AS (
    SELECT account_id, lower(user_email) AS email, feature_key, event_type, occurred_at
    FROM public.product_usage_events
    WHERE occurred_at >= _janela_inicio
  ),
  por_conta AS (
    SELECT
      account_id,
      COUNT(DISTINCT email) FILTER (WHERE occurred_at >= now() - interval '1 day')  AS dau,
      COUNT(DISTINCT email) FILTER (WHERE occurred_at >= now() - interval '7 days') AS wau,
      COUNT(DISTINCT email)                                                         AS mau,
      MAX(occurred_at) FILTER (WHERE event_type IN ('login', 'session_start'))      AS last_login_at,
      COUNT(DISTINCT feature_key)                                                   AS features_usadas,
      COUNT(DISTINCT occurred_at::date)                                             AS dias_ativos
    FROM eventos
    GROUP BY account_id
  ),
  por_feature AS (
    SELECT
      account_id,
      feature_key,
      COUNT(*)               AS eventos,
      COUNT(DISTINCT email)  AS usuarios,
      MAX(occurred_at)       AS ultimo_em,
      ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY COUNT(*) DESC, feature_key) AS posicao
    FROM eventos
    GROUP BY account_id, feature_key
  ),
  top AS (
    SELECT
      account_id,
      jsonb_agg(
        jsonb_build_object(
          'feature_key', feature_key,
          'eventos', eventos,
          'usuarios', usuarios,
          'ultimo_em', ultimo_em
        )
        ORDER BY posicao
      ) AS top_features
    FROM por_feature
    WHERE posicao <= 5
    GROUP BY account_id
  )
  INSERT INTO public.product_usage_summary
    (account_id, dau, wau, mau, last_login_at, top_features, adoption_score, computed_at)
  SELECT
    c.account_id,
    c.dau,
    c.wau,
    c.mau,
    c.last_login_at,
    COALESCE(t.top_features, '[]'::jsonb),
    LEAST(
      100,
      GREATEST(
        0,
        ROUND(
          0.6 * LEAST(100.0, 100.0 * c.features_usadas / _features_catalogo)
          + 0.4 * LEAST(100.0, 100.0 * c.dias_ativos / 30.0)
        )::integer
      )
    ),
    now()
  FROM por_conta c
  LEFT JOIN top t ON t.account_id = c.account_id
  -- So conta que ainda existe: product_usage_events.account_id nao tem FK.
  WHERE EXISTS (SELECT 1 FROM public.accounts a WHERE a.id = c.account_id)
  ON CONFLICT (account_id) DO UPDATE SET
    dau            = EXCLUDED.dau,
    wau            = EXCLUDED.wau,
    mau            = EXCLUDED.mau,
    last_login_at  = EXCLUDED.last_login_at,
    top_features   = EXCLUDED.top_features,
    adoption_score = EXCLUDED.adoption_score,
    computed_at    = EXCLUDED.computed_at;

  GET DIAGNOSTICS _contas_afetadas = ROW_COUNT;

  -- Conta que saiu da janela volta a "sem dado" em vez de ficar com numero
  -- velho: o health score trata ausencia de linha como neutro.
  DELETE FROM public.product_usage_summary s
  WHERE NOT EXISTS (
    SELECT 1 FROM public.product_usage_events e
    WHERE e.account_id = s.account_id
      AND e.occurred_at >= _janela_inicio
  );

  RETURN _contas_afetadas;
END;
$function$;

COMMENT ON FUNCTION public.refresh_product_usage_summary() IS
  'Consolida public.product_usage_events (30 dias) em public.product_usage_summary: dau/wau/mau, top_features, last_login_at e adoption_score (60% amplitude + 40% frequencia). Roda pelo job de cron refresh-product-usage-summary-daily. Devolve quantas contas foram gravadas.';

-- Grants minimos: so o cron (postgres) e o service_role executam. O front nao
-- chama esta funcao -- quem le o resumo le a tabela, com a RLS dela.
REVOKE ALL ON FUNCTION public.refresh_product_usage_summary() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_product_usage_summary() TO service_role;

-- Agendamento: 05:37, antes do expansion-detector-daily das 06:00
-- (20261208300000_agenda_crons_orfaos.sql:15), que le adoption_score -- assim
-- ele acha o resumo do dia, nao o da vespera. Minuto quebrado de proposito:
-- 20261125110000_espalha_schedules_cron_evita_startup_timeout.sql mostra que
-- minuto redondo concentra jobs e gera 'job startup timeout'.
DO $body$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'refresh-product-usage-summary-daily') THEN
    PERFORM cron.schedule('refresh-product-usage-summary-daily', '37 5 * * *',
      $cmd$SELECT public.refresh_product_usage_summary();$cmd$);
  END IF;
END;
$body$;
