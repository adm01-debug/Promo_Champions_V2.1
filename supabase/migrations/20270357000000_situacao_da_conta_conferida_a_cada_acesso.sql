-- types-drift: pre-migration
-- A situacao da conta passa a ser conferida a cada acesso.
--
-- 1. public.conta_conferir roda antes de cada chamada da API (pgrst.db_pre_request). Conta desativada recebe
--    403 [CONTA_DESATIVADA], e a tela encerra a sessao com o aviso.
-- 2. Arquivos guardados seguem a mesma regra.
-- 3. Conta desativada = tem cadastro de vendedor, nenhum ativo, e nenhum papel alem de vendedor. Administrador,
--    gerente e as demais funcoes seguem pelo papel, mesmo com um cadastro antigo de vendedor desativado.
-- Nada e apagado: reativar o vendedor devolve o acesso na chamada seguinte. Hoje nenhuma conta e atingida.
--
-- Rollback (vale na hora, sem mexer em dado):
--   ALTER ROLE authenticator RESET pgrst.db_pre_request; NOTIFY pgrst, 'reload config';
--   DROP POLICY "Conta desativada fica sem arquivos" ON storage.objects;
--   DROP FUNCTION public.conta_conferir(); DROP FUNCTION public.conta_ativa(); DROP FUNCTION private.conta_desativada(uuid);

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE OR REPLACE FUNCTION private.conta_desativada(p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = p_uid)
     AND NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = p_uid AND s.is_active IS NOT FALSE)
     AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p_uid AND r.role::text <> 'salesperson')
$$;

CREATE OR REPLACE FUNCTION public.conta_ativa()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT NOT private.conta_desativada(auth.uid())
$$;
COMMENT ON FUNCTION public.conta_ativa() IS 'A conta de quem chama esta ativa. Usada nas regras de arquivo.';

CREATE OR REPLACE FUNCTION public.conta_conferir()
RETURNS void
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND private.conta_desativada(auth.uid()) THEN
    RAISE EXCEPTION '[CONTA_DESATIVADA] Esta conta esta desativada. Fale com o administrador.' USING ERRCODE = 'PT403';
  END IF;
END;
$$;
COMMENT ON FUNCTION public.conta_conferir() IS 'Roda antes de cada chamada da API. Conta desativada recebe 403.';

-- Quem nao entrou tambem passa por ela em toda chamada; sem login, nao confere nada.
REVOKE ALL ON FUNCTION private.conta_desativada(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.conta_ativa() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.conta_conferir() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.conta_desativada(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.conta_ativa() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.conta_conferir() TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Conta desativada fica sem arquivos" ON storage.objects;
CREATE POLICY "Conta desativada fica sem arquivos" ON storage.objects
  AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.conta_ativa())) WITH CHECK ((SELECT public.conta_ativa()));

ALTER ROLE authenticator SET pgrst.db_pre_request = 'public.conta_conferir';
NOTIFY pgrst, 'reload config';

COMMIT;
