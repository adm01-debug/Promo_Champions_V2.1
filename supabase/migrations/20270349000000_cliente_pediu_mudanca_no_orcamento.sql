-- types-drift: pre-migration
-- Resposta do cliente ao orcamento: alem de aprovou e recusou, "pediu mudanca", com o texto dele.
--
-- 1. public.orcamento_mudanca guarda cada pedido: o que o cliente pediu, por onde e quem registrou.
-- 2. public.orcamento_registrar_mudanca grava o pedido, abre tarefa de alta prioridade para o vendedor
--    do orcamento e para a cadencia automatica daquele orcamento: o cliente ja respondeu. Orcamento sem
--    vendedor: avisa a gestao, porque tarefa sem dono ninguem ve.
-- 3. O orcamento continua "enviado". O pedido se resolve sozinho quando a proposta e enviada de novo
--    (a tarefa conclui e a cadencia recomeca do primeiro passo) ou quando o cliente aprova ou recusa.
-- 4. Com pedido em aberto o orcamento nao vence sozinho: o cliente respondeu, e vencer gravaria
--    "Sem resposta" e derrubaria a venda ligada.
--
-- So o vendedor do orcamento, administrador e gerente registram. Nada muda no que ja existe.
--
-- Rollback: DROP dos gatilhos trg_quotes_a_mudanca_segura_o_vencimento e
-- trg_a_mudanca_resolvida_no_envio e das funcoes deles; DROP FUNCTION
-- public.orcamento_registrar_mudanca(uuid, text, text). A tabela pode ficar.

BEGIN;

CREATE TABLE IF NOT EXISTS public.orcamento_mudanca (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id       uuid NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
  texto          text NOT NULL CHECK (length(btrim(texto)) BETWEEN 3 AND 2000),
  canal          text NOT NULL CHECK (canal IN ('whatsapp', 'email', 'telefone', 'reuniao')),
  registrado_por uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  registrado_em  timestamptz NOT NULL DEFAULT now(),
  task_id        uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  resolvida_em   timestamptz
);
COMMENT ON TABLE public.orcamento_mudanca IS 'Mudanca que o cliente pediu no orcamento enviado. Fica aberta (resolvida_em vazia) ate a proposta ser enviada de novo, aprovada ou recusada.';
COMMENT ON COLUMN public.orcamento_mudanca.texto IS 'O que o cliente pediu, nas palavras dele.';
COMMENT ON COLUMN public.orcamento_mudanca.canal IS 'Por onde o cliente respondeu: whatsapp, email, telefone ou reuniao.';
COMMENT ON COLUMN public.orcamento_mudanca.task_id IS 'Tarefa aberta para o vendedor do orcamento.';
COMMENT ON COLUMN public.orcamento_mudanca.resolvida_em IS 'Quando o pedido se resolveu. Vazia = em aberto. So o banco grava.';
CREATE INDEX IF NOT EXISTS idx_orcamento_mudanca_quote ON public.orcamento_mudanca (quote_id, registrado_em DESC);
CREATE INDEX IF NOT EXISTS idx_orcamento_mudanca_aberta ON public.orcamento_mudanca (quote_id) WHERE resolvida_em IS NULL;

ALTER TABLE public.orcamento_mudanca ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.orcamento_mudanca FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.orcamento_mudanca TO authenticated;
GRANT ALL ON public.orcamento_mudanca TO service_role;
DROP POLICY IF EXISTS "Quem ve o orcamento ve a mudanca pedida" ON public.orcamento_mudanca;
CREATE POLICY "Quem ve o orcamento ve a mudanca pedida" ON public.orcamento_mudanca
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = orcamento_mudanca.quote_id));

CREATE OR REPLACE FUNCTION public.orcamento_registrar_mudanca(p_quote_id uuid, p_texto text, p_canal text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_quote public.quotes%ROWTYPE;
  -- as pontas sem nenhum espaco em branco (Enter, tabulacao, espaco fixo); o meio fica como o cliente escreveu
  v_texto text := regexp_replace(COALESCE(p_texto, ''), '^[\s\u00a0\u200b\ufeff]+|[\s\u00a0\u200b\ufeff]+$', '', 'g');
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
     OR NOT (public.is_admin_or_manager(v_uid)
             OR (v_quote.created_by IS NOT NULL
                 AND v_quote.created_by IS NOT DISTINCT FROM public.get_current_salesperson_id())) THEN
    -- a mesma resposta para "nao existe" e "nao e seu": nao revela orcamento alheio. PT404 = HTTP 404.
    RAISE EXCEPTION '[QUOTE_NOT_FOUND] Orçamento não encontrado ou de outro vendedor' USING ERRCODE = 'PT404';
  END IF;
  IF v_quote.status <> 'sent' THEN
    RAISE EXCEPTION '[NAO_ENVIADO] Só orçamento enviado, à espera do cliente, recebe pedido de mudança.' USING ERRCODE = '22023';
  END IF;

  SELECT m.id INTO v_id FROM public.orcamento_mudanca m
   WHERE m.quote_id = p_quote_id AND m.resolvida_em IS NULL
     AND regexp_replace(m.texto, '\s+', ' ', 'g') = regexp_replace(v_texto, '\s+', ' ', 'g')
   LIMIT 1;
  IF v_id IS NOT NULL THEN
    RETURN jsonb_build_object('mudanca_id', v_id, 'repetido', true, 'sem_vendedor', v_quote.created_by IS NULL);
  END IF;

  IF v_quote.created_by IS NOT NULL THEN
    INSERT INTO public.tasks (title, description, salesperson_id, client_id, sale_id, priority, task_type, due_date)
    VALUES ('Cliente pediu mudança no orçamento ' || COALESCE(v_quote.quote_number, v_quote.title),
            v_quote.client_name || ': ' || v_texto,
            v_quote.created_by, v_quote.client_id, v_quote.sale_id, 'high', 'proposal',
            (now() AT TIME ZONE 'America/Sao_Paulo')::date)
    RETURNING id INTO v_task;
  ELSE
    INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
    SELECT DISTINCT r.user_id, 'orcamento_sem_vendedor', 'sales', 'high',
           'Cliente pediu mudança em orçamento sem vendedor',
           'O orçamento ' || COALESCE(v_quote.quote_number, v_quote.title) || ' (' || v_quote.client_name
             || ') não tem vendedor, e ninguém recebeu a tarefa. Defina quem atende.',
           '/orcamentos', jsonb_build_object('quote_id', v_quote.id)
      FROM public.user_roles r
     WHERE r.role::text IN ('admin', 'manager');
  END IF;

  INSERT INTO public.orcamento_mudanca (quote_id, texto, canal, registrado_por, task_id)
  VALUES (p_quote_id, v_texto, p_canal, v_uid, v_task)
  RETURNING id INTO v_id;

  -- O cliente respondeu: o follow-up automatico deste orcamento para, ate a proposta nova sair.
  UPDATE public.prospect_cadences
     SET status = 'paused', paused_at = now(), paused_reason = 'response_detected:pediu_mudanca', updated_at = now()
   WHERE quote_id = p_quote_id AND status = 'active';

  RETURN jsonb_build_object('mudanca_id', v_id, 'repetido', false, 'sem_vendedor', v_quote.created_by IS NULL);
END;
$$;
COMMENT ON FUNCTION public.orcamento_registrar_mudanca(uuid, text, text) IS
  'Registra a mudanca que o cliente pediu, abre tarefa para o vendedor (sem vendedor, avisa a gestao) e pausa a cadencia do orcamento.';

-- ------------------------------------------------------------------ o pedido se resolve sozinho
-- O nome comeca por trg_a_ para rodar antes de trg_auto_enroll_quote_cadence: ele encontra a cadencia
-- ja recomecada e nao cria outra nem pede para escolher.
CREATE OR REPLACE FUNCTION private.tg_mudanca_resolvida_no_envio()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_reenviou boolean := NEW.status = 'sent'
    AND (OLD.status IS DISTINCT FROM 'sent' OR NEW.sent_at IS DISTINCT FROM OLD.sent_at);
  v_pausada  public.prospect_cadences%ROWTYPE;
  v_cadencia uuid;
BEGIN
  -- Rascunho e so a proposta sendo refeita: o pedido continua em aberto.
  IF NOT v_reenviou AND NEW.status IN ('sent', 'draft') THEN
    RETURN NULL;
  END IF;

  UPDATE public.tasks t
     SET status = 'completed', completed_at = now(), updated_at = now()
    FROM public.orcamento_mudanca m
   WHERE m.quote_id = NEW.id AND m.resolvida_em IS NULL
     AND t.id = m.task_id AND t.status IN ('pending', 'in_progress') AND t.deleted_at IS NULL;
  UPDATE public.orcamento_mudanca SET resolvida_em = now() WHERE quote_id = NEW.id AND resolvida_em IS NULL;

  IF NOT v_reenviou THEN
    RETURN NULL;
  END IF;

  -- So a cadencia parada por este motivo recomeca; pausada por outra razao fica como esta.
  SELECT * INTO v_pausada FROM public.prospect_cadences
   WHERE quote_id = NEW.id AND status = 'paused' AND paused_reason = 'response_detected:pediu_mudanca'
   ORDER BY paused_at DESC NULLS LAST LIMIT 1;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  UPDATE public.cadence_tasks
     SET status = 'skipped', notes = concat_ws(' ', notes, '[proposta refeita a pedido do cliente]'), updated_at = now()
   WHERE status = 'pending'
     AND prospect_cadence_id IN (SELECT id FROM public.prospect_cadences
                                  WHERE quote_id = NEW.id AND status = 'paused' AND paused_reason = 'response_detected:pediu_mudanca');
  UPDATE public.prospect_cadences
     SET status = 'cancelled', updated_at = now()
   WHERE quote_id = NEW.id AND status = 'paused' AND paused_reason = 'response_detected:pediu_mudanca';

  -- A cadencia escolhida para o novo envio; sem escolha, a mesma de antes. Desativada, a rotina de
  -- sempre poe a padrao.
  SELECT c.id INTO v_cadencia FROM public.cadences c
   WHERE c.is_active AND c.id IN (NEW.cadencia_id, v_pausada.cadence_id)
   ORDER BY (c.id = NEW.cadencia_id) DESC NULLS LAST LIMIT 1;
  IF v_cadencia IS NULL THEN
    SELECT c.id INTO v_cadencia FROM public.cadences c
     WHERE c.is_active AND c.cadence_type = 'quote_followup' ORDER BY c.created_at LIMIT 1;
  END IF;
  IF v_cadencia IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.prospect_cadences WHERE quote_id = NEW.id AND status IN ('active', 'paused')) THEN
    PERFORM public.enroll_quote_in_cadence(NEW.id, v_cadencia);
  END IF;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_a_mudanca_resolvida_no_envio ON public.quotes;
CREATE TRIGGER trg_a_mudanca_resolvida_no_envio
  AFTER UPDATE OF status, sent_at ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION private.tg_mudanca_resolvida_no_envio();

-- ------------------------------------------------------------------ nao vence com pedido em aberto
-- Vale para a rotina diaria e para o Gifts, que nao tem pessoa logada; uma pessoa ainda pode encerrar.
-- Roda antes de trg_quotes_motivo_de_perda_da_lista, que gravaria "Sem resposta".
CREATE OR REPLACE FUNCTION private.tg_mudanca_segura_o_vencimento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     OR NEW.status IS DISTINCT FROM 'expired' OR OLD.status IS NOT DISTINCT FROM 'expired'
     OR NOT EXISTS (SELECT 1 FROM public.orcamento_mudanca m WHERE m.quote_id = OLD.id AND m.resolvida_em IS NULL) THEN
    RETURN NEW;
  END IF;
  -- So a situacao mudaria (rotina diaria): nada a gravar, e nenhum outro gatilho dispara.
  IF to_jsonb(NEW) - 'status' - 'version' - 'updated_at' = to_jsonb(OLD) - 'status' - 'version' - 'updated_at' THEN
    RETURN NULL;
  END IF;
  NEW.status := OLD.status;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_quotes_a_mudanca_segura_o_vencimento ON public.quotes;
CREATE TRIGGER trg_quotes_a_mudanca_segura_o_vencimento
  BEFORE UPDATE OF status ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION private.tg_mudanca_segura_o_vencimento();

REVOKE ALL ON FUNCTION public.orcamento_registrar_mudanca(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.orcamento_registrar_mudanca(uuid, text, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION private.tg_mudanca_resolvida_no_envio() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_mudanca_segura_o_vencimento() FROM PUBLIC, anon, authenticated;

COMMIT;
