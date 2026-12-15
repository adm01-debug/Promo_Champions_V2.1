-- types-drift: pre-migration
-- Comissão: provisória na formalização, FIRME 15 dias depois do pedido,
-- estorno só por cancelamento, com as três travas antifraude.
--
-- REGRA DO DONO (mural 2026-12-14 20:46, TAREFA para o Champions)
-- (1) provisão na formalização; (2) firme 15 dias depois do pedido;
-- (3) estorno só por cancelamento; (4) travas antifraude: formalização por
-- e-mail corporativo de contato que já existia, pedido aprovado pelo
-- Financeiro e alerta ao Financeiro quando não houver compra nem NF até o 15º
-- dia.
--
-- MEDIÇÃO EM PRODUÇÃO (2026-12-17, projeto usyxfpqlsspldubptrdl)
--   commissions: 781 'pending', 47 'approved', 116 'paid'.
--   As 781 'pending' têm needs_review = true, todas com o mesmo motivo
--   ("Sem regra de comissão ativa que case com esta venda ... 5%"), e 706 delas
--   não têm pedido nenhum — vieram de vendas fechadas sem formalização.
--   commission_rules: 0 linhas. salespeople: 21 de 23 com commission_rate.
--   orders: 381 'nao_aplicavel' + 7 'aguardando_credito', nenhum 'aprovado'.
-- Ou seja: hoje a comissão nasce 'pending' no fechamento da venda, ninguém a
-- torna firme, ninguém a estorna no cancelamento e o Financeiro só descobre o
-- problema por reclamação do vendedor.
--
-- O QUE MUDA
--   1. `commissions` ganha pedido_id, fica_firme_em, firme_em,
--      confirmada_pelo_sistema e alerta_financeiro_em.
--   2. Gatilho na FORMALIZAÇÃO: pedido confirmado/preparando/enviado/entregue
--      cria a provisão da comissão (idempotente pela unique
--      sale_id+salesperson_id) e carimba pedido_id/fica_firme_em nas provisões
--      que já existiam.
--   3. `private.fn_confirma_comissoes_maduras()` roda todo dia: provisão com
--      15 dias completos e sem trava vira 'approved' com firme_em e
--      confirmada_pelo_sistema = true.
--   4. As três travas em `private.fn_comissao_motivo_de_nao_firmar()`:
--      revisão pendente (regra ausente), e-mail não corporativo, pedido sem
--      aprovação do Financeiro (credit_status) e ausência de compra/NF.
--      Ausência de compra/NF não cancela: gera alerta ao Financeiro no máximo
--      1x por semana e a comissão continua provisória.
--   5. Estorno automático: pedido cancelado ou venda cancelada/perdida estorna
--      'pending' e 'approved' (payment_notes registra a origem). 'paid' nunca é
--      mexida — gera aviso ao Financeiro para estorno manual, porque dinheiro já
--      saiu.
--
-- PARA ONDE VAI A COMPRA E A NF
-- O Champions não é dono de compra nem de nota fiscal. "Houve compra ou NF" é
-- lido do que ele enxerga: pedido saiu de 'confirmed' (preparando, enviado,
-- entregue) ou o `supply_outbox` do pedido entregou payload ao Supply. Não se
-- cria tabela de NF aqui: NF é do Financeiro/Bling.
--
-- NÃO SE CRIA REGRA DE COMISSÃO AQUI. Sem regra cadastrada a provisão nasce
-- sinalizada para revisão (5% de reserva) e nunca vira firme — é o desenho:
-- quem define percentual é o dono.

-- ---------------------------------------------------------------------------
-- 1. Colunas
-- ---------------------------------------------------------------------------
ALTER TABLE public.commissions
  ADD COLUMN IF NOT EXISTS pedido_id uuid,
  ADD COLUMN IF NOT EXISTS fica_firme_em timestamptz,
  ADD COLUMN IF NOT EXISTS firme_em timestamptz,
  ADD COLUMN IF NOT EXISTS confirmada_pelo_sistema boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS alerta_financeiro_em timestamptz;

COMMENT ON COLUMN public.commissions.pedido_id IS
  'Pedido que formalizou a venda desta comissão (provisão nasce na formalização).';
COMMENT ON COLUMN public.commissions.fica_firme_em IS
  'Data em que a provisão completa 15 dias e pode virar firme (data do pedido + 15 dias).';
COMMENT ON COLUMN public.commissions.firme_em IS
  'Quando a comissão deixou de ser provisória. NULL = ainda provisória.';
COMMENT ON COLUMN public.commissions.confirmada_pelo_sistema IS
  'true quando quem tornou a comissão firme foi o processo automático dos 15 dias, não uma pessoa.';
COMMENT ON COLUMN public.commissions.alerta_financeiro_em IS
  'Último aviso ao Financeiro de pedido sem compra nem NF (máximo 1 por semana).';

DO $c$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'commissions_pedido_id_fkey' AND conrelid = 'public.commissions'::regclass
  ) THEN
    ALTER TABLE public.commissions
      ADD CONSTRAINT commissions_pedido_id_fkey
      FOREIGN KEY (pedido_id) REFERENCES public.orders(id) ON DELETE SET NULL;
  END IF;
END $c$;

CREATE INDEX IF NOT EXISTS idx_commissions_provisorias
  ON public.commissions (fica_firme_em)
  WHERE status = 'pending' AND firme_em IS NULL;

CREATE INDEX IF NOT EXISTS idx_commissions_pedido_id
  ON public.commissions (pedido_id) WHERE pedido_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 2. E-mail corporativo (trava 1)
-- ---------------------------------------------------------------------------
-- O Singu é o dono do contato e quem sabe se ele já existia; o Champions olha
-- o que ele tem: o e-mail de cobrança/formulização do orçamento precisa ser de
-- domínio da empresa, não de provedor gratuito.
CREATE OR REPLACE FUNCTION private.fn_email_corporativo(p_email text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $fn$
  SELECT CASE
    WHEN p_email IS NULL OR btrim(p_email) = '' THEN FALSE
    WHEN position('@' IN p_email) <= 1 THEN FALSE
    ELSE lower(split_part(p_email, '@', 2)) NOT IN (
      'gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.com.br', 'outlook.com',
      'live.com', 'msn.com', 'yahoo.com', 'yahoo.com.br', 'ymail.com',
      'bol.com.br', 'uol.com.br', 'terra.com.br', 'ig.com.br', 'globomail.com',
      'globo.com', 'r7.com', 'zipmail.com.br', 'oi.com.br', 'icloud.com', 'me.com',
      'aol.com', 'protonmail.com', 'proton.me', 'gmx.com', 'mail.com'
    )
  END;
$fn$;

COMMENT ON FUNCTION private.fn_email_corporativo(text) IS
  'true quando o e-mail é de domínio da empresa do cliente. Provedor gratuito não conta como formalização corporativa.';

-- ---------------------------------------------------------------------------
-- 3. Provisão na formalização
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.fn_provisiona_comissao_do_pedido(p_pedido_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
    v_pedido        public.orders%ROWTYPE;
    v_venda         public.sales%ROWTYPE;
    v_closer        uuid;
    v_base          numeric;
    v_data          date;
    v_rule_id       uuid;
    v_percentual    numeric;
    v_taxa          numeric;
    v_reserva       boolean := FALSE;
    v_is_activation boolean;
    v_motivo        text;
    v_comissao_id   uuid;
    v_sdr           uuid;
    v_sdr_rule      uuid;
    v_sdr_pct       numeric;
BEGIN
    SELECT * INTO v_pedido FROM public.orders WHERE id = p_pedido_id;
    IF v_pedido.id IS NULL OR v_pedido.quote_id IS NULL THEN
        RETURN NULL;
    END IF;
    IF v_pedido.status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
        RETURN NULL;
    END IF;

    SELECT s.* INTO v_venda
      FROM public.quotes q
      JOIN public.sales s ON s.id = q.sale_id
     WHERE q.id = v_pedido.quote_id;

    IF v_venda.id IS NULL THEN
        RETURN NULL;
    END IF;

    v_closer := COALESCE(v_venda.closer_id, v_venda.salesperson_id);
    IF v_closer IS NULL THEN
        RETURN NULL;
    END IF;

    v_base := COALESCE(v_pedido.total, v_venda.amount);
    v_data := v_pedido.created_at::date;

    IF v_venda.is_first_sale IS NOT NULL THEN
        v_is_activation := v_venda.is_first_sale;
    ELSIF v_venda.client_id IS NOT NULL THEN
        v_is_activation := private.check_is_first_activation(v_venda.client_id, v_venda.id);
    ELSE
        v_is_activation := TRUE;
    END IF;

    SELECT r.rule_id, r.percentage INTO v_rule_id, v_percentual
      FROM private.fn_commission_rule_for(v_closer, v_venda.category, v_base, v_data) AS r;

    IF v_percentual IS NULL THEN
        SELECT s.commission_rate INTO v_taxa
          FROM public.salespeople s
         WHERE s.id = v_closer AND s.commission_rate > 0;
        v_percentual := v_taxa;
    END IF;

    IF v_percentual IS NULL THEN
        v_percentual := 5.0;
        v_reserva := TRUE;
    END IF;

    IF v_reserva THEN
        v_motivo := 'Sem regra de comissao ativa que case com este pedido'
            || COALESCE(' (categoria "' || v_venda.category || '")', ' (venda sem categoria)')
            || ' - aplicado o percentual de reserva de 5%. Cadastre a regra e recalcule.';
    END IF;

    INSERT INTO public.commissions (
        sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount,
        status, is_first_sale, needs_review, review_reason, pedido_id, fica_firme_em
    ) VALUES (
        v_venda.id, v_closer, v_rule_id, v_base, v_percentual,
        round(v_base * v_percentual / 100, 2),
        'pending', v_is_activation, v_reserva, v_motivo,
        v_pedido.id, v_pedido.created_at + interval '15 days'
    )
    ON CONFLICT (sale_id, salesperson_id) DO NOTHING
    RETURNING id INTO v_comissao_id;

    -- Provisão que nasceu no fechamento da venda ganha o pedido e o prazo.
    UPDATE public.commissions
       SET pedido_id = v_pedido.id,
           fica_firme_em = v_pedido.created_at + interval '15 days'
     WHERE sale_id = v_venda.id
       AND status IN ('pending', 'approved')
       AND (pedido_id IS NULL OR fica_firme_em IS NULL);

    -- SDR de ativação recebe a dele, com a regra resolvida para o SDR.
    IF v_is_activation AND v_venda.sdr_id IS NOT NULL AND v_venda.sdr_id <> v_closer THEN
        v_sdr := v_venda.sdr_id;
        SELECT r.rule_id, r.percentage INTO v_sdr_rule, v_sdr_pct
          FROM private.fn_commission_rule_for(v_sdr, v_venda.category, v_base, v_data) AS r;
        IF v_sdr_pct IS NULL THEN
            SELECT s.commission_rate INTO v_taxa
              FROM public.salespeople s
             WHERE s.id = v_sdr AND s.commission_rate > 0;
            v_sdr_pct := v_taxa;
        END IF;
        IF v_sdr_pct IS NULL THEN
            v_sdr_pct := 5.0;
        END IF;

        INSERT INTO public.commissions (
            sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount,
            status, is_first_sale, needs_review, review_reason, pedido_id, fica_firme_em
        ) VALUES (
            v_venda.id, v_sdr, v_sdr_rule, v_base, v_sdr_pct,
            round(v_base * v_sdr_pct / 100, 2),
            'pending', TRUE, v_sdr_pct IS NULL, NULL,
            v_pedido.id, v_pedido.created_at + interval '15 days'
        )
        ON CONFLICT (sale_id, salesperson_id) DO NOTHING;
    END IF;

    RETURN COALESCE(v_comissao_id, v_pedido.id);
END;
$fn$;

COMMENT ON FUNCTION private.fn_provisiona_comissao_do_pedido(uuid) IS
  'Cria (ou carimba) a provisão de comissão no momento da formalização do pedido. Idempotente.';

CREATE OR REPLACE FUNCTION public.tg_provisao_comissao_na_formalizacao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
BEGIN
    IF NEW.status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
        RETURN NEW;
    END IF;
    IF TG_OP = 'UPDATE' AND OLD.status IS NOT DISTINCT FROM NEW.status THEN
        RETURN NEW;
    END IF;
    PERFORM private.fn_provisiona_comissao_do_pedido(NEW.id);
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    -- Comissão não vale derrubar o pedido; o motivo fica no log.
    RAISE WARNING 'provisao de comissao falhou para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_provisao_comissao_na_formalizacao ON public.orders;
CREATE TRIGGER trg_provisao_comissao_na_formalizacao
  AFTER INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.tg_provisao_comissao_na_formalizacao();

-- ---------------------------------------------------------------------------
-- 4. As travas
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.fn_comissao_motivo_de_nao_firmar(p_comissao_id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
    v_c       public.commissions%ROWTYPE;
    v_venda   public.sales%ROWTYPE;
    v_pedido  public.orders%ROWTYPE;
    v_quote   public.quotes%ROWTYPE;
    v_email   text;
    v_tem_compra boolean;
BEGIN
    SELECT * INTO v_c FROM public.commissions WHERE id = p_comissao_id;
    IF v_c.id IS NULL THEN RETURN 'comissao_ausente'; END IF;
    IF v_c.firme_em IS NOT NULL THEN RETURN 'ja_firme'; END IF;

    -- Trava de dado: sem pedido não houve formalização, logo não há provisão.
    IF v_c.pedido_id IS NULL THEN RETURN 'sem_pedido'; END IF;

    SELECT * INTO v_pedido FROM public.orders WHERE id = v_c.pedido_id;
    IF v_pedido.id IS NULL THEN RETURN 'sem_pedido'; END IF;
    IF v_pedido.status = 'cancelled' THEN RETURN 'pedido_cancelado'; END IF;
    IF v_pedido.status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
        RETURN 'pedido_nao_formalizado';
    END IF;

    SELECT * INTO v_venda FROM public.sales WHERE id = v_c.sale_id;
    IF v_venda.id IS NULL THEN RETURN 'venda_ausente'; END IF;
    IF v_venda.status IN ('cancelled', 'lost') OR v_venda.deal_status::text IN ('lost', 'cancelled') THEN
        RETURN 'venda_cancelada';
    END IF;

    -- Trava 1: percentual definido. Provisão de reserva (5%) nunca vira firme.
    IF COALESCE(v_c.needs_review, false) THEN RETURN 'revisao_pendente'; END IF;

    SELECT * INTO v_quote FROM public.quotes WHERE id = v_pedido.quote_id;

    -- Trava 2: formalização por e-mail corporativo de contato que já existia.
    v_email := COALESCE(v_quote.client_email, (SELECT c.email FROM public.clients c WHERE c.id = v_pedido.client_id));
    IF NOT private.fn_email_corporativo(v_email) THEN RETURN 'sem_email_corporativo'; END IF;
    IF v_pedido.client_id IS NULL THEN RETURN 'cliente_nao_identificado'; END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.clients c
         WHERE c.id = v_pedido.client_id AND c.created_at < v_pedido.created_at
    ) THEN
        RETURN 'cliente_novo_na_formalizacao';
    END IF;

    -- Trava 3: pedido aprovado pelo Financeiro (crédito decidido ou não aplicável).
    IF COALESCE(v_pedido.credit_status, 'nao_aplicavel') NOT IN ('aprovado', 'nao_aplicavel') THEN
        RETURN 'aguardando_financeiro';
    END IF;

    -- Trava 4: compra ou NF até o 15º dia. Sem nenhuma das duas, alerta em vez de firmar.
    v_tem_compra := v_pedido.status IN ('preparing', 'shipped', 'delivered')
        OR EXISTS (
            SELECT 1 FROM public.supply_outbox so
             WHERE so.order_id = v_pedido.id AND so.delivered_at IS NOT NULL
        );
    IF NOT v_tem_compra THEN RETURN 'sem_compra_ou_nf'; END IF;

    RETURN NULL;
END;
$fn$;

COMMENT ON FUNCTION private.fn_comissao_motivo_de_nao_firmar(uuid) IS
  'NULL quando a provisão pode virar firme; senão o motivo que a segura. Mesma ordem em que as travas são explicadas na tela.';

-- ---------------------------------------------------------------------------
-- 5. Aviso ao Financeiro
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.fn_notifica_admins(
    p_tipo text, p_titulo text, p_mensagem text, p_url text, p_metadata jsonb
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
    v_n integer := 0;
BEGIN
    INSERT INTO public.notifications (
        user_id, type, category, priority, title, message, icon, action_url, action_label, metadata
    )
    SELECT ur.user_id, p_tipo, 'financeiro', 'high', p_titulo, p_mensagem,
           'AlertTriangle', p_url, 'Ver comissões', COALESCE(p_metadata, '{}'::jsonb)
      FROM public.user_roles ur
     WHERE ur.role = 'admin';
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RETURN v_n;
END;
$fn$;

CREATE OR REPLACE FUNCTION private.fn_alerta_comissao_sem_compra(p_comissao_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
    v_c      public.commissions%ROWTYPE;
    v_pedido public.orders%ROWTYPE;
BEGIN
    SELECT * INTO v_c FROM public.commissions WHERE id = p_comissao_id;
    IF v_c.id IS NULL THEN RETURN FALSE; END IF;
    IF v_c.alerta_financeiro_em IS NOT NULL AND v_c.alerta_financeiro_em > now() - interval '7 days' THEN
        RETURN FALSE;
    END IF;

    SELECT * INTO v_pedido FROM public.orders WHERE id = v_c.pedido_id;

    PERFORM private.fn_notifica_admins(
        'comissao_sem_compra_ou_nf',
        'Comissão parada: pedido sem compra nem NF',
        'A comissão de R$ ' || to_char(v_c.commission_amount, 'FM999G999G990D00')
            || ' (pedido ' || COALESCE(v_pedido.order_number, v_c.pedido_id::text) || ')'
            || ' completou 15 dias sem compra nem nota fiscal. Ela continua PROVISÓRIA'
            || ' até o Financeiro liberar ou cancelar o pedido.',
        '/admin/comissoes',
        jsonb_build_object('comissao_id', v_c.id, 'pedido_id', v_c.pedido_id, 'sale_id', v_c.sale_id)
    );

    UPDATE public.commissions SET alerta_financeiro_em = now() WHERE id = v_c.id;
    RETURN TRUE;
END;
$fn$;

CREATE OR REPLACE FUNCTION private.fn_confirma_comissoes_maduras(
    p_dias integer DEFAULT 15, p_agora timestamptz DEFAULT now()
)
RETURNS TABLE (firmadas integer, alertadas integer, travadas integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
    v_c        record;
    v_motivo   text;
    v_firmadas integer := 0;
    v_alertadas integer := 0;
    v_travadas integer := 0;
BEGIN
    FOR v_c IN
        SELECT c.id
          FROM public.commissions c
         WHERE c.status = 'pending'
           AND c.firme_em IS NULL
           AND c.pedido_id IS NOT NULL
           AND c.fica_firme_em IS NOT NULL
           AND c.fica_firme_em <= p_agora
         ORDER BY c.fica_firme_em
    LOOP
        v_motivo := private.fn_comissao_motivo_de_nao_firmar(v_c.id);

        IF v_motivo IS NULL THEN
            UPDATE public.commissions
               SET status = 'approved',
                   approved_at = COALESCE(approved_at, p_agora),
                   firme_em = p_agora,
                   confirmada_pelo_sistema = TRUE
             WHERE id = v_c.id AND status = 'pending' AND firme_em IS NULL;
            IF FOUND THEN
                v_firmadas := v_firmadas + 1;
            END IF;
        ELSIF v_motivo = 'sem_compra_ou_nf' THEN
            IF private.fn_alerta_comissao_sem_compra(v_c.id) THEN
                v_alertadas := v_alertadas + 1;
            ELSE
                v_travadas := v_travadas + 1;
            END IF;
        ELSE
            v_travadas := v_travadas + 1;
        END IF;
    END LOOP;

    RETURN QUERY SELECT v_firmadas, v_alertadas, v_travadas;
END;
$fn$;

COMMENT ON FUNCTION private.fn_confirma_comissoes_maduras(integer, timestamptz) IS
  'Torna firme a comissão provisória que completou 15 dias e passou nas travas; alerta o Financeiro quando falta compra/NF. Roda 1x por dia.';

-- ---------------------------------------------------------------------------
-- 6. Estorno só por cancelamento
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.tg_estorno_comissao_no_cancelamento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
    v_c     public.commissions%ROWTYPE;
    v_total integer := 0;
BEGIN
    IF TG_TABLE_NAME = 'orders' THEN
        IF NEW.status <> 'cancelled' OR OLD.status = 'cancelled' THEN
            RETURN NEW;
        END IF;
    ELSE
        IF NOT (
            (NEW.status IN ('cancelled', 'lost') OR NEW.deal_status::text IN ('lost', 'cancelled'))
            AND NOT (OLD.status IN ('cancelled', 'lost') OR OLD.deal_status::text IN ('lost', 'cancelled'))
        ) THEN
            RETURN NEW;
        END IF;
    END IF;

    FOR v_c IN
        SELECT * FROM public.commissions
         WHERE (TG_TABLE_NAME = 'orders' AND pedido_id = NEW.id)
            OR (TG_TABLE_NAME = 'sales' AND sale_id = NEW.id)
    LOOP
        IF v_c.status IN ('pending', 'approved') THEN
            UPDATE public.commissions
               SET status = 'cancelled',
                   payment_notes = COALESCE(payment_notes || ' | ', '')
                       || 'Estorno automatico: '
                       || CASE WHEN TG_TABLE_NAME = 'orders' THEN 'pedido cancelado' ELSE 'venda cancelada' END
                       || ' em ' || to_char(now(), 'DD/MM/YYYY HH24:MI')
             WHERE id = v_c.id;
            v_total := v_total + 1;
        ELSIF v_c.status = 'paid' THEN
            -- Dinheiro já saiu: não se mexe sozinho.
            PERFORM private.fn_notifica_admins(
                'comissao_paga_com_pedido_cancelado',
                'Comissão já paga com pedido cancelado',
                'A comissão de R$ ' || to_char(v_c.commission_amount, 'FM999G999G990D00')
                    || ' já foi paga e o '
                    || CASE WHEN TG_TABLE_NAME = 'orders' THEN 'pedido' ELSE 'negócio' END
                    || ' foi cancelado. Avalie o estorno manual.',
                '/admin/comissoes',
                jsonb_build_object('comissao_id', v_c.id, 'sale_id', v_c.sale_id, 'pedido_id', v_c.pedido_id)
            );
        END IF;
    END LOOP;

    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'estorno de comissao falhou: % (%)', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_estorno_comissao_no_cancelamento ON public.orders;
CREATE TRIGGER trg_estorno_comissao_no_cancelamento
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.tg_estorno_comissao_no_cancelamento();

DROP TRIGGER IF EXISTS trg_estorno_comissao_no_cancelamento ON public.sales;
CREATE TRIGGER trg_estorno_comissao_no_cancelamento
  AFTER UPDATE OF status, deal_status ON public.sales
  FOR EACH ROW EXECUTE FUNCTION public.tg_estorno_comissao_no_cancelamento();

-- ---------------------------------------------------------------------------
-- 7. Preencher o que já existe (só o vínculo, sem mudar status nem valor)
-- ---------------------------------------------------------------------------
UPDATE public.commissions c
   SET pedido_id = o.id,
       fica_firme_em = o.created_at + interval '15 days'
  FROM public.quotes q
  JOIN public.orders o ON o.quote_id = q.id
 WHERE c.sale_id = q.sale_id
   AND c.pedido_id IS NULL
   AND c.status IN ('pending', 'approved');

-- ---------------------------------------------------------------------------
-- 8. Todo dia, 08:10 UTC (05:10 de Brasília)
-- ---------------------------------------------------------------------------
DO $cron$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'comissao_provisoria_vira_firme') THEN
      PERFORM cron.unschedule('comissao_provisoria_vira_firme');
    END IF;
    PERFORM cron.schedule(
      'comissao_provisoria_vira_firme',
      '10 8 * * *',
      'SELECT private.fn_confirma_comissoes_maduras();'
    );
  END IF;
END $cron$;

-- ---------------------------------------------------------------------------
-- 9. Segurança
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION private.fn_email_corporativo(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.fn_provisiona_comissao_do_pedido(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_provisao_comissao_na_formalizacao() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.fn_comissao_motivo_de_nao_firmar(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.fn_notifica_admins(text, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.fn_alerta_comissao_sem_compra(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.fn_confirma_comissoes_maduras(integer, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_estorno_comissao_no_cancelamento() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION private.fn_provisiona_comissao_do_pedido(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION private.fn_comissao_motivo_de_nao_firmar(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION private.fn_confirma_comissoes_maduras(integer, timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION private.fn_alerta_comissao_sem_compra(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION private.fn_notifica_admins(text, text, text, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION private.fn_email_corporativo(text) TO service_role;

-- ---------------------------------------------------------------------------
-- 10. Prova
-- ---------------------------------------------------------------------------
DO $prova$
DECLARE
    v_faltando text := '';
BEGIN
    IF (SELECT count(*) FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'commissions'
           AND column_name IN ('pedido_id','fica_firme_em','firme_em','confirmada_pelo_sistema','alerta_financeiro_em')) <> 5 THEN
        v_faltando := v_faltando || ' colunas';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_provisao_comissao_na_formalizacao' AND NOT tgisinternal) THEN
        v_faltando := v_faltando || ' gatilho_provisao';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_estorno_comissao_no_cancelamento' AND tgrelid = 'public.orders'::regclass AND NOT tgisinternal) THEN
        v_faltando := v_faltando || ' gatilho_estorno_pedido';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_estorno_comissao_no_cancelamento' AND tgrelid = 'public.sales'::regclass AND NOT tgisinternal) THEN
        v_faltando := v_faltando || ' gatilho_estorno_venda';
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
         WHERE n.nspname IN ('public','private')
           AND p.proname IN ('fn_provisiona_comissao_do_pedido',
                             'fn_comissao_motivo_de_nao_firmar','fn_notifica_admins',
                             'fn_alerta_comissao_sem_compra','fn_confirma_comissoes_maduras',
                             'tg_provisao_comissao_na_formalizacao','tg_estorno_comissao_no_cancelamento')
           AND (p.prosecdef IS FALSE OR p.proconfig IS NULL)
    ) THEN
        v_faltando := v_faltando || ' funcao_sem_security_definer_ou_search_path';
    END IF;

    IF (SELECT proconfig FROM pg_proc WHERE proname = 'fn_email_corporativo') IS NULL THEN
        v_faltando := v_faltando || ' email_corporativo_sem_search_path';
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
         WHERE n.nspname IN ('public','private')
           AND p.proname IN ('fn_email_corporativo','fn_provisiona_comissao_do_pedido',
                             'fn_comissao_motivo_de_nao_firmar','fn_notifica_admins',
                             'fn_alerta_comissao_sem_compra','fn_confirma_comissoes_maduras')
           AND (has_function_privilege('anon', p.oid, 'EXECUTE')
                OR has_function_privilege('authenticated', p.oid, 'EXECUTE'))
    ) THEN
        v_faltando := v_faltando || ' funcao_aberta_para_anon';
    END IF;

    IF v_faltando <> '' THEN
        RAISE EXCEPTION 'prova da comissao provisoria falhou:%', v_faltando;
    END IF;
    RAISE NOTICE 'prova da comissao provisoria: OK';
END $prova$;
