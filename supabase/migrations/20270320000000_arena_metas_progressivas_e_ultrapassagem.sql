-- Arena: as abas "Metas" e "Alertas" liam tabelas que ninguem gravava
-- (progressive_goals e rank_change_notifications).
--
-- 1. Meta progressiva de RECEITA, alimentada por venda ganha. Valores das
--    colunas: meta inicial 10000, multiplicador 1.3. Ao bater a meta, o
--    excedente segue para o nivel seguinte. Nenhum XP e concedido.
-- 2. Alerta de ultrapassagem no ranking MENSAL (context 'monthly', mesma ordem
--    da mv_competitive_ranking: receita do mes, depois numero de vendas). So
--    avisa quem estava estritamente a frente; empate nao conta.
--
-- Sem retroativo: venda que ja estava ganha antes desta migration nao entra.
-- Falha em qualquer gatilho daqui vira WARNING e nunca impede a venda.

-- ---------------------------------------------------------------------------
-- Livro das vendas ja contadas na meta: impede contar duas vezes (reabrir e
-- refechar) e permite estornar cancelamento, exclusao ou troca de vendedor.
-- Sem FK em sale_id: o estorno da exclusao precisa da linha depois do DELETE.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS private.progressive_goal_sales (
  sale_id uuid PRIMARY KEY,
  salesperson_id uuid NOT NULL REFERENCES public.salespeople(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_progressive_goal_sales_salesperson_id
  ON private.progressive_goal_sales (salesperson_id);

ALTER TABLE private.progressive_goal_sales ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.progressive_goal_sales FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS set_updated_at ON private.progressive_goal_sales;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON private.progressive_goal_sales
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ---------------------------------------------------------------------------
-- Soma (ou estorna) receita na meta do vendedor e acerta o nivel.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.progressive_goal_apply(p_salesperson_id uuid, p_delta numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  g public.progressive_goals%ROWTYPE;
  v_voltas integer := 0;
BEGIN
  IF p_delta = 0 THEN
    RETURN;
  END IF;

  IF p_delta > 0 THEN
    INSERT INTO public.progressive_goals (salesperson_id, goal_type)
    VALUES (p_salesperson_id, 'revenue')
    ON CONFLICT (salesperson_id, goal_type) DO NOTHING;
  END IF;

  SELECT * INTO g
    FROM public.progressive_goals
   WHERE salesperson_id = p_salesperson_id AND goal_type = 'revenue'
     FOR UPDATE;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  g.current_progress := g.current_progress + p_delta;

  -- Sobe de nivel (uma venda grande pode subir varios).
  WHILE g.current_target > 0 AND g.current_progress >= g.current_target AND v_voltas < 200 LOOP
    g.current_progress := g.current_progress - g.current_target;
    g.current_level := g.current_level + 1;
    g.completed_levels := g.completed_levels + 1;
    g.current_target := round(g.current_target * g.multiplier);
    v_voltas := v_voltas + 1;
  END LOOP;

  -- Estorno: devolve o nivel que a venda cancelada tinha concluido.
  WHILE g.current_progress < 0 AND g.completed_levels > 0 AND g.multiplier > 0 LOOP
    g.completed_levels := g.completed_levels - 1;
    g.current_level := g.current_level - 1;
    g.current_target := round(g.current_target / g.multiplier);
    g.current_progress := g.current_progress + g.current_target;
  END LOOP;

  UPDATE public.progressive_goals
     SET current_progress = GREATEST(g.current_progress, 0),
         current_target = g.current_target,
         current_level = g.current_level,
         completed_levels = g.completed_levels,
         updated_at = now()
   WHERE id = g.id;
END;
$function$;

CREATE OR REPLACE FUNCTION private.progressive_goal_from_sale()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_ganhas constant text[] := ARRAY['completed', 'won', 'closed'];
  v_inicio_mes constant timestamptz :=
    date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
  v_sale_id uuid;
  v_venda record;
  v_livro private.progressive_goal_sales%ROWTYPE;
  v_vendedor uuid;
  v_valor numeric := 0;
BEGIN
  BEGIN
    IF TG_OP = 'DELETE' THEN
      v_sale_id := OLD.id;
    ELSE
      v_sale_id := NEW.id;
    END IF;

    -- Le o estado ATUAL da linha: outro gatilho pode ter atualizado a venda
    -- depois da imagem em NEW (ex.: atribuicao automatica de vendedor).
    SELECT status, salesperson_id, amount, deleted_at, closed_at
      INTO v_venda
      FROM public.sales
     WHERE id = v_sale_id;

    IF FOUND AND v_venda.status = ANY (v_ganhas)
       AND v_venda.deleted_at IS NULL AND v_venda.salesperson_id IS NOT NULL THEN
      v_vendedor := v_venda.salesperson_id;
      v_valor := GREATEST(v_venda.amount, 0);
    END IF;

    SELECT * INTO v_livro
      FROM private.progressive_goal_sales
     WHERE sale_id = v_sale_id
       FOR UPDATE;

    IF NOT FOUND THEN
      -- Sem retroativo: so entra venda que vira ganha agora e fechada no mes.
      IF v_vendedor IS NULL OR COALESCE(v_venda.closed_at, now()) < v_inicio_mes THEN
        RETURN NULL;
      END IF;
      IF TG_OP = 'UPDATE' THEN
        IF OLD.status = ANY (v_ganhas) AND OLD.salesperson_id IS NOT NULL THEN
          RETURN NULL;
        END IF;
      END IF;

      INSERT INTO private.progressive_goal_sales (sale_id, salesperson_id, amount)
      VALUES (v_sale_id, v_vendedor, v_valor);
      PERFORM private.progressive_goal_apply(v_vendedor, v_valor);
      RETURN NULL;
    END IF;

    IF v_vendedor = v_livro.salesperson_id THEN
      PERFORM private.progressive_goal_apply(v_vendedor, v_valor - v_livro.amount);
    ELSE
      PERFORM private.progressive_goal_apply(v_livro.salesperson_id, -v_livro.amount);
      IF v_vendedor IS NOT NULL THEN
        PERFORM private.progressive_goal_apply(v_vendedor, v_valor);
      END IF;
    END IF;

    UPDATE private.progressive_goal_sales
       SET salesperson_id = COALESCE(v_vendedor, salesperson_id),
           amount = v_valor
     WHERE sale_id = v_sale_id;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'meta progressiva nao atualizada para a venda %: % (%)',
      v_sale_id, SQLERRM, SQLSTATE;
  END;

  RETURN NULL;
END;
$function$;

DROP TRIGGER IF EXISTS trg_meta_progressiva_venda ON public.sales;
CREATE TRIGGER trg_meta_progressiva_venda
  AFTER INSERT OR DELETE OR UPDATE OF status, amount, salesperson_id, deleted_at ON public.sales
  FOR EACH ROW EXECUTE FUNCTION private.progressive_goal_from_sale();

-- ---------------------------------------------------------------------------
-- Ultrapassagem no ranking mensal. Por STATEMENT, para um UPDATE em lote gerar
-- no maximo um aviso por par (ultrapassado, ultrapassou).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.notify_rank_overtake()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_ganhas constant text[] := ARRAY['completed', 'won', 'closed'];
  v_mes constant timestamp := date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo');
  v_inicio constant timestamptz := v_mes AT TIME ZONE 'America/Sao_Paulo';
  v_fim constant timestamptz := (v_mes + interval '1 month') AT TIME ZONE 'America/Sao_Paulo';
  v_novas_ganhas uuid[];
BEGIN
  BEGIN
    IF TG_OP = 'INSERT' THEN
      SELECT array_agg(n.id) INTO v_novas_ganhas
        FROM linhas_novas n
       WHERE n.status = ANY (v_ganhas)
         AND n.salesperson_id IS NOT NULL
         AND n.deleted_at IS NULL;
    ELSE
      SELECT array_agg(n.id) INTO v_novas_ganhas
        FROM linhas_novas n
        JOIN linhas_antigas o ON o.id = n.id
       WHERE n.status = ANY (v_ganhas)
         AND n.salesperson_id IS NOT NULL
         AND n.deleted_at IS NULL
         AND NOT (o.status = ANY (v_ganhas)
                  AND o.salesperson_id IS NOT NULL
                  AND o.deleted_at IS NULL);
    END IF;

    IF v_novas_ganhas IS NULL THEN
      RETURN NULL;
    END IF;

    WITH placar AS (
      SELECT p.id,
             COALESCE(sum(s.amount), 0) AS total,
             count(s.id) AS negocios,
             COALESCE(sum(s.amount) FILTER (WHERE s.id <> ALL (v_novas_ganhas)), 0) AS total_antes,
             count(s.id) FILTER (WHERE s.id <> ALL (v_novas_ganhas)) AS negocios_antes
        FROM public.salespeople p
        LEFT JOIN public.sales s
          ON s.salesperson_id = p.id
         AND s.status = ANY (v_ganhas)
         AND s.deleted_at IS NULL
         AND COALESCE(s.closed_at, s.updated_at) >= v_inicio
         AND COALESCE(s.closed_at, s.updated_at) < v_fim
       WHERE p.is_active
       GROUP BY p.id
    ),
    posicoes AS (
      SELECT placar.*,
             rank() OVER (ORDER BY total_antes DESC, negocios_antes DESC) AS posicao_antes,
             rank() OVER (ORDER BY total DESC, negocios DESC) AS posicao_depois
        FROM placar
    )
    INSERT INTO public.rank_change_notifications
      (salesperson_id, overtaken_by_id, old_rank, new_rank, context)
    SELECT a.id, b.id, a.posicao_antes, a.posicao_depois, 'monthly'
      FROM posicoes b
      JOIN posicoes a ON a.id <> b.id
     WHERE b.negocios > b.negocios_antes          -- b avancou nesta operacao
       AND a.posicao_antes < b.posicao_antes      -- a estava a frente
       AND b.posicao_depois < a.posicao_depois    -- b passou a frente
       AND a.posicao_depois > a.posicao_antes;    -- e a de fato caiu
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'alerta de ultrapassagem nao gravado: % (%)', SQLERRM, SQLSTATE;
  END;

  RETURN NULL;
END;
$function$;

-- O nome "ultrapassagem" ordena depois de trg_refresh_ranking_apos_venda: o
-- REFRESH serializa as gravacoes, entao o placar ja enxerga a venda concorrente.
DROP TRIGGER IF EXISTS trg_ultrapassagem_ranking_ins ON public.sales;
CREATE TRIGGER trg_ultrapassagem_ranking_ins
  AFTER INSERT ON public.sales
  REFERENCING NEW TABLE AS linhas_novas
  FOR EACH STATEMENT EXECUTE FUNCTION private.notify_rank_overtake();

DROP TRIGGER IF EXISTS trg_ultrapassagem_ranking_upd ON public.sales;
CREATE TRIGGER trg_ultrapassagem_ranking_upd
  AFTER UPDATE ON public.sales
  REFERENCING OLD TABLE AS linhas_antigas NEW TABLE AS linhas_novas
  FOR EACH STATEMENT EXECUTE FUNCTION private.notify_rank_overtake();

REVOKE ALL ON FUNCTION private.progressive_goal_apply(uuid, numeric) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.progressive_goal_from_sale() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.notify_rank_overtake() FROM PUBLIC, anon, authenticated;

-- A tela ja assina INSERT em tempo real; sem a tabela na publicacao o contador
-- de nao lidos so mudava ao recarregar. A RLS de leitura continua valendo.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime' AND NOT puballtables)
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'rank_change_notifications'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.rank_change_notifications;
  END IF;
END
$$;
