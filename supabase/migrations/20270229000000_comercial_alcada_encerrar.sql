-- "Encerrar alcada" passa a encerrar de verdade (hoje avisa sucesso sem mexer).
--
-- O QUE ESTA ERRADO HOJE
-- src/hooks/comercial/useAlcadaDesconto.ts (useEncerrarAlcada) faz UPDATE
-- direto em public.comercial_alcada_desconto. A tabela tem RLS ligada
-- (schema.sql:29365) e UMA unica policy — "Alcada vigente e legivel", FOR
-- SELECT (schema.sql:30033). Sem policy de UPDATE, nenhuma linha e elegivel:
-- o UPDATE afeta 0 linhas e NAO devolve erro. O hook nao recebe `error`, cai
-- no onSuccess e mostra "Alcada encerrada — nada foi excluido".
--
-- Consequencia de negocio: o coordenador acredita que encerrou a excecao de
-- desconto de um vendedor e ela continua vigente, liberando desconto acima do
-- permitido. O gatilho de historico tambem nunca dispara, entao a acao
-- 'encerrada' (CHECK em schema.sql:5582) nunca foi gravada uma vez sequer.
--
-- POR QUE RPC E NAO POLICY DE UPDATE
-- Todo o resto deste modulo ja entra por RPC SECURITY DEFINER:
-- comercial_alcada_definir, comercial_alcada_listar, comercial_alcada_historico,
-- comercial_alcada_vigente. Abrir UPDATE na tabela para `authenticated` daria a
-- qualquer usuario autenticado a chance de mexer na propria alcada; a RPC
-- cobra public.pode_aprovar_comercial(), como a comercial_alcada_definir.
--
-- A RPC nao exclui nada: so carimba vigencia_fim. O gatilho
-- comercial_alcada_desconto_registra (schema.sql:28960) grava 'encerrada' no
-- historico sozinho, porque a transicao e exatamente
-- "NEW.vigencia_fim IS NOT NULL AND OLD.vigencia_fim IS NULL".

CREATE OR REPLACE FUNCTION public.comercial_alcada_encerrar(
  p_id uuid,
  p_vigencia_fim date DEFAULT CURRENT_DATE,
  p_motivo text DEFAULT NULL::text
)
RETURNS public.comercial_alcada_desconto
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_linha public.comercial_alcada_desconto;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_linha FROM public.comercial_alcada_desconto WHERE id = p_id;
  IF v_linha.id IS NULL THEN
    RAISE EXCEPTION 'alcada_nao_encontrada: %', p_id USING ERRCODE = 'no_data_found';
  END IF;

  -- Reencerrar reescreveria o historico: a transicao 'encerrada' so existe uma
  -- vez por linha. Quem quer outro prazo define alcada nova.
  IF v_linha.vigencia_fim IS NOT NULL THEN
    RAISE EXCEPTION 'alcada_ja_encerrada: % (vigencia_fim = %)', p_id, v_linha.vigencia_fim
      USING ERRCODE = '42501';
  END IF;

  IF p_vigencia_fim IS NULL THEN
    RAISE EXCEPTION 'vigencia_fim_obrigatoria' USING ERRCODE = '22023';
  END IF;

  IF p_vigencia_fim < v_linha.vigencia_inicio THEN
    RAISE EXCEPTION 'vigencia_fim_antes_do_inicio: % < %', p_vigencia_fim, v_linha.vigencia_inicio
      USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.comercial_alcada_desconto
     SET vigencia_fim = p_vigencia_fim,
         motivo = COALESCE(p_motivo, motivo)
   WHERE id = p_id
  RETURNING * INTO v_linha;

  RETURN v_linha;
END;
$function$;

COMMENT ON FUNCTION public.comercial_alcada_encerrar(uuid, date, text) IS
  'Encerra a alcada de desconto pela vigencia (nunca exclui). Cobra pode_aprovar_comercial() e deixa o gatilho gravar a acao "encerrada" no historico.';

REVOKE ALL ON FUNCTION public.comercial_alcada_encerrar(uuid, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.comercial_alcada_encerrar(uuid, date, text) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Prova
-- ---------------------------------------------------------------------------
DO $prova$
DECLARE
  v_faltando text := '';
  v_oid oid;
BEGIN
  SELECT p.oid INTO v_oid
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND p.proname = 'comercial_alcada_encerrar';

  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'prova do comercial_alcada_encerrar falhou: funcao ausente';
  END IF;

  IF NOT (SELECT prosecdef FROM pg_proc WHERE oid = v_oid) THEN
    v_faltando := v_faltando || ' sem_security_definer';
  END IF;
  IF (SELECT proconfig FROM pg_proc WHERE oid = v_oid) IS NULL THEN
    v_faltando := v_faltando || ' sem_search_path';
  END IF;
  IF has_function_privilege('anon', v_oid, 'EXECUTE') THEN
    v_faltando := v_faltando || ' aberta_para_anon';
  END IF;
  IF NOT has_function_privilege('authenticated', v_oid, 'EXECUTE') THEN
    v_faltando := v_faltando || ' authenticated_sem_execute';
  END IF;
  -- O caminho antigo continua sem porta: nenhuma policy de UPDATE foi criada.
  IF EXISTS (
    SELECT 1 FROM pg_policies
     WHERE schemaname = 'public' AND tablename = 'comercial_alcada_desconto' AND cmd = 'UPDATE'
  ) THEN
    v_faltando := v_faltando || ' policy_de_update_inesperada';
  END IF;

  IF v_faltando <> '' THEN
    RAISE EXCEPTION 'prova do comercial_alcada_encerrar falhou:%', v_faltando;
  END IF;
  RAISE NOTICE 'prova do comercial_alcada_encerrar: OK (server_time=%)', now();
END $prova$;
