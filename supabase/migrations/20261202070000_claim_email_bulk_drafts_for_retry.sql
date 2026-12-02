-- Claim atômico dos rascunhos de e-mail em retentativa.
--
-- POR QUE
--
-- `supabase/functions/email-bulk-retry/index.ts` lia os rascunhos com
-- `.is("sent_at", null)` + `.limit(SCAN_LIMIT)` e só gravava `sent_at` DEPOIS
-- de o e-mail sair. Entre a leitura e a gravação não havia reserva: duas
-- execuções simultâneas (o cron sobrepondo a anterior, ou um disparo manual
-- junto do cron) selecionavam as MESMAS linhas e **enviavam o mesmo e-mail
-- duas vezes para o cliente**. Fluxos irmãos já resolvem isso com claim
-- atômico — `public.claim_pending_cadence_tasks` (migration 20260718000003) e
-- `claim_supply_outbox`.
--
-- COMO, SEM COLUNA NOVA
--
-- A reserva usa a coluna que já existe para isso: `next_retry_at`. O claim
-- empurra `next_retry_at` para `agora + p_lease`, então um segundo executor
-- não vê a linha como elegível. Se o executor morrer no meio do envio, a
-- linha volta a ser elegível quando a reserva vence — nada fica preso para
-- sempre. Em caminho normal a própria function resolve o campo: `null` no
-- sucesso e o backoff real na falha.
--
-- `FOR UPDATE ... SKIP LOCKED` garante que execuções concorrentes peguem
-- conjuntos disjuntos, em vez de uma esperar a outra.
--
-- Verificação depois de aplicar:
--   SELECT p.prosecdef, p.proconfig,
--          has_function_privilege('service_role',  p.oid, 'EXECUTE') AS service_role,
--          has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated,
--          now() AS server_time
--     FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
--    WHERE n.nspname = 'public' AND p.proname = 'claim_email_bulk_drafts_for_retry';

CREATE OR REPLACE FUNCTION public.claim_email_bulk_drafts_for_retry(
  p_now   timestamptz DEFAULT now(),
  p_limit integer     DEFAULT 50,
  p_lease interval    DEFAULT interval '10 minutes'
)
RETURNS TABLE (
  id              uuid,
  job_id          uuid,
  recipient_email text,
  subject         text,
  body            text,
  error           text,
  retry_count     integer,
  sent_at         timestamptz,
  next_retry_at   timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_limit IS NULL OR p_limit <= 0 THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH reservados AS (
    SELECT d.id
    FROM public.email_bulk_drafts d
    WHERE d.sent_at IS NULL
      AND d.approved = true
      AND d.error IS NOT NULL
      AND (d.next_retry_at IS NULL OR d.next_retry_at <= p_now)
    -- Mesma ordem da function: o erro mais antigo primeiro.
    ORDER BY d.last_error_at ASC NULLS FIRST
    LIMIT p_limit
    FOR UPDATE OF d SKIP LOCKED
  )
  UPDATE public.email_bulk_drafts AS t
     SET next_retry_at = p_now + p_lease,
         updated_at    = now()
    FROM reservados
   WHERE t.id = reservados.id
  RETURNING
    t.id,
    t.job_id,
    t.recipient_email,
    t.subject,
    t.body,
    t.error,
    t.retry_count,
    t.sent_at,
    t.next_retry_at;
END;
$$;

COMMENT ON FUNCTION public.claim_email_bulk_drafts_for_retry(timestamptz, integer, interval) IS
  'Reserva atômica (FOR UPDATE SKIP LOCKED) dos rascunhos de email_bulk_drafts elegíveis a retentativa. A reserva é a própria next_retry_at empurrada por p_lease, para dois executores simultâneos não reenviarem o mesmo e-mail. Só service_role executa.';

-- Grants mínimos, no mesmo padrão dos outros claims (20260831130000).
REVOKE ALL ON FUNCTION public.claim_email_bulk_drafts_for_retry(timestamptz, integer, interval)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_email_bulk_drafts_for_retry(timestamptz, integer, interval)
  TO service_role;
