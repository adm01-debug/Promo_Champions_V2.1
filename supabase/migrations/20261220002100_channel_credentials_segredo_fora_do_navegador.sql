-- Reconciliação retroativa: esta mudança já está em produção desde
-- 2026-12-20 (ledger supabase_migrations.schema_migrations, versão
-- 20261220002100, nome "channel_credentials_segredo_fora_do_navegador").
-- Não foi possível recuperar o DDL textual original porque a coluna
-- `statements` do ledger está NULL para essa versão. Este arquivo documenta
-- o estado ATUAL do catálogo, obtido por introspecção ao vivo em
-- 2026-12-13 (information_schema.column_privileges, pg_trigger +
-- pg_get_triggerdef, pg_proc + pg_get_functiondef), não uma cópia do SQL
-- que rodou originalmente.
--
-- O que a introspecção confirmou em produção:
--
-- 1) public.channel_credentials.credentials (jsonb) guarda tokens de
--    provedor (Twilio/Meta/Z-API/Evolution) em texto puro — ver comentário
--    em supabase/migrations/20261013153000_integration_secret_refs.sql.
--    A policy de RLS "Owners can view their credentials" permite SELECT da
--    linha para o dono ou admin/manager, mas o GRANT de coluna do role
--    `authenticated` NÃO inclui a coluna `credentials` (confirmado via
--    information_schema.column_privileges: authenticated tem SELECT nas
--    outras 10 colunas, mas não em `credentials`). Ou seja, o segredo nunca
--    chega ao navegador via PostgREST, mesmo quando a policy de linha
--    libera a leitura — daí o nome "segredo fora do navegador".
--
-- 2) Existe um trigger AFTER DELETE (trg_channel_credentials_limpa_segredos)
--    que apaga de public._internal_secrets as entradas
--    'channel_credentials:<id>:%' referentes à credencial removida. A
--    função é SECURITY DEFINER porque public._internal_secrets tem RLS
--    deny-all para anon/authenticated (ver policy "Deny all access to
--    _internal_secrets") — sem SECURITY DEFINER, um owner ou admin/manager
--    apagando sua própria credencial não teria permissão para limpar a
--    referência interna correspondente.
--
-- Pré-requisitos (já existem via outras migrations do repo): tabela
-- public.channel_credentials (20260417112931_*.sql), tabela
-- public._internal_secrets e função public.update_updated_at_column.

-- 1) Segredo fora do navegador: GRANT de coluna explícito, sem `credentials`.
--    Idempotente (GRANT substitui o conjunto de colunas concedidas).
GRANT SELECT (
  id,
  owner_id,
  channel,
  provider,
  label,
  from_number,
  enabled,
  verified_at,
  created_at,
  updated_at
) ON public.channel_credentials TO authenticated;

REVOKE SELECT (credentials) ON public.channel_credentials FROM authenticated, anon;

-- 2) Limpeza da referência interna do segredo quando a credencial é apagada.
CREATE OR REPLACE FUNCTION public.channel_credentials_limpa_segredos()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public._internal_secrets
  WHERE key LIKE 'channel_credentials:' || OLD.id::text || ':%';
  RETURN OLD;
END;
$function$;

DROP TRIGGER IF EXISTS trg_channel_credentials_limpa_segredos ON public.channel_credentials;

CREATE TRIGGER trg_channel_credentials_limpa_segredos
  AFTER DELETE ON public.channel_credentials
  FOR EACH ROW EXECUTE FUNCTION public.channel_credentials_limpa_segredos();
