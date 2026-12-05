-- O alerta de saude do WAL nunca chegou a ninguem: a edge function
-- `wal-health-alert` responde 500 em 100% das execucoes.
--
-- CAUSA (medida em producao em 04/12/2026, projeto usyxfpqlsspldubptrdl)
--
-- `wal-health-alert/index.ts:160-167` le `public.v_platform_wal_health` via
-- PostgREST com a service_role. A view e security_invoker (padrao do schema
-- desde 20260712221013) e chama `pg_ls_waldir()`, funcao do superusuario.
-- O PostgREST troca o role para `service_role` (nao e superusuario nem
-- pg_read_all_stats), entao:
--
--   GET /rest/v1/v_platform_wal_health?select=...
--   -> 42501 permission denied for function pg_ls_waldir
--
-- O erro volta como objeto do PostgREST, a function faz `throw error` e o
-- catch de `index.ts:273-296` responde 500 com `{"error":"[object Object]"}`
-- ? exatamente o corpo observado em `net._http_response`. Reproduzido fora
-- do cron, com X-Cron-Secret e com o payload do dispatcher: 500 todas as vezes.
--
-- POR QUE NAO USAR A RPC QUE JA EXISTE
-- `public.fn_admin_wal_health()` (security definer) resolveria a permissao,
-- mas filtra por `public.has_role(auth.uid(), 'admin')`. Chamada pelo cron nao
-- ha JWT: `auth.uid()` e NULL, `has_role` da false e a RPC devolve ZERO linhas
-- (medido: `select count(*) from public.fn_admin_wal_health()` -> 0). Ou seja,
-- aquele comentario no topo da function que manda ler "via RPC admin-only
-- fn_admin_wal_health" descreve um caminho que nunca funcionou para cron.
--
-- O QUE ESTA MIGRATION FAZ
-- Cria `public.fn_wal_health_interno()` ? security definer, sem verificacao de
-- papel ? e a entrega SOMENTE para service_role. As edge functions recebem
-- SUPABASE_SERVICE_ROLE_KEY automaticamente, entao o cron passa a ler. A RPC
-- admin continua intacta e continua exigindo o papel `admin`.
--
-- Dado exposto: tamanho do WAL, tamanho do banco, contadores de replication
-- slot e idade da transacao mais antiga. Nada de PII nem de linha de tabela
-- de negocio; por isso liberar para service_role e aceitavel.
--
-- Verificacao depois de aplicar (com service_role):
--   POST /rest/v1/rpc/fn_wal_health_interno  -> 1 objeto com wal_dir_size etc.
--   E, apos o proximo ciclo de 5 min, `net._http_response` sem novo 500
--   vindo de wal-health-alert.

CREATE OR REPLACE FUNCTION public.fn_wal_health_interno()
RETURNS SETOF public.v_platform_wal_health
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  -- Sem filtro de papel DE PROPOSITO: quem chama e sempre o backend
  -- (service_role, ver REVOKE abaixo). O filtro por admin fica na RPC
  -- publica `fn_admin_wal_health`, que segue sendo a porta dos usuarios.
  SELECT * FROM public.v_platform_wal_health;
$function$;

REVOKE ALL ON FUNCTION public.fn_wal_health_interno() FROM PUBLIC;

DO $grant$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION public.fn_wal_health_interno() TO service_role;
  END IF;
END;
$grant$;
