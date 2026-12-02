-- Scorecard de coaching: dimensão sem análise passa a ser NULL, não 0.
--
-- POR QUE
--
-- `aggregate-coaching-scorecard` preenchia nota inventada quando a análise não
-- existia — 50 para perguntas e 60 para objeções (metade do peso da nota),
-- 50 para talk e 55 para sentimento. A tela exibia isso como desempenho do
-- vendedor, com média de 30 dias calculada em cima. A function passa a gravar
-- NULL na dimensão que ninguém mediu, calcular a nota só com o que foi medido
-- (pesos renormalizados) e registrar a cobertura em `factors`.
--
-- As colunas eram `numeric NOT NULL DEFAULT 0`, e 0 é uma nota legítima
-- ("péssimo"), então não havia como dizer "não medido". Isto só solta o
-- NOT NULL: nenhuma linha existente muda, nenhum dado é apagado, e o default 0
-- continua para quem insere sem a coluna. Reversível com SET NOT NULL depois de
-- um backfill, se algum dia se quiser voltar.
--
-- Verificação depois de aplicar:
--   SELECT column_name, is_nullable FROM information_schema.columns
--    WHERE table_schema='public'
--      AND table_name IN ('call_coaching_scorecards','salesperson_coaching_aggregates')
--      AND column_name LIKE '%score%' OR column_name LIKE 'avg_%';

ALTER TABLE public.call_coaching_scorecards
  ALTER COLUMN talk_score DROP NOT NULL,
  ALTER COLUMN question_score DROP NOT NULL,
  ALTER COLUMN objection_score DROP NOT NULL,
  ALTER COLUMN sentiment_score DROP NOT NULL,
  ALTER COLUMN moments_score DROP NOT NULL;

COMMENT ON COLUMN public.call_coaching_scorecards.talk_score IS
  'Nota 0-100 de talk ratio/pace. NULL = call_conversation_metrics não analisou esta gravação (nunca 0 por ausência).';
COMMENT ON COLUMN public.call_coaching_scorecards.question_score IS
  'Nota 0-100 de qualidade de perguntas. NULL = call_question_analysis não analisou esta gravação.';
COMMENT ON COLUMN public.call_coaching_scorecards.objection_score IS
  'Nota 0-100 de tratamento de objeções. NULL = call_objection_analysis não analisou esta gravação.';
COMMENT ON COLUMN public.call_coaching_scorecards.sentiment_score IS
  'Nota 0-100 de sentimento. NULL = sem timeline de sentimento e sem sentimento na gravação.';
COMMENT ON COLUMN public.call_coaching_scorecards.moments_score IS
  'Nota 0-100 de momentos críticos. NULL = análise não terminou (call_recordings.status <> ''ready'') e nenhum momento registrado.';
COMMENT ON COLUMN public.call_coaching_scorecards.overall_score IS
  'Média ponderada SÓ das dimensões medidas, com pesos renormalizados. factors.cobertura_do_peso diz quanto do peso original isso representa; factors.dimensoes_medidas lista quais entraram.';

ALTER TABLE public.salesperson_coaching_aggregates
  ALTER COLUMN avg_overall DROP NOT NULL,
  ALTER COLUMN avg_talk DROP NOT NULL,
  ALTER COLUMN avg_questions DROP NOT NULL,
  ALTER COLUMN avg_objections DROP NOT NULL,
  ALTER COLUMN avg_sentiment DROP NOT NULL,
  ALTER COLUMN trend_delta DROP NOT NULL;

COMMENT ON COLUMN public.salesperson_coaching_aggregates.avg_talk IS
  'Média de talk_score nas calls do período, ignorando as não medidas. NULL = nenhuma call do período teve essa dimensão medida.';
COMMENT ON COLUMN public.salesperson_coaching_aggregates.avg_questions IS
  'Média de question_score ignorando as não medidas. NULL = nenhuma medição no período.';
COMMENT ON COLUMN public.salesperson_coaching_aggregates.avg_objections IS
  'Média de objection_score ignorando as não medidas. NULL = nenhuma medição no período.';
COMMENT ON COLUMN public.salesperson_coaching_aggregates.avg_sentiment IS
  'Média de sentiment_score ignorando as não medidas. NULL = nenhuma medição no período.';
COMMENT ON COLUMN public.salesperson_coaching_aggregates.trend_delta IS
  'Diferença entre a média dos últimos 30 dias e a dos 30 anteriores. NULL = falta um dos dois períodos, em vez de 0 ("estável") inventado.';
