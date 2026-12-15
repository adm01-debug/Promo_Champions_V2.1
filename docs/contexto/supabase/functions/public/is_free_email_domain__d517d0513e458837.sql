CREATE OR REPLACE FUNCTION public.is_free_email_domain(p_domain text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'public'
AS $function$
  SELECT lower(btrim(COALESCE(p_domain, ''))) = ANY (ARRAY[
    'gmail.com', 'googlemail.com',
    'hotmail.com', 'hotmail.com.br', 'outlook.com', 'outlook.com.br',
    'live.com', 'live.com.br', 'msn.com',
    'yahoo.com', 'yahoo.com.br', 'ymail.com', 'rocketmail.com',
    'icloud.com', 'me.com', 'mac.com', 'aol.com',
    'uol.com.br', 'bol.com.br', 'terra.com.br', 'ig.com.br', 'globo.com',
    'globomail.com', 'r7.com', 'zipmail.com.br', 'oi.com.br',
    'protonmail.com', 'proton.me', 'gmx.com', 'gmx.net', 'mail.com',
    'zoho.com', 'yandex.com', 'tutanota.com'
  ]::text[]);
$function$
