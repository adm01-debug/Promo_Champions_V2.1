-- [Etapa 045 — 04-PLANO.md] Fazer os outros três pipelines moverem card.
--
-- Problema: os quatro pipelines têm estágios próprios (Vendas: lead/qualified/
-- proposal/negotiation/closed; Pós-Venda: onboarding/implementation/training/
-- support/success; Renovações: expiring/contacted/negotiating/renewed/churned;
-- Parcerias: identified/approached/aligned/contracted/active_partner — seed em
-- 20260416104458_*.sql:62-94), mas `sales.status` era validado por um CHECK
-- estático com o vocabulário de Vendas apenas
-- (20261219190000_separa_arquivado_de_ganho.sql:38-44). Resultado: mover um card
-- em Pós-Venda, Renovações ou Parcerias batia em
-- `violates check constraint "sales_status_check"` — o front já passava
-- `p_pipeline_id` para a RPC `transition_sale_status`; o bloqueio era no banco.
--
-- Correção: o CHECK estático sai e o vocabulário passa a ser
--   (a) qualquer estágio existente em `pipeline_stages.name`, ou
--   (b) o vocabulário canônico de `sales` que já circula no código
--       (won/closed/completed como sinônimos de ganho, lost, cancelled,
--       archived, draft, pending, prospecting).
-- A tabela `pipeline_stages` é a fonte para o movimento entre estágios; a
-- máquina de estados (`status_transitions` + `is_valid_status_transition`, já
-- aplicada pela trigger `enforce_status_transition` e pela RPC) continua sendo
-- quem decide se a TRANSIÇÃO é permitida.
--
-- Nenhuma linha existente viola a regra nova (todo valor antes aceito continua
-- aceito); nenhum dado é alterado por esta migration.

ALTER TABLE public.sales DROP CONSTRAINT IF EXISTS sales_status_check;

CREATE OR REPLACE FUNCTION public.sales_status_no_vocabulario()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status IS NULL THEN
    RETURN NEW;
  END IF;

  -- Estágio de qualquer pipeline cadastrado (inclui os quatro pipelines do seed).
  IF EXISTS (SELECT 1 FROM public.pipeline_stages ps WHERE ps.name = NEW.status) THEN
    RETURN NEW;
  END IF;

  -- Vocabulário canônico de vendas, independente de pipeline (dados de integração
  -- e valores legados que o restante do sistema já trata como fechamento).
  IF NEW.status = ANY (ARRAY[
    'completed', 'pending', 'cancelled', 'lead', 'qualified', 'proposal',
    'negotiation', 'closed', 'prospecting', 'won', 'lost', 'archived', 'draft'
  ]::text[]) THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'status "%" fora dos estágios de pipeline e do vocabulário de vendas', NEW.status
    USING ERRCODE = 'check_violation';
END;
$$;

COMMENT ON FUNCTION public.sales_status_no_vocabulario() IS
  'Etapa 045: substitui o CHECK estatico sales_status_check, aceitando os estagios de qualquer pipeline.';

REVOKE ALL ON FUNCTION public.sales_status_no_vocabulario() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS sales_status_no_vocabulario_trg ON public.sales;
CREATE TRIGGER sales_status_no_vocabulario_trg
  BEFORE INSERT OR UPDATE OF status ON public.sales
  FOR EACH ROW EXECUTE FUNCTION public.sales_status_no_vocabulario();

-- ── Verificação (rodar no banco de destino após aplicar) ───────────────────
--   SELECT name FROM public.pipeline_stages WHERE pipeline_id = '00000000-0000-0000-0000-000000000002';
--   SELECT public.transition_sale_status('<negocio do pipeline 2>', 'onboarding',
--          '00000000-0000-0000-0000-000000000002');   -- deve passar
--   UPDATE public.sales SET status = 'nao_existe' WHERE id = '<negocio>';  -- deve falhar (check_violation)