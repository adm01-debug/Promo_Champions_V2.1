-- Etapa 181 (A-05): fecha o grant anonimo nas views de telemetria e de ranking.
--
-- Medido em producao com a chave publicavel (2026-12-12), antes deste arquivo:
--   views que respondem 200 ao papel anonimo:
--     call_sentiment_summary, client_purchase_seasonality,
--     contact_best_send_window, latest_briefing_view,
--     v_pipeline_coverage_summary, v_rate_limit_blocked_sellers,
--     v_platform_slo, web_vitals_p75_last7d
--   as outras 12 views do schema public ja respondem 401 (fechadas antes).
--
-- Todas as 8 sao security_invoker, entao hoje so vaza a estrutura do painel:
-- a RLS das tabelas-base devolve 0 linhas (content-range */0 para anon). O
-- revoke e a segunda tranca -- o dia em que uma policy abrir, a view deixa de
-- ser caminho de leitura anonima.
--
-- Nao entram aqui race_leaderboard_view e race_spectator_view: alimentam a rota
-- /race-arena/spectator, e salespeople_public tambem fica fora (ja em 401).
-- Nenhuma outra rota sem sessao le estas views -- os consumidores em src/ sao
-- hooks de tela logada (authenticated).
--
-- authenticated e service_role seguem com SELECT: sem eles as telas de SLO,
-- send-time, pipeline coverage e inteligencia de conversa passariam a receber
-- 42501.
--
-- Reverter: GRANT SELECT ON public.<view> TO anon;

REVOKE ALL ON public.v_platform_slo FROM anon;
REVOKE ALL ON public.v_rate_limit_blocked_sellers FROM anon;
REVOKE ALL ON public.v_pipeline_coverage_summary FROM anon;
REVOKE ALL ON public.web_vitals_p75_last7d FROM anon;
REVOKE ALL ON public.latest_briefing_view FROM anon;
REVOKE ALL ON public.contact_best_send_window FROM anon;
REVOKE ALL ON public.call_sentiment_summary FROM anon;
REVOKE ALL ON public.client_purchase_seasonality FROM anon;
