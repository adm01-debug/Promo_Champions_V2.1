-- types-drift: pre-migration
-- O administrador corrige a marca de teste de um cliente, com motivo e registro.
--
-- Causa: a marca eh_teste vem do cadastro do cliente e nenhuma tela a tirava. Um cliente de verdade
-- marcado por engano ficava invisivel, com a comissao bloqueada e sem ninguem que pudesse corrigir.
--
-- 1. public.admin_marca_de_teste_clientes(): os clientes marcados e o que muda se a marca sair.
-- 2. public.admin_marca_de_teste_definir(cliente, de_teste, motivo): tira a marca do cliente, dos
--    orcamentos, dos pedidos e das vendas dele. As comissoes pendentes dessas vendas voltam para a fila
--    normal de aprovacao, com o valor que tinham; venda ganha que estava sem comissao passa a ter, pela
--    regra de sempre. Nada e aprovado nem pago aqui.
-- 3. O que e de conta de teste, ou sem vendedor e com o prefixo dos testes, continua de teste.
-- 4. A mesma funcao desfaz a correcao: so para cliente que teve a marca tirada por ela, e so enquanto
--    nenhuma comissao dele foi aprovada ou paga e nenhum pedido dele foi enviado ou avisado a outro
--    sistema desde entao.
-- 5. public.admin_marca_de_teste_historico(): quem mudou, quando, por que e o efeito.
--
-- Nao refaz premio, ponto nem aviso do passado, e nao envia pedido a outro setor: o resultado diz
-- quantos pedidos ficaram sem envio. Excecao: aposta em andamento conta as vendas na hora, e desfazer nao
-- tira os pontos dela. Nada muda no que ja existe ate o administrador usar.
--
-- Rollback: DROP das tres funcoes public.admin_marca_de_teste_*; recriar as funcoes
-- tg_quotes_herda_marca_de_teste, tg_orders_herda_marca_de_teste (20270346000000) e
-- private.tg_sales_herda_marca_de_teste e private.handle_sale_commissions (20270347000000); DROP de private.marca_de_teste_em_correcao().
-- As duas tabelas podem ficar.

BEGIN;
SET LOCAL lock_timeout = '10s';

-- ------------------------------------------------------------------ 1. registro e permissao
CREATE TABLE IF NOT EXISTS private.marca_de_teste_historico (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL,
  de_teste  boolean NOT NULL,
  motivo    text NOT NULL CHECK (length(motivo) BETWEEN 10 AND 500),
  feito_por uuid NOT NULL,
  feito_em  timestamptz NOT NULL DEFAULT now(),
  efeito    jsonb NOT NULL DEFAULT '{}'::jsonb
);
COMMENT ON TABLE private.marca_de_teste_historico IS
  'Cada mudanca da marca de teste de um cliente feita pelo administrador: motivo, autor e efeito. Nao se apaga nem se altera.';
COMMENT ON COLUMN private.marca_de_teste_historico.de_teste IS 'Como o cliente ficou: falso = a marca foi tirada.';
CREATE INDEX IF NOT EXISTS idx_marca_de_teste_historico_cliente ON private.marca_de_teste_historico (client_id, feito_em DESC);
ALTER TABLE private.marca_de_teste_historico ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.marca_de_teste_historico FROM PUBLIC, anon, authenticated;

-- Quem esta logado nao escolhe a marca. A excecao e esta: a transacao em que o administrador corrige.
CREATE TABLE IF NOT EXISTS private.marca_de_teste_correcao (
  transacao xid8 PRIMARY KEY DEFAULT pg_current_xact_id()
);
COMMENT ON TABLE private.marca_de_teste_correcao IS
  'Correcao em andamento. public.admin_marca_de_teste_definir grava ao comecar e tira ao terminar: fora dela, sempre vazia.';
ALTER TABLE private.marca_de_teste_correcao ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.marca_de_teste_correcao FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.marca_de_teste_em_correcao()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM private.marca_de_teste_correcao c WHERE c.transacao = pg_current_xact_id_if_assigned())
$$;

-- ------------------------------------------------------------------ 2. os gatilhos da marca
-- Iguais aos de 20270346000000 e 20270347000000; so a primeira condicao ganha a excecao acima.
CREATE OR REPLACE FUNCTION public.tg_quotes_herda_marca_de_teste()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT private.marca_de_teste_em_correcao() THEN
    NEW.eh_teste := CASE WHEN TG_OP = 'UPDATE' THEN OLD.eh_teste ELSE false END;
  END IF;
  -- Marca que veio da regra acompanha o cadastro: passou para vendedor e cliente de verdade, sai.
  -- Marca posta de outro jeito fica.
  IF TG_OP = 'UPDATE' AND OLD.eh_teste
     AND private.orcamento_e_de_teste(OLD.client_id, OLD.created_by, OLD.client_name) THEN
    NEW.eh_teste := false;
  END IF;
  NEW.eh_teste := NEW.eh_teste OR private.orcamento_e_de_teste(NEW.client_id, NEW.created_by, NEW.client_name);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.tg_orders_herda_marca_de_teste()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  q public.quotes%ROWTYPE;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT private.marca_de_teste_em_correcao() THEN
    NEW.eh_teste := CASE WHEN TG_OP = 'UPDATE' THEN OLD.eh_teste ELSE false END;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.eh_teste THEN
    SELECT * INTO q FROM public.quotes WHERE id = OLD.quote_id;
    IF COALESCE(q.eh_teste, false)
       OR private.orcamento_e_de_teste(OLD.client_id, OLD.salesperson_id, COALESCE(q.client_name, OLD.metadata->>'client_name')) THEN
      NEW.eh_teste := false;
    END IF;
  END IF;
  SELECT * INTO q FROM public.quotes WHERE id = NEW.quote_id;
  NEW.eh_teste := NEW.eh_teste OR COALESCE(q.eh_teste, false)
    OR private.orcamento_e_de_teste(NEW.client_id, NEW.salesperson_id, COALESCE(q.client_name, NEW.metadata->>'client_name'));
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.tg_sales_herda_marca_de_teste()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT private.marca_de_teste_em_correcao() THEN
    NEW.eh_teste := CASE WHEN TG_OP = 'UPDATE' THEN OLD.eh_teste ELSE false END;
  END IF;
  -- Marca que veio da regra acompanha o cadastro; a posta de outro jeito fica.
  IF TG_OP = 'UPDATE' AND OLD.eh_teste
     AND private.orcamento_e_de_teste(OLD.client_id, COALESCE(OLD.closer_id, OLD.salesperson_id), OLD.client_name) THEN
    NEW.eh_teste := false;
  END IF;
  NEW.eh_teste := NEW.eh_teste
    OR private.orcamento_e_de_teste(NEW.client_id, COALESCE(NEW.closer_id, NEW.salesperson_id), NEW.client_name);
  RETURN NEW;
END;
$$;

-- Igual a de 20270347000000; na correcao, a comissao que ja existe nao e recalculada pela regra de hoje.
CREATE OR REPLACE FUNCTION private.handle_sale_commissions()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_is_activation BOOLEAN;
    v_sdr_commission NUMERIC := 0;
    v_closer_commission NUMERIC := 0;
    v_rule_percentage NUMERIC;
    v_rule_id UUID;
    v_taxa_do_vendedor NUMERIC;
    v_taxa_de_reserva BOOLEAN := FALSE;
    v_sdr_rule_percentage NUMERIC;
    v_sdr_rule_id UUID;
    v_target_closer_id UUID;
    v_review_reason TEXT;
    v_sdr_review_reason TEXT;
    v_reason_prefix TEXT := 'Sem regra de comissao ativa que case com esta venda';
    -- O administrador so tira a marca: a comissao que ja existe fica com o valor que tinha.
    v_em_correcao BOOLEAN := private.marca_de_teste_em_correcao();
BEGIN
    IF (
        (TG_OP = 'UPDATE' AND (NEW.status IN ('completed', 'won') OR NEW.deal_status = 'completed') AND (OLD.status NOT IN ('completed', 'won') AND OLD.deal_status != 'completed'))
        OR
        (TG_OP = 'INSERT' AND (NEW.status IN ('completed', 'won') OR NEW.deal_status = 'completed'))
        OR
        -- Venda ja ganha que deixa de ser teste: a comissao nasce agora.
        (TG_OP = 'UPDATE' AND OLD.eh_teste AND NOT NEW.eh_teste AND (NEW.status IN ('completed', 'won') OR NEW.deal_status = 'completed'))
    ) THEN
        v_target_closer_id := COALESCE(NEW.closer_id, NEW.salesperson_id);

        IF v_target_closer_id IS NULL THEN
            RETURN NEW;
        END IF;

        IF NEW.is_first_sale IS NOT NULL THEN
            v_is_activation := NEW.is_first_sale;
        ELSE
            IF NEW.client_id IS NOT NULL THEN
                v_is_activation := private.check_is_first_activation(NEW.client_id, NEW.id);
            ELSE
                v_is_activation := TRUE;
            END IF;
        END IF;

        -- Regra do closer: especifica do vendedor > categoria > faixa > global.
        -- Faixa: amount dentro de [min_amount, max_amount] quando definidos.
        -- Etapa 042: a resolucao de regra fica numa funcao so (ordem do vendedor >
        -- categoria > faixa > prioridade > global, com NULLS LAST). A etapa 100
        -- manteve a sinalizacao abaixo; esta migration reconcilia as duas.
        -- Etapa 120: a taxa mensal por vendedor (salesperson_commission_configs)
        -- entra como override dentro da funcao, vencendo as regras genericas.
        SELECT r.rule_id, r.percentage INTO v_rule_id, v_rule_percentage
        FROM private.fn_commission_rule_for(
          v_target_closer_id, NEW.category, NEW.amount,
          COALESCE(NEW.closed_at, NEW.created_at)::date
        ) AS r;

        -- R001: sem regra configurada, vale a taxa cadastrada no vendedor.
        IF v_rule_percentage IS NULL THEN
            SELECT s.commission_rate INTO v_taxa_do_vendedor
              FROM public.salespeople s
             WHERE s.id = v_target_closer_id
               AND s.commission_rate IS NOT NULL
               AND s.commission_rate > 0;
            v_rule_percentage := v_taxa_do_vendedor;
        END IF;

        IF v_rule_percentage IS NULL THEN
            v_rule_percentage := 5.0;
            v_taxa_de_reserva := TRUE;
        END IF;

        -- Etapa 100: so o percentual de reserva de 5% vai sinalizado para o
        -- gestor. R001: regra cadastrada ou taxa do vendedor nao pede revisao.
        IF v_taxa_de_reserva THEN
            v_review_reason := v_reason_prefix
                || COALESCE(' (categoria "' || NEW.category || '")', ' (venda sem categoria)')
                || ' - aplicado o percentual de reserva de 5%. Cadastre a regra e recalcule.';
        END IF;

        v_closer_commission := (NEW.amount * v_rule_percentage / 100);

        INSERT INTO public.commissions (
            sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount, status, is_first_sale,
            needs_review, review_reason
        ) VALUES (
            NEW.id, v_target_closer_id, v_rule_id, NEW.amount, v_rule_percentage, v_closer_commission, 'pending', v_is_activation,
            v_review_reason IS NOT NULL, v_review_reason
        )
        ON CONFLICT (sale_id, salesperson_id) DO NOTHING;

        -- Reabertura + refechamento: recalcula o que ainda nao foi pago nem cancelado.
        -- `needs_review` so sobe (nunca e limpo por aqui): o flag da etapa 068
        -- pode ter sido posto por outro motivo e nao cabe a este trigger apaga-lo.
        UPDATE public.commissions
           SET rule_id = v_rule_id,
               base_amount = NEW.amount,
               percentage = v_rule_percentage,
               commission_amount = v_closer_commission,
               is_first_sale = v_is_activation,
               needs_review = (needs_review OR v_review_reason IS NOT NULL),
               review_reason = COALESCE(v_review_reason, review_reason)
         WHERE sale_id = NEW.id
           AND salesperson_id = v_target_closer_id
           AND status IN ('pending', 'approved')
           AND NOT v_em_correcao
           AND (base_amount IS DISTINCT FROM NEW.amount
                OR percentage IS DISTINCT FROM v_rule_percentage
                OR rule_id IS DISTINCT FROM v_rule_id
                OR is_first_sale IS DISTINCT FROM v_is_activation
                OR (v_review_reason IS NOT NULL AND needs_review = false));

        -- Comissao do SDR na ativacao: regra resolvida para o SDR, nao a do closer.
        IF v_is_activation AND NEW.sdr_id IS NOT NULL AND NEW.sdr_id != v_target_closer_id THEN
            v_taxa_do_vendedor := NULL;
            v_taxa_de_reserva := FALSE;

            SELECT r.rule_id, r.percentage INTO v_sdr_rule_id, v_sdr_rule_percentage
            FROM private.fn_commission_rule_for(
              NEW.sdr_id, NEW.category, NEW.amount,
              COALESCE(NEW.closed_at, NEW.created_at)::date
            ) AS r;

            -- R001: mesma ordem para o SDR.
            IF v_sdr_rule_percentage IS NULL THEN
                SELECT s.commission_rate INTO v_taxa_do_vendedor
                  FROM public.salespeople s
                 WHERE s.id = NEW.sdr_id
                   AND s.commission_rate IS NOT NULL
                   AND s.commission_rate > 0;
                v_sdr_rule_percentage := v_taxa_do_vendedor;
            END IF;

            IF v_sdr_rule_percentage IS NULL THEN
                v_sdr_rule_percentage := 5.0;
                v_taxa_de_reserva := TRUE;
            END IF;

            IF v_taxa_de_reserva THEN
                v_sdr_review_reason := v_reason_prefix
                    || ' para o SDR'
                    || COALESCE(' (categoria "' || NEW.category || '")', ' (venda sem categoria)')
                    || ' - aplicado o percentual de reserva de 5%. Cadastre a regra e recalcule.';
            END IF;

            v_sdr_commission := (NEW.amount * v_sdr_rule_percentage / 100);

            INSERT INTO public.commissions (
                sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount, status, is_first_sale,
                needs_review, review_reason
            ) VALUES (
                NEW.id, NEW.sdr_id, v_sdr_rule_id, NEW.amount, v_sdr_rule_percentage, v_sdr_commission, 'pending', TRUE,
                v_sdr_review_reason IS NOT NULL, v_sdr_review_reason
            )
            ON CONFLICT (sale_id, salesperson_id) DO NOTHING;

            UPDATE public.commissions
               SET rule_id = v_sdr_rule_id,
                   base_amount = NEW.amount,
                   percentage = v_sdr_rule_percentage,
                   commission_amount = v_sdr_commission,
                   needs_review = (needs_review OR v_sdr_review_reason IS NOT NULL),
                   review_reason = COALESCE(v_sdr_review_reason, review_reason)
             WHERE sale_id = NEW.id
               AND salesperson_id = NEW.sdr_id
               AND status IN ('pending', 'approved')
               AND NOT v_em_correcao
               AND (base_amount IS DISTINCT FROM NEW.amount
                    OR percentage IS DISTINCT FROM v_sdr_rule_percentage
                    OR rule_id IS DISTINCT FROM v_sdr_rule_id
                    OR (v_sdr_review_reason IS NOT NULL AND needs_review = false));
        END IF;
    END IF;
    RETURN NEW;
END;
$function$;

-- ------------------------------------------------------------------ 3. a correcao
CREATE OR REPLACE FUNCTION public.admin_marca_de_teste_definir(p_client_id uuid, p_de_teste boolean, p_motivo text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid      uuid := auth.uid();
  v_motivo   text := regexp_replace(COALESCE(p_motivo, ''), '^[\s\u00a0\u200b\ufeff]+|[\s\u00a0\u200b\ufeff]+$', '', 'g');
  v_atual    boolean;
  v_tirada   timestamptz;
  v_quotes   uuid[];
  v_orders   uuid[];
  v_sales    uuid[];
  v_antes    uuid[];
  v_prontas  uuid[];
  v_efeito   jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;
  IF NOT public.has_role(v_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] Só o administrador muda a marca de teste.' USING ERRCODE = '42501';
  END IF;
  IF p_de_teste IS NULL THEN
    RAISE EXCEPTION '[MARCA_INVALIDA] Diga se o cliente é de teste ou de verdade.' USING ERRCODE = '22023';
  END IF;
  IF length(v_motivo) NOT BETWEEN 10 AND 500 THEN
    RAISE EXCEPTION '[MOTIVO_INVALIDO] Escreva o motivo, de 10 a 500 letras.' USING ERRCODE = '22023';
  END IF;

  -- Trava o cliente: dois cliques seguidos viram uma mudanca so.
  SELECT c.eh_teste INTO v_atual FROM public.clients c WHERE c.id = p_client_id AND c.deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[CLIENTE_NAO_ENCONTRADO] Cliente não encontrado.' USING ERRCODE = 'PT404';
  END IF;
  IF v_atual = p_de_teste THEN
    RAISE EXCEPTION '%', CASE WHEN p_de_teste THEN '[SEM_MUDANCA] Este cliente já está marcado como teste.'
                              ELSE '[SEM_MUDANCA] Este cliente já está sem a marca de teste.' END USING ERRCODE = '22023';
  END IF;

  -- O que e dele: pelo cadastro ou, sem cliente no registro, pelo orcamento.
  SELECT COALESCE(array_agg(q.id), '{}') INTO v_quotes
    FROM public.quotes q WHERE q.client_id = p_client_id AND q.eh_teste <> p_de_teste;
  SELECT COALESCE(array_agg(o.id), '{}') INTO v_orders
    FROM public.orders o
   WHERE o.eh_teste <> p_de_teste
     AND (o.client_id = p_client_id
          OR (o.client_id IS NULL AND EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = o.quote_id AND q.client_id = p_client_id)));
  SELECT COALESCE(array_agg(s.id), '{}') INTO v_sales
    FROM public.sales s
   WHERE s.eh_teste <> p_de_teste
     AND (s.client_id = p_client_id
          OR (s.client_id IS NULL AND EXISTS (SELECT 1 FROM public.quotes q WHERE q.sale_id = s.id AND q.client_id = p_client_id)));

  IF p_de_teste THEN
    SELECT max(h.feito_em) INTO v_tirada
      FROM private.marca_de_teste_historico h WHERE h.client_id = p_client_id AND NOT h.de_teste;
    IF v_tirada IS NULL THEN
      RAISE EXCEPTION '[NAO_FOI_TIRADA] Só volta a ser de teste o cliente que teve a marca tirada aqui.' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (SELECT 1 FROM public.commissions c
                WHERE c.sale_id = ANY (v_sales) AND NOT c.eh_teste
                  AND (c.approved_at > v_tirada OR c.paid_at > v_tirada OR c.firme_em > v_tirada
                       OR (c.status IN ('approved', 'paid') AND c.updated_at > v_tirada))) THEN
      RAISE EXCEPTION '[COMISSAO_FECHADA] Já há comissão deste cliente aprovada ou paga. Resolva a comissão antes de devolver a marca.' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (SELECT 1 FROM public.credit_outbox x WHERE x.order_id = ANY (v_orders) AND x.created_at > v_tirada)
       OR EXISTS (SELECT 1 FROM public.sales_outbox x WHERE x.order_id = ANY (v_orders) AND x.created_at > v_tirada)
       OR EXISTS (SELECT 1 FROM public.supply_outbox x WHERE x.order_id = ANY (v_orders) AND x.created_at > v_tirada)
       OR EXISTS (SELECT 1 FROM public.outbox x WHERE x.ids->>'champions_pedido_id' = ANY (v_orders::text[]) AND x.ocorrido_em > v_tirada) THEN
      RAISE EXCEPTION '[PEDIDO_ENVIADO] Outro setor já foi avisado de um pedido deste cliente. A marca não pode mais voltar.' USING ERRCODE = '22023';
    END IF;
  END IF;

  SELECT COALESCE(array_agg(c.id), '{}'), COALESCE(array_agg(c.id) FILTER (WHERE c.eh_teste = p_de_teste), '{}')
    INTO v_antes, v_prontas
    FROM public.commissions c WHERE c.sale_id = ANY (v_sales);

  -- A ordem importa: o pedido olha o orcamento, e a comissao acompanha a venda.
  INSERT INTO private.marca_de_teste_correcao DEFAULT VALUES;
  UPDATE public.clients SET eh_teste = p_de_teste WHERE id = p_client_id;
  UPDATE public.quotes SET eh_teste = p_de_teste WHERE id = ANY (v_quotes);
  UPDATE public.orders SET eh_teste = p_de_teste WHERE id = ANY (v_orders);
  UPDATE public.sales  SET eh_teste = p_de_teste WHERE id = ANY (v_sales);
  DELETE FROM private.marca_de_teste_correcao WHERE transacao = pg_current_xact_id();

  SELECT jsonb_build_object(
    'orcamentos', (SELECT count(*) FROM public.quotes q WHERE q.id = ANY (v_quotes) AND q.eh_teste = p_de_teste),
    'pedidos', (SELECT count(*) FROM public.orders o WHERE o.id = ANY (v_orders) AND o.eh_teste = p_de_teste),
    'vendas', (SELECT count(*) FROM public.sales s WHERE s.id = ANY (v_sales) AND s.eh_teste = p_de_teste),
    'comissoes', count(*) FILTER (WHERE c.id = ANY (v_antes)),
    'comissoes_novas', count(*) FILTER (WHERE c.id <> ALL (v_antes)),
    'valor_comissoes', COALESCE(sum(c.commission_amount), 0),  -- so as pendentes: sao as que mudam de fila
    'continuam_de_teste', CASE WHEN p_de_teste THEN 0 ELSE
        (SELECT count(*) FROM public.quotes q WHERE q.id = ANY (v_quotes) AND q.eh_teste)
      + (SELECT count(*) FROM public.orders o WHERE o.id = ANY (v_orders) AND o.eh_teste)
      + (SELECT count(*) FROM public.sales s WHERE s.id = ANY (v_sales) AND s.eh_teste) END,
    'pedidos_sem_envio', CASE WHEN p_de_teste THEN 0 ELSE private.pedidos_sem_envio(v_orders) END)
    INTO v_efeito
    FROM public.commissions c
   WHERE c.sale_id = ANY (v_sales) AND c.eh_teste = p_de_teste AND c.status = 'pending' AND c.id <> ALL (v_prontas);

  INSERT INTO private.marca_de_teste_historico (client_id, de_teste, motivo, feito_por, efeito)
  VALUES (p_client_id, p_de_teste, v_motivo, v_uid, v_efeito);
  RETURN v_efeito;
END;
$$;

-- Pedido que, sem a marca, ja teria ido para o Financeiro ou para os demais setores.
CREATE OR REPLACE FUNCTION private.pedidos_sem_envio(p_pedidos uuid[])
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT count(*)
    FROM public.orders o
   WHERE o.id = ANY (p_pedidos) AND NOT o.eh_teste
     AND ((o.credit_status = 'aguardando_credito' AND o.status <> 'cancelled'
           AND NOT EXISTS (SELECT 1 FROM public.credit_outbox x WHERE x.order_id = o.id))
       OR (o.status IN ('confirmed', 'preparing', 'shipped', 'delivered')
           AND COALESCE(o.credit_status, 'nao_aplicavel') IN ('nao_aplicavel', 'aprovado')
           AND NOT EXISTS (SELECT 1 FROM public.sales_outbox x WHERE x.order_id = o.id)))
$$;

-- ------------------------------------------------------------------ 4. as leituras da tela
CREATE OR REPLACE FUNCTION public.admin_marca_de_teste_clientes()
RETURNS TABLE (client_id uuid, nome text, empresa text, email text, cnpj text, criado_em timestamptz,
               orcamentos bigint, pedidos bigint, vendas bigint, comissoes bigint, valor_comissoes numeric,
               vendas_sem_comissao bigint, continuam_de_teste bigint)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] Só o administrador vê os clientes de teste.' USING ERRCODE = '42501';
  END IF;
  -- "fica": sem contar o cliente, o registro ainda e de teste pela conta ou pelo prefixo.
  RETURN QUERY
  WITH q AS (
    SELECT x.client_id AS cid, private.orcamento_e_de_teste(NULL, x.created_by, x.client_name) AS fica
      FROM public.quotes x JOIN public.clients c ON c.id = x.client_id AND c.eh_teste
     WHERE x.eh_teste
  ), o AS (
    SELECT c.id AS cid,
           private.orcamento_e_de_teste(NULL, x.salesperson_id, COALESCE(k.client_name, x.metadata->>'client_name'))
             OR COALESCE(private.orcamento_e_de_teste(NULL, k.created_by, k.client_name), false) AS fica
      FROM public.orders x LEFT JOIN public.quotes k ON k.id = x.quote_id
      JOIN public.clients c ON c.id = COALESCE(x.client_id, k.client_id) AND c.eh_teste
     WHERE x.eh_teste
  ), s AS (
    SELECT x.id, c.id AS cid,
           private.orcamento_e_de_teste(NULL, COALESCE(x.closer_id, x.salesperson_id), x.client_name) AS fica,
           (x.status IN ('completed', 'won') OR x.deal_status = 'completed') AND COALESCE(x.closer_id, x.salesperson_id) IS NOT NULL AS ganha
      FROM public.sales x JOIN public.clients c ON c.eh_teste
       AND c.id = COALESCE(x.client_id, (SELECT k.client_id FROM public.quotes k WHERE k.sale_id = x.id AND k.client_id IS NOT NULL LIMIT 1))
     WHERE x.eh_teste
  ), m AS (
    SELECT s.cid, count(*) AS n, sum(k.commission_amount) AS valor
      FROM s JOIN public.commissions k ON k.sale_id = s.id AND k.eh_teste AND k.status = 'pending'
     WHERE NOT s.fica AND NOT EXISTS (SELECT 1 FROM public.salespeople v WHERE v.id = k.salesperson_id AND v.eh_teste)
     GROUP BY s.cid
  )
  SELECT c.id, c.name, c.company, c.email, c.cnpj, c.created_at,
         (SELECT count(*) FROM q WHERE q.cid = c.id AND NOT q.fica),
         (SELECT count(*) FROM o WHERE o.cid = c.id AND NOT o.fica),
         (SELECT count(*) FROM s WHERE s.cid = c.id AND NOT s.fica),
         COALESCE(m.n, 0), COALESCE(m.valor, 0),
         (SELECT count(*) FROM s WHERE s.cid = c.id AND NOT s.fica AND s.ganha
             AND NOT EXISTS (SELECT 1 FROM public.commissions k WHERE k.sale_id = s.id)),
         (SELECT count(*) FROM q WHERE q.cid = c.id AND q.fica)
           + (SELECT count(*) FROM o WHERE o.cid = c.id AND o.fica)
           + (SELECT count(*) FROM s WHERE s.cid = c.id AND s.fica)
    FROM public.clients c LEFT JOIN m ON m.cid = c.id
   WHERE c.eh_teste AND c.deleted_at IS NULL
   ORDER BY COALESCE(m.valor, 0) DESC, c.name;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_marca_de_teste_historico()
RETURNS TABLE (id uuid, client_id uuid, nome text, de_teste boolean, motivo text, feito_por text,
               feito_em timestamptz, efeito jsonb, pode_devolver boolean)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] Só o administrador vê este histórico.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT h.id, h.client_id, COALESCE(c.name, 'Cliente excluído'), h.de_teste, h.motivo,
         COALESCE((SELECT v.name FROM public.salespeople v WHERE v.auth_user_id = h.feito_por LIMIT 1),
                  (SELECT u.email::text FROM auth.users u WHERE u.id = h.feito_por), 'Conta removida'),
         h.feito_em, h.efeito,
         NOT h.de_teste AND NOT COALESCE(c.eh_teste, true) AND c.deleted_at IS NULL
           AND h.feito_em = max(h.feito_em) OVER (PARTITION BY h.client_id)
    FROM private.marca_de_teste_historico h
    LEFT JOIN public.clients c ON c.id = h.client_id
   ORDER BY h.feito_em DESC
   LIMIT 200;
END;
$$;

COMMENT ON FUNCTION public.admin_marca_de_teste_definir(uuid, boolean, text) IS
  'Administrador tira a marca de teste de um cliente (ou devolve a que tirou), com motivo. Orcamentos, pedidos, vendas e comissoes acompanham.';
COMMENT ON FUNCTION public.admin_marca_de_teste_clientes() IS
  'Clientes marcados como teste e o que muda se a marca sair. So administrador.';
COMMENT ON FUNCTION public.admin_marca_de_teste_historico() IS
  'As ultimas 200 mudancas da marca de teste: quem, quando, motivo e efeito. So administrador.';

REVOKE ALL ON FUNCTION private.marca_de_teste_em_correcao() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedidos_sem_envio(uuid[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_sales_herda_marca_de_teste() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_marca_de_teste_definir(uuid, boolean, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_marca_de_teste_clientes() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_marca_de_teste_historico() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_marca_de_teste_definir(uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_marca_de_teste_clientes() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_marca_de_teste_historico() TO authenticated;

COMMIT;
