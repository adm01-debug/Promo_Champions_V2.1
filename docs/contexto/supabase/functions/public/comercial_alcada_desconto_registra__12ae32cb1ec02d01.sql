CREATE OR REPLACE FUNCTION public.comercial_alcada_desconto_registra()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_acao text;
  v_anterior numeric;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_acao := 'criada';
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.vigencia_fim IS NOT NULL AND OLD.vigencia_fim IS NULL THEN
      v_acao := 'encerrada';
    ELSE
      v_acao := 'alterada';
    END IF;
    v_anterior := OLD.percentual;
  ELSE
    RAISE EXCEPTION 'alcada_nao_exclui: encerre a vigencia em vez de excluir' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.comercial_alcada_desconto_historico (
    alcada_id, acao, salesperson_id, percentual, percentual_anterior,
    vigencia_inicio, vigencia_fim, motivo, ator_id
  ) VALUES (
    NEW.id, v_acao, NEW.salesperson_id, NEW.percentual, v_anterior,
    NEW.vigencia_inicio, NEW.vigencia_fim, NEW.motivo,
    COALESCE(auth.uid(), NEW.criado_por)
  );

  RETURN NEW;
END;
$function$
