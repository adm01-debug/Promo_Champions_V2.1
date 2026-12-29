-- types-drift: pre-migration
-- Acertos depois de o banco receber versoes fora de ordem e fora do fluxo.
--
-- Causa: em 29/12/2026 a 20270367000000 entrou no banco antes da 20270357000000, que e mais antiga. No mesmo dia,
-- 20270368000000 (territorio) e 20270369000000 (varredura) foram gravadas direto no banco, sem passar pela main.
--
-- 1. private.conta_desativada volta ao corpo da 20270367000000. Sem isto, a 20270357000000 traria de volta a regra
--    anterior, e quem o Departamento Pessoal desligou deixaria de ser barrado a cada acesso.
-- 2. public.jsonb_pii_reescrever volta a ser so de quem esta logado e do servidor. A gravacao direta a deixou aberta.
-- 3. public.jsonb_pii_com_separadores existe no banco, sem arquivo e sem uso. Fica registrada aqui, fechada.
--
-- Entra logo depois da 20270357000000. Em banco montado na ordem certa, so o item 3 cria algo.
--
-- Rollback: nada a desfazer no item 1. Itens 2 e 3: GRANT EXECUTE das duas funcoes TO PUBLIC.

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

REVOKE ALL ON FUNCTION public.jsonb_pii_reescrever(jsonb, text[], text[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.jsonb_pii_reescrever(jsonb, text[], text[], text) TO authenticated, service_role;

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
COMMENT ON FUNCTION public.jsonb_pii_com_separadores(text) IS 'Sem uso. Criada direto no banco em 29/12/2026; registrada para o repositorio e o banco dizerem a mesma coisa.';
REVOKE ALL ON FUNCTION public.jsonb_pii_com_separadores(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.jsonb_pii_com_separadores(text) TO service_role;

COMMIT;
