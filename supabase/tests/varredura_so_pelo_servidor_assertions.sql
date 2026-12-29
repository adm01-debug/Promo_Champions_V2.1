-- E767: ninguem logado consegue trocar dado de pessoa em todas as tabelas pela
-- API. A prova e o comportamento, nao o grant: a tela do admin fica no ar e
-- quem nao e admin recebe 'forbidden' de dentro da funcao.
BEGIN;

DO $t$
DECLARE
  v_resultado record;
  v_erro text;
  v_negou boolean := false;
BEGIN
  SELECT * INTO v_resultado FROM public.varredura_de_pii_recusa_provar();

  IF NOT v_resultado.pode_chamar THEN
    RAISE EXCEPTION 'a tela do admin perdeu acesso: authenticated sem EXECUTE em anonymize_jsonb_pii';
  END IF;

  IF NOT v_resultado.anon_bloqueado THEN
    RAISE EXCEPTION 'anon ainda alcanca anonymize_jsonb_pii';
  END IF;

  IF NOT v_resultado.servidor_ok THEN
    RAISE EXCEPTION 'service_role perdeu EXECUTE em anonymize_jsonb_pii';
  END IF;

  -- Chamada como alguem logado sem papel de admin: tem que sair forbidden.
  PERFORM set_config('request.jwt.claims',
                     '{"sub":"a9640000-0000-4000-8000-0000000000ff","role":"authenticated"}',
                     true);
  BEGIN
    PERFORM public.anonymize_jsonb_pii('ninguem@teste.local', NULL, NULL, NULL, true);
  EXCEPTION WHEN OTHERS THEN
    v_erro := SQLERRM;
    v_negou := v_erro LIKE '%forbidden%';
    IF NOT v_negou THEN
      RAISE EXCEPTION 'recusou pelo motivo errado: %', v_erro;
    END IF;
  END;

  IF NOT v_negou THEN
    RAISE EXCEPTION 'usuario logado sem papel de admin conseguiu varrer dado de pessoa';
  END IF;
END
$t$;

SELECT 'varredura_so_pelo_servidor: OK' AS result;
ROLLBACK;
