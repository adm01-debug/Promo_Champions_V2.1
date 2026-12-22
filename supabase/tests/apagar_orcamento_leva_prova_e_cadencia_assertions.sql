-- Apagar um orcamento precisa levar junto a prova da RN-24 e a candencia.
--
-- BUG QUE ISTO TRAVA: desde a RN-24 (20261221050000) nenhum orcamento com prova
-- de aprovacao podia ser apagado — quote_client_approval_evidence.quote_id era
-- ON DELETE RESTRICT e `authenticated` nao tem DELETE nem UPDATE na prova (ela e
-- imutavel por desenho), entao nem a Lixeira do /orcamentos nem o cleanupQuote do
-- E2E tinham saida. A migracao 20270261000000 troca as tres FKs para CASCADE.
--
-- Somente leitura.
-- pre-migration: SELECT CASE WHEN count(*) FILTER (WHERE confdeltype = 'c') = 3 THEN 1 ELSE 0 END FROM pg_constraint WHERE conname IN ('quote_client_approval_evidence_quote_id_fkey','cadence_tasks_prospect_cadence_id_fkey','cadence_ab_assignments_prospect_cadence_id_fkey')
DO $t$
DECLARE
  v_fk text;
  v_del "char";
  v_esperadas text[] := ARRAY[
    'quote_client_approval_evidence_quote_id_fkey',
    'cadence_tasks_prospect_cadence_id_fkey',
    'cadence_ab_assignments_prospect_cadence_id_fkey'
  ];
BEGIN
  FOREACH v_fk IN ARRAY v_esperadas LOOP
    SELECT confdeltype INTO v_del FROM pg_constraint WHERE conname = v_fk;
    IF v_del IS NULL THEN
      RAISE EXCEPTION 'fk_ausente: % nao existe', v_fk;
    END IF;
    IF v_del <> 'c' THEN
      RAISE EXCEPTION 'cadeia_de_exclusao_incompleta: % esta com ON DELETE %, esperado CASCADE',
        v_fk, v_del;
    END IF;
  END LOOP;
END
$t$;