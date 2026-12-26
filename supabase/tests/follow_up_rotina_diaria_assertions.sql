-- Prova a rotina diária do Follow-up (migration 20270317000000): desligada não
-- faz nada; ligada cria a tarefa do Classe A congelado e avisa no marco, sem
-- duplicar e sem retroativo. Transacional (BEGIN ... ROLLBACK): não deixa dado.
-- "Congelar" é simulado passando o relógio futuro em p_agora.
-- A tarefa do create-stagnant-tasks (cron das 08:00 UTC, antes desta rotina) já
-- existe quando o negócio congela: ela é promovida, não bloqueia nem duplica.
--
-- pre-migration: SELECT count(*) FROM pg_proc WHERE proname = 'follow_up_rotina_diaria'
BEGIN;

INSERT INTO public.salespeople (id, name, auth_user_id) VALUES
  ('00000000-0000-0000-0000-00000f011001', 'Vendedor Follow-up', '00000000-0000-0000-0000-00000f011a01');

-- Base recém-montada pelo schema.sql não tem a linha de configuração.
INSERT INTO public.follow_up_settings (cadence_days)
SELECT '{3,5}' WHERE NOT EXISTS (SELECT 1 FROM public.follow_up_settings);
UPDATE public.follow_up_settings
   SET cadence_days = '{3,5}', cadence_alerts_enabled = false, auto_reactivate_class_a = false;

INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) VALUES
  ('00000000-0000-0000-0000-00000f012001', 'Cliente Classe A', 'Brinde', 100, 'proposal', '00000000-0000-0000-0000-00000f011001'),
  ('00000000-0000-0000-0000-00000f012002', 'Cliente Comum', 'Brinde', 100, 'proposal', '00000000-0000-0000-0000-00000f011001'),
  ('00000000-0000-0000-0000-00000f012003', 'Cliente Com Tarefa', 'Brinde', 100, 'proposal', '00000000-0000-0000-0000-00000f011001'),
  ('00000000-0000-0000-0000-00000f012004', 'Cliente Ganho', 'Brinde', 100, 'won', '00000000-0000-0000-0000-00000f011001');

-- Congelado muito antes de ligar: nunca pode gerar tarefa nem aviso.
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, updated_at) VALUES
  ('00000000-0000-0000-0000-00000f012005', 'Cliente Antigo', 'Brinde', 100, 'proposal',
   '00000000-0000-0000-0000-00000f011001', now() - interval '40 days');

INSERT INTO public.lead_scores (sale_id, score)
SELECT id, CASE WHEN client_name = 'Cliente Comum' THEN 79 ELSE 90 END
  FROM public.sales WHERE salesperson_id = '00000000-0000-0000-0000-00000f011001'
ON CONFLICT (sale_id) DO UPDATE SET score = EXCLUDED.score;

DELETE FROM public.tasks WHERE salesperson_id = '00000000-0000-0000-0000-00000f011001';
INSERT INTO public.tasks (title, sale_id, salesperson_id, task_type)
VALUES ('já aberta', '00000000-0000-0000-0000-00000f012003', '00000000-0000-0000-0000-00000f011001', 'call');

CREATE FUNCTION pg_temp.tarefas() RETURNS text LANGUAGE sql AS $$
  SELECT coalesce(string_agg(s.client_name, ',' ORDER BY s.client_name), '')
    FROM public.tasks t JOIN public.sales s ON s.id = t.sale_id
   WHERE t.salesperson_id = '00000000-0000-0000-0000-00000f011001'
     AND t.title LIKE 'Reativação Classe A:%';
$$;
CREATE FUNCTION pg_temp.avisos() RETURNS bigint LANGUAGE sql AS $$
  SELECT count(*) FROM public.notifications
   WHERE user_id = '00000000-0000-0000-0000-00000f011a01' AND type = 'follow_up_cadence';
$$;

DO $$
DECLARE msg text;
BEGIN
  -- (1) desligada: nada acontece.
  PERFORM private.follow_up_rotina_diaria(now() + interval '16 days');
  ASSERT pg_temp.tarefas() = '', '1 tarefa com a opção desligada';
  ASSERT pg_temp.avisos() = 0, '1 aviso com a opção desligada';

  UPDATE public.follow_up_settings SET cadence_alerts_enabled = true, auto_reactivate_class_a = true;
  ASSERT (SELECT bool_and(cadence_alerts_since = now() AND auto_reactivate_since = now())
            FROM public.follow_up_settings), '1b datas de ativação';

  -- (2) antes do primeiro marco: nada.
  PERFORM private.follow_up_rotina_diaria(now() + interval '2 days');
  ASSERT pg_temp.avisos() = 0, '2 aviso antes do marco';

  -- (3) D+3: um aviso só, agrupando os abertos; rodar de novo não repete.
  PERFORM private.follow_up_rotina_diaria(now() + interval '3 days 1 hour');
  PERFORM private.follow_up_rotina_diaria(now() + interval '4 days');
  ASSERT pg_temp.avisos() = 1, '3 avisos em D+3: ' || pg_temp.avisos();
  SELECT message INTO msg FROM public.notifications
   WHERE user_id = '00000000-0000-0000-0000-00000f011a01' AND type = 'follow_up_cadence';
  ASSERT msg LIKE '%Cliente Classe A (D+3)%', '3 mensagem: ' || msg;
  ASSERT msg NOT LIKE '%Antigo%' AND msg NOT LIKE '%Ganho%', '3 retroativo/ganho: ' || msg;
  ASSERT pg_temp.tarefas() = '', '3 tarefa antes de congelar';

  -- (4) D+5: segundo marco avisa de novo.
  PERFORM private.follow_up_rotina_diaria(now() + interval '5 days 1 hour');
  ASSERT pg_temp.avisos() = 2, '4 avisos em D+5: ' || pg_temp.avisos();

  -- (5) congelou: Classe A sem tarefa ganha uma; com a automática de negócio
  -- parado (criada antes e na manhã em que congela), a mais nova é promovida; em
  -- andamento, fica como está. Repetir não duplica.
  INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) VALUES
    ('00000000-0000-0000-0000-00000f012006', 'Cliente Parado', 'Brinde', 100, 'proposal', '00000000-0000-0000-0000-00000f011001'),
    ('00000000-0000-0000-0000-00000f012007', 'Cliente Em Atendimento', 'Brinde', 100, 'proposal', '00000000-0000-0000-0000-00000f011001');
  INSERT INTO public.lead_scores (sale_id, score) VALUES
    ('00000000-0000-0000-0000-00000f012006', 90), ('00000000-0000-0000-0000-00000f012007', 90)
  ON CONFLICT (sale_id) DO UPDATE SET score = EXCLUDED.score;
  DELETE FROM public.tasks WHERE sale_id IN
    ('00000000-0000-0000-0000-00000f012006', '00000000-0000-0000-0000-00000f012007');
  INSERT INTO public.tasks
    (title, description, sale_id, salesperson_id, task_type, priority, status, created_at)
  SELECT 'Follow-up: ' || v.cliente, 'Deal estagnado há ' || v.dia || ' dias. Produto: Brinde.',
         v.sale_id::uuid, '00000000-0000-0000-0000-00000f011001', 'follow_up', 'medium',
         v.status::public.task_status, now() + make_interval(days => v.dia)
    FROM (VALUES
      ('Cliente Parado', 14, '00000000-0000-0000-0000-00000f012006', 'pending'),
      ('Cliente Parado', 15, '00000000-0000-0000-0000-00000f012006', 'pending'),
      ('Cliente Em Atendimento', 14, '00000000-0000-0000-0000-00000f012007', 'in_progress')
    ) AS v(cliente, dia, sale_id, status);

  PERFORM private.follow_up_rotina_diaria(now() + interval '15 days 1 hour');
  PERFORM private.follow_up_rotina_diaria(now() + interval '16 days');
  ASSERT pg_temp.tarefas() = 'Cliente Classe A,Cliente Parado', '5 tarefas: ' || pg_temp.tarefas();
  ASSERT (SELECT string_agg(priority::text || '|' || title, ';' ORDER BY created_at)
            FROM public.tasks WHERE sale_id = '00000000-0000-0000-0000-00000f012006')
         = 'medium|Follow-up: Cliente Parado;high|Reativação Classe A: Cliente Parado',
         '5 promoção';
  ASSERT (SELECT description LIKE 'Lead Classe A congelado há 15 dias sem movimento. Deal estagnado há 15%'
            FROM public.tasks WHERE sale_id = '00000000-0000-0000-0000-00000f012006'
             AND priority = 'high'), '5 descrição';
  ASSERT (SELECT count(*) = 1 AND bool_and(details ->> 'promovida' = 'true')
            FROM public.follow_up_audit_logs
           WHERE sale_id = '00000000-0000-0000-0000-00000f012006'
             AND action_type = 'auto_reactivation_task'), '5 registro';
  ASSERT (SELECT count(*) = 1 AND bool_and(title = 'Follow-up: Cliente Em Atendimento')
            FROM public.tasks WHERE sale_id = '00000000-0000-0000-0000-00000f012007'), '5 em andamento';
  ASSERT (SELECT priority = 'high' AND task_type = 'follow_up' AND status = 'pending'
            FROM public.tasks WHERE sale_id = '00000000-0000-0000-0000-00000f012001'), '5 campos';

  -- (6) tarefa concluída sem mexer na venda: não recria.
  UPDATE public.tasks SET status = 'completed', completed_at = now() + interval '17 days'
   WHERE sale_id = '00000000-0000-0000-0000-00000f012001';
  PERFORM private.follow_up_rotina_diaria(now() + interval '18 days');
  ASSERT (SELECT count(*) FROM public.tasks
           WHERE sale_id = '00000000-0000-0000-0000-00000f012001') = 1, '6 recriou';
  RAISE NOTICE 'OK follow_up_rotina_diaria';
END $$;

-- (7) só o pg_cron/service_role executa.
DO $$
BEGIN
  ASSERT NOT has_function_privilege('authenticated', 'private.follow_up_rotina_diaria(timestamptz)', 'EXECUTE'), '7 authenticated';
  ASSERT NOT has_function_privilege('anon', 'private.follow_up_rotina_diaria(timestamptz)', 'EXECUTE'), '7 anon';
END $$;

ROLLBACK;
