-- Etapa 024 do plano de QA (docs/qa/04-PLANO.md): amarra a inserção em
-- public.intent_audit_logs ao autor da requisição.
--
-- Problema: a tabela não tem coluna de autor e a policy de INSERT para
-- authenticated tem WITH CHECK (true) — qualquer usuário autenticado insere
-- um evento de intenção arbitrário para qualquer lead_id (A-44). Uma segunda
-- policy de INSERT (TO PUBLIC, WITH CHECK (auth.uid() IS NOT NULL)) é
-- igualmente permissiva e, como as policies permissivas valem por OR, as
-- duas precisam ser corrigidas juntas — ajustar só uma deixa a outra
-- liberando o mesmo insert.
--
-- created_by fica NULLABLE (sem NOT NULL), por desenho, não por omissão:
-- supabase/functions/inbound-email-webhook/index.ts grava em
-- public.email_tracking_events com o cliente service_role (sem JWT de
-- usuário), o que dispara o trigger trg_email_tracking_to_cadence_intent
-- (20260508140725_...sql) → public.process_lead_intent_event(...)
-- (SECURITY DEFINER) → INSERT INTO intent_audit_logs. Nesse caminho
-- auth.uid() é NULL (sem claim "sub"), e esse INSERT já bypassa RLS por
-- rodar com o owner da função — mas não bypassa um NOT NULL, que é checado
-- sempre. NOT NULL quebraria esse pipeline de e-mail. Linhas antigas e as
-- gravadas por esse caminho automatizado seguem com created_by NULL; isso
-- é o corte documentado, não um dado inventado.

ALTER TABLE public.intent_audit_logs
  ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();

COMMENT ON COLUMN public.intent_audit_logs.created_by IS
  'Autor do INSERT (auth.uid() no momento da gravação). NULL = linha anterior '
  'a esta migration ou gravada pelo pipeline automático de e-mail '
  '(service_role, sem usuário autenticado) — ver supabase/functions/inbound-email-webhook.';

DROP POLICY IF EXISTS "Authenticated users can insert intent audit logs" ON public.intent_audit_logs;
CREATE POLICY "Authenticated users can insert intent audit logs" ON public.intent_audit_logs AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "Users can only insert their own intent logs" ON public.intent_audit_logs;
CREATE POLICY "Users can only insert their own intent logs" ON public.intent_audit_logs AS PERMISSIVE FOR INSERT TO PUBLIC
  WITH CHECK (created_by = auth.uid());
