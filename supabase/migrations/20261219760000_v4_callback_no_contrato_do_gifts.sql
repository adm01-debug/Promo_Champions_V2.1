-- Evento 8 da malha (orcamento.aprovado, Champions -> Gifts): o callback de
-- status do orcamento passa a sair no formato que o receptor do Gifts aceita.
--
-- Defeito (medido no codigo da main dos dois repos em 13/12/2026):
--   * Champions: `public.enqueue_v4_callback()` (ultima definicao em
--     20260706160203, grants em 20260706160230; espelho em
--     supabase/schema.sql:14218-14232) grava `event_type = 'quote_status_changed'`
--     e payload `{external_quote_id, quote_id, new_status, quote_number, total,
--     updated_at}`. A edge `notify-v4-quote-status` manda `payload` cru
--     (notify-v4-quote-status/index.ts:160, `postWithTimeout(callbackUrl,
--     item.payload, ...)`): o corpo do POST nao tem `event_type` nem
--     `occurred_at`.
--   * Gifts: `receive-crm-callback/index.ts:54-83` (CallbackSchema) exige
--     `event_type` em {approved, rejected, order_created, sent_to_client,
--     expired} e `occurred_at` ISO com fuso; sem eles responde 400
--     `invalid_payload`. Todo status de orcamento caia em dead letter e o Gifts
--     nunca soube de aprovacao nenhuma.
--
-- Correcao (lado de quem emite, sem mexer no receptor nem na edge):
--   1. `private.v4_callback_evento(quotes, timestamptz)` monta o corpo no
--      contrato do Gifts. Mapa de status do Champions -> event_type do Gifts:
--        approved | accepted | won -> approved
--        rejected                  -> rejected
--        expired                   -> expired
--        sent                      -> sent_to_client
--        converted                 -> order_created
--        draft (e qualquer outro)  -> sem evento (o Gifts nao tem tipo para ele)
--      `occurred_at` = momento da mudanca de status, em UTC com microssegundos
--      (`clock_timestamp()`, para que duas mudancas na mesma transacao, ex.:
--      approved -> converted, saiam em ordem e com chave de idempotencia
--      distinta no Gifts). As chaves antigas (quote_id, new_status,
--      quote_number, total, updated_at) continuam no corpo: o Gifts ignora
--      chave extra (z.object sem .strict()) e a tela /admin/v4-callbacks segue
--      mostrando o que mostrava.
--   2. `public.enqueue_v4_callback()` usa essa funcao; a coluna `event_type`
--      da fila passa a guardar o tipo real (approved, rejected...).
--   3. `private.v4_callback_regerar_legado(p_aplicar boolean)` prepara o
--      reprocessamento das linhas antigas (`event_type='quote_status_changed'`)
--      SEM apagar nenhuma. Ver bloco "Reprocessamento" abaixo.
--
-- Os helpers ficam no schema `private` (fora do PostgREST, sem drift de
-- types.ts) e nao recebem grant para anon/authenticated.
--
-- Fora do escopo de proposito: `tg_supply_enqueue_from_order_item`,
-- `aplicar_decisao_credito` e `supply_outbox` (outra sessao), o trigger
-- `trg_enqueue_v4_callback` (mesma definicao: AFTER UPDATE OF status) e a edge.
--
-- Reprocessamento das linhas antigas (NAO roda nesta migration):
--   O receptor do Gifts recusa `occurred_at` com mais de 7 dias
--   (receive-crm-callback/index.ts:108 e :201, MAX_PAST_WINDOW_MS), entao reenviar o
--   corpo antigo com a data original nao funciona. O caminho seguro:
--     -- 1) simulacao, nao escreve nada:
--     SELECT * FROM private.v4_callback_regerar_legado(false);
--     -- 2) aplicar (dono, pelo caminho oficial):
--     SELECT * FROM private.v4_callback_regerar_legado(true);
--   Regras da funcao:
--     * so a linha legada MAIS NOVA de cada orcamento e candidata; as mais
--       velhas sao marcadas resolvidas com
--       last_error='legado_superado: evento mais novo do mesmo orcamento'
--       (a linha fica, o payload fica);
--     * a candidata so e regerada se o status ATUAL do orcamento ainda for o
--       do payload antigo e tiver event_type no Gifts; senao fica intocada
--       (acao 'ignorado_status_mudou' / 'ignorado_sem_evento' /
--       'ignorado_orcamento_sumiu');
--     * se ja existe evento no formato novo para o orcamento, criado depois da
--       legada, ela e marcada superada (nao reenvia status velho por cima);
--     * regerar = INSERT de linha nova no formato novo com occurred_at = agora
--       e `payload.payload.occurred_at_original` = updated_at do payload antigo;
--       a legada fica com resolved_at = agora e
--       last_error = 'legado_regerado: <id da linha nova>';
--     * a linha nova vai pelo dispatcher normal (`notify-v4-quote-status`).
--   Efeito no Gifts: approved_at/sent_at gravados com a data do
--   reprocessamento, nao a original (a original vai no payload auditado em
--   crm_callback_events.payload.occurred_at_original).
--
-- Rollback: reaplicar o corpo de `public.enqueue_v4_callback()` de
--   20260706160203_849fd5c0-44df-47ae-8fe5-96a9dddd27e7.sql:284-322 e
--   DROP FUNCTION private.v4_callback_regerar_legado(boolean);
--   DROP FUNCTION private.v4_callback_evento(public.quotes, timestamptz);
--   DROP FUNCTION private.v4_callback_event_type(text);
--   (linhas ja regeradas continuam validas; as legadas seguem guardadas.)

CREATE SCHEMA IF NOT EXISTS private;

-- 1. Mapa status do Champions -> event_type aceito pelo Gifts.
CREATE OR REPLACE FUNCTION private.v4_callback_event_type(p_status text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE p_status
    WHEN 'approved'  THEN 'approved'
    WHEN 'accepted'  THEN 'approved'
    WHEN 'won'       THEN 'approved'
    WHEN 'rejected'  THEN 'rejected'
    WHEN 'expired'   THEN 'expired'
    WHEN 'sent'      THEN 'sent_to_client'
    WHEN 'converted' THEN 'order_created'
    ELSE NULL
  END;
$function$;

-- 2. Corpo do callback no contrato de receive-crm-callback (Gifts).
--    NULL quando o status nao tem event_type no Gifts.
CREATE OR REPLACE FUNCTION private.v4_callback_evento(
  q public.quotes,
  p_occurred_at timestamptz
)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE
  v_event text := private.v4_callback_event_type(q.status);
BEGIN
  IF v_event IS NULL OR q.external_quote_id IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    -- contrato do Gifts (CallbackSchema)
    'external_quote_id', q.external_quote_id,
    'crm_quote_id',      q.id,
    'event_type',        v_event,
    'status',            q.status,
    'occurred_at',       to_char(p_occurred_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
    'payload',           jsonb_strip_nulls(jsonb_build_object(
                           'total_value',      q.total_value,
                           'quote_number',     q.quote_number,
                           'rejection_reason', CASE WHEN v_event = 'rejected'
                                                    THEN left(q.rejection_reason, 2000) END
                         )),
    -- chaves do formato antigo, mantidas para a tela admin e os logs
    'quote_id',          q.id,
    'new_status',        q.status,
    'quote_number',      q.quote_number,
    'total',             q.total_value,
    'updated_at',        q.updated_at
  );
END;
$function$;

-- 3. Trigger: mesma guarda de antes, corpo e event_type no contrato novo.
CREATE OR REPLACE FUNCTION public.enqueue_v4_callback()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_agora  timestamptz := clock_timestamp();
  v_evento jsonb;
BEGIN
  IF NEW.external_quote_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;

  v_evento := private.v4_callback_evento(NEW, v_agora);
  IF v_evento IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.v4_callback_dead_letters (
    external_quote_id, quote_id, event_type, payload, next_retry_at, created_at
  )
  VALUES (
    NEW.external_quote_id,
    NEW.id,
    v_evento->>'event_type',
    v_evento,
    v_agora,
    -- o dispatcher ordena por created_at: duas mudancas na mesma transacao
    -- (ex.: approved -> converted) precisam sair na ordem em que aconteceram.
    v_agora
  );

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.enqueue_v4_callback() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_v4_callback() TO service_role;

-- 4. Reprocessamento das linhas legadas (so prepara; nao roda aqui).
CREATE OR REPLACE FUNCTION private.v4_callback_regerar_legado(p_aplicar boolean DEFAULT false)
 RETURNS TABLE(
   dead_letter_id uuid,
   external_quote_id text,
   status_legado text,
   status_atual text,
   acao text,
   novo_id uuid
 )
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  r       record;
  v_q     public.quotes;
  v_corpo jsonb;
  v_novo  uuid;
  v_agora timestamptz;
BEGIN
  -- trava as legadas antes de ler (FOR UPDATE nao combina com window function)
  PERFORM 1
    FROM public.v4_callback_dead_letters d
   WHERE d.event_type = 'quote_status_changed'
     AND d.resolved_at IS NULL
     FOR UPDATE;

  FOR r IN
    SELECT d.id, d.external_quote_id, d.quote_id, d.created_at,
           d.payload->>'new_status' AS status_legado,
           d.payload->>'updated_at' AS updated_at_legado,
           row_number() OVER (PARTITION BY d.external_quote_id
                              ORDER BY d.created_at DESC, d.id DESC) AS ordem
    FROM public.v4_callback_dead_letters d
    WHERE d.event_type = 'quote_status_changed'
      AND d.resolved_at IS NULL
    ORDER BY d.external_quote_id, d.created_at
  LOOP
    dead_letter_id    := r.id;
    external_quote_id := r.external_quote_id;
    status_legado     := r.status_legado;
    status_atual      := NULL;
    novo_id           := NULL;

    SELECT * INTO v_q FROM public.quotes q WHERE q.id = r.quote_id;
    IF FOUND THEN
      status_atual := v_q.status;
    END IF;

    IF r.ordem > 1 OR EXISTS (
         SELECT 1 FROM public.v4_callback_dead_letters n
         WHERE n.external_quote_id = r.external_quote_id
           AND n.event_type <> 'quote_status_changed'
           AND n.created_at > r.created_at
       ) THEN
      acao := 'superado';
      IF p_aplicar THEN
        UPDATE public.v4_callback_dead_letters
           SET resolved_at = now(),
               last_error  = 'legado_superado: evento mais novo do mesmo orcamento'
         WHERE id = r.id;
      END IF;
    ELSIF v_q.id IS NULL THEN
      acao := 'ignorado_orcamento_sumiu';
    ELSIF v_q.status IS DISTINCT FROM r.status_legado THEN
      acao := 'ignorado_status_mudou';
    ELSIF private.v4_callback_event_type(v_q.status) IS NULL THEN
      acao := 'ignorado_sem_evento';
    ELSE
      acao := 'regerar';
      IF p_aplicar THEN
        v_agora := clock_timestamp();
        v_corpo := private.v4_callback_evento(v_q, v_agora);
        v_corpo := jsonb_set(
          v_corpo, '{payload}',
          (v_corpo->'payload') || jsonb_strip_nulls(jsonb_build_object(
            'occurred_at_original', r.updated_at_legado,
            'reprocessado_de',      r.id
          ))
        );
        INSERT INTO public.v4_callback_dead_letters (
          external_quote_id, quote_id, event_type, payload, next_retry_at, created_at
        )
        VALUES (
          v_q.external_quote_id, v_q.id, v_corpo->>'event_type', v_corpo, v_agora, v_agora
        )
        RETURNING id INTO v_novo;

        UPDATE public.v4_callback_dead_letters
           SET resolved_at = now(),
               last_error  = 'legado_regerado: ' || v_novo::text
         WHERE id = r.id;
        novo_id := v_novo;
      END IF;
    END IF;

    RETURN NEXT;
  END LOOP;
END;
$function$;

REVOKE ALL ON FUNCTION private.v4_callback_event_type(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.v4_callback_evento(public.quotes, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.v4_callback_regerar_legado(boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.v4_callback_event_type(text) TO service_role;
GRANT EXECUTE ON FUNCTION private.v4_callback_evento(public.quotes, timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION private.v4_callback_regerar_legado(boolean) TO service_role;
