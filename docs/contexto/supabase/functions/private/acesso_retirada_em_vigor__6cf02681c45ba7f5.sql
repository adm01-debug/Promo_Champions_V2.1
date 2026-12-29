CREATE OR REPLACE FUNCTION private.acesso_retirada_em_vigor(p_dp text, p_agora timestamp with time zone)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT r.evento_id FROM private.acesso_dp r
   WHERE r.dp_colaborador_id = p_dp AND r.origem = 'acesso' AND r.acao = 'revogar' AND r.vale_de <= p_agora
     AND NOT EXISTS (SELECT 1 FROM private.acesso_dp p
                      WHERE p.dp_colaborador_id = p_dp AND p.origem = 'acesso' AND p.acao = 'provisionar' AND p.vale_de <= p_agora
                        AND p.ocorrido_em > r.ocorrido_em AND (p.vale_de >= r.vale_de OR r.vale_de <= p.ocorrido_em))
   ORDER BY r.ocorrido_em DESC, r.evento_id DESC LIMIT 1
$function$
