-- O `pedido.criado` do supply_outbox passa a levar os ids do Singu no payload.
--
-- Por que existe: docs/integracoes/outbox-kit-champions.md §5 lista como unico
-- buraco do supply_outbox "falta incluir singu_empresa_id nos ids". O contrato
-- `pedido.criado/v1` do kit exige `ids.singu_empresa_id`; sem ele o Supply nao
-- consegue casar a compra com a empresa do cadastro (dono = Singu) e o evento
-- sai incompleto. Medido antes desta migration: ultimo payload real
--   {"os_id": ..., "empresa": null, "os_number": "ORD-000133", ...}
-- sem nenhuma chave de Singu (0 de 279 linhas tinham o vinculo).
--
-- Como: mesmo padrao do trg_supply_outbox_produto_sku (20261219730000) - um
-- BEFORE INSERT que enriquece o payload, em vez de reescrever
-- tg_supply_enqueue_from_order_item e aplicar_decisao_credito (dois pontos que
-- montam o payload; reescreve-los arrisca divergir da versao vigente).
-- Le de `orders` o vinculo que tg_orders_copia_vinculo_singu propaga a partir
-- do orcamento (20270228000000). Sem vinculo, o payload sai como antes.
--
-- `empresa` (nome livre) continua como estava: e o rotulo do cliente no pedido,
-- nao o id do cadastro. Idempotente: CREATE OR REPLACE + trigger recriado.

CREATE OR REPLACE FUNCTION public.tg_supply_outbox_vinculo_singu()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_empresa text;
  v_contato text;
BEGIN
  IF NEW.order_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NULLIF(btrim(COALESCE(NEW.payload ->> 'singu_empresa_id', '')), '') IS NULL
     OR NULLIF(btrim(COALESCE(NEW.payload ->> 'singu_contato_id', '')), '') IS NULL THEN
    SELECT NULLIF(btrim(o.singu_empresa_id), ''),
           NULLIF(btrim(o.singu_contato_id), '')
      INTO v_empresa, v_contato
      FROM public.orders o
     WHERE o.id = NEW.order_id;

    IF v_empresa IS NOT NULL
       AND NULLIF(btrim(COALESCE(NEW.payload ->> 'singu_empresa_id', '')), '') IS NULL THEN
      NEW.payload := COALESCE(NEW.payload, '{}'::jsonb)
                     || jsonb_build_object('singu_empresa_id', v_empresa);
    END IF;

    IF v_contato IS NOT NULL
       AND NULLIF(btrim(COALESCE(NEW.payload ->> 'singu_contato_id', '')), '') IS NULL THEN
      NEW.payload := COALESCE(NEW.payload, '{}'::jsonb)
                     || jsonb_build_object('singu_contato_id', v_contato);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.tg_supply_outbox_vinculo_singu() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_supply_outbox_vinculo_singu ON public.supply_outbox;
CREATE TRIGGER trg_supply_outbox_vinculo_singu
  BEFORE INSERT ON public.supply_outbox
  FOR EACH ROW EXECUTE FUNCTION public.tg_supply_outbox_vinculo_singu();

-- POS-CHECK (somente leitura, depois do deploy): o proximo pedido vindo de um
-- orcamento com vinculo do Singu precisa sair com a chave.
--   SELECT payload ->> 'singu_empresa_id' AS empresa
--     FROM public.supply_outbox
--    WHERE event = 'pedido.criado'
--    ORDER BY created_at DESC LIMIT 5;
