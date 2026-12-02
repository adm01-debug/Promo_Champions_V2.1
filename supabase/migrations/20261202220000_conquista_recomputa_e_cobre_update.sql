-- Conquista de território passa a funcionar no caminho real do CRM (a venda
-- VIRA fechada por UPDATE) sem contar receita duas vezes.
--
-- Esta migration vem DEPOIS de 20261202210000_conquista_e_conversao_usam_deal_status.sql
-- (PR #906), que trocou o WHEN do trigger para `NEW.deal_status = 'completed'`
-- e consertou o 42703 do INSERT em territory_history. Nada aqui desfaz aquilo:
-- o WHEN continua por `deal_status`, as colunas do histórico continuam
-- revenue_contribution/deals_count, e a view coaching_impact_metrics não é
-- tocada. ORDEM DE MERGE: esta PR só pode ser mergeada DEPOIS da #906 — se
-- entrar antes, o CREATE OR REPLACE da #906 reescreve
-- private.handle_territory_conquest com a versão acumuladora e apaga (a).
--
-- CAUSA DO QUE SOBROU
-- 1. O trigger era AFTER INSERT (supabase/schema.sql:25207). No CRM a venda
--    nasce pending/negotiation/proposal e vira fechada por UPDATE, então o
--    único caso coberto era venda INSERIDA já fechada.
-- 2. A #906 deliberadamente não estendeu para UPDATE porque a função ACUMULA
--    (`total_revenue = total_revenue + NEW.amount`, `total_deals + 1` —
--    supabase/schema.sql:9246-9247): cada UPDATE que caísse em estado ganho
--    somaria a mesma venda outra vez. Medido em Postgres 16 local com as
--    definições da #906 e o trigger estendido ao UPDATE: uma venda de
--    R$ 1.000, três UPDATEs, `total_revenue = 3000.00` e `total_deals = 3`.
--    Por isso (a) vem antes de (b): sem recomputo, (b) é pior que o defeito.
--
-- O QUE MUDA: duas funções e um trigger. Nenhuma DDL de tabela e nenhum DML de
-- topo nesta migration.
--
-- MAS ATENÇÃO, E ISSO É DECISÃO DO DONO (AGENTS §5.8): o recomputo soma TODAS
-- as vendas fechadas do território, não só a que disparou. Então o PRIMEIRO
-- disparo em qualquer venda de um território converge aquele território para a
-- soma real — e isso reescreve public.territories e grava public.territory_history,
-- podendo TROCAR O DONO. Medido em Postgres 16 local: território com R$ 14.000
-- de vendas won/closed pré-existentes e totais zerados; UMA venda nova de R$ 10
-- virando closed por UPDATE levou o território a total_revenue = 14010,00,
-- total_deals = 3 e dono = Ana, que não vendeu nada novo, e gravou histórico com
-- revenue_contribution = 14000,00.
--
-- Eu afirmava, erradamente, que "nenhuma linha de dado é reescrita" e que "as
-- vendas já fechadas continuam não conquistando retroativamente". As duas eram
-- falsas, e a revisão adversarial as derrubou com medição. O comportamento novo
-- é aritmeticamente CORRETO — o total de um território deve ser a soma das suas
-- vendas ganhas, e os zeros de hoje são o defeito — mas é mudança visível para o
-- negócio, com transferência de propriedade de território. Por isso esta PR fica
-- ABERTA para o dono decidir, e não se mergeia dizendo que não reescreve dado.
-- Assinaturas, SECURITY DEFINER e search_path preservados; CREATE OR REPLACE
-- mantém os grants (schema.sql:34016-34017 e 34072), então nenhum GRANT novo.
-- Nenhum índice novo: o recomputo filtra por territory_id, já coberto por
-- idx_sales_territory_id (supabase/schema.sql:7803).

-- ============================================================================
-- (a) private.handle_territory_conquest — recomputo em vez de acumulador
-- ============================================================================
-- total_revenue e total_deals passam a ser SUM/COUNT sobre as vendas do
-- território com deal_status = 'completed' (a coluna GENERATED de
-- supabase/schema.sql:4349 normaliza completed|won|closed). Fica idempotente:
-- disparar dez vezes para a mesma venda dá o mesmo número que disparar uma.
-- O resto do corpo é o da #906, inalterado.
CREATE OR REPLACE FUNCTION private.handle_territory_conquest()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_territory_id UUID;
    v_top_salesperson_id UUID;
    v_top_revenue NUMERIC;
    v_top_deals INTEGER;
    v_current_owner_id UUID;
    v_total_revenue NUMERIC;
    v_total_deals INTEGER;
BEGIN
    -- Venda sem território não conquista nada.
    IF NEW.territory_id IS NULL THEN
        RETURN NEW;
    END IF;

    v_territory_id := NEW.territory_id;

    -- Totais do território RECOMPUTADOS do zero (não somados): é o que torna
    -- o trigger seguro em UPDATE, que é o caminho real do CRM.
    SELECT COALESCE(SUM(amount), 0), COUNT(*)::INTEGER
      INTO v_total_revenue, v_total_deals
      FROM public.sales
     WHERE territory_id = v_territory_id
       AND deal_status = 'completed'::public.deal_status;

    UPDATE public.territories
    SET total_revenue = v_total_revenue,
        total_deals = v_total_deals,
        updated_at = now()
    WHERE id = v_territory_id
    RETURNING current_owner_id INTO v_current_owner_id;

    -- Vendedor com a maior receita ganha no território.
    SELECT salesperson_id, revenue, deals
      INTO v_top_salesperson_id, v_top_revenue, v_top_deals
    FROM (
        SELECT salesperson_id,
               SUM(amount) AS revenue,
               COUNT(*)::INTEGER AS deals
        FROM public.sales
        WHERE territory_id = v_territory_id
          AND deal_status = 'completed'::public.deal_status
          -- Mesmo filtro da função irmã (20261005210000:44). Sem ele, venda sem
          -- vendedor que seja a maior do território faz o grupo NULL ganhar o
          -- ORDER BY, v_top_salesperson_id fica NULL e o território não troca de
          -- dono — enquanto a irmã, que filtra, elege o segundo colocado. Medido:
          -- território com R$ 8.000 sem vendedor + R$ 1.000 do Bruno dava
          -- 9000,00/2/(sem dono) por ID contra 9000,00/2/Bruno por NOME, com
          -- população IDÊNTICA. É exatamente a divergência que (c) existe para
          -- fechar, e ela só fecha com as duas filtrando igual.
          AND salesperson_id IS NOT NULL
        GROUP BY salesperson_id
        ORDER BY revenue DESC
        LIMIT 1
    ) sub;

    -- Só registra quando o dono muda de fato
    IF v_top_salesperson_id IS NOT NULL AND (v_current_owner_id IS NULL OR v_top_salesperson_id <> v_current_owner_id) THEN
        UPDATE public.territories
        SET current_owner_id = v_top_salesperson_id,
            conquered_at = now()
        WHERE id = v_territory_id;

        INSERT INTO public.territory_history (territory_id, salesperson_id, revenue_contribution, deals_count, conquered_at)
        VALUES (v_territory_id, v_top_salesperson_id, COALESCE(v_top_revenue, 0), COALESCE(v_top_deals, 0), now());
    END IF;

    RETURN NEW;
END;
$function$;

-- ============================================================================
-- (b) tr_territory_conquest — passa a cobrir o UPDATE
-- ============================================================================
-- COLUNAS ESCOLHIDAS, e por quê são o conjunto mínimo: o resultado do bloco (a)
-- para NEW.territory_id depende de três colunas da venda —
--   status          -> deal_status é GENERATED a partir dele (schema.sql:4349),
--                      é o que faz a venda entrar ou sair do SUM/COUNT;
--   amount          -> entra no SUM e no desempate do dono;
--   salesperson_id  -> é quem ganha o território.
-- `deal_status` não entra na lista porque é coluna GENERATED: não é escrita
-- diretamente, muda sempre junto com `status`.
--
-- territory_id ficou DE FORA de propósito: a função só recomputa
-- NEW.territory_id, então mover uma venda fechada de território deixaria o
-- território ANTIGO ainda contando essa venda — a mesma receita somada em dois
-- territórios, exatamente a contagem dupla que esta migration existe para
-- evitar. Cobrir a mudança de território exige recomputar também
-- OLD.territory_id; vai para "Próximos passos".
-- Também fica de fora o caminho inverso (venda fechada que volta a
-- lost/cancelled): o WHEN exige NEW.deal_status = 'completed', logo o trigger
-- não dispara e os totais ficam com a venda que saiu. Já era assim antes desta
-- migration; tratar isso precisa de OLD no WHEN, que o Postgres não aceita em
-- trigger que também é de INSERT. Vai para "Próximos passos".
DROP TRIGGER IF EXISTS tr_territory_conquest ON public.sales;
CREATE TRIGGER tr_territory_conquest
  AFTER INSERT OR UPDATE OF status, amount, salesperson_id ON public.sales
  FOR EACH ROW
  WHEN (NEW.deal_status = 'completed'::public.deal_status)
  EXECUTE FUNCTION private.handle_territory_conquest();

-- ============================================================================
-- (c) private.update_territory_conquests — mesmo critério de status
-- ============================================================================
-- Corpo idêntico ao de 20261005210000_territory_history_fk_and_conquest_fix.sql
-- (FK e colunas do histórico, guard de dono anterior lido ANTES do upsert).
-- Muda SÓ o critério de status nos três lugares que ainda usavam o status cru
-- (20261005210000:38, 43 e 52): `status IN ('won','completed')` ->
-- `deal_status = 'completed'`. Sem isso as vendas gravadas como `closed` são
-- invisíveis para esta fonte e visíveis para o trigger, e as duas divergem.
-- NÃO VERIFICADO: sem banco (Supabase desta sessão responde 403) — os números
-- 464 `won` / 86 `closed` / zero `completed` vêm do comentário de
-- 20261201021500_fix_metricas_usam_deal_status.sql:10-14, não de query minha.
--
-- AS DUAS FONTES DEVEM CONTINUAR EXISTINDO? Não, mas aposentar uma é deleção
-- de comportamento = decisão do dono (AGENTS §5.8). São TRÊS escritores de
-- public.territories, todos disparados pela mesma DML em public.sales:
--   tr_sync_territory            (schema.sql:25205 -> public.sync_territory_ownership,
--                                 schema.sql:21350) — ver abaixo: é INERTE;
--   tr_territory_conquest        (este) escreve por ID;
--   update_territories_on_sale   (schema.sql:25246 -> private.trigger_update_territories
--                                 -> private.update_territory_conquests) escreve por NOME.
--
-- CORREÇÃO, achada pela revisão adversarial e reconferida por mim: eu descrevia
-- tr_sync_territory como "escreve por NOME e perde para os dois". Ele não
-- escreve NADA de dono nem de totais. public.sync_territory_ownership faz
-- `SELECT id INTO v_territory_id FROM public.sales_territories WHERE name =
-- v_territory_name` (schema.sql:21382), mas a coluna de public.sales_territories
-- é `territory_name`, não `name` (schema.sql:4411-4413) — logo 42703, e o bloco
-- inteiro está dentro de `EXCEPTION WHEN OTHERS THEN NULL` (schema.sql:21416-21418).
-- Tudo depois daquela linha é inalcançável: o lost_at do histórico, a troca de
-- dono e o `UPDATE public.territories SET total_revenue, total_deals` do fim.
-- O trigger que existe para sincronizar dono de território não sincroniza nada.
-- NÃO conserto aqui (uma tarefa, uma branch — AGENTS §2.6): vai para
-- "Próximos passos". O efeito no raciocínio desta migration é simplificar —
-- são DOIS escritores de fato, não três.
--
-- QUEM VENCE HOJE: `update_territories_on_sale`. O Postgres dispara triggers de
-- linha do mesmo evento em ordem alfabética de nome, e `update_...` vem depois
-- de `tr_...`, então ele escreve por último e sobrepõe o dono e os totais que o
-- trigger por ID acabou de gravar.
-- QUEM DEVERIA VENCER: o de ID. `sales.territory_id` é a relação declarada
-- (FK sales_territory_id_fkey, schema.sql:36186) e territory_history.territory_id
-- também aponta para territories(id) (schema.sql:36296); as duas fontes por NOME
-- agrupam por texto livre `COALESCE(product_name, category, 'Outros')`, que não
-- é chave de nada.
-- O QUE ESTA MIGRATION GARANTE ENQUANTO as três existem: o mesmo critério de
-- status nas duas fontes do escopo. Para um território cuja população por NOME
-- é a mesma por ID, as duas chegam ao MESMO total e ao MESMO dono — então quem
-- escreve por último escreve o mesmo número e a divergência que importava (a
-- venda `closed` contar para uma fonte e não para a outra) acaba. Consolidar os
-- três escritores em um vai para "Próximos passos".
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
        SELECT DISTINCT COALESCE(product_name, category, 'Outros') as t_name FROM public.sales WHERE deal_status = 'completed'::public.deal_status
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

             -- A conquista anterior do dono destronado passa a constar
             -- como perdida (lost_at preenchido na troca de dono).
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
