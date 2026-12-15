CREATE OR REPLACE FUNCTION private.fn_confirma_comissoes_maduras(p_dias integer DEFAULT 15, p_agora timestamp with time zone DEFAULT now())
 RETURNS TABLE(firmadas integer, alertadas integer, travadas integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_c        record;
    v_motivo   text;
    v_firmadas integer := 0;
    v_alertadas integer := 0;
    v_travadas integer := 0;
BEGIN
    FOR v_c IN
        SELECT c.id
          FROM public.commissions c
         WHERE c.status = 'pending'
           AND c.firme_em IS NULL
           AND c.pedido_id IS NOT NULL
           AND c.fica_firme_em IS NOT NULL
           AND c.fica_firme_em <= p_agora
         ORDER BY c.fica_firme_em
    LOOP
        v_motivo := private.fn_comissao_motivo_de_nao_firmar(v_c.id);

        IF v_motivo IS NULL THEN
            UPDATE public.commissions
               SET status = 'approved',
                   approved_at = COALESCE(approved_at, p_agora),
                   firme_em = p_agora,
                   confirmada_pelo_sistema = TRUE
             WHERE id = v_c.id AND status = 'pending' AND firme_em IS NULL;
            IF FOUND THEN
                v_firmadas := v_firmadas + 1;
            END IF;
        ELSIF v_motivo = 'sem_compra_ou_nf' THEN
            IF private.fn_alerta_comissao_sem_compra(v_c.id) THEN
                v_alertadas := v_alertadas + 1;
            ELSE
                v_travadas := v_travadas + 1;
            END IF;
        ELSE
            v_travadas := v_travadas + 1;
        END IF;
    END LOOP;

    RETURN QUERY SELECT v_firmadas, v_alertadas, v_travadas;
END;
$function$
