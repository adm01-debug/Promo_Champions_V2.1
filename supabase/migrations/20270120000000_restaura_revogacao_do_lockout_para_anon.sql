-- Desfaz o grant de get_login_lockout_status(text) para anon.
--
-- A 20270118000000 reconcedeu EXECUTE a anon acreditando que o grant tinha se
-- perdido. Nao tinha: a 20270106000000 revoga de proposito, porque a funcao e
-- SECURITY DEFINER sobre login_attempts e, com anon, qualquer visitante
-- descobria quem estava bloqueado e ate quando — a janela exata do proximo
-- ataque. O grant reconcedido quebrou canonical_post_migration_assertions
-- (login_rpc_acl_mismatch), que guarda exatamente essa decisao.
--
-- O aviso de conta bloqueada continua funcionando: useLoginRateLimiter consulta
-- a RPC DEPOIS do signIn falhar, quando ja existe sessao (authenticated).
-- Ver docs: 20270106000000_revoga_anon_consulta_de_lockout.sql.

REVOKE ALL ON FUNCTION public.get_login_lockout_status(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_login_lockout_status(text) TO authenticated, service_role;

DO $$
BEGIN
  IF has_function_privilege('anon', 'public.get_login_lockout_status(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'anon ainda executa get_login_lockout_status';
  END IF;
  IF NOT has_function_privilege('authenticated', 'public.get_login_lockout_status(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated perdeu get_login_lockout_status';
  END IF;
END $$;
