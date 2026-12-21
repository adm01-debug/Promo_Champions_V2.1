-- Liga o produtor de public.account_activities: a tabela tinha DOIS leitores e ZERO escritores.
--
-- Causa: a tabela nasceu em 20260416195950 já com policy de INSERT
-- ("Insert activities for accessible accounts") e índice por (account_id, occurred_at DESC),
-- mas nenhum código jamais gravou nela — nem front, nem edge function, nem trigger.
-- Varredura: `grep -rn account_activities src supabase scripts` só devolve leitura.
--
-- Quem lê e o que quebra com a tabela vazia:
--   1. public.calculate_account_score (supabase/schema.sql, bloco "Engagement (last 30 days)"):
--      soma LEAST(v_recent_activities * 2, 24) ao score da conta. Sem linha nenhuma esse bloco
--      vale sempre 0, então o score máximo possível de QUALQUER conta é 76/100 e nunca alcança
--      o corte de 'healthy' (>= 75) pelos demais fatores sozinhos com folga. A RPC é chamada por
--      src/hooks/abm/useAccounts.ts (useRecalculateAccountScore).
--   2. supabase/functions/customer-success-hub/index.ts: lê (account_id, occurred_at) para
--      calcular "dias desde a última atividade", que vira churn_risk e a frase de ação
--      recomendada (recommended-action.ts). Sem linha nenhuma a função cai no fallback
--      accounts.updated_at e toda conta recebe uma frase medida pelo dado errado.
--
-- Correção: o dado JÁ existe em public.activities (ligação/e-mail/reunião registradas pelo
-- vendedor), e public.sales carrega account_id. Em vez de inventar uma tela ou uma segunda
-- fonte, esta migration espelha a atividade na conta por trigger, usando a ponte
-- activities.sale_id -> sales.account_id. Atividade sem venda, ou venda sem conta, é ignorada:
-- não há como atribuí-la a uma conta e inventar vínculo falsearia o score.
--
-- SECURITY DEFINER pelo mesmo motivo dos outros triggers de public.activities
-- (maintain_sales_streaks, sync_combo_on_activity): a policy de INSERT de account_activities
-- exige admin/gestor ou dono da conta, e um vendedor registrando atividade numa venda de conta
-- alheia teria o INSERT em activities recusado junto — o espelho derrubaria o registro original.

CREATE OR REPLACE FUNCTION public.mirror_activity_to_account()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_account_id uuid;
BEGIN
  -- Atividade já nascida apagada não conta como engajamento.
  IF NEW.deleted_at IS NOT NULL OR NEW.sale_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT s.account_id INTO v_account_id
  FROM public.sales s
  WHERE s.id = NEW.sale_id;

  IF v_account_id IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.account_activities (
    account_id,
    salesperson_id,
    activity_type,
    title,
    description,
    occurred_at,
    metadata
  ) VALUES (
    v_account_id,
    NEW.salesperson_id,
    NEW.activity_type::text,
    CASE NEW.activity_type::text
      WHEN 'call' THEN 'Ligação registrada'
      WHEN 'email' THEN 'E-mail registrado'
      WHEN 'meeting' THEN 'Reunião registrada'
      WHEN 'linkedin' THEN 'Contato no LinkedIn'
      WHEN 'whatsapp' THEN 'Contato no WhatsApp'
      WHEN 'note' THEN 'Anotação registrada'
      ELSE 'Atividade registrada'
    END,
    NEW.notes,
    NEW.created_at,
    jsonb_build_object(
      'source', 'activities',
      'activity_id', NEW.id,
      'sale_id', NEW.sale_id,
      'client_id', NEW.client_id,
      'outcome', NEW.outcome::text
    )
  );

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.mirror_activity_to_account() IS
  'Espelha a atividade de public.activities em public.account_activities, resolvendo a conta por sales.account_id. Produtor único da tabela, que antes só tinha leitores (calculate_account_score e customer-success-hub).';

REVOKE EXECUTE ON FUNCTION public.mirror_activity_to_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mirror_activity_to_account() TO authenticated;
GRANT EXECUTE ON FUNCTION public.mirror_activity_to_account() TO service_role;

DROP TRIGGER IF EXISTS tr_mirror_activity_to_account ON public.activities;
CREATE TRIGGER tr_mirror_activity_to_account
AFTER INSERT ON public.activities
FOR EACH ROW
EXECUTE FUNCTION public.mirror_activity_to_account();

-- Backfill da janela que o score realmente usa (30 dias) com margem, para o número do dono
-- mudar no mesmo dia do deploy em vez de só daqui a um mês. Idempotente: pula a atividade que
-- já tiver espelho, identificado por metadata->>'activity_id'. A tabela está vazia (zero
-- escritores até esta migration), então o NOT EXISTS é barato.
INSERT INTO public.account_activities (
  account_id,
  salesperson_id,
  activity_type,
  title,
  description,
  occurred_at,
  metadata
)
SELECT
  s.account_id,
  a.salesperson_id,
  a.activity_type::text,
  CASE a.activity_type::text
    WHEN 'call' THEN 'Ligação registrada'
    WHEN 'email' THEN 'E-mail registrado'
    WHEN 'meeting' THEN 'Reunião registrada'
    WHEN 'linkedin' THEN 'Contato no LinkedIn'
    WHEN 'whatsapp' THEN 'Contato no WhatsApp'
    WHEN 'note' THEN 'Anotação registrada'
    ELSE 'Atividade registrada'
  END,
  a.notes,
  a.created_at,
  jsonb_build_object(
    'source', 'activities',
    'activity_id', a.id,
    'sale_id', a.sale_id,
    'client_id', a.client_id,
    'outcome', a.outcome::text,
    'backfill', true
  )
FROM public.activities a
JOIN public.sales s ON s.id = a.sale_id
WHERE a.deleted_at IS NULL
  AND s.account_id IS NOT NULL
  AND a.created_at >= now() - INTERVAL '90 days'
  AND NOT EXISTS (
    SELECT 1
    FROM public.account_activities aa
    WHERE aa.metadata->>'activity_id' = a.id::text
  );
