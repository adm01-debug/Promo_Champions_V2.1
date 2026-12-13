-- RECONCILIAÇÃO RETROATIVA (sem DDL novo em produção).
--
-- A mudança já está em produção: ledger supabase_migrations.schema_migrations
-- tem a linha version='20261219670000'
-- name='20261219670000_sales_aceita_estagios_de_todos_pipelines', com
-- `statements` NULL (texto original da migration não ficou gravado). Este
-- arquivo documenta o estado atual via introspecção do catálogo
-- (pg_get_functiondef, pg_get_triggerdef, medidos em 2026-12-13), não foi
-- possível recuperar o DDL textual original.
--
-- OBJETO IDENTIFICADO: public.sales_status_no_vocabulario() + trigger
-- sales_status_no_vocabulario_trg em public.sales. Não existe CHECK
-- constraint em public.sales para a coluna stage/status (confirmado via
-- pg_constraint) — a validação é feita neste trigger BEFORE INSERT/UPDATE,
-- que aceita `NEW.status` quando ele bate com o nome de um estágio de
-- QUALQUER pipeline cadastrado em public.pipeline_stages (não só o pipeline
-- da venda), além do vocabulário canônico de vendas independente de
-- pipeline. É o comportamento que o nome da migration descreve: "sales
-- aceita estágios de todos os pipelines".
CREATE OR REPLACE FUNCTION public.sales_status_no_vocabulario()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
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
$function$;

DROP TRIGGER IF EXISTS sales_status_no_vocabulario_trg ON public.sales;
CREATE TRIGGER sales_status_no_vocabulario_trg
  BEFORE INSERT OR UPDATE OF status ON public.sales
  FOR EACH ROW EXECUTE FUNCTION sales_status_no_vocabulario();
