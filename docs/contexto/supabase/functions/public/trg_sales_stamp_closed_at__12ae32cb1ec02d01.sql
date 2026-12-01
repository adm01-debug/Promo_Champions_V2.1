CREATE OR REPLACE FUNCTION public.trg_sales_stamp_closed_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Reabriu (saiu de um status terminal): limpa o selo.
  IF TG_OP = 'UPDATE'
     AND OLD.status IN ('completed', 'won', 'closed', 'lost', 'cancelled')
     AND NEW.status NOT IN ('completed', 'won', 'closed', 'lost', 'cancelled') THEN
    NEW.closed_at := NULL;
  END IF;

  IF NEW.status IN ('completed', 'won', 'closed') AND NEW.closed_at IS NULL THEN
    IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status THEN
      -- Fechou agora: a data é agora.
      NEW.closed_at := now();
    ELSE
      -- Linha já ganha, editada por outro motivo (valor, cliente, observação):
      -- não afirmar que fechou hoje. Preserva a data que a linha já tinha
      -- antes desta edição; set_updated_at/update_sales_updated_at sobem
      -- updated_at em qualquer UPDATE, então usar now() aqui jogaria a venda
      -- para o mês corrente em mv_competitive_ranking.
      NEW.closed_at := COALESCE(OLD.closed_at, OLD.updated_at, OLD.created_at, now());
    END IF;
  END IF;

  RETURN NEW;
END;
$function$
