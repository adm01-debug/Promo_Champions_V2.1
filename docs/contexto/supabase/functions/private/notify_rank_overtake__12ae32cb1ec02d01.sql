CREATE OR REPLACE FUNCTION private.notify_rank_overtake()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_ganhas constant text[] := ARRAY['completed', 'won', 'closed'];
  v_mes constant timestamp := date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo');
  v_inicio constant timestamptz := v_mes AT TIME ZONE 'America/Sao_Paulo';
  v_fim constant timestamptz := (v_mes + interval '1 month') AT TIME ZONE 'America/Sao_Paulo';
  v_novas_ganhas uuid[];
BEGIN
  BEGIN
    IF TG_OP = 'INSERT' THEN
      SELECT array_agg(n.id) INTO v_novas_ganhas
        FROM linhas_novas n
       WHERE n.status = ANY (v_ganhas)
         AND n.salesperson_id IS NOT NULL
         AND n.deleted_at IS NULL;
    ELSE
      SELECT array_agg(n.id) INTO v_novas_ganhas
        FROM linhas_novas n
        JOIN linhas_antigas o ON o.id = n.id
       WHERE n.status = ANY (v_ganhas)
         AND n.salesperson_id IS NOT NULL
         AND n.deleted_at IS NULL
         AND NOT (o.status = ANY (v_ganhas)
                  AND o.salesperson_id IS NOT NULL
                  AND o.deleted_at IS NULL);
    END IF;

    IF v_novas_ganhas IS NULL THEN
      RETURN NULL;
    END IF;

    WITH placar AS (
      SELECT p.id,
             COALESCE(sum(s.amount), 0) AS total,
             count(s.id) AS negocios,
             COALESCE(sum(s.amount) FILTER (WHERE s.id <> ALL (v_novas_ganhas)), 0) AS total_antes,
             count(s.id) FILTER (WHERE s.id <> ALL (v_novas_ganhas)) AS negocios_antes
        FROM public.salespeople p
        LEFT JOIN private.sales_reais s
          ON s.salesperson_id = p.id
         AND s.status = ANY (v_ganhas)
         AND s.deleted_at IS NULL
         AND COALESCE(s.closed_at, s.updated_at) >= v_inicio
         AND COALESCE(s.closed_at, s.updated_at) < v_fim
       WHERE p.is_active AND NOT p.eh_teste
       GROUP BY p.id
    ),
    posicoes AS (
      SELECT placar.*,
             rank() OVER (ORDER BY total_antes DESC, negocios_antes DESC) AS posicao_antes,
             rank() OVER (ORDER BY total DESC, negocios DESC) AS posicao_depois
        FROM placar
    )
    INSERT INTO public.rank_change_notifications
      (salesperson_id, overtaken_by_id, old_rank, new_rank, context)
    SELECT a.id, b.id, a.posicao_antes, a.posicao_depois, 'monthly'
      FROM posicoes b
      JOIN posicoes a ON a.id <> b.id
     WHERE b.negocios > b.negocios_antes          -- b avancou nesta operacao
       AND a.posicao_antes < b.posicao_antes      -- a estava a frente
       AND b.posicao_depois < a.posicao_depois    -- b passou a frente
       AND a.posicao_depois > a.posicao_antes;    -- e a de fato caiu
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'alerta de ultrapassagem nao gravado: % (%)', SQLERRM, SQLSTATE;
  END;

  RETURN NULL;
END;
$function$
