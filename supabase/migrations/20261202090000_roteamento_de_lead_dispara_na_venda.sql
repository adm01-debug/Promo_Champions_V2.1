-- Roteamento de lead passa a disparar de verdade: trigger na criação da venda.
--
-- POR QUE
--
-- `public.auto_assign_lead` existe, a tela `/lead-routing` lê e liga/desliga
-- regras, `lead_assignments` existe com RLS — e **ninguém nunca chamou a
-- função**. `grep -rn "auto_assign_lead" src/` não acha chamador, e produção
-- tem 0 linha em `lead_assignments` (medido em 02/12/2026). Ou seja: a regra
-- de roteamento que o gestor cadastra não roteia nada.
--
-- Ligar na criação da venda é o único ponto que pega todos os caminhos (tela,
-- importação, RPC, edge function). Duas armadilhas tratadas aqui:
--
--  1. **A guarda de permissão abortaria o INSERT.** A função exige
--     service_role ou admin/gestor. Chamada de dentro do trigger, ela veria o
--     `auth.uid()` do vendedor comum que está criando a venda e levantaria
--     42501 — e um erro em trigger AFTER aborta a transação inteira, ou seja,
--     ligar o roteamento quebraria a criação de venda para quem não é gestor.
--     Por isso a guarda passa a sair quando `pg_trigger_depth() > 0`: aí a
--     chamada não é requisição de usuário, é o próprio banco. Nada mais muda
--     na função (o corpo abaixo é o de produção, com só essa linha a mais).
--
--  2. **Falha de roteamento não pode derrubar a venda.** A função levanta
--     exceção quando nenhuma regra casa, quando a estratégia é desconhecida e
--     quando não há vendedor ativo — situações normais num sistema sem regra
--     cadastrada. O trigger engole QUALQUER exceção e segue, deixando a venda
--     sem vendedor (como hoje) e registrando um WARNING com o motivo.
--
-- O trigger só roda quando `salesperson_id IS NULL`: venda que já nasce com
-- vendedor não é tocada (a própria função também devolve `already_assigned`
-- nesse caso, mas o WHEN evita o trabalho).
--
-- SEGURO HOJE: produção tem 0 regra ativa, então todo INSERT novo cai no
-- caminho "nenhuma regra compatível", que o trigger engole — nenhum
-- comportamento muda até o gestor cadastrar a primeira regra. A partir daí,
-- roteia.
--
-- Verificação depois de aplicar:
--   SELECT tgname, tgenabled, pg_get_triggerdef(oid) FROM pg_trigger
--    WHERE tgrelid = 'public.sales'::regclass AND tgname = 'trg_auto_assign_lead_on_sale';
--   SELECT pg_get_functiondef(p.oid) LIKE '%pg_trigger_depth%' AS guarda_de_trigger
--     FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
--    WHERE n.nspname='public' AND p.proname='auto_assign_lead';

CREATE OR REPLACE FUNCTION public.auto_assign_lead(_sale_id uuid)
 RETURNS TABLE(assigned_to uuid, strategy text, rule_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rule public.lead_routing_rules%ROWTYPE;
  v_sale public.sales%ROWTYPE;
  v_existing public.lead_assignments%ROWTYPE;
  v_chosen uuid;
BEGIN
  -- `pg_trigger_depth() > 0` = a chamada vem do trigger
  -- `trg_auto_assign_lead_on_sale`, não de uma requisição de usuário. Sem esta
  -- saída, criar venda como vendedor comum dispararia o trigger, o trigger
  -- chamaria esta função com auth.uid() de quem não é gestor e o 42501
  -- abortaria o INSERT da venda — o roteamento quebraria a criação de venda.
  IF pg_trigger_depth() = 0
    AND auth.role() <> 'service_role'
    AND (auth.uid() IS NULL OR NOT public.is_admin_or_manager(auth.uid())) THEN
    RAISE EXCEPTION 'Apenas administradores e gestores podem atribuir leads'
      USING ERRCODE = '42501';
  END IF;

  IF _sale_id IS NULL THEN
    RAISE EXCEPTION 'sale_id é obrigatório' USING ERRCODE = '22023';
  END IF;

  -- Evita que duas atribuições simultâneas escolham o mesmo vendedor a partir
  -- da mesma carga. O lock da venda garante idempotência da chamada repetida.
  PERFORM pg_advisory_xact_lock(hashtextextended('auto_assign_lead', 0));

  SELECT *
  INTO v_sale
  FROM public.sales
  WHERE id = _sale_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada' USING ERRCODE = 'P0002';
  END IF;

  IF v_sale.salesperson_id IS NOT NULL THEN
    SELECT *
    INTO v_existing
    FROM public.lead_assignments
    WHERE sale_id = _sale_id
    ORDER BY assigned_at DESC, id DESC
    LIMIT 1;

    RETURN QUERY
      SELECT v_sale.salesperson_id,
             COALESCE(v_existing.strategy_used, 'already_assigned'),
             v_existing.rule_id;
    RETURN;
  END IF;

  SELECT r.*
  INTO v_rule
  FROM public.lead_routing_rules AS r
  WHERE r.is_active IS TRUE
    AND (r.filter_min_value IS NULL OR v_sale.amount >= r.filter_min_value)
    AND (r.filter_source IS NULL OR r.filter_source = v_sale.source)
    -- Cargo do contato (filter_job_titles): a regra casa se ALGUM contato da
    -- venda tiver um dos cargos listados. Comparação sem caixa e sem espaço
    -- nas pontas, porque cargo é texto digitado.
    AND (
      r.filter_job_titles IS NULL
      OR cardinality(r.filter_job_titles) = 0
      OR EXISTS (
        SELECT 1
        FROM public.account_contacts AS ac
        WHERE ac.sale_id = v_sale.id
          AND ac.job_title IS NOT NULL
          AND lower(btrim(ac.job_title)) IN (
            SELECT lower(btrim(t)) FROM unnest(r.filter_job_titles) AS t
          )
      )
    )
    -- Papel de compra do contato (filter_role → account_contacts.buying_role).
    AND (
      r.filter_role IS NULL
      OR btrim(r.filter_role) = ''
      OR EXISTS (
        SELECT 1
        FROM public.account_contacts AS ac
        WHERE ac.sale_id = v_sale.id
          AND ac.buying_role IS NOT NULL
          AND lower(btrim(ac.buying_role)) = lower(btrim(r.filter_role))
      )
    )
    -- filter_state (UF) NÃO É AVALIÁVEL: não existe UF em nenhuma tabela do
    -- banco (varredura nas 450 tabelas do types.ts gerado: nem clients, nem
    -- accounts, nem sales guardam estado/UF; accounts só tem country). Antes
    -- desta migration o predicado simplesmente não existia, então uma regra
    -- com UF preenchida casava como se não tivesse filtro nenhum e mandava
    -- lead de qualquer estado para o vendedor daquela UF, em silêncio. Agora
    -- a regra com UF não casa, e o erro abaixo diz o motivo. Para a UF voltar
    -- a valer é preciso primeiro passar a guardar UF do cliente.
    AND COALESCE(btrim(r.filter_state), '') = ''
  ORDER BY r.priority ASC, r.created_at ASC, r.id ASC
  LIMIT 1;

  IF NOT FOUND THEN
    IF EXISTS (
      SELECT 1 FROM public.lead_routing_rules
      WHERE is_active IS TRUE
        AND COALESCE(btrim(filter_state), '') <> ''
    ) THEN
      RAISE EXCEPTION 'Nenhuma regra ativa é compatível: existe regra com filtro de UF, que o sistema não avalia porque não há UF cadastrada no cliente'
        USING ERRCODE = 'P0001';
    END IF;
    RAISE EXCEPTION 'Nenhuma regra ativa é compatível com a venda'
      USING ERRCODE = 'P0001';
  END IF;

  IF v_rule.strategy = 'round_robin' THEN
    SELECT s.id
    INTO v_chosen
    FROM public.salespeople AS s
    LEFT JOIN public.lead_assignments AS la ON la.salesperson_id = s.id
    WHERE s.is_active IS TRUE
    GROUP BY s.id
    ORDER BY MAX(la.assigned_at) NULLS FIRST, s.id
    LIMIT 1;
  ELSIF v_rule.strategy = 'least_loaded' THEN
    SELECT s.id
    INTO v_chosen
    FROM public.salespeople AS s
    LEFT JOIN public.sales AS sa
      ON sa.salesperson_id = s.id
      AND sa.status NOT IN ('completed', 'won', 'closed', 'lost', 'cancelled')
    WHERE s.is_active IS TRUE
    GROUP BY s.id
    ORDER BY COUNT(sa.id) ASC, s.id
    LIMIT 1;
  ELSIF v_rule.strategy = 'top_performer' THEN
    SELECT s.id
    INTO v_chosen
    FROM public.salespeople AS s
    LEFT JOIN public.sales AS sa
      ON sa.salesperson_id = s.id
      AND sa.status IN ('completed', 'won', 'closed')
    WHERE s.is_active IS TRUE
    GROUP BY s.id
    ORDER BY COALESCE(SUM(sa.amount), 0) DESC, s.id
    LIMIT 1;
  ELSE
    RAISE EXCEPTION 'Estratégia de regra não suportada: %', v_rule.strategy
      USING ERRCODE = '22023';
  END IF;

  IF v_chosen IS NULL THEN
    RAISE EXCEPTION 'Nenhum vendedor ativo está disponível para atribuição'
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.sales
  SET salesperson_id = v_chosen
  WHERE id = _sale_id
    AND salesperson_id IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'A venda já foi atribuída por outra operação'
      USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.lead_assignments (
    sale_id,
    salesperson_id,
    rule_id,
    strategy_used
  ) VALUES (
    _sale_id,
    v_chosen,
    v_rule.id,
    v_rule.strategy
  );

  RETURN QUERY SELECT v_chosen, v_rule.strategy, v_rule.id;
END;
$function$;


-- Trigger: roteia a venda nova que nasceu sem vendedor.
CREATE OR REPLACE FUNCTION public.tg_auto_assign_lead_on_sale()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  BEGIN
    PERFORM public.auto_assign_lead(NEW.id);
  EXCEPTION WHEN OTHERS THEN
    -- Roteamento é melhoria, não pré-requisito: venda sem regra compatível
    -- (ou sem vendedor ativo) continua sendo criada, sem vendedor, como era
    -- antes deste trigger existir. O motivo fica no log do Postgres.
    RAISE WARNING 'auto_assign_lead falhou para a venda % (%): %',
      NEW.id, SQLSTATE, SQLERRM;
  END;
  RETURN NULL;
END;
$$;

COMMENT ON FUNCTION public.tg_auto_assign_lead_on_sale() IS
  'Chama auto_assign_lead na venda nova sem vendedor. Engole qualquer exceção de propósito: falha de roteamento não pode abortar a criação da venda.';

REVOKE ALL ON FUNCTION public.tg_auto_assign_lead_on_sale() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_auto_assign_lead_on_sale ON public.sales;
CREATE TRIGGER trg_auto_assign_lead_on_sale
  AFTER INSERT ON public.sales
  FOR EACH ROW
  WHEN (NEW.salesperson_id IS NULL)
  EXECUTE FUNCTION public.tg_auto_assign_lead_on_sale();
