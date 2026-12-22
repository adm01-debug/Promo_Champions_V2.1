CREATE OR REPLACE FUNCTION private.indice_do_premio_da_roleta(p_label text, p_type text, p_value integer)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT x.idx
    FROM (
      SELECT p.label, p.prize_type, p.prize_value,
             (row_number() OVER (ORDER BY p.sort_order, p.created_at, p.id) - 1)::integer AS idx
        FROM public.prize_wheel_prizes p
       WHERE p.is_active
    ) x
   WHERE x.label = p_label AND x.prize_type = p_type AND x.prize_value = p_value
   ORDER BY x.idx
   LIMIT 1;
$function$
