-- Pedido formalizado avisa o Singu (evento `pedido.formalizado@1` do kit promo-tarefas).
-- types-drift: pre-migration
--
-- Ordem do dono (16/12/2026): toda compra do cliente fica ligada ao cadastro do Singu, dono de
-- empresas e contatos. Plano: Promo_Ecossistema/ECOSSISTEMA/anexos/PLANO-COMPRAS-E-ORCAMENTOS-NO-SINGU.md
-- (etapa E102).
--
-- 1. `orders` e `clients` passam a guardar o id do Singu, copiado do orçamento de origem.
-- 2. Quando o pedido passa a `confirmed` (é o "formalizado" do Champions), sai `pedido.formalizado`.
-- 3. O que não dá para publicar (orçamento sem empresa/contato do Singu, sem prova do aceite) fica
--    registrado em `evento_publicacao_falha` com o motivo: nada some em silêncio.
-- 4. Destino `singu` cadastrado INATIVO: o dono liga depois de criar a senha PROMO_EVENTOS_SINGU.
--
-- As colunas `quotes.singu_empresa_id` / `singu_contato_id` nascem na migration 20270218000000 (PR #1706).
-- Esta migration não depende da ordem: lê o orçamento por jsonb, então funciona antes ou depois dela.
BEGIN;

-- ------------------------------------------------------------------ 1. id do Singu no pedido e no cliente
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS singu_empresa_id text,
  ADD COLUMN IF NOT EXISTS singu_contato_id text;
ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS singu_empresa_id text;

COMMENT ON COLUMN public.orders.singu_empresa_id IS
  'Id da empresa no Singu (dono do cadastro de clientes), copiado do orçamento de origem.';
COMMENT ON COLUMN public.orders.singu_contato_id IS
  'Id do contato no Singu que pediu, copiado do orçamento de origem.';
COMMENT ON COLUMN public.clients.singu_empresa_id IS
  'Id da empresa no Singu a que este cliente corresponde (preenchido pelo primeiro pedido que trouxer o id).';

CREATE INDEX IF NOT EXISTS idx_orders_singu_empresa_id
  ON public.orders (singu_empresa_id) WHERE singu_empresa_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_clients_singu_empresa_id
  ON public.clients (singu_empresa_id) WHERE singu_empresa_id IS NOT NULL;

-- Copia o vínculo do orçamento para o pedido (e para o cliente, se ele ainda não tiver).
CREATE OR REPLACE FUNCTION public.tg_orders_copia_vinculo_singu()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_orc jsonb;
BEGIN
  IF NEW.quote_id IS NULL
     OR (NEW.singu_empresa_id IS NOT NULL AND NEW.singu_contato_id IS NOT NULL) THEN
    RETURN NEW;
  END IF;
  SELECT to_jsonb(q) INTO v_orc FROM public.quotes q WHERE q.id = NEW.quote_id;
  IF v_orc IS NULL THEN
    RETURN NEW;
  END IF;
  NEW.singu_empresa_id := coalesce(NEW.singu_empresa_id, nullif(btrim(v_orc->>'singu_empresa_id'), ''));
  NEW.singu_contato_id := coalesce(NEW.singu_contato_id, nullif(btrim(v_orc->>'singu_contato_id'), ''));
  IF NEW.singu_empresa_id IS NOT NULL AND NEW.client_id IS NOT NULL THEN
    UPDATE public.clients c SET singu_empresa_id = NEW.singu_empresa_id
     WHERE c.id = NEW.client_id AND c.singu_empresa_id IS NULL;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'vínculo com o Singu não copiado para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.tg_orders_copia_vinculo_singu() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_orders_copia_vinculo_singu ON public.orders;
CREATE TRIGGER trg_orders_copia_vinculo_singu
  BEFORE INSERT OR UPDATE OF status, quote_id ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.tg_orders_copia_vinculo_singu();

-- ------------------------------------------------------------------ 2 e 3. evento pedido.formalizado
CREATE OR REPLACE FUNCTION public.tg_publica_pedido_formalizado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  c_formalizado constant text[] := ARRAY['confirmed', 'preparing', 'shipped', 'delivered'];
  v_orc    jsonb;
  v_fonte  text;
  v_meio   text;
  v_motivo text;
  v_dados  jsonb;
  v_chave  text := 'pedido:' || NEW.id::text || ':formalizado';
BEGIN
  -- só a ENTRADA no estado formalizado publica; andar de confirmed para shipped não repete
  IF NEW.status IS NULL OR NOT (NEW.status = ANY (c_formalizado)) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = ANY (c_formalizado) THEN
    RETURN NEW;
  END IF;

  IF NEW.quote_id IS NOT NULL THEN
    SELECT to_jsonb(q) INTO v_orc FROM public.quotes q WHERE q.id = NEW.quote_id;
    SELECT e.source INTO v_fonte
      FROM public.quote_client_approval_evidence e
     WHERE e.id = nullif(v_orc->>'approval_evidence_id', '')::uuid;
  END IF;
  -- regra do dono (14/12/2026, DD-20): venda fechada é sempre por e-mail
  v_meio := CASE v_fonte WHEN 'manual_upload' THEN 'email_anexado' WHEN 'fuxico' THEN 'email_resposta' END;

  v_motivo := CASE
    WHEN NEW.singu_empresa_id IS NULL THEN 'sem_empresa_do_singu'
    WHEN NEW.singu_contato_id IS NULL THEN 'sem_contato_do_singu'
    WHEN v_meio IS NULL THEN 'sem_prova_do_aceite'
  END;
  IF v_motivo IS NOT NULL THEN
    INSERT INTO public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo)
    VALUES ('pedido.formalizado', v_chave, 'promo_champions', v_motivo);
    RETURN NEW;
  END IF;

  v_dados := jsonb_build_object(
    'numero', NEW.order_number,
    'formalizado_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'meio', v_meio,
    'valor_total', NEW.total
  );
  -- o contrato fecha `ids`; o orçamento de origem (id no Promo Gifts) viaja em `dados`
  IF nullif(v_orc->>'external_quote_id', '') IS NOT NULL THEN
    v_dados := v_dados || jsonb_build_object('gifts_orcamento_id', v_orc->>'external_quote_id');
  END IF;

  PERFORM public.eventos_publicar(
    'pedido.formalizado',
    'promo_champions',
    v_dados,
    jsonb_build_object(
      'champions_pedido_id', NEW.id::text,
      'singu_empresa_id', NEW.singu_empresa_id,
      'singu_contato_id', NEW.singu_contato_id),
    v_chave,
    1
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- o barramento nunca derruba a venda (mesma decisão de tg_sales_outbox_from_order)
  RAISE WARNING 'barramento: pedido.formalizado falhou para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.tg_publica_pedido_formalizado() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_publica_pedido_formalizado ON public.orders;
CREATE TRIGGER trg_publica_pedido_formalizado
  AFTER INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.tg_publica_pedido_formalizado();

-- ------------------------------------------------------------------ 4. destino Singu (inativo)
-- Recebedor: edge `eventos-inbox` do Singu. Fica inativo até existir a senha da ligação
-- (PROMO_EVENTOS_SINGU aqui e a mesma na lista PROMO_EVENTOS_WEBHOOK_SECRETS do Singu).
-- `url` e placeholder de proposito (o gate de migrations proibe a URL literal do projeto):
-- a edge `eventos-despachante` pula destino inativo; quando a senha existir, o Singu
-- publica a URL dele e liga esta linha.
INSERT INTO public.evento_destinos (nome, url, tipos, segredo_env, nome_chave, ativo)
SELECT 'singu', 'https://placeholder.invalid/eventos-inbox',
       ARRAY['pedido.formalizado'], 'PROMO_EVENTOS_SINGU', 'ativa', false
WHERE NOT EXISTS (SELECT 1 FROM public.evento_destinos WHERE nome = 'singu');

COMMIT;

-- DOWN MIGRATION (Rollback):
-- DROP TRIGGER IF EXISTS trg_publica_pedido_formalizado ON public.orders;
-- DROP TRIGGER IF EXISTS trg_orders_copia_vinculo_singu ON public.orders;
-- DROP FUNCTION IF EXISTS public.tg_publica_pedido_formalizado(), public.tg_orders_copia_vinculo_singu();
-- DELETE FROM public.evento_destinos WHERE nome = 'singu' AND NOT ativo;
-- ALTER TABLE public.orders DROP COLUMN IF EXISTS singu_empresa_id, DROP COLUMN IF EXISTS singu_contato_id;
-- ALTER TABLE public.clients DROP COLUMN IF EXISTS singu_empresa_id;
