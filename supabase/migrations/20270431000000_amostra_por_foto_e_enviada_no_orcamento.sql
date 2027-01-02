-- Amostra por foto e amostra enviada no orcamento (E463, CHA:23).
-- types-drift: pre-migration
--
-- O dono definiu as duas situacoes (15/12/2026, item 19): amostra aprovada por FOTO
-- e amostra ENVIADA ao cliente; regras a definir. A amostra so sai com aprovacao
-- do Diretor (DOMINIO/03-PESSOAS-E-ACESSOS.md:362, 391).
--
-- Regras no banco:
--   * o vendedor do pedido (ou a gestao comercial) registra a amostra no orcamento;
--   * tipo: 'foto' ou 'enviada'; aprovacao do Diretor obrigatoria para os dois tipos
--     (opcao mais restritiva, art. 4 da ordem E463) - sem aprovacao a amostra nao avanca;
--   * quem pediu nao aprova a propria amostra; recusa exige motivo;
--   * limites de 10 unidades e 3 enderecos (C21-35): NAO confirmados pelo dono. Ao
--     exceder, fica um aviso na linha (aviso_limite) e NAO bloqueia;
--   * a cobranca da amostra NAO e gerada aqui: a regra de cobranca do dono nao esta
--     escrita (Q037 em aberto em DOMINIO/QUESTIONARIO-DO-DONO.md:293) e a procedencia
--     nao pode ser inventada. A coluna cobranca_status nasce 'pendente_regra'.
--     Funcao public.amostra_registrar_cobranca() fica bloqueada ate a regra existir.
--   * escrita so pelas funcoes; nada e apagado.
--
-- Desfazer: supabase/volta/20270431000000_amostra_por_foto_e_enviada_no_orcamento.volta.sql
-- (nao apaga dado: recusa se houver amostra registrada).

CREATE TABLE IF NOT EXISTS public.orcamento_amostra (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  tipo text NOT NULL,
  -- [{ item_id, quantidade }]
  itens jsonb NOT NULL,
  enderecos integer NOT NULL DEFAULT 1,
  motivo text NOT NULL,
  status text NOT NULL DEFAULT 'aguardando_aprovacao',
  solicitado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  solicitado_em timestamptz NOT NULL DEFAULT now(),
  aprovado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  aprovado_em timestamptz,
  recusado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  recusado_em timestamptz,
  motivo_recusa text,
  aviso_limite text,
  cobranca_status text NOT NULL DEFAULT 'pendente_regra',
  cobranca_id uuid,
  observacao text,
  CONSTRAINT orcamento_amostra_tipo_check CHECK (tipo IN ('foto', 'enviada')),
  CONSTRAINT orcamento_amostra_status_check
    CHECK (status IN ('aguardando_aprovacao', 'aprovada', 'recusada', 'enviada', 'concluida')),
  CONSTRAINT orcamento_amostra_enderecos_check CHECK (enderecos BETWEEN 1 AND 100),
  CONSTRAINT orcamento_amostra_itens_check
    CHECK (jsonb_typeof(itens) = 'array' AND jsonb_array_length(itens) > 0),
  CONSTRAINT orcamento_amostra_cobranca_check
    CHECK (cobranca_status IN ('pendente_regra', 'cobrada', 'isenta'))
);

COMMENT ON TABLE public.orcamento_amostra IS
  'Amostra por foto e amostra enviada registradas no orcamento (E463). Exige aprovacao do Diretor; cobranca pendente de regra escrita (Q037).';

COMMENT ON COLUMN public.orcamento_amostra.aviso_limite IS
  'Textos dos limites 10 unidades / 3 enderecos (C21-35) NAO confirmados pelo dono; aviso que nao bloqueia.';

COMMENT ON COLUMN public.orcamento_amostra.cobranca_status IS
  'pendente_regra enquanto o dono nao escrever a regra de cobranca da amostra; cobrada/isenta so por amostra_registrar_cobranca.';

CREATE INDEX IF NOT EXISTS orcamento_amostra_order_idx
  ON public.orcamento_amostra (order_id, solicitado_em DESC);
CREATE INDEX IF NOT EXISTS orcamento_amostra_pendente_idx
  ON public.orcamento_amostra (order_id) WHERE status = 'aguardando_aprovacao';

ALTER TABLE public.orcamento_amostra ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.orcamento_amostra FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.orcamento_amostra TO authenticated, service_role;
GRANT ALL ON TABLE public.orcamento_amostra TO service_role;

DROP POLICY IF EXISTS orcamento_amostra_select ON public.orcamento_amostra;
CREATE POLICY orcamento_amostra_select ON public.orcamento_amostra
  FOR SELECT TO authenticated
  USING (
    solicitado_por = (SELECT auth.uid())
    OR public.is_admin_or_manager(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.orders o
       WHERE o.id = orcamento_amostra.order_id
         AND o.salesperson_id = public.get_current_salesperson_id()
    )
  );

DROP POLICY IF EXISTS orcamento_amostra_restrict_teste ON public.orcamento_amostra;
CREATE POLICY orcamento_amostra_restrict_teste ON public.orcamento_amostra
  AS RESTRICTIVE FOR SELECT TO authenticated
  USING (
    NOT EXISTS (
      SELECT 1 FROM public.orders o
       WHERE o.id = orcamento_amostra.order_id AND o.eh_teste = true
    )
    OR public.is_admin_or_manager(auth.uid())
  );

-- Quantidade maxima por item nao pode passar do pedido; cada linha tem que ser peca
-- (frete nao entra); exige ao menos um item com quantidade > 0.
CREATE OR REPLACE FUNCTION private.amostra_conferir_itens(p_order_id uuid, p_itens jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_item record;
  v_linha jsonb;
  v_qtd integer;
  v_achou boolean;
BEGIN
  IF p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0 THEN
    RAISE EXCEPTION '[ITENS_OBRIGATORIOS] Informe ao menos um item da amostra.' USING ERRCODE = 'check_violation';
  END IF;
  FOR v_linha IN SELECT jsonb_array_elements(p_itens) LOOP
    IF jsonb_typeof(v_linha) <> 'object' THEN
      RAISE EXCEPTION '[ITEM_INVALIDO] Item da amostra em formato invalido.' USING ERRCODE = '22023';
    END IF;
    IF (v_linha->>'item_id') IS NULL OR (v_linha->>'item_id') = '' THEN
      RAISE EXCEPTION '[ITEM_OBRIGATORIO] Item da amostra sem identificacao.' USING ERRCODE = 'check_violation';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.order_items oi WHERE oi.id = (v_linha->>'item_id')::uuid AND oi.order_id = p_order_id) THEN
      RAISE EXCEPTION '[ITEM_DE_OUTRO_PEDIDO] Item nao pertence a este orcamento.' USING ERRCODE = 'check_violation';
    END IF;
    IF (v_linha->>'quantidade') IS NULL OR (v_linha->>'quantidade') !~ '^[0-9]+$' THEN
      RAISE EXCEPTION '[QUANTIDADE_INVALIDA] A quantidade da amostra deve ser um numero inteiro maior que zero.' USING ERRCODE = 'check_violation';
    END IF;
    v_qtd := (v_linha->>'quantidade')::integer;
    IF v_qtd <= 0 THEN
      RAISE EXCEPTION '[QUANTIDADE_INVALIDA] A quantidade da amostra deve ser maior que zero.' USING ERRCODE = 'check_violation';
    END IF;
    SELECT oi.id, oi.quantity, oi.eh_frete INTO v_item
      FROM public.order_items oi WHERE oi.id = (v_linha->>'item_id')::uuid;
    v_achou := v_item.id IS NOT NULL;
    IF NOT v_achou OR v_item.eh_frete THEN
      RAISE EXCEPTION '[ITEM_INVALIDO] Frete ou linha de valor nao entra na amostra.' USING ERRCODE = 'check_violation';
    END IF;
    IF v_qtd > v_item.quantity THEN
      RAISE EXCEPTION '[QUANTIDADE_ACIMA_DO_PEDIDO] A amostra nao pode ser maior do que a quantidade do pedido.' USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_itens) x
              GROUP BY (x->>'item_id')::uuid HAVING count(*) > 1) THEN
    RAISE EXCEPTION '[ITEM_REPETIDO] Item repetido na amostra: informe cada item uma unica vez, com a quantidade total.' USING ERRCODE = 'check_violation';
  END IF;
END;
$$;

-- Limites 10 unidades / 3 enderecos (C21-35) so produzem AVISO (nao bloqueiam).
CREATE OR REPLACE FUNCTION private.amostra_aviso_limite(p_itens jsonb, p_enderecos integer)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT NULLIF(concat_ws(' ',
    CASE WHEN (SELECT COALESCE(sum((x->>'quantidade')::integer), 0) FROM jsonb_array_elements(p_itens) x) > 10
      THEN 'Acima de 10 unidades (limite a confirmar com o dono).' END,
    CASE WHEN COALESCE(p_enderecos, 0) > 3
      THEN 'Acima de 3 enderecos de coleta (limite a confirmar com o dono).' END
  ), '');
$$;

CREATE OR REPLACE FUNCTION public.orcamento_amostra_registrar(
  p_order_id uuid,
  p_tipo text,
  p_itens jsonb,
  p_motivo text,
  p_enderecos integer DEFAULT 1
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_pedido record;
  v_amostra_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF p_tipo IS NULL OR p_tipo NOT IN ('foto', 'enviada') THEN
    RAISE EXCEPTION '[TIPO_INVALIDO] Escolha se a amostra e por foto ou enviada.' USING ERRCODE = '22023';
  END IF;
  IF NULLIF(btrim(COALESCE(p_motivo, '')), '') IS NULL THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Informe o motivo da amostra.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_enderecos IS NULL OR p_enderecos < 1 THEN
    RAISE EXCEPTION '[ENDERECOS_INVALIDOS] Informe ao menos um endereco de coleta.' USING ERRCODE = '22023';
  END IF;
  SELECT o.id, o.status, o.salesperson_id, o.eh_teste INTO v_pedido
    FROM public.orders o WHERE o.id = p_order_id FOR SHARE;
  IF v_pedido.id IS NULL THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Orcamento nao encontrado.' USING ERRCODE = 'no_data_found';
  END IF;
  IF NOT COALESCE(v_pedido.salesperson_id = public.get_current_salesperson_id(), false)
     AND NOT COALESCE(public.is_admin_or_manager(v_uid), false) THEN
    RAISE EXCEPTION '[NAO_E_DO_VENDEDOR] Voce so registra amostra dos seus proprios orcamentos.' USING ERRCODE = '42501';
  END IF;
  IF v_pedido.eh_teste AND NOT public.is_admin_or_manager(v_uid) THEN
    RAISE EXCEPTION '[PEDIDO_DE_TESTE] Pedido de teste nao recebe amostra.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_pedido.status IN ('cancelled', 'canceled', 'archived') THEN
    RAISE EXCEPTION '[PEDIDO_ENCERRADO] Orcamento cancelado nao recebe amostra.' USING ERRCODE = 'check_violation';
  END IF;
  PERFORM private.amostra_conferir_itens(p_order_id, p_itens);
  INSERT INTO public.orcamento_amostra (order_id, tipo, itens, enderecos, motivo,
                                        solicitado_por, solicitado_em, aviso_limite)
  VALUES (p_order_id, p_tipo, p_itens, p_enderecos, btrim(p_motivo), v_uid, now(),
          private.amostra_aviso_limite(p_itens, p_enderecos))
  RETURNING id INTO v_amostra_id;
  -- salespeople.id nao e auth.users.id: a notificacao vai para o usuario do vendedor.
  IF v_pedido.salesperson_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
    SELECT u.auth_user_id, 'amostra', 'Amostra aguardando aprovacao do Diretor',
           'Pedido ' || o.order_number || ' (' || p_tipo || ')',
           'approval', 'high', '/acompanhamento-pedidos/' || o.id, 'Ver pedido',
           jsonb_build_object('order_id', o.id, 'amostra_id', v_amostra_id)
      FROM public.orders o
      JOIN public.salespeople u ON u.id = o.salesperson_id
     WHERE o.id = p_order_id AND u.auth_user_id IS NOT NULL;
  END IF;
  RETURN v_amostra_id;
END;
$$;

-- Aprovar ou recusar: so Diretor. Sem perfil Diretor no enum (app_role tem admin,
-- manager, salesperson, coordenador_comercial), a opcao mais restritiva e admin.
-- Quem registrou nao aprova a propria amostra.
CREATE OR REPLACE FUNCTION public.orcamento_amostra_decidir(
  p_id uuid,
  p_aprovar boolean,
  p_motivo_recusa text DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_a public.orcamento_amostra%ROWTYPE;
  v_motivo text := NULLIF(btrim(COALESCE(p_motivo_recusa, '')), '');
  v_ok boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  SELECT public.has_role(v_uid, 'admin'::public.app_role) INTO v_ok;
  IF NOT COALESCE(v_ok, false) THEN
    RAISE EXCEPTION '[SOMENTE_DIRETOR] So o Diretor aprova ou recusa amostra.' USING ERRCODE = '42501';
  END IF;
  IF p_aprovar IS NULL THEN
    RAISE EXCEPTION '[DECISAO_INVALIDA] Informe se aprova ou recusa.' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_a FROM public.orcamento_amostra WHERE id = p_id FOR UPDATE;
  IF v_a.id IS NULL THEN
    RAISE EXCEPTION '[AMOSTRA_NAO_ENCONTRADA] Amostra nao encontrada.' USING ERRCODE = 'no_data_found';
  END IF;
  IF v_a.status <> 'aguardando_aprovacao' THEN
    RAISE EXCEPTION '[JA_DECIDIDA] Esta amostra nao esta mais aguardando aprovacao.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_a.solicitado_por = v_uid THEN
    RAISE EXCEPTION '[NAO_DECIDE_A_PROPRIA] Quem registrou a amostra nao pode aprova-la.' USING ERRCODE = '42501';
  END IF;
  IF NOT p_aprovar AND v_motivo IS NULL THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Diga por que recusou.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE public.orcamento_amostra
     SET status = CASE WHEN p_aprovar THEN 'aprovada' ELSE 'recusada' END,
         aprovado_por = CASE WHEN p_aprovar THEN v_uid END,
         aprovado_em = CASE WHEN p_aprovar THEN now() END,
         recusado_por = CASE WHEN NOT p_aprovar THEN v_uid END,
         recusado_em = CASE WHEN NOT p_aprovar THEN now() END,
         motivo_recusa = CASE WHEN NOT p_aprovar THEN v_motivo END
   WHERE id = p_id;
  IF v_a.solicitado_por IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
    SELECT v_a.solicitado_por, 'amostra',
           CASE WHEN p_aprovar THEN 'Amostra aprovada pelo Diretor' ELSE 'Amostra recusada pelo Diretor' END,
           COALESCE('Amostra ' || v_a.tipo || COALESCE(': ' || v_motivo, ''), ''),
           'approval', 'high', '/acompanhamento-pedidos/' || v_a.order_id, 'Ver pedido',
           jsonb_build_object('order_id', v_a.order_id, 'amostra_id', p_id)
      FROM public.orders o WHERE o.id = v_a.order_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.orcamento_amostra_iniciar_envio(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_a public.orcamento_amostra%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_a FROM public.orcamento_amostra WHERE id = p_id FOR UPDATE;
  IF v_a.id IS NULL THEN
    RAISE EXCEPTION '[AMOSTRA_NAO_ENCONTRADA] Amostra nao encontrada.' USING ERRCODE = 'no_data_found';
  END IF;
  IF NOT COALESCE(v_a.solicitado_por = v_uid, false)
     AND NOT EXISTS (SELECT 1 FROM public.orders o WHERE o.id = v_a.order_id
                       AND COALESCE(o.salesperson_id = public.get_current_salesperson_id(), false)) THEN
    RAISE EXCEPTION '[NAO_E_DO_VENDEDOR] Voce so acompanha amostra dos seus orcamentos.' USING ERRCODE = '42501';
  END IF;
  IF v_a.status = 'aguardando_aprovacao' THEN
    RAISE EXCEPTION '[SEM_APROVACAO] A amostra so avanca depois da aprovacao do Diretor.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_a.status <> 'aprovada' THEN
    RAISE EXCEPTION '[JA_ENCAMINHADA] Esta amostra nao esta pronta para envio.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE public.orcamento_amostra SET status = 'enviada' WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.orcamento_amostra_concluir(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_a public.orcamento_amostra%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_a FROM public.orcamento_amostra WHERE id = p_id FOR UPDATE;
  IF v_a.id IS NULL THEN
    RAISE EXCEPTION '[AMOSTRA_NAO_ENCONTRADA] Amostra nao encontrada.' USING ERRCODE = 'no_data_found';
  END IF;
  IF NOT COALESCE(v_a.solicitado_por = v_uid, false)
     AND NOT EXISTS (SELECT 1 FROM public.orders o WHERE o.id = v_a.order_id
                       AND o.salesperson_id = public.get_current_salesperson_id()) THEN
    RAISE EXCEPTION '[NAO_E_DO_VENDEDOR] Voce so acompanha amostra dos seus orcamentos.' USING ERRCODE = '42501';
  END IF;
  IF v_a.status <> 'enviada' THEN
    RAISE EXCEPTION '[NAO_ENVIADA] So conclui amostra que ja saiu.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE public.orcamento_amostra SET status = 'concluida' WHERE id = p_id;
END;
$$;

-- Cobranca: a regra escrita do dono nao existe (Q037). Enquanto nao existir, a
-- funcao recusa em vez de inventar procedencia ou valor. Idempotente quando a regra
-- existir: marcar cobrada de novo no mesmo registro devolve o mesmo cobranca_id.
CREATE OR REPLACE FUNCTION public.orcamento_amostra_registrar_cobranca(
  p_id uuid,
  p_cobranca_id uuid
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_a public.orcamento_amostra%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_a FROM public.orcamento_amostra WHERE id = p_id FOR UPDATE;
  IF v_a.id IS NULL THEN
    RAISE EXCEPTION '[AMOSTRA_NAO_ENCONTRADA] Amostra nao encontrada.' USING ERRCODE = 'no_data_found';
  END IF;
  IF v_a.status = 'recusada' OR v_a.status = 'aguardando_aprovacao' THEN
    RAISE EXCEPTION '[SEM_APROVACAO] A amostra so gera cobranca depois da aprovacao.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_a.cobranca_status = 'pendente_regra' THEN
    RAISE EXCEPTION '[REGRA_DE_COBRANCA_PENDENTE] A regra de cobranca da amostra ainda nao foi escrita pelo dono (Q037); nenhuma cobranca foi gerada.' USING ERRCODE = 'feature_not_supported';
  END IF;
  IF v_a.cobranca_id IS NOT NULL THEN
    IF v_a.cobranca_id = p_cobranca_id THEN RETURN; END IF;
    RAISE EXCEPTION '[JA_COBRADA] Esta amostra ja tem cobranca.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE public.orcamento_amostra SET cobranca_status = 'cobrada', cobranca_id = p_cobranca_id WHERE id = p_id;
END;
$$;

REVOKE ALL ON FUNCTION private.amostra_conferir_itens(uuid, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.amostra_aviso_limite(jsonb, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orcamento_amostra_registrar(uuid, text, jsonb, text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.orcamento_amostra_decidir(uuid, boolean, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.orcamento_amostra_iniciar_envio(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.orcamento_amostra_concluir(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.orcamento_amostra_registrar_cobranca(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.orcamento_amostra_registrar(uuid, text, jsonb, text, integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.orcamento_amostra_decidir(uuid, boolean, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.orcamento_amostra_iniciar_envio(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.orcamento_amostra_concluir(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.orcamento_amostra_registrar_cobranca(uuid, uuid) TO authenticated, service_role;