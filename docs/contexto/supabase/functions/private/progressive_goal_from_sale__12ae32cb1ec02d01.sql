CREATE OR REPLACE FUNCTION private.progressive_goal_from_sale()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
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
    SELECT status, salesperson_id, amount, deleted_at, closed_at, eh_teste
      INTO v_venda
      FROM public.sales
     WHERE id = v_sale_id;

    IF FOUND AND v_venda.status = ANY (v_ganhas)
       AND v_venda.deleted_at IS NULL AND v_venda.salesperson_id IS NOT NULL
       AND NOT v_venda.eh_teste THEN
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
        IF OLD.status = ANY (v_ganhas) AND OLD.salesperson_id IS NOT NULL AND NOT OLD.eh_teste THEN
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
$function$
