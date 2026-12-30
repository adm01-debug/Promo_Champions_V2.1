-- Volta da 20270372400000_acertos_depois_da_ordem_trocada.
-- A migration reescreve duas funcoes com o corpo que ja estava em producao (conferido:
-- identico ao supabase/schema.sql da main). A volta repete esse mesmo corpo, para a
-- conferencia voltar ao estado anterior de forma explicita.
\set ON_ERROR_STOP on
BEGIN;

CREATE OR REPLACE FUNCTION private.conta_desativada(p_uid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p_uid AND u.banned_until > now())
      OR (EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = p_uid)
          AND NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = p_uid AND s.is_active IS NOT FALSE)
          AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p_uid AND r.role::text <> 'salesperson'))
$function$;

CREATE OR REPLACE FUNCTION public.jsonb_pii_com_separadores(p_alvo text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE
    WHEN p_alvo ~ '^[0-9]{11}$' THEN
      substr(p_alvo, 1, 2) || ' ' || substr(p_alvo, 3, 5) || '-' || substr(p_alvo, 8, 4)
    WHEN p_alvo ~ '^[0-9]{10}$' THEN
      substr(p_alvo, 1, 2) || ' ' || substr(p_alvo, 3, 4) || '-' || substr(p_alvo, 7, 4)
    ELSE ''
  END;
$function$;

COMMIT;
