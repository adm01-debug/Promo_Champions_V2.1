CREATE OR REPLACE FUNCTION private.creditar_giro(p_salesperson_id uuid, p_origem text, p_referencia text, p_giros integer)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_salesperson_id IS NULL THEN
    RETURN false;
  END IF;

  INSERT INTO private.giros_creditados (salesperson_id, origem, referencia, giros)
  VALUES (p_salesperson_id, p_origem, p_referencia, p_giros)
  ON CONFLICT (origem, referencia) DO NOTHING;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  INSERT INTO public.available_spins (salesperson_id, spins_count, updated_at)
  VALUES (p_salesperson_id, p_giros, now())
  ON CONFLICT (salesperson_id)
  DO UPDATE SET spins_count = available_spins.spins_count + EXCLUDED.spins_count, updated_at = now();

  RETURN true;
END;
$function$
