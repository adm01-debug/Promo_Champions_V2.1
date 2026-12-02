-- Verificacao de TOTP volta a funcionar: as duas funcoes nao enxergavam hmac().
--
-- CAUSA (medida em 02/12/2026)
-- `20251228000003_move_extensions_to_schema.sql:68` moveu a pgcrypto do schema
-- `public` para `extensions`. As duas funcoes de MFA foram escritas DEPOIS
-- disso (02/04/2026) com `SET search_path TO 'public'` e chamam `hmac(...)` sem
-- qualificar:
--
--   * public.verify_and_enable_totp(text) — 20260402114944:76
--   * public.verify_mfa_code(text, text)  — 20260402114944:189
--
-- Com a pgcrypto fora do search_path dessas funcoes, nao existe `public.hmac`:
-- a chamada levanta `function hmac(bytea, bytea, unknown) does not exist` toda
-- vez. O `CREATE EXTENSION IF NOT EXISTS pgcrypto` na linha 223 da mesma
-- migration nao resolve nada — a extensao ja existia, em `extensions`, entao o
-- IF NOT EXISTS e no-op e ela nao volta para public.
--
-- EFEITO NO USUARIO
-- `src/hooks/useMFA.ts:327` ainda chama `verify_mfa_code` no login. Para quem
-- tem TOTP ligado e nao migrou para o MFA nativo (a coluna
-- `migrated_to_native_mfa` de 20261001203500), o ramo de TOTP estoura e a tela
-- mostra "Erro na verificacao MFA" — o segundo fator fica impossivel de
-- validar por esse caminho. O ramo de backup_code nao usa hmac e por isso
-- continuava funcionando, o que escondia o problema.
--
-- POR QUE ALTER FUNCTION, E NAO CREATE OR REPLACE
-- Trocar o corpo exigiria reescrever as duas funcoes inteiras a partir do
-- arquivo de abril, e qualquer ajuste feito em producao depois disso seria
-- perdido. `ALTER FUNCTION ... SET search_path` muda SO a configuracao, deixa
-- o corpo intacto e nao tem como regredir comportamento.
--
-- `public, extensions` em vez de qualificar `extensions.hmac(`: resolve
-- independente de em qual dos dois schemas a pgcrypto esteja neste projeto, e
-- mantem `public` em primeiro lugar — nenhum objeto de `public` passa a ser
-- resolvido em `extensions` por causa desta mudanca.
--
-- Verificacao depois de aplicar:
--   select p.proname, p.proconfig, now() as server_time
--     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--    where n.nspname = 'public'
--      and p.proname in ('verify_mfa_code','verify_and_enable_totp');
--   -- esperado: proconfig = {"search_path=public, extensions"} nas duas
--
--   select extname, n.nspname from pg_extension e
--     join pg_namespace n on n.oid = e.extnamespace where extname = 'pgcrypto';

ALTER FUNCTION public.verify_mfa_code(text, text)
  SET search_path TO 'public', 'extensions';

ALTER FUNCTION public.verify_and_enable_totp(text)
  SET search_path TO 'public', 'extensions';
