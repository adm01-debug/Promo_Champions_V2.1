-- types-drift: pre-migration
-- Orcamento enviado ha 24 horas e sem o e-mail de aprovacao do cliente vira tarefa para o vendedor.
--
-- Regra do dono: a venda so e lancada com o e-mail de aprovacao do cliente (a trava ja existe). Faltava o
-- lembrete: nenhuma rotina olhava a hora do envio.
--
-- 1. private.orcamento_lembrar_aprovacao, a cada 30 minutos, das 8h as 18h de dia util: 24 horas depois do
--    envio, o vendedor recebe uma tarefa e um aviso. O que vence de noite, em fim de semana ou feriado sai na
--    primeira passada do dia util seguinte. O cliente nao recebe nada sozinho.
-- 2. Um lembrete por envio. Reenviou, conta de novo.
-- 3. Nao lembra se o cliente ja mandou o e-mail, se pediu mudanca, se a proposta venceu, se e de teste ou se o
--    orcamento foi enviado antes desta mudanca.
-- 4. Aprovado, recusado, vencido, reaberto ou reenviado: a tarefa do lembrete se conclui sozinha.
--
-- Rollback: SELECT cron.alter_job(jobid, active := false) FROM cron.job WHERE jobname = 'lembrete-aprovacao-30min';
-- DROP FUNCTION private.orcamento_lembrar_aprovacao(timestamptz). As colunas podem ficar.

BEGIN;
SET LOCAL lock_timeout = '10s';

ALTER TABLE public.quotes
  ADD COLUMN IF NOT EXISTS lembrete_aprovacao_em timestamptz,
  ADD COLUMN IF NOT EXISTS lembrete_aprovacao_task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL;
COMMENT ON COLUMN public.quotes.lembrete_aprovacao_em IS 'Quando o vendedor foi lembrado de cobrar o e-mail de aprovacao do ultimo envio.';
CREATE INDEX IF NOT EXISTS quotes_lembrete_aprovacao_task_id_idx ON public.quotes (lembrete_aprovacao_task_id) WHERE lembrete_aprovacao_task_id IS NOT NULL;

INSERT INTO public.app_config (key, value, description)
VALUES ('orcamento.lembrete_aprovacao', jsonb_build_object('horas', 24, 'desde', now()),
        'Lembrete ao vendedor: horas depois do envio sem o e-mail de aprovacao, e a partir de quando vale.')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION private.orcamento_lembrar_aprovacao(p_agora timestamptz DEFAULT now())
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cfg   jsonb := (SELECT c.value FROM public.app_config c WHERE c.key = 'orcamento.lembrete_aprovacao');
  v_local timestamp := p_agora AT TIME ZONE 'America/Sao_Paulo';
  v_n     integer := 0;
  v_task  uuid;
  q       record;
BEGIN
  UPDATE public.tasks t SET status = 'completed', completed_at = p_agora, updated_at = p_agora
    FROM public.quotes o
   WHERE o.lembrete_aprovacao_task_id = t.id AND t.status IN ('pending', 'in_progress') AND t.deleted_at IS NULL
     AND (o.status <> 'sent' OR o.sent_at > o.lembrete_aprovacao_em OR o.deleted_at IS NOT NULL);

  IF v_cfg->>'desde' IS NULL OR NOT public.eh_dia_util(v_local::date) OR v_local::time NOT BETWEEN '08:00' AND '18:00' THEN
    RETURN 0;
  END IF;

  FOR q IN
    SELECT o.id, o.quote_number, o.title, o.client_name, o.client_id, o.sale_id, o.sent_at, s.id AS vendedor, s.auth_user_id
      FROM public.quotes o JOIN public.salespeople s ON s.id = o.created_by AND s.is_active
     WHERE o.status = 'sent' AND o.deleted_at IS NULL AND NOT o.eh_teste
       AND o.sent_at >= (v_cfg->>'desde')::timestamptz
       AND o.sent_at <= p_agora - make_interval(hours => COALESCE((v_cfg->>'horas')::int, 24))
       AND (o.lembrete_aprovacao_em IS NULL OR o.lembrete_aprovacao_em < o.sent_at)
       AND (o.valid_until IS NULL OR o.valid_until >= v_local::date)
       AND NOT EXISTS (SELECT 1 FROM public.quote_client_approval_evidence e WHERE e.quote_id = o.id AND e.created_at >= o.sent_at)
       AND NOT EXISTS (SELECT 1 FROM public.orcamento_mudanca m WHERE m.quote_id = o.id AND m.resolvida_em IS NULL)
     ORDER BY o.sent_at
       FOR UPDATE OF o SKIP LOCKED
  LOOP
    INSERT INTO public.tasks (title, description, salesperson_id, client_id, sale_id, priority, task_type, due_date)
    VALUES ('Cobrar o e-mail de aprovação do orçamento ' || COALESCE(q.quote_number, q.title),
            q.client_name || ': proposta enviada em ' || to_char(q.sent_at AT TIME ZONE 'America/Sao_Paulo', 'DD/MM "às" HH24:MI')
              || ' e ainda sem resposta. A venda só é lançada com o e-mail de aprovação do cliente.',
            q.vendedor, q.client_id, q.sale_id, 'high', 'follow_up', v_local::date)
    RETURNING id INTO v_task;
    IF q.auth_user_id IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
      VALUES (q.auth_user_id, 'orcamento_sem_aprovacao', 'sales', 'high', 'Orçamento sem o e-mail de aprovação',
              q.client_name || ': cobre a resposta do orçamento ' || COALESCE(q.quote_number, q.title) || '.', '/orcamentos',
              jsonb_build_object('quote_id', q.id, 'task_id', v_task));
    END IF;
    UPDATE public.quotes SET lembrete_aprovacao_em = p_agora, lembrete_aprovacao_task_id = v_task WHERE id = q.id;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$$;
COMMENT ON FUNCTION private.orcamento_lembrar_aprovacao(timestamptz) IS 'Lembra o vendedor de cobrar o e-mail de aprovacao 24 horas depois do envio, em horario comercial.';
REVOKE ALL ON FUNCTION private.orcamento_lembrar_aprovacao(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.orcamento_lembrar_aprovacao(timestamptz) TO service_role;

DO $cron$
BEGIN
  IF to_regclass('cron.job') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'lembrete-aprovacao-30min') THEN
    PERFORM cron.schedule('lembrete-aprovacao-30min', '*/30 11-21 * * 1-5', 'SELECT private.orcamento_lembrar_aprovacao();');
  END IF;
END
$cron$;

COMMIT;
