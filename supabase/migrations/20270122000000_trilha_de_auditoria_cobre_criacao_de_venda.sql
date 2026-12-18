-- Trilha de auditoria da venda passa a registrar também a CRIAÇÃO.
--
-- Achado na auditoria das 69 migrations que citam a tabela inexistente `deals`
-- (nenhuma delas chegou a rodar: todas abortavam em 42P01). A DDL morta
-- prometia auditoria completa de negócio; ao conferir o equivalente real em
-- `sales`, apareceu a lacuna abaixo.
--
-- Estado em produção antes desta migration (supabase/schema.sql:28949):
--   CREATE TRIGGER audit_business_changes AFTER DELETE OR UPDATE ON public.sales
--     FOR EACH ROW EXECUTE FUNCTION audit_log_row_change();
--
-- Faltava INSERT. Efeito no negócio: alteração e exclusão de venda ficam
-- gravadas em audit_logs (com autor e valores), mas **a criação da venda não
-- deixa rastro nenhum** — não há registro de quem abriu cada venda.
--
-- A função já sabe tratar INSERT, não precisa de mudança nenhuma:
--   supabase/schema.sql:12330  v_new := CASE WHEN TG_OP IN ('INSERT','UPDATE')
--                                            THEN public.audit_scrub(to_jsonb(NEW)) END;
-- e outras tabelas do mesmo trigger já incluem INSERT, o que confirma que esta
-- é a forma pretendida e não uma exceção deliberada:
--   supabase/schema.sql:28953  ... AFTER INSERT OR DELETE OR UPDATE ON public.webhooks ...
--   supabase/schema.sql:28954  ... AFTER INSERT OR DELETE OR UPDATE ON public.winloss_webhook_subscriptions ...
--
-- Escopo: só `sales`. Não mexe na função `audit_log_row_change`, não mexe nas
-- outras 13 tabelas que têm o mesmo trigger, não cria nem altera tabela.
--
-- Custo: um INSERT em audit_logs por venda criada (~957 vendas no histórico
-- todo), com os valores já passando por `audit_scrub`, que remove campo
-- sensível. Sem índice novo.

DROP TRIGGER IF EXISTS audit_business_changes ON public.sales;

CREATE TRIGGER audit_business_changes
  AFTER INSERT OR DELETE OR UPDATE ON public.sales
  FOR EACH ROW EXECUTE FUNCTION public.audit_log_row_change();

COMMENT ON TRIGGER audit_business_changes ON public.sales IS
  'Grava criação, alteração e exclusão de venda em audit_logs via '
  'audit_log_row_change(). O INSERT entrou em 20270122000000: antes o trigger '
  'era AFTER DELETE OR UPDATE e a criação da venda não deixava rastro.';
