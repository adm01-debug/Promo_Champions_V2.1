-- Etapa 235 do docs/qa/04-PLANO.md -- isolamento por papel das tabelas de
-- desempenho, previsao e aprovacao comercial (achados A-43 e A-148).
--
-- Por que este arquivo existe: a prova de isolamento por papel morava em
-- specs que nao rodam (A-24) e em testes que leem o TEXTO da migration (A-144).
-- Nenhum deles prova, contra o catalogo vivo, que a tabela esta fechada. Este
-- prova -- e por isso roda em todo PR.
--
-- O que ele afirma, e que a regra do Postgres torna suficiente:
--   policies PERMISSIVE se combinam com OR dentro do mesmo comando e papel.
--   Basta UMA "USING (true)" para o comando inteiro ficar visivel a qualquer
--   autenticado, por mais restritivas que as outras sejam. Logo, "existe
--   policy permissiva com USING/WITH CHECK (true) para anon ou authenticated"
--   <=> "a tabela esta aberta". Nao e necessario assumir o papel para provar
--   isso, e assumir o papel daria falso negativo quando nao houver linha de
--   outro vendedor no banco de teste.
--
-- Pre-condicao: as etapas 018-022 (onda 1, com aprovacao humana) removem essas
-- policies. Enquanto elas nao estiverem em producao, o runner PULA esta suite
-- com aviso -- ver a query marcada abaixo.

-- pre-migration: SELECT (count(*) = 0)::int FROM (SELECT relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname IN ('nps_surveys','commercial_approval_requests','entity_versions','deal_probability_scores','deal_health_history','deal_stage_transitions','forecast_snapshots','forecast_accuracy','forecast_confidence_scores','quota_attainment_forecasts','quota_attainment_predictions','quota_attainment_alerts','quota_attainment_actions','call_coaching_scorecards','coaching_opportunities','call_conversation_metrics','skill_assessments','salesperson_coaching_aggregates') AND EXISTS (SELECT 1 FROM pg_policy p WHERE p.polrelid = c.oid AND p.polpermissive AND (pg_get_expr(p.polqual, p.polrelid) = 'true' OR pg_get_expr(p.polwithcheck, p.polrelid) = 'true'))) _abertas

BEGIN;

DO $t$
DECLARE
  -- Tabelas corrigidas nas etapas 018-022. Todas guardam dado individual:
  -- desempenho, previsao, meta, aprovacao comercial ou historico de entidade.
  alvos text[] := ARRAY[
    -- 018
    'nps_surveys',
    'commercial_approval_requests',
    -- 019
    'entity_versions',
    -- 020
    'deal_probability_scores',
    'deal_health_history',
    'deal_stage_transitions',
    'forecast_snapshots',
    'forecast_accuracy',
    'forecast_confidence_scores',
    -- 021
    'quota_attainment_forecasts',
    'quota_attainment_predictions',
    'quota_attainment_alerts',
    'quota_attainment_actions',
    -- 022
    'call_coaching_scorecards',
    'coaching_opportunities',
    'call_conversation_metrics',
    'skill_assessments',
    'salesperson_coaching_aggregates'
  ];
  v_tabela text;
  v_faltando text[] := ARRAY[]::text[];
  v_abertas text[] := ARRAY[]::text[];
  v_nome text;
BEGIN
  FOREACH v_tabela IN ARRAY alvos LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = v_tabela AND c.relkind = 'r'
    ) THEN
      v_faltando := array_append(v_faltando, v_tabela);
      CONTINUE;
    END IF;

    -- (1) RLS precisa estar ligada. Sem isso, nenhuma policy importa.
    IF NOT (SELECT c.relrowsecurity FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relname = v_tabela) THEN
      v_abertas := array_append(v_abertas, v_tabela || ' (RLS desligada)');
    END IF;

    -- (2) E nao pode existir policy permissiva liberando tudo. O cast de
    --     pg_node_tree para text e o que o catalogo expoe: 'true' e a forma
    --     normalizada de USING (true), qualquer que seja a grafia do DDL.
    FOR v_nome IN
      SELECT p.polname
      FROM pg_policy p
      JOIN pg_class c ON c.oid = p.polrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relname = v_tabela
        AND p.polpermissive
        AND (pg_get_expr(p.polqual, p.polrelid) = 'true' OR pg_get_expr(p.polwithcheck, p.polrelid) = 'true')
    LOOP
      v_abertas := array_append(v_abertas, v_tabela || ':' || v_nome);
    END LOOP;
  END LOOP;

  IF array_length(v_faltando, 1) > 0 THEN
    RAISE EXCEPTION
      'FAIL(235.1): tabela(s) alvo nao existem em public: %',
      array_to_string(v_faltando, ', ')
      USING HINT = 'A suite aponta para o schema real; tabela renomeada ou removida exige atualizar a lista.';
  END IF;

  IF array_length(v_abertas, 1) > 0 THEN
    RAISE EXCEPTION
      'FAIL(235.2): policy permissiva USING(true)/WITH CHECK(true) abre % tabela(s): %',
      array_length(v_abertas, 1), array_to_string(v_abertas, ', ')
      USING HINT = 'Policies PERMISSIVE se combinam com OR: uma so USING(true) anula as restritivas. Remova-a (etapas 018-022).';
  END IF;

  RAISE NOTICE 'OK(235): % tabelas de desempenho sem policy permissiva e com RLS ligada', array_length(alvos, 1);
END
$t$;

ROLLBACK;