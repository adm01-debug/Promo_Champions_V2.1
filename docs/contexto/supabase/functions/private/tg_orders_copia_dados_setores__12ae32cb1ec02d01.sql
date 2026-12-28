CREATE OR REPLACE FUNCTION private.tg_orders_copia_dados_setores()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  d jsonb;
BEGIN
  IF NEW.quote_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT q.dados_pedido INTO d FROM public.quotes q WHERE q.id = NEW.quote_id;
  IF d IS NULL THEN
    RETURN NEW;
  END IF;
  NEW.tipo_pedido := COALESCE(NEW.tipo_pedido,
    CASE WHEN d->>'tipo' IN ('padrao', 'evento', 'urgente', 'amostra', 'reposicao') THEN d->>'tipo' END);
  NEW.entregas := COALESCE(NEW.entregas, NULLIF(private.entregas_limpas(d->'entregas'), '[]'::jsonb));
  NEW.cliente_razao_social := COALESCE(NEW.cliente_razao_social, NULLIF(btrim(d->'cliente'->>'razao_social'), ''));
  NEW.cliente_cnpj := COALESCE(NEW.cliente_cnpj, private.cnpj_limpo(d->'cliente'->>'cnpj'));
  NEW.cliente_inscricao_estadual := COALESCE(NEW.cliente_inscricao_estadual,
    NULLIF(btrim(d->'cliente'->>'inscricao_estadual'), ''));
  NEW.condicao_pagamento := COALESCE(NEW.condicao_pagamento, NULLIF(btrim(d->'pagamento'->>'condicao'), ''));
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'dados do pedido % nao copiados do orcamento: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
