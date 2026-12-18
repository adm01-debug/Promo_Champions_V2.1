-- O aviso de venda fechada precisa ter trigger. A função existia, endurecida
-- e sem trigger nenhum, de 2026-05-12 até 20270120000000 — este teste existe
-- para que ela não volte a ficar solta.
-- pre-migration: SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_proc p ON p.oid = t.tgfoid WHERE c.relname = 'sales' AND p.proname = 'notify_sale_completion' AND NOT t.tgisinternal
-- Somente leitura.
DO $t$
DECLARE
  v_trigger text;
  v_enabled char;
  v_def text;
BEGIN
  SELECT t.tgname, t.tgenabled
    INTO v_trigger, v_enabled
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p ON p.oid = t.tgfoid
   WHERE n.nspname = 'public'
     AND c.relname = 'sales'
     AND p.proname = 'notify_sale_completion'
     AND NOT t.tgisinternal
   LIMIT 1;

  IF v_trigger IS NULL THEN
    RAISE EXCEPTION 'notify_sale_completion_sem_trigger_em_sales';
  END IF;

  -- 'D' = disabled. Trigger desligado avisa tão pouco quanto trigger ausente.
  IF v_enabled = 'D' THEN
    RAISE EXCEPTION 'notify_sale_completion_com_trigger_desabilitado_%', v_trigger;
  END IF;

  SELECT pg_get_functiondef('public.notify_sale_completion()'::regprocedure) INTO v_def;

  -- Os três destinos que só esta rotina alimenta. Perder qualquer um deles é
  -- perder a funcionalidade, mesmo com o trigger no lugar.
  IF position('notifications' in v_def) = 0 THEN
    RAISE EXCEPTION 'aviso_de_venda_perdeu_a_notificacao_no_sino';
  END IF;
  IF position('competitive_chat_messages' in v_def) = 0 THEN
    RAISE EXCEPTION 'aviso_de_venda_perdeu_o_anuncio_no_chat_competitivo';
  END IF;
  IF position('sale_notifications_audit' in v_def) = 0 THEN
    RAISE EXCEPTION 'aviso_de_venda_perdeu_a_auditoria';
  END IF;

  -- A guarda que impediu a transação de abortar: venda WON sem dono não pode
  -- virar INSERT com salesperson_id NULL (coluna NOT NULL no chat).
  IF position('salesperson_id IS NOT NULL' in v_def) = 0 THEN
    RAISE EXCEPTION 'aviso_de_venda_sem_guarda_de_dono_nulo';
  END IF;

  -- SECURITY DEFINER chamada por trigger não pode ficar executável por usuário final.
  -- O papel pode não existir num Postgres cru (fora do Supabase); sem o papel
  -- não há exposição a checar.
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND has_function_privilege('anon', 'public.notify_sale_completion()', 'EXECUTE') THEN
    RAISE EXCEPTION 'aviso_de_venda_executavel_por_anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated')
     AND has_function_privilege('authenticated', 'public.notify_sale_completion()', 'EXECUTE') THEN
    RAISE EXCEPTION 'aviso_de_venda_executavel_por_authenticated';
  END IF;
END
$t$;
