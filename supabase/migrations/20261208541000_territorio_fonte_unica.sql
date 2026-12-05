-- Territórios passam a ter UMA fonte de verdade.
--
-- CAUSA (medida em produção, projeto usyxfpqlsspldubptrdl, 2026-12-03)
-- public.sales carrega DOIS triggers que disputam o mesmo território, e o
-- segundo desfaz o trabalho do primeiro:
--
--   tr_territory_conquest -> private.handle_territory_conquest()
--       usa NEW.territory_id, SOMA (`total_revenue + NEW.amount`,
--       `total_deals + 1`) e grava o dono correto.
--
--   tr_sync_territory    -> public.sync_territory_ownership()
--       IGNORA NEW.territory_id e resolve o território por
--       `name = COALESCE(product_name, category, 'Outros')`; quando não acha
--       o nome, ele CRIA um território novo (INSERT ... ON CONFLICT DO NOTHING)
--       e REGRAVA total_revenue = SUM(amount) das vendas daquele product_name.
--
-- Consequências medidas:
--   1. `sales` tem 42 territórios; 27 são resíduo de teste
--      ("E2E Concurrent Won x5 · item x1", "Prod E2E x1", "probe"...). Cada
--      venda gravada no CRM cria um território novo com o nome do produto.
--   2. A soma de territories.total_revenue dava R$ 3.303.428,73 contra
--      R$ 3.737.639,84 de vendas ganhas — R$ 434 mil de faturamento de
--      território desaparecido, porque o sync zera quem ele não alcança.
--   3. Toda venda que chega com `territory_id` de nome diferente do
--      `product_name` perde o dono: o primeiro trigger grava o dono, o
--      segundo grava NULL por cima.
--
-- CONSERTO
-- O trigger por `territory_id` é o modelo correto (o vínculo da venda é o
-- territory_id, não o nome do produto). Os dois triggers passam a chamar UMA
-- função só (`private.sincronizar_territorio`), que NÃO cria território; com
-- isso não há mais como divergirem. A contagem vira RECOMPUTO (SUM/COUNT das
-- vendas ganhas do território) em vez de acumulador — que era o outro defeito
-- já documentado em 20261202210000 (linhas 135-142).
--
-- Também sai o `EXCEPTION WHEN OTHERS THEN NULL` de sync_territory_ownership:
-- ele engolia qualquer falha e deixava a venda passar com a contagem errada,
-- escondendo o defeito em vez de gritá-lo.
--
-- O que NÃO muda: nenhuma tabela, coluna, grant ou policy. Um corpo de função
-- (CREATE OR REPLACE preserva privilégios) e nenhuma alteração de dado — as
-- vendas `closed` já gravadas não conquistam retroativamente; isso é backfill
-- e é decisão do dono (AGENTS §5.8).

-- ============================================================================
-- (1) núcleo único: recomputo por territory_id
-- ============================================================================
CREATE OR REPLACE FUNCTION private.sincronizar_territorio(p_territory_id UUID)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_top_salesperson_id UUID;
    v_top_revenue NUMERIC;
    v_top_deals INTEGER;
    v_current_owner_id UUID;
BEGIN
    IF p_territory_id IS NULL THEN
        RETURN;
    END IF;

    SELECT salesperson_id, revenue, deals
      INTO v_top_salesperson_id, v_top_revenue, v_top_deals
    FROM (
        SELECT s.salesperson_id,
               SUM(s.amount) AS revenue,
               COUNT(*)::INTEGER AS deals
          FROM public.sales s
         WHERE s.territory_id = p_territory_id
           AND s.deal_status = 'completed'::public.deal_status
           AND s.salesperson_id IS NOT NULL
         GROUP BY s.salesperson_id
         ORDER BY revenue DESC
         LIMIT 1
    ) sub;

    SELECT current_owner_id INTO v_current_owner_id
      FROM public.territories
     WHERE id = p_territory_id;

    UPDATE public.territories
       SET total_revenue = COALESCE((
             SELECT SUM(s.amount) FROM public.sales s
              WHERE s.territory_id = p_territory_id
                AND s.deal_status = 'completed'::public.deal_status), 0),
           total_deals = COALESCE((
             SELECT COUNT(*) FROM public.sales s
              WHERE s.territory_id = p_territory_id
                AND s.deal_status = 'completed'::public.deal_status), 0),
           updated_at = now()
     WHERE id = p_territory_id;

    IF v_top_salesperson_id IS NOT NULL
       AND v_top_salesperson_id IS DISTINCT FROM v_current_owner_id THEN
        UPDATE public.territories
           SET current_owner_id = v_top_salesperson_id,
               conquered_at = now()
         WHERE id = p_territory_id;

        INSERT INTO public.territory_history
          (territory_id, salesperson_id, revenue_contribution, deals_count, conquered_at)
        VALUES (p_territory_id, v_top_salesperson_id, COALESCE(v_top_revenue, 0),
                COALESCE(v_top_deals, 0), now());
    END IF;
END;
$function$;

-- ============================================================================
-- (2) sync_territory_ownership: delega, não cria território
-- ============================================================================
-- A assinatura e o trigger continuam os mesmos, para não quebrar quem chame a
-- função por nome. Criar território aqui era o que enchia public.territories
-- de resíduo de teste; e o `EXCEPTION WHEN OTHERS THEN NULL` mascarava a falha,
-- deixando a venda passar com a contagem errada.
CREATE OR REPLACE FUNCTION public.sync_territory_ownership()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Um território pertence ao vínculo da venda (territory_id), nunca ao nome
  -- do produto.
  PERFORM private.sincronizar_territorio(COALESCE(NEW.territory_id, OLD.territory_id));
  RETURN COALESCE(NEW, OLD);
END;
$function$;

-- ============================================================================
-- (3) tr_territory_conquest: cobre INSERT e UPDATE das colunas que mudam o resultado
-- ============================================================================
-- Sem WHEN: um trigger de INSERT não pode referenciar OLD, e a função já
-- retorna cedo quando os dois territory_id são nulos.
--
-- A lista de colunas vem da #908 (claude/fix-conquista-recomputa-e-cobre-update):
-- `status`, `amount` e `salesperson_id` são as três que mudam dono ou receita
-- do território. Como o núcleo recomputa (não acumula), disparar a mais é
-- inofensivo; disparar a menos deixa a contagem velha.
--
-- O CREATE TRIGGER fica no fim da seção (4): o trigger tem que ser recriado
-- DEPOIS da função, porque a (4) faz DROP + CREATE da função — a mesma que
-- este trigger referencia.


-- ============================================================================
-- (4) handle_territory_conquest: cria a casca (que nao existia em producao)
-- ============================================================================
-- A versao que esta em producao gravava em territory_history as colunas
-- `event_type` e `description`, que NAO existem na tabela: o INSERT abortaria
-- com 42703 na primeira conquista. E o trigger tr_territory_conquest nem
-- cobria UPDATE de status. Esta migration substitui o corpo por uma casca que
-- delega ao nucleo. Uma implementacao, tres triggers: nao ha mais como eles
-- divergirem, que e a origem do defeito.
--
-- DROP + CREATE (e nao CREATE OR REPLACE): recriar elimina qualquer resquicio
-- da definicao anterior e deixa o corpo identico ao do repositorio.
-- Privilegios sao reaplicados logo abaixo.
-- O trigger que a referencia sai antes e e recriado no fim desta secao.
DROP TRIGGER IF EXISTS tr_territory_conquest ON public.sales;
DROP FUNCTION IF EXISTS private.handle_territory_conquest();
CREATE FUNCTION private.handle_territory_conquest()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    PERFORM private.sincronizar_territorio(COALESCE(NEW.territory_id, OLD.territory_id));
    RETURN COALESCE(NEW, OLD);
END;
$function$;

REVOKE ALL ON FUNCTION private.handle_territory_conquest() FROM PUBLIC;
-- A funcao e SECURITY DEFINER e roda no contexto de quem escreve em sales
-- (o trigger executa como o usuario do INSERT/UPDATE). Sem estes grants o
-- trigger passaria a falhar com 42501.
DO $grant$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        GRANT EXECUTE ON FUNCTION private.handle_territory_conquest() TO authenticated;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
        GRANT EXECUTE ON FUNCTION private.handle_territory_conquest() TO service_role;
    END IF;
END;
$grant$;

DROP TRIGGER IF EXISTS tr_territory_conquest ON public.sales;
CREATE TRIGGER tr_territory_conquest
  AFTER INSERT OR UPDATE OF status, amount, salesperson_id ON public.sales
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_territory_conquest();

-- ============================================================================
-- (5) update_territories_on_sale: neutralizado
-- ============================================================================
-- private.trigger_update_territories() -> private.update_territory_conquests()
-- era o TERCEIRO escritor de território, e o pior: recomputo GLOBAL. A cada
-- INSERT/UPDATE em sales ele varria TODAS as vendas, agrupava por
-- COALESCE(product_name, category, 'Outros') e fazia upsert em
-- public.territories por NOME. Era ele que criava os 27 territórios de
-- resíduo de teste medidos em produção ("E2E Concurrent Won x5 · item x1",
-- "Prod E2E x1", "probe"...) e que impunha a cada venda um O(n) de leitura em
-- sales.
--
-- Fica desligado porque o núcleo (1) já cobre INSERT e UPDATE de status pelo
-- territory_id. A função continua existindo e pode ser chamada à mão como
-- recomputo pontual por nome — só não roda mais automática a cada venda.
DROP TRIGGER IF EXISTS update_territories_on_sale ON public.sales;
-- ============================================================================
-- (6) update_territory_conquests: passa a usar deal_status
-- ============================================================================
-- (6) O recomputo por NOME (chamável à mão depois do item 5) continuava com
--     `status IN ('won','completed')` em três lugares, herdado de
--     20261005210000. Medido em Postgres 16 descartável: com uma venda `closed`
--     de 9.000, o trigger via `closed` e gravava 9000, mas a chamada manual
--     devolvia rev=0.00 / deals=0 / owner=NULL para o mesmo território — as
--     duas fontes divergiam sobre o mesmo dado. Agora usa deal_status, que já
--     normaliza `closed` em completed (mesma regra do item (a) da migration
--     anterior). O corpo é idêntico ao vigente; só o filtro de status muda.
CREATE OR REPLACE FUNCTION private.update_territory_conquests()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    territory_rec RECORD;
    top_owner_id UUID;
    top_revenue NUMERIC;
    total_deals_val INTEGER;
    total_revenue_val NUMERIC;
    old_owner_id UUID;
    v_territory_id UUID;
BEGIN
    FOR territory_rec IN
        SELECT DISTINCT COALESCE(product_name, category, 'Outros') as t_name
          FROM public.sales
         WHERE deal_status = 'completed'::public.deal_status
    LOOP
        SELECT salesperson_id, SUM(amount) INTO top_owner_id, top_revenue
        FROM public.sales
        WHERE COALESCE(product_name, category, 'Outros') = territory_rec.t_name
          AND deal_status = 'completed'::public.deal_status
          AND salesperson_id IS NOT NULL
        GROUP BY salesperson_id
        ORDER BY 2 DESC
        LIMIT 1;

        SELECT SUM(amount), COUNT(*) INTO total_revenue_val, total_deals_val
        FROM public.sales
        WHERE COALESCE(product_name, category, 'Outros') = territory_rec.t_name
          AND deal_status = 'completed'::public.deal_status;

        -- Dono anterior lido ANTES do upsert: é o que define conquista real.
        SELECT current_owner_id INTO old_owner_id
        FROM public.territories WHERE name = territory_rec.t_name;

        INSERT INTO public.territories (name, current_owner_id, total_revenue, total_deals, conquered_at)
        VALUES (territory_rec.t_name, top_owner_id, total_revenue_val, total_deals_val, now())
        ON CONFLICT (name) DO UPDATE
        SET current_owner_id = COALESCE(EXCLUDED.current_owner_id, territories.current_owner_id),
            total_revenue = EXCLUDED.total_revenue,
            total_deals = EXCLUDED.total_deals,
            conquered_at = CASE WHEN territories.current_owner_id IS NULL OR territories.current_owner_id <> EXCLUDED.current_owner_id THEN now() ELSE territories.conquered_at END,
            updated_at = now();

        IF top_owner_id IS NOT NULL
           AND (old_owner_id IS NULL OR old_owner_id <> top_owner_id) THEN
             SELECT id INTO v_territory_id
             FROM public.territories WHERE name = territory_rec.t_name;

             UPDATE public.territory_history
                SET lost_at = now()
              WHERE territory_id = v_territory_id
                AND lost_at IS NULL;

             INSERT INTO public.territory_history (territory_id, salesperson_id, revenue_contribution, deals_count, conquered_at)
             VALUES (v_territory_id, top_owner_id, top_revenue, total_deals_val, now());
        END IF;
    END LOOP;
END;
$function$;