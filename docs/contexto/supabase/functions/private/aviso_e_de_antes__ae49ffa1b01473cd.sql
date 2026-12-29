CREATE OR REPLACE FUNCTION private.aviso_e_de_antes(p_destino text, p_ocorrido_em timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (SELECT 1 FROM private.destino_ligado l WHERE l.destino = p_destino AND p_ocorrido_em < l.ligado_em)
$function$
