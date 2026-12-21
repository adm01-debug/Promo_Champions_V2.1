-- Devolve porta de entrada para a tela /aprovacoes.
--
-- REGRESSAO QUE ESTE ARQUIVO CONSERTA
-- A migration 20270105000000_envio_de_orcamento_e_pedido_de_desconto.sql:84-85
-- moveu a criacao de pedido de desconto DE ORCAMENTO para a RPC
-- public.comercial_desconto_solicitar (SECURITY DEFINER) e, com razao, fechou o
-- INSERT direto na tabela:
--   DROP POLICY IF EXISTS "Users can create requests" ON public.approval_requests;
--   REVOKE INSERT ON public.approval_requests FROM PUBLIC, anon, authenticated;
-- Mas o caminho GENERICO nao migrou junto. A tela /aprovacoes
-- (src/pages/ApprovalWorkflowsPage.tsx, botao "Enviar Solicitacao") abre pedido
-- para QUALQUER workflow de public.approval_workflows (desconto, prazo,
-- condicao especial) e continua inserindo direto na tabela
-- (src/hooks/admin/useApprovalWorkflows.ts:85). Hoje toda tentativa morre em
-- "permission denied for table approval_requests" (42501) — falta o privilegio
-- de tabela, antes mesmo da RLS — e o usuario so ve "Erro ao criar
-- solicitacao".
--
-- O QUE ESTA RPC FAZ
-- Exatamente o que a policy removida permitia, nada a mais: cria o pedido com
-- requester_id = auth.uid(). Nao reabre o INSERT na tabela (isso desfaria o
-- endurecimento de proposito) e nao inventa regra de alcada: quem decide
-- percentual e a RPC de orcamento, que continua sendo o caminho do orcamento.
--
-- NAO ENTRA AQUI (AGENTS.md secao 2.6, fica nos Proximos passos):
-- approval_workflows.auto_approve_below e auto_approve_below_discount existem e
-- nenhuma linha de codigo as consulta. Aprovar sozinho abaixo do limite e regra
-- de negocio nova e precisa de decisao do dono.

CREATE OR REPLACE FUNCTION public.approval_request_criar(
  p_workflow_id uuid,
  p_requested_value numeric,
  p_deal_id uuid DEFAULT NULL::uuid,
  p_deal_name text DEFAULT NULL::text,
  p_original_value numeric DEFAULT NULL::numeric,
  p_discount_percentage numeric DEFAULT NULL::numeric,
  p_justification text DEFAULT NULL::text
)
RETURNS public.approval_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_workflow public.approval_workflows;
  v_request public.approval_requests;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO v_workflow FROM public.approval_workflows WHERE id = p_workflow_id;
  IF v_workflow.id IS NULL THEN
    RAISE EXCEPTION 'workflow_nao_encontrado: %', p_workflow_id USING ERRCODE = 'no_data_found';
  END IF;
  IF NOT v_workflow.is_active THEN
    RAISE EXCEPTION 'workflow_inativo: %', p_workflow_id USING ERRCODE = '42501';
  END IF;

  IF p_requested_value IS NULL THEN
    RAISE EXCEPTION 'valor_solicitado_obrigatorio' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.approval_requests (
    workflow_id, requester_id, deal_id, deal_name,
    requested_value, original_value, discount_percentage, justification,
    status, expires_at
  ) VALUES (
    p_workflow_id, v_uid, p_deal_id, p_deal_name,
    p_requested_value, p_original_value, p_discount_percentage, p_justification,
    'pending', now() + interval '7 days'
  )
  RETURNING * INTO v_request;

  RETURN v_request;
END;
$function$;

COMMENT ON FUNCTION public.approval_request_criar(uuid, numeric, uuid, text, numeric, numeric, text) IS
  'Abre pedido de aprovacao generico pela tela /aprovacoes. Unica porta de entrada depois que a 20270105000000 revogou o INSERT direto em approval_requests; grava sempre requester_id = auth.uid().';

REVOKE ALL ON FUNCTION public.approval_request_criar(uuid, numeric, uuid, text, numeric, numeric, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approval_request_criar(uuid, numeric, uuid, text, numeric, numeric, text)
  TO authenticated, service_role;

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
   WHERE n.nspname = 'public' AND p.proname = 'approval_request_criar';

  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'prova do approval_request_criar falhou: funcao ausente';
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
  -- O INSERT direto continua fechado: a RPC nao e um atalho para reabri-lo.
  IF has_table_privilege('authenticated', 'public.approval_requests', 'INSERT') THEN
    v_faltando := v_faltando || ' insert_direto_reaberto';
  END IF;

  IF v_faltando <> '' THEN
    RAISE EXCEPTION 'prova do approval_request_criar falhou:%', v_faltando;
  END IF;
  RAISE NOTICE 'prova do approval_request_criar: OK (server_time=%)', now();
END $prova$;
