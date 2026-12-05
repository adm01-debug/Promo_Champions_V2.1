-- F2519: o trigger de auto-enroll precisa registrar quando nenhuma regra casa.
-- pre-migration: SELECT CASE WHEN position('cadence_auto_enroll_sem_regra' in pg_get_functiondef('private.auto_enroll_in_cadence()'::regprocedure)) > 0 THEN 1 ELSE 0 END
-- Somente leitura.
DO $t$
DECLARE
  v_def text;
  v_acl text;
BEGIN
  SELECT pg_get_functiondef('private.auto_enroll_in_cadence()'::regprocedure) INTO v_def;
  IF position('cadence_auto_enroll_sem_regra' in v_def) = 0 THEN
    RAISE EXCEPTION 'auto_enroll_nao_registra_caso_sem_regra';
  END IF;
  IF position('regras_ativas_cadastradas' in v_def) = 0 THEN
    RAISE EXCEPTION 'auto_enroll_nao_distingue_sem_regra_de_regra_que_nao_casa';
  END IF;
  IF position('prospect_cadences' in v_def) = 0 THEN
    RAISE EXCEPTION 'auto_enroll_perdeu_a_inscricao';
  END IF;

  -- Função SECURITY DEFINER chamada por trigger não pode ficar executável por anon/authenticated.
  -- postgres/service_role mantendo EXECUTE é o default do schema e não expõe a função a usuário final.
  IF has_function_privilege('anon', 'private.auto_enroll_in_cadence()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'private.auto_enroll_in_cadence()', 'EXECUTE') THEN
    SELECT coalesce(array_to_string(proacl, ','), '') INTO v_acl
    FROM pg_proc WHERE oid = 'private.auto_enroll_in_cadence()'::regprocedure;
    RAISE EXCEPTION 'auto_enroll_acl_inesperada_%', v_acl;
  END IF;
END
$t$;
