-- Etapa 116 da porta indicadores-360 do Promo 360: a data do evento do cliente.
--
-- Hoje o sistema nao guarda quando o cliente precisa receber. O prazo de
-- producao (prazo_prometido) diz o que a Promo prometeu, nao o que o cliente
-- pediu, entao a folga ate o evento nunca pode ser calculada e o indicador
-- P02.F2.I06 (folga media ate o evento) fica sem fonte.
--
-- A data nasce no orcamento, onde o vendedor esta falando com o cliente, e e
-- copiada para o pedido na formalizacao. Fica opcional: orcamento antigo nao
-- tem como inventar a data, e obrigar a preencher travaria a conversao de
-- pedidos em andamento. Pedido sem data simplesmente nao entra no indicador.

ALTER TABLE public.quotes
  ADD COLUMN IF NOT EXISTS data_evento date;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS data_evento date;

COMMENT ON COLUMN public.quotes.data_evento IS
  'Data em que o cliente precisa receber o material (evento, entrada em estoque, data de uso). Base da folga de prazo.';
COMMENT ON COLUMN public.orders.data_evento IS
  'Copia da data do evento do orcamento, herdada na formalizacao. Quando o pedido nao veio de orcamento, o vendedor informa direto.';

-- Copia a data na formalizacao, nos dois caminhos que criam pedido:
-- a trigger convert_quote_to_order e a RPC fn_convert_quote_to_sale.

CREATE OR REPLACE FUNCTION public.tg_orders_copia_data_evento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
BEGIN
  IF NEW.data_evento IS NULL AND NEW.quote_id IS NOT NULL THEN
    SELECT q.data_evento INTO NEW.data_evento
    FROM public.quotes q
    WHERE q.id = NEW.quote_id;
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_orders_copia_data_evento ON public.orders;
CREATE TRIGGER trg_orders_copia_data_evento
  BEFORE INSERT OR UPDATE OF quote_id, data_evento ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.tg_orders_copia_data_evento();

-- Quando a data e corrigida depois no orcamento, o pedido ja formalizado
-- acompanha. So propaga se o pedido ainda nao tinha data ou se a data dele
-- veio justamente deste orcamento (nao sobrescreve ajuste manual do pedido).
CREATE OR REPLACE FUNCTION public.tg_quotes_propaga_data_evento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
BEGIN
  IF NEW.data_evento IS DISTINCT FROM OLD.data_evento
     AND NEW.data_evento IS NOT NULL THEN
    UPDATE public.orders o
       SET data_evento = NEW.data_evento
     WHERE o.quote_id = NEW.id
       AND (o.data_evento IS NULL OR o.data_evento = OLD.data_evento);
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_quotes_propaga_data_evento ON public.quotes;
CREATE TRIGGER trg_quotes_propaga_data_evento
  AFTER UPDATE OF data_evento ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.tg_quotes_propaga_data_evento();

CREATE INDEX IF NOT EXISTS idx_orders_data_evento
  ON public.orders (data_evento)
  WHERE data_evento IS NOT NULL;
