-- RN-24, fase 1: aprovação do orçamento só vale com prova por e-mail
-- corporativo do cliente (decisão do dono, 13/12/2026).
--
-- REGRA DO DONO
--   * Aprovação do cliente só vale por e-mail corporativo da empresa
--     compradora; WhatsApp não formaliza.
--   * O orçamento sai pelo e-mail do próprio vendedor e o cliente responde
--     para ele. Na fase 2 o Fuxico (outro repo) lê a caixa do vendedor e
--     entrega o e-mail aqui (origem 'fuxico'). Enquanto isso, o vendedor anexa
--     o e-mail do cliente (.eml/.msg/PDF) como prova (origem 'manual_upload').
--   * E-mail gratuito (gmail, hotmail, outlook.com, yahoo, uol, bol, terra…)
--     não formaliza: bloqueado, mas o COORDENADOR (papel 'manager' ou
--     'admin' em user_roles — o repo não tem papel com outro nome) pode
--     liberar com justificativa registrada.
--   * Quem confirma que a resposta é aprovação é o VENDEDOR; o sistema só
--     sugere a classificação.
--
-- O QUE ESTA MIGRATION CRIA
--   1. public.is_free_email_domain(text)            — lista de domínios gratuitos.
--   2. public.quote_client_approval_evidence         — a prova (RLS: vendedor
--      dono do orçamento + gestão; sem UPDATE/DELETE para usuário: prova
--      imutável, só o override do coordenador escreve, pela RPC do item 5).
--   3. quotes.approved_by / approval_channel / approval_evidence_id.
--   4. Guarda tg_quotes_guard_client_approval (BEFORE INSERT/UPDATE OF status):
--      nenhuma transição PARA approved/accepted/won/converted sem prova válida
--      do mesmo orçamento (domínio corporativo ou liberado pelo coordenador).
--      Vale para qualquer caminho (front, RPC, edge com service_role).
--      Linhas que JÁ estão aprovadas não são tocadas (215 approved + 49 won +
--      128 converted em 13/12/2026 seguem como estão); mudança de outras
--      colunas não dispara a guarda; approved -> converted
--      (fn_convert_quote_to_sale) passa porque sai de um status aprovado.
--      O caminho do webhook do Gifts já não grava status aprovado desde
--      20261219630000.
--   5. RPCs register_quote_client_approval (SECURITY INVOKER) e
--      override_quote_approval_free_email (SECURITY DEFINER, ver justificativa
--      no corpo).
--   6. Evento 'orcamento.aprovado' em webhook_outbox (mesmo desenho do
--      deal.won em 20261208530000: trigger AFTER enfileira via
--      enqueue_webhook_event, só se houver webhook ativo assinando).
--   7. Bucket privado quote-approval-evidence + policies de storage (pasta =
--      id do orçamento; leitura e upload para o dono do orçamento e gestão;
--      sem update/delete).
--
-- types-drift: pre-migration
-- O types.ts desta PR já descreve as colunas/tabela/RPCs novas. Até o merge,
-- o job Supabase Types Drift compara contra produção sem elas e acusa drift
-- esperado.
--
-- Rollback (ordem inversa; não apaga dado de orçamento):
--   DROP TRIGGER IF EXISTS trg_webhook_outbox_from_quote_approval ON public.quotes;
--   DROP TRIGGER IF EXISTS trg_quotes_guard_client_approval ON public.quotes;
--   DROP FUNCTION IF EXISTS public.tg_webhook_outbox_from_quote_approval();
--   DROP FUNCTION IF EXISTS public.tg_quotes_guard_client_approval();
--   DROP FUNCTION IF EXISTS public.register_quote_client_approval(uuid, uuid);
--   DROP FUNCTION IF EXISTS public.override_quote_approval_free_email(uuid, text);
--   -- As colunas novas de quotes e a tabela de provas podem ficar (são
--   -- aditivas). Para remover de vez, só depois de exportar as provas:
--   -- ALTER TABLE public.quotes DROP COLUMN approval_evidence_id, DROP COLUMN
--   --   approval_channel, DROP COLUMN approved_by;
--   -- DROP TABLE public.quote_client_approval_evidence;
--
-- Verificação depois de aplicar:
--   select tgname from pg_trigger where tgrelid = 'public.quotes'::regclass
--    and tgname in ('trg_quotes_guard_client_approval','trg_webhook_outbox_from_quote_approval');
--   select id, public from storage.buckets where id = 'quote-approval-evidence';
--   select now() as server_time;

-- ============================================================================
-- 1. Domínio de e-mail gratuito
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_free_email_domain(p_domain text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT lower(btrim(COALESCE(p_domain, ''))) = ANY (ARRAY[
    'gmail.com', 'googlemail.com',
    'hotmail.com', 'hotmail.com.br', 'outlook.com', 'outlook.com.br',
    'live.com', 'live.com.br', 'msn.com',
    'yahoo.com', 'yahoo.com.br', 'ymail.com', 'rocketmail.com',
    'icloud.com', 'me.com', 'mac.com', 'aol.com',
    'uol.com.br', 'bol.com.br', 'terra.com.br', 'ig.com.br', 'globo.com',
    'globomail.com', 'r7.com', 'zipmail.com.br', 'oi.com.br',
    'protonmail.com', 'proton.me', 'gmx.com', 'gmx.net', 'mail.com',
    'zoho.com', 'yandex.com', 'tutanota.com'
  ]::text[]);
$$;

COMMENT ON FUNCTION public.is_free_email_domain(text) IS
  'RN-24: true para domínio de e-mail gratuito (não formaliza aprovação de orçamento sem liberação do coordenador).';

REVOKE ALL ON FUNCTION public.is_free_email_domain(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_free_email_domain(text) TO authenticated, service_role;

-- ============================================================================
-- 2. Tabela de prova
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.quote_client_approval_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id uuid NOT NULL REFERENCES public.quotes(id) ON DELETE RESTRICT,
  -- 'fuxico' = e-mail lido da caixa do vendedor (fase 2, service_role);
  -- 'manual_upload' = vendedor anexou o e-mail do cliente.
  source text NOT NULL,
  -- Contato remetente. crm_contact_id = account_contacts do Champions quando
  -- houver; singu_contact_id = id do contato no Singu (fonte de verdade dos
  -- contatos — preenchido pelo Fuxico na fase 2).
  sender_email text NOT NULL,
  sender_domain text GENERATED ALWAYS AS (lower(split_part(btrim(sender_email), '@', 2))) STORED,
  is_free_email boolean GENERATED ALWAYS AS (
    public.is_free_email_domain(lower(split_part(btrim(sender_email), '@', 2)))
  ) STORED,
  sender_name text,
  crm_contact_id uuid REFERENCES public.account_contacts(id) ON DELETE SET NULL,
  singu_contact_id text,
  -- Cabeçalhos do e-mail (no upload manual vêm do próprio arquivo .eml ou são
  -- digitados pelo vendedor; não são prova criptográfica — a checagem real de
  -- DKIM/SPF/DMARC é do Fuxico, na fase 2).
  message_id text,
  in_reply_to text,
  subject text,
  received_at timestamptz,
  auth_dkim text,
  auth_spf text,
  auth_dmarc text,
  -- Arquivo original no bucket privado quote-approval-evidence.
  storage_path text,
  file_name text,
  mime_type text,
  file_size bigint,
  file_sha256 text,
  -- Sugestão do sistema; quem confirma é o vendedor (register_quote_client_approval).
  suggested_classification text NOT NULL DEFAULT 'indefinida',
  uploaded_by uuid DEFAULT auth.uid(),
  -- Liberação do coordenador para e-mail gratuito.
  override_by uuid,
  override_reason text,
  override_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT quote_approval_evidence_source_check
    CHECK (source = ANY (ARRAY['fuxico', 'manual_upload']::text[])),
  CONSTRAINT quote_approval_evidence_email_check
    CHECK (btrim(sender_email) ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  CONSTRAINT quote_approval_evidence_classificacao_check
    CHECK (suggested_classification = ANY (ARRAY['aprovacao', 'recusa', 'duvida', 'indefinida']::text[])),
  CONSTRAINT quote_approval_evidence_sha256_check
    CHECK (file_sha256 IS NULL OR file_sha256 ~ '^[0-9a-f]{64}$'),
  -- Upload manual sempre tem o arquivo e o hash.
  CONSTRAINT quote_approval_evidence_arquivo_check
    CHECK (source <> 'manual_upload' OR (storage_path IS NOT NULL AND file_sha256 IS NOT NULL)),
  -- O arquivo mora na pasta do próprio orçamento.
  CONSTRAINT quote_approval_evidence_path_check
    CHECK (storage_path IS NULL OR storage_path LIKE quote_id::text || '/%'),
  -- Override é tudo ou nada, e a justificativa tem conteúdo.
  CONSTRAINT quote_approval_evidence_override_check
    CHECK (
      (override_by IS NULL AND override_reason IS NULL AND override_at IS NULL)
      OR (override_by IS NOT NULL AND override_at IS NOT NULL
          AND char_length(btrim(override_reason)) >= 10)
    )
);

COMMENT ON TABLE public.quote_client_approval_evidence IS
  'RN-24: prova (e-mail do cliente) que sustenta a aprovação de um orçamento. Imutável para usuário; override de e-mail gratuito só pela RPC override_quote_approval_free_email.';

CREATE INDEX IF NOT EXISTS idx_quote_approval_evidence_quote
  ON public.quote_client_approval_evidence (quote_id, created_at DESC);
-- Mesmo arquivo não entra duas vezes no mesmo orçamento.
CREATE UNIQUE INDEX IF NOT EXISTS uniq_quote_approval_evidence_sha
  ON public.quote_client_approval_evidence (quote_id, file_sha256)
  WHERE file_sha256 IS NOT NULL;
-- Mesma mensagem (Message-ID) não entra duas vezes no mesmo orçamento.
CREATE UNIQUE INDEX IF NOT EXISTS uniq_quote_approval_evidence_message
  ON public.quote_client_approval_evidence (quote_id, message_id)
  WHERE message_id IS NOT NULL;

-- Normalização no INSERT: quem anexou é sempre a sessão; override nunca nasce
-- pronto (só a RPC do coordenador preenche).
CREATE OR REPLACE FUNCTION public.tg_quote_approval_evidence_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.sender_email := lower(btrim(NEW.sender_email));
  IF auth.uid() IS NOT NULL THEN
    NEW.uploaded_by := auth.uid();
  END IF;
  NEW.override_by := NULL;
  NEW.override_reason := NULL;
  NEW.override_at := NULL;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_quote_approval_evidence_before_insert ON public.quote_client_approval_evidence;
CREATE TRIGGER trg_quote_approval_evidence_before_insert
  BEFORE INSERT ON public.quote_client_approval_evidence
  FOR EACH ROW EXECUTE FUNCTION public.tg_quote_approval_evidence_before_insert();

DROP TRIGGER IF EXISTS update_quote_client_approval_evidence_updated_at ON public.quote_client_approval_evidence;
CREATE TRIGGER update_quote_client_approval_evidence_updated_at
  BEFORE UPDATE ON public.quote_client_approval_evidence
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS audit_business_changes ON public.quote_client_approval_evidence;
CREATE TRIGGER audit_business_changes
  AFTER DELETE OR UPDATE ON public.quote_client_approval_evidence
  FOR EACH ROW EXECUTE FUNCTION public.audit_log_row_change();

ALTER TABLE public.quote_client_approval_evidence ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.quote_client_approval_evidence FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.quote_client_approval_evidence TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.quote_client_approval_evidence TO service_role;

DROP POLICY IF EXISTS quote_approval_evidence_select ON public.quote_client_approval_evidence;
CREATE POLICY quote_approval_evidence_select ON public.quote_client_approval_evidence
  FOR SELECT TO authenticated
  USING (
    public.is_admin_or_manager(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.quotes q
       WHERE q.id = quote_client_approval_evidence.quote_id
         AND q.created_by IS NOT NULL
         AND q.created_by = public.get_current_salesperson_id()
    )
  );

DROP POLICY IF EXISTS quote_approval_evidence_insert ON public.quote_client_approval_evidence;
CREATE POLICY quote_approval_evidence_insert ON public.quote_client_approval_evidence
  FOR INSERT TO authenticated
  WITH CHECK (
    source = 'manual_upload'
    AND (
      public.is_admin_or_manager(auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.quotes q
         WHERE q.id = quote_client_approval_evidence.quote_id
           AND q.created_by IS NOT NULL
           AND q.created_by = public.get_current_salesperson_id()
      )
    )
  );

-- ============================================================================
-- 3. Colunas de aprovação no orçamento
-- ============================================================================
ALTER TABLE public.quotes
  ADD COLUMN IF NOT EXISTS approved_by uuid,
  ADD COLUMN IF NOT EXISTS approval_channel text,
  ADD COLUMN IF NOT EXISTS approval_evidence_id uuid
    REFERENCES public.quote_client_approval_evidence(id) ON DELETE RESTRICT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.quotes'::regclass
       AND conname = 'quotes_approval_channel_check'
  ) THEN
    ALTER TABLE public.quotes
      ADD CONSTRAINT quotes_approval_channel_check
      CHECK (approval_channel IS NULL OR approval_channel = 'email');
  END IF;
END $$;

COMMENT ON COLUMN public.quotes.approved_by IS 'RN-24: auth.uid() de quem registrou a aprovação do cliente.';
COMMENT ON COLUMN public.quotes.approval_channel IS 'RN-24: canal que formalizou a aprovação (só ''email'').';
COMMENT ON COLUMN public.quotes.approval_evidence_id IS 'RN-24: prova (quote_client_approval_evidence) que sustenta a aprovação.';

CREATE INDEX IF NOT EXISTS idx_quotes_approval_evidence_id
  ON public.quotes (approval_evidence_id)
  WHERE approval_evidence_id IS NOT NULL;

-- ============================================================================
-- 4. Guarda: nenhuma aprovação nova sem prova
-- ============================================================================
-- SECURITY INVOKER: lê a prova com a RLS de quem está aprovando (vendedor
-- dono ou gestão); service_role lê tudo.
CREATE OR REPLACE FUNCTION public.tg_quotes_guard_client_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_aprovados constant text[] := ARRAY['approved', 'accepted', 'won', 'converted'];
  v_ev        public.quote_client_approval_evidence%ROWTYPE;
BEGIN
  IF NOT (NEW.status = ANY (v_aprovados)) THEN
    RETURN NEW;
  END IF;
  -- Já estava aprovado: approved -> converted, ou update de outra coluna.
  IF TG_OP = 'UPDATE' AND OLD.status = ANY (v_aprovados) THEN
    RETURN NEW;
  END IF;

  IF NEW.approval_evidence_id IS NULL THEN
    RAISE EXCEPTION '[APPROVAL_EVIDENCE_REQUIRED] Aprovação do cliente só vale com o e-mail corporativo dele anexado como prova (RN-24).'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_ev
    FROM public.quote_client_approval_evidence
   WHERE id = NEW.approval_evidence_id;

  IF NOT FOUND OR v_ev.quote_id IS DISTINCT FROM NEW.id THEN
    RAISE EXCEPTION '[APPROVAL_EVIDENCE_MISMATCH] A prova informada não é deste orçamento.'
      USING ERRCODE = 'check_violation';
  END IF;

  IF v_ev.is_free_email AND v_ev.override_by IS NULL THEN
    RAISE EXCEPTION '[FREE_EMAIL_NEEDS_OVERRIDE] E-mail gratuito (%) não formaliza aprovação; o coordenador precisa liberar com justificativa.', v_ev.sender_domain
      USING ERRCODE = 'check_violation';
  END IF;

  NEW.approval_channel := 'email';
  NEW.approved_at := COALESCE(NEW.approved_at, now());
  IF auth.uid() IS NOT NULL THEN
    NEW.approved_by := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_quotes_guard_client_approval ON public.quotes;
CREATE TRIGGER trg_quotes_guard_client_approval
  BEFORE INSERT OR UPDATE OF status ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.tg_quotes_guard_client_approval();

-- ============================================================================
-- 5a. Registrar a aprovação (vendedor confirma a prova)
-- ============================================================================
-- SECURITY INVOKER: a RLS de quotes (dono ou gestão) e da prova decide o que
-- o usuário vê; outro vendedor recebe QUOTE_NOT_FOUND.
CREATE OR REPLACE FUNCTION public.register_quote_client_approval(
  p_quote_id    uuid,
  p_evidence_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_uid       uuid := auth.uid();
  v_aprovados constant text[] := ARRAY['approved', 'accepted', 'won', 'converted'];
  v_quote     public.quotes%ROWTYPE;
  v_ev        public.quote_client_approval_evidence%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_quote
    FROM public.quotes
   WHERE id = p_quote_id AND deleted_at IS NULL
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[QUOTE_NOT_FOUND] Orçamento não encontrado' USING ERRCODE = 'P0002';
  END IF;

  -- Defesa em profundidade além da RLS.
  IF NOT public.is_admin_or_manager(v_uid)
     AND v_quote.created_by IS DISTINCT FROM public.get_current_salesperson_id() THEN
    RAISE EXCEPTION '[FORBIDDEN] Só o vendedor do orçamento ou a gestão registram a aprovação' USING ERRCODE = '42501';
  END IF;

  IF v_quote.status = ANY (v_aprovados) THEN
    IF v_quote.approval_evidence_id = p_evidence_id THEN
      RETURN jsonb_build_object('quote_id', v_quote.id, 'status', v_quote.status,
                                'evidence_id', p_evidence_id, 'idempotent', true);
    END IF;
    RAISE EXCEPTION '[ALREADY_APPROVED] Orçamento já está %', v_quote.status USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_ev
    FROM public.quote_client_approval_evidence
   WHERE id = p_evidence_id;
  IF NOT FOUND OR v_ev.quote_id IS DISTINCT FROM p_quote_id THEN
    RAISE EXCEPTION '[APPROVAL_EVIDENCE_MISMATCH] A prova informada não é deste orçamento.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_ev.is_free_email AND v_ev.override_by IS NULL THEN
    RAISE EXCEPTION '[FREE_EMAIL_NEEDS_OVERRIDE] E-mail gratuito (%) não formaliza aprovação; o coordenador precisa liberar com justificativa.', v_ev.sender_domain
      USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.quotes
     SET status               = 'approved',
         approved_at          = now(),
         approved_by          = v_uid,
         approval_channel     = 'email',
         approval_evidence_id = p_evidence_id
   WHERE id = p_quote_id;

  RETURN jsonb_build_object(
    'quote_id', p_quote_id,
    'status', 'approved',
    'evidence_id', p_evidence_id,
    'approved_by', v_uid,
    'override', v_ev.override_by IS NOT NULL,
    'idempotent', false
  );
END;
$$;

COMMENT ON FUNCTION public.register_quote_client_approval(uuid, uuid) IS
  'RN-24: o vendedor do orçamento (ou a gestão) confirma que a prova é a aprovação do cliente; põe o orçamento em approved com canal email.';

REVOKE ALL ON FUNCTION public.register_quote_client_approval(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_quote_client_approval(uuid, uuid) TO authenticated, service_role;

-- ============================================================================
-- 5b. Liberação do coordenador para e-mail gratuito
-- ============================================================================
-- SECURITY DEFINER (exceção à convenção, justificada): a prova é imutável para
-- usuário — authenticated não tem UPDATE na tabela. Esta função é o único
-- caminho que escreve override_by/override_reason/override_at, e só para
-- coordenador (is_admin_or_manager). Hardening: search_path fixo, sem
-- EXECUTE para anon/PUBLIC, papel checado antes de qualquer escrita.
CREATE OR REPLACE FUNCTION public.override_quote_approval_free_email(
  p_evidence_id   uuid,
  p_justificativa text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ev  public.quote_client_approval_evidence%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_admin_or_manager(v_uid) THEN
    RAISE EXCEPTION '[FORBIDDEN] Só o coordenador libera e-mail gratuito' USING ERRCODE = '42501';
  END IF;
  IF char_length(btrim(COALESCE(p_justificativa, ''))) < 10 THEN
    RAISE EXCEPTION '[JUSTIFICATIVA_OBRIGATORIA] Escreva a justificativa (mínimo 10 caracteres)' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_ev
    FROM public.quote_client_approval_evidence
   WHERE id = p_evidence_id
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[EVIDENCE_NOT_FOUND] Prova não encontrada' USING ERRCODE = 'P0002';
  END IF;
  IF NOT v_ev.is_free_email THEN
    RAISE EXCEPTION '[NOT_FREE_EMAIL] Esta prova já é de e-mail corporativo; não precisa liberação' USING ERRCODE = '22023';
  END IF;
  IF v_ev.override_by IS NOT NULL THEN
    RETURN jsonb_build_object('evidence_id', v_ev.id, 'override_by', v_ev.override_by, 'idempotent', true);
  END IF;

  UPDATE public.quote_client_approval_evidence
     SET override_by     = v_uid,
         override_reason = btrim(p_justificativa),
         override_at     = now()
   WHERE id = p_evidence_id;

  RETURN jsonb_build_object('evidence_id', p_evidence_id, 'override_by', v_uid, 'idempotent', false);
END;
$$;

COMMENT ON FUNCTION public.override_quote_approval_free_email(uuid, text) IS
  'RN-24: coordenador (manager/admin) libera prova de e-mail gratuito, com justificativa registrada.';

REVOKE ALL ON FUNCTION public.override_quote_approval_free_email(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.override_quote_approval_free_email(uuid, text) TO authenticated, service_role;

-- ============================================================================
-- 6. Evento orcamento.aprovado na webhook_outbox
-- ============================================================================
CREATE OR REPLACE FUNCTION public.tg_webhook_outbox_from_quote_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ev public.quote_client_approval_evidence%ROWTYPE;
BEGIN
  IF NEW.status <> 'approved'
     OR OLD.status IS NOT DISTINCT FROM NEW.status
     OR NEW.approval_evidence_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_ev
    FROM public.quote_client_approval_evidence
   WHERE id = NEW.approval_evidence_id;

  PERFORM public.enqueue_webhook_event(
    'orcamento.aprovado', 'quotes', NEW.id,
    jsonb_build_object(
      'quote_id', NEW.id,
      'quote_number', NEW.quote_number,
      'external_quote_id', NEW.external_quote_id,
      'client_id', NEW.client_id,
      'client_name', NEW.client_name,
      'total_value', NEW.total_value,
      'salesperson_id', NEW.created_by,
      'approved_at', NEW.approved_at,
      'approved_by', NEW.approved_by,
      'approval_channel', NEW.approval_channel,
      'evidence', jsonb_build_object(
        'id', v_ev.id,
        'source', v_ev.source,
        'sender_email', v_ev.sender_email,
        'sender_domain', v_ev.sender_domain,
        'message_id', v_ev.message_id,
        'received_at', v_ev.received_at,
        'free_email_override', v_ev.override_by IS NOT NULL
      )
    )
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Webhook não derruba a aprovação (mesma decisão do outbox de vendas).
  RAISE WARNING 'webhook_outbox falhou para o orçamento %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.tg_webhook_outbox_from_quote_approval() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_webhook_outbox_from_quote_approval ON public.quotes;
CREATE TRIGGER trg_webhook_outbox_from_quote_approval
  AFTER UPDATE OF status ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.tg_webhook_outbox_from_quote_approval();

-- ============================================================================
-- 7. Bucket privado do e-mail original
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'quote-approval-evidence',
  'quote-approval-evidence',
  false,
  26214400,
  ARRAY['message/rfc822', 'application/vnd.ms-outlook', 'application/pdf', 'application/octet-stream']::text[]
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Quote approval evidence: owner or management upload" ON storage.objects;
CREATE POLICY "Quote approval evidence: owner or management upload"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'quote-approval-evidence'
    AND EXISTS (
      SELECT 1 FROM public.quotes q
       WHERE q.id::text = (storage.foldername(objects.name))[1]
         AND (
           public.is_admin_or_manager(auth.uid())
           OR (q.created_by IS NOT NULL AND q.created_by = public.get_current_salesperson_id())
         )
    )
  );

DROP POLICY IF EXISTS "Quote approval evidence: owner or management read" ON storage.objects;
CREATE POLICY "Quote approval evidence: owner or management read"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'quote-approval-evidence'
    AND EXISTS (
      SELECT 1 FROM public.quotes q
       WHERE q.id::text = (storage.foldername(objects.name))[1]
         AND (
           public.is_admin_or_manager(auth.uid())
           OR (q.created_by IS NOT NULL AND q.created_by = public.get_current_salesperson_id())
         )
    )
  );
