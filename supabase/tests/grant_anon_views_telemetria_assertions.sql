-- Etapa 181 (A-05): impede que o grant anonimo volte nas views de telemetria e
-- de ranking sem sessao.
--
-- Causa raiz: REVOKE ... FROM PUBLIC nao revoga de `anon` (sao papeis
-- diferentes) e o Supabase concede por default privileges. Medido em producao
-- com a chave publicavel antes da migration 20261219550000: 8 views respondem
-- 200 ao papel anonimo.
--
-- Nao entram neste lote, de proposito:
--   race_spectator_view  - rota /race-arena/spectator e acessivel sem sessao
--   race_leaderboard_view - security_invoker, mas alimenta a view acima
--   salespeople_public   - ja responde 401 para anon (fechada antes)
--
-- pre-migration: SELECT CASE WHEN has_table_privilege('anon', 'public.v_platform_slo', 'SELECT') THEN 0 ELSE 1 END
--
-- Somente leitura.

DO $t$
DECLARE
  v_views text[] := ARRAY[
    'v_platform_slo',
    'v_rate_limit_blocked_sellers',
    'v_pipeline_coverage_summary',
    'web_vitals_p75_last7d',
    'latest_briefing_view',
    'contact_best_send_window',
    'call_sentiment_summary',
    'client_purchase_seasonality'
  ];
  v_abertas text[] := '{}';
  v_view text;
BEGIN
  FOREACH v_view IN ARRAY v_views LOOP
    IF to_regclass('public.' || v_view) IS NULL THEN
      RAISE EXCEPTION 'view_protegida_desapareceu: public.%', v_view;
    END IF;

    IF has_table_privilege('anon', 'public.' || v_view, 'SELECT') THEN
      v_abertas := v_abertas || v_view;
    END IF;

    -- A tranca e so do papel anonimo: sem o grant de authenticated as telas
    -- logadas que leem estas views passam a receber 42501.
    IF NOT has_table_privilege('authenticated', 'public.' || v_view, 'SELECT') THEN
      RAISE EXCEPTION 'grant_de_authenticated_foi_removido_em_%', v_view;
    END IF;

    IF NOT has_table_privilege('service_role', 'public.' || v_view, 'SELECT') THEN
      RAISE EXCEPTION 'grant_de_service_role_foi_removido_em_%', v_view;
    END IF;
  END LOOP;

  IF array_length(v_abertas, 1) > 0 THEN
    RAISE EXCEPTION 'grant_anonimo_voltou_nas_views: %', array_to_string(v_abertas, ', ');
  END IF;
END
$t$;
