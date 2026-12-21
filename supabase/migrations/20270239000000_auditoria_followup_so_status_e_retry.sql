-- Auditoria de follow-up: gestor só altera status e retry_count.
--
-- Causa: 20261128120000_restaura_escrita_bloqueada_por_rls.sql:52-60 reabriu o
-- UPDATE da tabela para admin/gestor com a intenção declarada de destravar
-- "marcar como enviado / retentativa", mas a policy não restringe coluna nem
-- autor: USING/WITH CHECK só checam is_admin_or_manager(auth.uid()). Com isso
-- um gestor reescreve user_id (autor), created_at (horário), action_type e
-- details (conteúdo) de qualquer registro — o log de auditoria deixa de ser
-- prova. Apontado em review no PR #756 e nunca atendido.
--
-- Conserto em duas camadas (mesma doutrina de docs/SCHEMA_CONVENTIONS.md):
--   1) privilégio de coluna: authenticated só recebe UPDATE(status, retry_count);
--   2) trigger de guarda: mesmo que o GRANT amplo volte (restauração de
--      privilégio padrão), a escrita fora dessas duas colunas é recusada.
-- A policy de UPDATE continua como está: quem pode escrever não muda, só o
-- que pode ser escrito.

-- 1) Privilégio de coluna: tira o UPDATE amplo e devolve só as duas colunas
--    que o fluxo de "marcar como enviado / retentativa" precisa.
REVOKE UPDATE ON TABLE public.follow_up_audit_logs FROM authenticated;
GRANT UPDATE (status, retry_count) ON TABLE public.follow_up_audit_logs TO authenticated;

-- 2) Trigger de guarda: autoria, horário e conteúdo do log são imutáveis para
--    quem entra pela API com papel de usuário. Backend (service_role) e
--    manutenção (postgres/supabase_admin) seguem livres, como no guarda de
--    soft delete de activities (20261112140200).
CREATE OR REPLACE FUNCTION private.guard_follow_up_audit_log_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.sale_id IS DISTINCT FROM OLD.sale_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.action_type IS DISTINCT FROM OLD.action_type
     OR NEW.details IS DISTINCT FROM OLD.details
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Log de auditoria de follow-up: só status e retry_count podem ser alterados'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.guard_follow_up_audit_log_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_follow_up_audit_log_update ON public.follow_up_audit_logs;
CREATE TRIGGER guard_follow_up_audit_log_update
  BEFORE UPDATE ON public.follow_up_audit_logs
  FOR EACH ROW EXECUTE FUNCTION private.guard_follow_up_audit_log_update();
