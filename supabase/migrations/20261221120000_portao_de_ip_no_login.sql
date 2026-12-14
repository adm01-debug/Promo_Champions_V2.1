-- Bloqueio de IP no login (portao pre-sessao).
--
-- MEDIDO EM PRODUCAO EM 14/12/2026:
--   POST /rest/v1/rpc/is_ip_blocked com a chave publica do app devolvia
--   HTTP 401 {"code":"42501","message":"permission denied for function"}.
--   A ACL das duas funcoes era postgres, service_role, authenticated - sem
--   anon. O portao roda no formulario de login, antes de existir sessao,
--   portanto como anon: a consulta sempre falhava e o bloqueio de IP nunca
--   chegava a valer (o portao falha aberto de proposito).
--
-- O QUE ESTA MIGRATION FAZ
--   1. is_ip_blocked(text)    -> EXECUTE para anon (leitura booleana).
--   2. is_ip_whitelisted(text) -> EXECUTE para anon (leitura booleana).
--   Nenhuma escrita, nenhuma listagem: as duas devolvem apenas booleano para
--   o IP informado. O bloqueio por tentativas (lockout no banco) continua
--   valendo independentemente disto.
--   Consumidor: src/lib/security/ipGate.ts (decisao bloqueado && !whitelist).

revoke all on function public.is_ip_blocked(text) from public;
revoke all on function public.is_ip_whitelisted(text) from public;

grant execute on function public.is_ip_blocked(text) to anon, authenticated, service_role;
grant execute on function public.is_ip_whitelisted(text) to anon, authenticated, service_role;
