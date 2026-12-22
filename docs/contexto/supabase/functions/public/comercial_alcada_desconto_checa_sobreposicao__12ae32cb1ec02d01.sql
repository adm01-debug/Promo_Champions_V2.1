CREATE OR REPLACE FUNCTION public.comercial_alcada_desconto_checa_sobreposicao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.comercial_alcada_desconto a
    WHERE a.id <> NEW.id
      AND a.salesperson_id IS NOT DISTINCT FROM NEW.salesperson_id
      AND daterange(a.vigencia_inicio, COALESCE(a.vigencia_fim, 'infinity'::date), '[]')
          && daterange(NEW.vigencia_inicio, COALESCE(NEW.vigencia_fim, 'infinity'::date), '[]')
  ) THEN
    RAISE EXCEPTION 'alcada_vigencia_sobreposta' USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END;
$function$
