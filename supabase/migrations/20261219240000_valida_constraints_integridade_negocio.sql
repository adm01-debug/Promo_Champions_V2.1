-- Etapa 078 do plano de QA (docs/qa/04-PLANO.md).
--
-- Os tres CHECK abaixo entraram NOT VALID em
-- 20261116223100_constraints_integridade_negocio.sql (linhas 30-33) e a
-- validacao posterior nunca foi feita. "NOT VALID" ja impede INSERT/UPDATE
-- com valor invalido desde aquela migration; falta so confirmar o historico.
--
-- Esta migration NAO corrige dado. Para cada constraint: conta as violacoes
-- e so roda VALIDATE CONSTRAINT se a contagem for zero. Se houver violacao,
-- a constraint continua NOT VALID e a contagem fica registrada em
-- supabase_migrations.schema_migrations.statements (visivel via
-- db_migrations/pg_catalog) para o dono decidir a correcao de dado — nao e
-- papel desta migration decidir isso.
--
-- Rollback: nao se aplica. VALIDATE CONSTRAINT so faz uma varredura de
-- leitura; nao alterou nenhuma linha, nenhum dado e nenhuma definicao de
-- constraint (o CHECK em si nao muda, so marca convalidated=true quando
-- passa). Nao ha o que desfazer.
--
-- Verificado localmente (Postgres 16 descartavel, ver corpo da PR) com os 3
-- cenarios: tabela sem violacao (valida), tabela com violacao (fica NOT
-- VALID e emite WARNING com a contagem) e tabela ja validada (idempotente).
-- Nao foi executado em producao: ver docs/qa/05-PROGRESSO.md.

DO $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.quotes
  WHERE total_value < 0;

  IF v_count = 0 THEN
    ALTER TABLE public.quotes
      VALIDATE CONSTRAINT quotes_total_value_non_negative;
  ELSE
    RAISE WARNING 'quotes_total_value_non_negative: % linha(s) com total_value < 0 no historico — constraint continua NOT VALID; correcao de dado e decisao do dono', v_count;
  END IF;
END;
$$;

DO $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.orders
  WHERE total < 0;

  IF v_count = 0 THEN
    ALTER TABLE public.orders
      VALIDATE CONSTRAINT orders_total_non_negative;
  ELSE
    RAISE WARNING 'orders_total_non_negative: % linha(s) com total < 0 no historico — constraint continua NOT VALID; correcao de dado e decisao do dono', v_count;
  END IF;
END;
$$;

DO $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.lead_scores
  WHERE score < 0 OR score > 100;

  IF v_count = 0 THEN
    ALTER TABLE public.lead_scores
      VALIDATE CONSTRAINT lead_scores_score_range;
  ELSE
    RAISE WARNING 'lead_scores_score_range: % linha(s) com score fora de 0-100 no historico — constraint continua NOT VALID; correcao de dado e decisao do dono', v_count;
  END IF;
END;
$$;
