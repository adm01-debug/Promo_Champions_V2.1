CREATE OR REPLACE FUNCTION public.registrar_historico_excecao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  INSERT INTO public.comercial_excecao_historico (excecao_id, acao, antes, depois, por)
  VALUES (
    COALESCE(NEW.id, OLD.id),
    CASE
      WHEN TG_OP = 'DELETE' THEN 'excluida'
      WHEN OLD.decisao IS DISTINCT FROM NEW.decisao THEN 'decidida'
      ELSE 'alterada' END,
    to_jsonb(OLD),
    CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END,
    auth.uid()
  );
  RETURN COALESCE(NEW, OLD);
END;
$function$
