CREATE OR REPLACE FUNCTION public.ranking_com_demonstracao()
 RETURNS TABLE(id uuid, name text, avatar_url text, role salesperson_role, total_sales numeric, deals_count bigint, leads_count bigint, rank bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT r.* FROM (
WITH monthly_sales AS (
         SELECT sales.salesperson_id,
            sum(sales.amount) AS total_sales,
            count(*) AS deals_count
           FROM sales
          WHERE ((sales.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text])) AND (COALESCE(sales.closed_at, sales.updated_at) >= (date_trunc('month'::text, (now() AT TIME ZONE 'America/Sao_Paulo'::text)) AT TIME ZONE 'America/Sao_Paulo'::text)) AND (COALESCE(sales.closed_at, sales.updated_at) < ((date_trunc('month'::text, (now() AT TIME ZONE 'America/Sao_Paulo'::text)) AT TIME ZONE 'America/Sao_Paulo'::text) + '1 mon'::interval)))
          GROUP BY sales.salesperson_id
        ), monthly_leads AS (
         SELECT sales.salesperson_id,
            count(*) AS leads_count
           FROM sales
          WHERE (sales.status <> ALL (ARRAY['completed'::text, 'won'::text, 'closed'::text, 'lost'::text, 'cancelled'::text]))
          GROUP BY sales.salesperson_id
        )
 SELECT s.id,
    s.name,
    s.avatar_url,
    s.role,
    COALESCE(ms.total_sales, (0)::numeric) AS total_sales,
    COALESCE(ms.deals_count, (0)::bigint) AS deals_count,
    COALESCE(ml.leads_count, (0)::bigint) AS leads_count,
    rank() OVER (ORDER BY COALESCE(ms.total_sales, (0)::numeric) DESC, COALESCE(ms.deals_count, (0)::bigint) DESC) AS rank
   FROM ((salespeople s
     LEFT JOIN monthly_sales ms ON ((s.id = ms.salesperson_id)))
     LEFT JOIN monthly_leads ml ON ((s.id = ml.salesperson_id)))
  WHERE (s.is_active = true)
  ) r
   WHERE public.ve_demonstracao()
$function$
