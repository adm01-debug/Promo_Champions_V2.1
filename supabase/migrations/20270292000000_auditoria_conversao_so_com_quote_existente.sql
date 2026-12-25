-- types-drift: pre-migration
-- Toda escrita em quote_conversion_audit pertence ao repo, nao a PR: esta
-- migration corrige a origem dos orfaos medidos em 25/12/2026 --
-- 1.024 linhas cujo quote_id nao existe em public.quotes, com created_at de
-- 05/10/2026 a 24/12/2026. Ou seja: nao e dado historico, e bug ativo.
--
-- Causa: supabase/functions/notify-quote-conversion/index.ts:239 chama
-- fn_record_conversion_attempt sempre que recebe um quote_id bem formado.
-- validateUUID garante o FORMATO, nunca a existencia. A funcao grava direto,
-- sem conferir public.quotes. Qualquer chamada autenticada com um uuid valido
-- e inexistente fabrica um orfao -- e 285 dos 1.024 estao marcados como
-- success = true, ou seja, a auditoria registrou como sucesso uma conversao
-- de orcamento que nunca existiu.
--
-- Por que a FK nao pegou: quote_conversion_audit_quote_id_fkey existe mas
-- esta NOT VALID, entao so vale para INSERT novo e nunca foi conferida contra
-- o que ja estava gravado. Como os orfaos continuam nascendo, validar a
-- constraint antes de fechar a origem reprovaria a migration.
--
-- O que esta migration faz: a funcao passa a recusar quote inexistente com
-- [QUOTE_NAO_ENCONTRADA], o mesmo estilo de erro que ela ja usa para
-- auth.uid() ausente. O corpo do INSERT nao muda uma virgula.
--
-- Os 1.024 orfaos continuam onde estao: sao trilha de auditoria e apagar
-- registro de auditoria e decisao do dono, nao efeito colateral de fix.

BEGIN;

CREATE OR REPLACE FUNCTION public.fn_record_conversion_attempt(
  _quote_id uuid,
  _sale_id uuid,
  _order_id uuid,
  _order_number text,
  _previous_status text,
  _new_status text,
  _reused_order boolean,
  _idempotent boolean,
  _success boolean,
  _error_code text,
  _error_message text,
  _latency_ms integer,
  _request_id text
)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] auth.uid() ausente';
  END IF;

  -- A auditoria so registra conversao de orcamento que existe. Sem esta
  -- checagem, um uuid valido e inexistente virava linha orfa.
  IF NOT EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = _quote_id) THEN
    RAISE EXCEPTION '[QUOTE_NAO_ENCONTRADA] quote_id % nao existe em public.quotes', _quote_id;
  END IF;

  INSERT INTO public.quote_conversion_audit (
    quote_id, sale_id, order_id, order_number,
    previous_status, new_status, reused_order, idempotent,
    success, error_code, error_message, latency_ms, request_id, actor_user_id
  ) VALUES (
    _quote_id, _sale_id, _order_id, _order_number,
    _previous_status, _new_status, COALESCE(_reused_order, false), COALESCE(_idempotent, false),
    _success, _error_code, _error_message, _latency_ms, _request_id, auth.uid()
  ) RETURNING id INTO v_id;

  RETURN v_id;
END
$function$;

COMMIT;
