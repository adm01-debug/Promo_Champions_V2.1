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
$function$
