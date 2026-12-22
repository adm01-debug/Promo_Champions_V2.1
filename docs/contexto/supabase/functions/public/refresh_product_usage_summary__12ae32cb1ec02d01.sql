CREATE OR REPLACE FUNCTION public.refresh_product_usage_summary()
 RETURNS integer
 LANGUAGE plpgsql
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
$function$
