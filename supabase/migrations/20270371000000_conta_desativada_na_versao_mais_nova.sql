-- types-drift: pre-migration
-- A conta desativada volta a olhar tambem o bloqueio do login.
--
-- Causa: em 29/12/2026 a 20270367000000 entrou no banco antes da 20270357000000, que e mais antiga e traz a versao
-- anterior de private.conta_desativada. Aplicada depois, ela tiraria a regra nova: quem o Departamento Pessoal
-- desligou deixaria de ser barrado a cada acesso.
--
-- O corpo e o da 20270367000000. Entra logo depois da 20270357000000. Em banco montado na ordem certa, nada muda.
--
-- Rollback: nao ha versao anterior a recuperar; private.conta_desativada fica como na 20270367000000.

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE OR REPLACE FUNCTION private.conta_desativada(p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p_uid AND u.banned_until > now())
      OR (EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = p_uid)
          AND NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = p_uid AND s.is_active IS NOT FALSE)
          AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p_uid AND r.role::text <> 'salesperson'))
$$;

COMMIT;
