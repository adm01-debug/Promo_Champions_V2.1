-- Etapa 071 (A-130): ativação de cliente deixa de considerar venda excluída
-- logicamente. Sem este filtro, uma venda apagada (deleted_at preenchido)
-- continua "queimando" a primeira ativação do cliente, e o SDR perde a
-- comissão de ativação por causa de um registro que, para o usuário, não
-- existe mais.
CREATE OR REPLACE FUNCTION private.check_is_first_activation(p_client_id uuid, p_sale_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_count
    FROM public.sales
    WHERE client_id = p_client_id
    AND (status = 'completed' OR status = 'won' OR deal_status = 'completed')
    AND id != p_sale_id
    AND deleted_at IS NULL;

    RETURN v_count = 0;
END;
$function$
;
