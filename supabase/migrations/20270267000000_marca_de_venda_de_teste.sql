-- SEM DDL: INTENCIONAL (objetos ja no supabase/schema.sql)
--
-- Esta migration foi aplicada em producao em 23/12/2026, antes de a PR #1764
-- ser mergeada. A #1764 regenerou o supabase/schema.sql a partir do banco vivo
-- e levou junto estes objetos, que ja estao na main:
--   orders.eh_teste, quotes.eh_teste, clients.eh_teste (colunas)
--   idx_orders_eh_teste, idx_quotes_eh_teste
--   trg_orders_herda_marca_de_teste, trg_quotes_herda_marca_de_teste
--   fn_marcar_dados_de_teste_existentes()
--   vw_pedidos_reais
-- Conferido por grep no schema.sql da main: 23 referencias a eh_teste, 7 a
-- vw_pedidos_reais, 5 a cada trigger, 1 a cada indice. Regenerar o arquivo
-- sairia identico e o gate so reprovaria a PR sem motivo.
-- Etapa 116 da porta indicadores-360 do Promo 360: separar venda de teste da real.
--
-- O banco tem 102 clientes e so 1 e real. Os outros 101 sao massa de teste
-- (empresademo*, devin-e2e@probe.test) e carregam 86 pedidos pending somando
-- R$ 442.388,11 contra R$ 76.230 de receita real confirmada. Enquanto esses
-- pedidos nao tiverem marca, qualquer indicador de pipeline, forecast, ticket
-- medio ou conversao conta teste como venda e o numero fica sem sentido.
--
-- A marca e coluna propria (nao heuristica de e-mail) para nao depender de
-- padrao de nome: dado de teste continua no banco para testes automatizados,
-- mas sai de todo calculo de negocio atraves da view de leitura.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS eh_teste boolean NOT NULL DEFAULT false;

ALTER TABLE public.quotes
  ADD COLUMN IF NOT EXISTS eh_teste boolean NOT NULL DEFAULT false;

ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS eh_teste boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.orders.eh_teste IS
  'Pedido de teste/demonstracao. Fica fora de todo indicador de negocio.';
COMMENT ON COLUMN public.quotes.eh_teste IS
  'Orcamento de teste/demonstracao. Fica fora de todo indicador de negocio.';
COMMENT ON COLUMN public.clients.eh_teste IS
  'Cliente de teste/demonstracao (massa de dados, sondas de integracao).';

CREATE INDEX IF NOT EXISTS idx_orders_eh_teste ON public.orders (eh_teste);
CREATE INDEX IF NOT EXISTS idx_quotes_eh_teste ON public.quotes (eh_teste);

-- Marca os dados que ja existem, pelos dois sinais inconfundiveis: o e-mail
-- @test.com / @probe.test e a massa empresademo*. Nomes de produto ou cliente
-- com "teste" no meio NAO entram: seria falso positivo de cliente real.
CREATE OR REPLACE FUNCTION public.fn_marcar_dados_de_teste_existentes()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
BEGIN
  UPDATE public.clients
     SET eh_teste = true
   WHERE eh_teste = false
     AND (email ILIKE '%@empresademo%'
       OR email ILIKE '%@test.com'
       OR email ILIKE '%@probe.test');

  -- Pedido pende do cliente quando tem client_id, e do e-mail no metadata
  -- quando veio de integracao externa sem cadastro.
  UPDATE public.orders o
     SET eh_teste = true
   WHERE o.eh_teste = false
     AND (
       EXISTS (SELECT 1 FROM public.clients c
                WHERE c.id = o.client_id AND c.eh_teste)
       OR o.metadata->>'client_email' ILIKE '%empresademo%'
       OR o.metadata->>'client_email' ILIKE '%@test.com'
       OR o.metadata->>'client_email' ILIKE '%@probe.test'
       OR o.order_number ILIKE 'TESTE-%'
     );

  UPDATE public.quotes q
     SET eh_teste = true
   WHERE q.eh_teste = false
     AND q.client_id IN (SELECT id FROM public.clients WHERE eh_teste);
END;
$fn$;

SELECT public.fn_marcar_dados_de_teste_existentes();

-- Heranca: pedido de cliente de teste ja nasce marcado, e orcamento de
-- cliente de teste tambem. Sem isso a proxima carga de demo volta a poluir.
CREATE OR REPLACE FUNCTION public.tg_orders_herda_marca_de_teste()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
BEGIN
  IF NEW.eh_teste = false AND NEW.client_id IS NOT NULL THEN
    SELECT c.eh_teste INTO NEW.eh_teste
    FROM public.clients c WHERE c.id = NEW.client_id;
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_orders_herda_marca_de_teste ON public.orders;
CREATE TRIGGER trg_orders_herda_marca_de_teste
  BEFORE INSERT OR UPDATE OF client_id ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.tg_orders_herda_marca_de_teste();

CREATE OR REPLACE FUNCTION public.tg_quotes_herda_marca_de_teste()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
BEGIN
  IF NEW.eh_teste = false AND NEW.client_id IS NOT NULL THEN
    SELECT c.eh_teste INTO NEW.eh_teste
    FROM public.clients c WHERE c.id = NEW.client_id;
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_quotes_herda_marca_de_teste ON public.quotes;
CREATE TRIGGER trg_quotes_herda_marca_de_teste
  BEFORE INSERT OR UPDATE OF client_id ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.tg_quotes_herda_marca_de_teste();

-- Leitura de negocio: a view que todo indicador deve usar.
CREATE OR REPLACE VIEW public.vw_pedidos_reais
WITH (security_invoker = true)
AS
SELECT o.*
FROM public.orders o
WHERE o.eh_teste = false;

COMMENT ON VIEW public.vw_pedidos_reais IS
  'Pedidos sem marca de teste. Todo indicador de negocio deve ler daqui.';
