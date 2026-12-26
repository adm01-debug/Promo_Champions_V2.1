-- Envio parcial do pedido: o vendedor pede, o Coordenador Comercial autoriza.
-- types-drift: pre-migration
--
-- Decisao do dono (15/12/2026, item 33). Ate aqui nao havia onde pedir nem onde
-- registrar a autorizacao.
--
-- Regras no banco:
--   * so o vendedor do pedido (ou a gestao comercial) pede, com itens e motivo;
--   * so pedido formalizado e ainda nao despachado (confirmed/preparing);
--   * a quantidade pedida cabe no item, descontado o que ja foi autorizado, e sobra
--     alguma coisa para depois (senao nao e parcial);
--   * um pedido de autorizacao pendente por vez em cada pedido;
--   * quem pediu nao autoriza o proprio pedido; recusa exige explicacao;
--   * escrita so pelas funcoes; nada e apagado.
-- Autorizar aqui nao despacha nada: e a permissao que a Logistica consulta.
--
-- Rollback:
--   DROP FUNCTION IF EXISTS public.pedido_envio_parcial_solicitar(uuid, jsonb, text),
--     public.pedido_envio_parcial_decidir(uuid, boolean, text), public.pedido_envio_parcial_cancelar(uuid),
--     public.pedido_envio_parcial_fila(), private.pedido_envio_parcial_conferir(uuid, jsonb);
--   (a tabela pode ficar: guarda as autorizacoes)

CREATE TABLE IF NOT EXISTS public.pedido_envio_parcial (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  -- [{ item_id, produto, quantidade }]
  itens jsonb NOT NULL,
  motivo text NOT NULL,
  status text NOT NULL DEFAULT 'pendente',
  solicitado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  solicitado_em timestamptz NOT NULL DEFAULT now(),
  decidido_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decidido_em timestamptz,
  observacao text,
  CONSTRAINT pedido_envio_parcial_status_check
    CHECK (status IN ('pendente', 'autorizado', 'recusado', 'cancelado')),
  CONSTRAINT pedido_envio_parcial_itens_check
    CHECK (jsonb_typeof(itens) = 'array' AND jsonb_array_length(itens) > 0)
);

COMMENT ON TABLE public.pedido_envio_parcial IS
  'Pedido de envio parcial: vendedor solicita, Coordenador Comercial autoriza (decisao do dono, 15/12/2026).';

CREATE UNIQUE INDEX IF NOT EXISTS pedido_envio_parcial_um_pendente
  ON public.pedido_envio_parcial (order_id) WHERE status = 'pendente';
CREATE INDEX IF NOT EXISTS pedido_envio_parcial_order_idx
  ON public.pedido_envio_parcial (order_id, solicitado_em DESC);

ALTER TABLE public.pedido_envio_parcial ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.pedido_envio_parcial FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.pedido_envio_parcial TO authenticated, service_role;

DROP POLICY IF EXISTS pedido_envio_parcial_select ON public.pedido_envio_parcial;
CREATE POLICY pedido_envio_parcial_select ON public.pedido_envio_parcial
  FOR SELECT TO authenticated
  USING (
    solicitado_por = (SELECT auth.uid())
    OR public.pode_aprovar_comercial()
    OR EXISTS (
      SELECT 1 FROM public.orders o
       WHERE o.id = pedido_envio_parcial.order_id
         AND o.salesperson_id = public.get_current_salesperson_id()
    )
  );

-- Confere situacao do pedido e quantidades; devolve os itens com o nome do produto.
-- Usada ao pedir e de novo ao autorizar (o pedido pode ter mudado no meio).
CREATE OR REPLACE FUNCTION private.pedido_envio_parcial_conferir(p_order_id uuid, p_itens jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_status text;
  v_linha  record;
  v_saida  jsonb := '[]'::jsonb;
  v_agora  bigint := 0;
  v_resta  bigint;
BEGIN
  SELECT status INTO v_status FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF v_status IS NULL THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF v_status NOT IN ('confirmed', 'preparing') THEN
    RAISE EXCEPTION '[PEDIDO_FORA_DE_FASE] Envio parcial so em pedido formalizado e ainda nao despachado.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0 THEN
    RAISE EXCEPTION '[ITENS_INVALIDOS] Informe ao menos um item.' USING ERRCODE = 'check_violation';
  END IF;

  FOR v_linha IN
    WITH pedido AS (
      SELECT e->>'item_id' AS item_id, (e->>'quantidade')::numeric AS quantidade
        FROM jsonb_array_elements(p_itens) e
    )
    SELECT p.item_id, count(*) AS vezes, min(p.quantidade) AS quantidade,
           i.id, i.product_name, i.quantity,
           COALESCE((
             SELECT sum((x->>'quantidade')::int)
               FROM public.pedido_envio_parcial a, jsonb_array_elements(a.itens) x
              WHERE a.order_id = p_order_id AND a.status = 'autorizado'
                AND x->>'item_id' = i.id::text), 0) AS ja_autorizado
      FROM pedido p
      LEFT JOIN public.order_items i ON i.id::text = p.item_id AND i.order_id = p_order_id
     GROUP BY p.item_id, i.id, i.product_name, i.quantity
  LOOP
    IF v_linha.id IS NULL OR v_linha.vezes > 1
       OR v_linha.quantidade IS NULL OR v_linha.quantidade < 1
       OR v_linha.quantidade <> trunc(v_linha.quantidade) THEN
      RAISE EXCEPTION '[ITENS_INVALIDOS] Item repetido, de outro pedido ou com quantidade invalida.'
        USING ERRCODE = 'check_violation';
    END IF;
    IF v_linha.quantidade > v_linha.quantity - v_linha.ja_autorizado THEN
      RAISE EXCEPTION '[QUANTIDADE_MAIOR_QUE_O_SALDO] % tem saldo de % para envio.',
        v_linha.product_name, v_linha.quantity - v_linha.ja_autorizado
        USING ERRCODE = 'check_violation';
    END IF;
    v_agora := v_agora + v_linha.quantidade::bigint;
    v_saida := v_saida || jsonb_build_object(
      'item_id', v_linha.id, 'produto', v_linha.product_name, 'quantidade', v_linha.quantidade::int);
  END LOOP;

  SELECT COALESCE((SELECT sum(i.quantity) FROM public.order_items i WHERE i.order_id = p_order_id), 0)
       - COALESCE((SELECT sum((x->>'quantidade')::int)
                     FROM public.pedido_envio_parcial a, jsonb_array_elements(a.itens) x
                    WHERE a.order_id = p_order_id AND a.status = 'autorizado'), 0)
    INTO v_resta;
  IF v_agora >= v_resta THEN
    RAISE EXCEPTION '[NAO_E_PARCIAL] Isto e tudo o que falta enviar: nao precisa de autorizacao de envio parcial.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN v_saida;
END;
$$;

CREATE OR REPLACE FUNCTION public.pedido_envio_parcial_solicitar(
  p_order_id uuid,
  p_itens jsonb,
  p_motivo text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_pedido public.orders%ROWTYPE;
  v_itens  jsonb;
  v_id     uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_pedido FROM public.orders WHERE id = p_order_id;
  -- Pedido de outro vendedor responde igual a pedido inexistente.
  IF v_pedido.id IS NULL
     OR NOT (public.pode_aprovar_comercial()
             OR (v_pedido.salesperson_id IS NOT NULL
                 AND v_pedido.salesperson_id = public.get_current_salesperson_id())) THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF char_length(btrim(COALESCE(p_motivo, ''))) < 5 THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Explique por que o envio precisa ser parcial.'
      USING ERRCODE = 'check_violation';
  END IF;

  v_itens := private.pedido_envio_parcial_conferir(p_order_id, p_itens);
  BEGIN
    INSERT INTO public.pedido_envio_parcial (order_id, itens, motivo, solicitado_por)
    VALUES (p_order_id, v_itens, btrim(p_motivo), v_uid)
    RETURNING id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION '[JA_EXISTE_PENDENTE] Ja ha um envio parcial aguardando decisao neste pedido.'
      USING ERRCODE = 'unique_violation';
  END;

  -- Avisa o Coordenador Comercial; enquanto ninguem tiver o papel, avisa a gestao.
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
  SELECT DISTINCT r.user_id, 'envio_parcial', 'Envio parcial aguardando autorizacao',
         'Pedido ' || v_pedido.order_number || ': ' || btrim(p_motivo),
         'approval', 'high', '/admin/envios-parciais', 'Decidir',
         jsonb_build_object('order_id', p_order_id, 'envio_parcial_id', v_id)
    FROM public.user_roles r
   WHERE r.user_id <> v_uid
     AND (r.role::text = 'coordenador_comercial'
          OR (r.role::text IN ('admin', 'manager')
              AND NOT EXISTS (SELECT 1 FROM public.user_roles c
                               WHERE c.role::text = 'coordenador_comercial' AND c.user_id <> v_uid)));
  RETURN v_id;
END;
$$;

COMMENT ON FUNCTION public.pedido_envio_parcial_solicitar(uuid, jsonb, text) IS
  'Vendedor do pedido pede envio parcial. p_itens: [{"item_id": uuid, "quantidade": int}].';

CREATE OR REPLACE FUNCTION public.pedido_envio_parcial_decidir(
  p_id uuid,
  p_autorizar boolean,
  p_observacao text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_s   public.pedido_envio_parcial%ROWTYPE;
  v_obs text := NULLIF(btrim(COALESCE(p_observacao, '')), '');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  IF p_autorizar IS NULL THEN
    RAISE EXCEPTION 'decisao_invalida' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_s FROM public.pedido_envio_parcial WHERE id = p_id FOR UPDATE;
  IF v_s.id IS NULL OR v_s.status <> 'pendente' THEN
    RAISE EXCEPTION '[JA_DECIDIDO] Este pedido de envio parcial nao esta mais pendente.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF v_s.solicitado_por = v_uid THEN
    RAISE EXCEPTION '[NAO_DECIDE_O_PROPRIO] Quem pediu o envio parcial nao pode autorizar.'
      USING ERRCODE = '42501';
  END IF;
  IF p_autorizar THEN
    PERFORM private.pedido_envio_parcial_conferir(v_s.order_id, v_s.itens);
  ELSIF v_obs IS NULL THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Diga por que recusou.' USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.pedido_envio_parcial
     SET status = CASE WHEN p_autorizar THEN 'autorizado' ELSE 'recusado' END,
         decidido_por = v_uid, decidido_em = now(), observacao = v_obs
   WHERE id = p_id;

  IF v_s.solicitado_por IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
    SELECT v_s.solicitado_por, 'envio_parcial',
           CASE WHEN p_autorizar THEN 'Envio parcial autorizado' ELSE 'Envio parcial recusado' END,
           'Pedido ' || o.order_number || COALESCE(': ' || v_obs, ''),
           'approval', 'high', '/acompanhamento-pedidos/' || o.id, 'Ver pedido',
           jsonb_build_object('order_id', o.id, 'envio_parcial_id', p_id)
      FROM public.orders o WHERE o.id = v_s.order_id;
  END IF;
END;
$$;

COMMENT ON FUNCTION public.pedido_envio_parcial_decidir(uuid, boolean, text) IS
  'Coordenador Comercial (ou gestao) autoriza ou recusa; quem pediu nao decide.';

CREATE OR REPLACE FUNCTION public.pedido_envio_parcial_cancelar(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.pedido_envio_parcial
     SET status = 'cancelado', decidido_por = auth.uid(), decidido_em = now()
   WHERE id = p_id AND status = 'pendente' AND solicitado_por = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION '[JA_DECIDIDO] So quem pediu cancela, e so enquanto estiver pendente.'
      USING ERRCODE = 'check_violation';
  END IF;
END;
$$;

-- Fila de quem decide. O papel coordenador_comercial nao le `orders` direto.
CREATE OR REPLACE FUNCTION public.pedido_envio_parcial_fila()
RETURNS TABLE (
  id uuid, order_id uuid, numero text, cliente text, vendedor text, itens jsonb, motivo text,
  status text, solicitado_em timestamptz, decidido_em timestamptz, observacao text, pedi_eu boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT e.id, e.order_id, o.order_number, COALESCE(q.client_name, c.name), s.name, e.itens, e.motivo,
         e.status, e.solicitado_em, e.decidido_em, e.observacao, e.solicitado_por = auth.uid()
    FROM public.pedido_envio_parcial e
    JOIN public.orders o ON o.id = e.order_id
    LEFT JOIN public.quotes q ON q.id = o.quote_id
    LEFT JOIN public.clients c ON c.id = o.client_id
    LEFT JOIN public.salespeople s ON s.id = o.salesperson_id
   ORDER BY (e.status = 'pendente') DESC, e.solicitado_em DESC
   LIMIT 100;
END;
$$;

REVOKE ALL ON FUNCTION private.pedido_envio_parcial_conferir(uuid, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pedido_envio_parcial_solicitar(uuid, jsonb, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pedido_envio_parcial_decidir(uuid, boolean, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pedido_envio_parcial_cancelar(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pedido_envio_parcial_fila() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pedido_envio_parcial_solicitar(uuid, jsonb, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pedido_envio_parcial_decidir(uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pedido_envio_parcial_cancelar(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pedido_envio_parcial_fila() TO authenticated;
