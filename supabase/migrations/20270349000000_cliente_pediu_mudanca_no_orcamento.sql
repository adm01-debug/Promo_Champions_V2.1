-- types-drift: pre-migration
-- Resposta do cliente ao orcamento: alem de aprovou e recusou, "pediu mudanca", com o texto dele.
--
-- 1. public.orcamento_mudanca guarda cada pedido: o que o cliente pediu, por onde e quem registrou.
-- 2. public.orcamento_registrar_mudanca grava o pedido, abre tarefa de alta prioridade para o vendedor
--    do orcamento e para a cadencia automatica daquele orcamento: o cliente ja respondeu.
-- 3. O orcamento continua "enviado". O pedido fica aberto ate o orcamento ser enviado de novo
--    (sent_at mais novo que o pedido); nao ha botao de encerrar.
--
-- So o vendedor do orcamento, administrador e gerente registram. Nada muda no que ja existe.
--
-- Rollback: DROP FUNCTION public.orcamento_registrar_mudanca(uuid, text, text);
-- DROP TABLE public.orcamento_mudanca (guarde os textos antes).

BEGIN;

CREATE TABLE IF NOT EXISTS public.orcamento_mudanca (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id       uuid NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
  texto          text NOT NULL CHECK (length(btrim(texto)) BETWEEN 3 AND 2000),
  canal          text NOT NULL CHECK (canal IN ('whatsapp', 'email', 'telefone', 'reuniao')),
  registrado_por uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  registrado_em  timestamptz NOT NULL DEFAULT now(),
  task_id        uuid REFERENCES public.tasks(id) ON DELETE SET NULL
);
COMMENT ON TABLE public.orcamento_mudanca IS 'Mudanca que o cliente pediu no orcamento enviado. Fica aberta ate o orcamento ser enviado de novo.';
COMMENT ON COLUMN public.orcamento_mudanca.texto IS 'O que o cliente pediu, nas palavras dele.';
COMMENT ON COLUMN public.orcamento_mudanca.canal IS 'Por onde o cliente respondeu: whatsapp, email, telefone ou reuniao.';
COMMENT ON COLUMN public.orcamento_mudanca.task_id IS 'Tarefa aberta para o vendedor do orcamento.';
CREATE INDEX IF NOT EXISTS idx_orcamento_mudanca_quote ON public.orcamento_mudanca (quote_id, registrado_em DESC);

ALTER TABLE public.orcamento_mudanca ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.orcamento_mudanca FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.orcamento_mudanca TO authenticated;
GRANT ALL ON public.orcamento_mudanca TO service_role;
DROP POLICY IF EXISTS "Quem ve o orcamento ve a mudanca pedida" ON public.orcamento_mudanca;
CREATE POLICY "Quem ve o orcamento ve a mudanca pedida" ON public.orcamento_mudanca
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = orcamento_mudanca.quote_id));

CREATE OR REPLACE FUNCTION public.orcamento_registrar_mudanca(p_quote_id uuid, p_texto text, p_canal text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_quote public.quotes%ROWTYPE;
  v_texto text := btrim(COALESCE(p_texto, ''));
  v_id    uuid;
  v_task  uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;
  IF length(v_texto) NOT BETWEEN 3 AND 2000 THEN
    RAISE EXCEPTION '[TEXTO_INVALIDO] Escreva o que o cliente pediu (até 2.000 letras).' USING ERRCODE = '22023';
  END IF;
  IF p_canal IS NULL OR p_canal NOT IN ('whatsapp', 'email', 'telefone', 'reuniao') THEN
    RAISE EXCEPTION '[CANAL_INVALIDO] Diga por onde o cliente respondeu.' USING ERRCODE = '22023';
  END IF;

  -- Trava o orcamento: dois cliques seguidos nao abrem duas tarefas.
  SELECT * INTO v_quote FROM public.quotes WHERE id = p_quote_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND
     OR (NOT public.is_admin_or_manager(v_uid)
         AND v_quote.created_by IS DISTINCT FROM public.get_current_salesperson_id()) THEN
    -- a mesma resposta para "nao existe" e "nao e seu": nao revela orcamento alheio
    RAISE EXCEPTION '[QUOTE_NOT_FOUND] Orçamento não encontrado ou de outro vendedor' USING ERRCODE = 'P0002';
  END IF;
  IF v_quote.status <> 'sent' THEN
    RAISE EXCEPTION '[NAO_ENVIADO] Só orçamento enviado, à espera do cliente, recebe pedido de mudança.' USING ERRCODE = '22023';
  END IF;

  SELECT m.id INTO v_id FROM public.orcamento_mudanca m
   WHERE m.quote_id = p_quote_id AND m.texto = v_texto
     AND m.registrado_em > COALESCE(v_quote.sent_at, '-infinity'::timestamptz)
   LIMIT 1;
  IF v_id IS NOT NULL THEN
    RETURN v_id;
  END IF;

  INSERT INTO public.tasks (title, description, salesperson_id, client_id, priority, task_type, due_date)
  VALUES ('Cliente pediu mudança no orçamento ' || COALESCE(v_quote.quote_number, v_quote.title),
          v_quote.client_name || ': ' || v_texto,
          v_quote.created_by, v_quote.client_id, 'high', 'proposal',
          (now() AT TIME ZONE 'America/Sao_Paulo')::date)
  RETURNING id INTO v_task;

  INSERT INTO public.orcamento_mudanca (quote_id, texto, canal, registrado_por, task_id)
  VALUES (p_quote_id, v_texto, p_canal, v_uid, v_task)
  RETURNING id INTO v_id;

  -- O cliente respondeu: o follow-up automatico deste orcamento para.
  UPDATE public.prospect_cadences
     SET status = 'paused', paused_at = now(), paused_reason = 'response_detected:pediu_mudanca'
   WHERE quote_id = p_quote_id AND status = 'active';

  RETURN v_id;
END;
$$;
COMMENT ON FUNCTION public.orcamento_registrar_mudanca(uuid, text, text) IS
  'Registra a mudanca que o cliente pediu, abre tarefa para o vendedor e pausa a cadencia do orcamento.';
REVOKE ALL ON FUNCTION public.orcamento_registrar_mudanca(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.orcamento_registrar_mudanca(uuid, text, text) TO authenticated, service_role;

COMMIT;
