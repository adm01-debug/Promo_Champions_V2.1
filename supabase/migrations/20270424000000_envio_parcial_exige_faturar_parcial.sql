-- E376: envio parcial exige a marca "faturar parcial" (plano-D17).
--
-- Quem pede declara a marca junto com o pedido; sem ela a parcial e recusada e nada e gravado.
-- A restricao NOT VALID impede que um pendente antigo, sem a marca, seja autorizado.
-- A autorizacao continua sendo do Coordenador Comercial e o aviso a Logistica nao muda.
--
-- Volta: supabase/volta/20270424000000_envio_parcial_exige_faturar_parcial.volta.sql

BEGIN;
SET LOCAL lock_timeout = '10s';

ALTER TABLE public.pedido_envio_parcial
  ADD COLUMN IF NOT EXISTS faturar_parcial boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.pedido_envio_parcial.faturar_parcial IS
  'Marca "faturar parcial" declarada por quem pediu. Sem ela a parcial nao e pedida nem autorizada.';

ALTER TABLE public.pedido_envio_parcial DROP CONSTRAINT IF EXISTS pedido_envio_parcial_autorizado_com_marca;
ALTER TABLE public.pedido_envio_parcial
  ADD CONSTRAINT pedido_envio_parcial_autorizado_com_marca
  CHECK (status <> 'autorizado' OR faturar_parcial) NOT VALID;

-- Sai a assinatura de 3 argumentos: as duas juntas deixariam a chamada ambigua.
DROP FUNCTION IF EXISTS public.pedido_envio_parcial_solicitar(uuid, jsonb, text);

CREATE OR REPLACE FUNCTION public.pedido_envio_parcial_solicitar(
  p_order_id uuid,
  p_itens jsonb,
  p_motivo text,
  p_faturar_parcial boolean DEFAULT false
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
  IF p_faturar_parcial IS NOT TRUE THEN
    RAISE EXCEPTION '[SEM_MARCA_FATURAR_PARCIAL] Marque "faturar parcial" para pedir o envio parcial.'
      USING ERRCODE = 'check_violation';
  END IF;
  BEGIN
    INSERT INTO public.pedido_envio_parcial (order_id, itens, motivo, solicitado_por, faturar_parcial)
    VALUES (p_order_id, v_itens, btrim(p_motivo), v_uid, true)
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

COMMENT ON FUNCTION public.pedido_envio_parcial_solicitar(uuid, jsonb, text, boolean) IS
  'Vendedor do pedido pede envio parcial. p_itens: [{"item_id": uuid, "quantidade": int}]. Exige a marca faturar parcial.';
REVOKE ALL ON FUNCTION public.pedido_envio_parcial_solicitar(uuid, jsonb, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pedido_envio_parcial_solicitar(uuid, jsonb, text, boolean) TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
