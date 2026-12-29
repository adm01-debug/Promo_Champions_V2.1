-- types-drift: pre-migration
-- O retorno de pos-venda em 7 dias passa a nascer em toda venda ganha.
--
-- Causa: public.auto_create_sale_followup so agia quando a venda ia para 'completed'. O quadro do Pipeline grava
-- 'won', e a aprovacao do orcamento grava 'closed': nesses dois caminhos o retorno nao nascia.
--
-- 1. Vale deal_status, que trata os tres como venda ganha. De ganha para concluida nao cria outro.
-- 2. Cartao reaberto e ganho de novo nao cria um segundo retorno enquanto o primeiro esta pendente.
-- 3. O compromisso e do vendedor da venda, mesmo quando quem move o cartao e o gestor. Venda sem vendedor nao
--    cria compromisso, e nao impede a venda. Venda de teste tambem nao cria.
--
-- Vendas ja ganhas nao mudam: nenhum compromisso e criado agora.
--
-- Rollback: recriar public.auto_create_sale_followup do schema.sql anterior.

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE OR REPLACE FUNCTION public.auto_create_sale_followup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.deal_status IS DISTINCT FROM 'completed'::public.deal_status
     OR OLD.deal_status IS NOT DISTINCT FROM 'completed'::public.deal_status
     OR NEW.salesperson_id IS NULL OR NEW.eh_teste
     OR EXISTS (SELECT 1 FROM public.agenda_events a WHERE a.sale_id = NEW.id AND a.event_type = 'follow_up' AND a.status = 'pending') THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.agenda_events (title, description, event_type, status, priority, scheduled_at, client_id, sale_id, salesperson_id)
  VALUES ('Follow-up Pós-Venda: ' || COALESCE(NULLIF(btrim(NEW.product_name), ''), NEW.client_name, 'venda'),
          'Verificar satisfação do cliente com a compra de ' || COALESCE(NULLIF(btrim(NEW.product_name), ''), 'produtos'),
          'follow_up', 'pending', 'medium', now() + interval '7 days', NEW.client_id, NEW.id, NEW.salesperson_id);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.auto_create_sale_followup() FROM PUBLIC, anon, authenticated;

COMMIT;
