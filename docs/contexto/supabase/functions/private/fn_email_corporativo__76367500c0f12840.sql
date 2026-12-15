CREATE OR REPLACE FUNCTION private.fn_email_corporativo(p_email text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN p_email IS NULL OR btrim(p_email) = '' THEN FALSE
    WHEN position('@' IN p_email) <= 1 THEN FALSE
    ELSE lower(split_part(p_email, '@', 2)) NOT IN (
      'gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.com.br', 'outlook.com',
      'live.com', 'msn.com', 'yahoo.com', 'yahoo.com.br', 'ymail.com',
      'bol.com.br', 'uol.com.br', 'terra.com.br', 'ig.com.br', 'globomail.com',
      'globo.com', 'r7.com', 'zipmail.com.br', 'oi.com.br', 'icloud.com', 'me.com',
      'aol.com', 'protonmail.com', 'proton.me', 'gmx.com', 'mail.com'
    )
  END;
$function$
