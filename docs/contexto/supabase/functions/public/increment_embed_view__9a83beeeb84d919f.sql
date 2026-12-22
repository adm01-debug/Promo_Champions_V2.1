CREATE OR REPLACE FUNCTION public.increment_embed_view(p_token_id uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  update public.report_embed_tokens
     set view_count = coalesce(view_count, 0) + 1,
         last_viewed_at = now()
   where id = p_token_id;
$function$
