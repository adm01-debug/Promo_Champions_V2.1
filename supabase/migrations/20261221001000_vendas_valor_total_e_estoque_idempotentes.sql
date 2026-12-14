-- ---------------------------------------------------------------------------
-- 1. clients.total_value somava de novo e nao estornava (D003)
-- ---------------------------------------------------------------------------
-- POR QUE
-- private.sync_client_total_value() calculava v_fechada_antes como
--   (TG_OP = 'DELETE' OR NEW.client_id IS DISTINCT FROM OLD.client_id) AND (...)
-- O primeiro fator e falso em qualquer UPDATE que mantem o cliente, entao
-- v_fechada_antes nunca era verdadeiro nas edicoes normais. Consequencias
-- medidas em producao (transacao revertida):
--   A) UPDATE de amount em venda fechada (+10 em uma venda de 30.520):
--      total_value subiu 30.530 em vez de 10 - a venda inteira foi somada outra
--      vez, porque caia no ramo "fechou agora e nao estava fechada antes".
--   B) cancelamento (won -> lost): total_value nao mudou nada, porque os dois
--      lados eram falsos e nenhum ramo rodava.
-- O ramo de ajuste de valor (fechada antes e agora, amount diferente) era
-- codigo morto pela mesma causa.
--
-- O QUE MUDA
-- "Estava fechada antes" passa a olhar apenas OLD. O restante da funcao
-- (devolve ao cliente antigo quando client_id muda, credita no novo, ajusta
-- pela diferenca de amount) ja estava correto e fica igual.
-- Nenhum dado precisa de reparo: em producao, clients.total_value hoje coincide
-- com a soma das vendas fechadas para todos os clientes (0 divergencias
-- medidas por recomputo antes de aplicar esta migration).
CREATE OR REPLACE FUNCTION private.sync_client_total_value()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_fechada_antes boolean;
  v_fechada_agora boolean;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    v_fechada_antes := OLD.status IN ('won', 'closed') OR OLD.deal_status = 'completed';
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    v_fechada_agora := NEW.status IN ('won', 'closed') OR NEW.deal_status = 'completed';
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF v_fechada_antes THEN
      UPDATE public.clients
         SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount),
             updated_at = now()
       WHERE id = OLD.client_id;
    END IF;
    RETURN NULL;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.client_id IS DISTINCT FROM OLD.client_id THEN
    -- Venda mudou de cliente: devolve ao antigo, credita no novo.
    IF v_fechada_antes THEN
      UPDATE public.clients
         SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount),
             updated_at = now()
       WHERE id = OLD.client_id;
    END IF;
    IF v_fechada_agora THEN
      UPDATE public.clients
         SET total_value = COALESCE(total_value, 0) + NEW.amount,
             updated_at = now()
       WHERE id = NEW.client_id;
    END IF;
    RETURN NULL;
  END IF;

  IF v_fechada_antes AND NOT v_fechada_agora THEN
    UPDATE public.clients
       SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount),
           updated_at = now()
     WHERE id = OLD.client_id;
  ELSIF v_fechada_agora AND NOT v_fechada_antes THEN
    UPDATE public.clients
       SET total_value = COALESCE(total_value, 0) + NEW.amount,
           updated_at = now()
     WHERE id = NEW.client_id;
  ELSIF v_fechada_agora AND v_fechada_antes AND NEW.amount <> OLD.amount THEN
    UPDATE public.clients
       SET total_value = GREATEST(0, COALESCE(total_value, 0) - OLD.amount + NEW.amount),
           updated_at = now()
     WHERE id = NEW.client_id;
  END IF;

  RETURN NULL;
END;
$function$;

-- ---------------------------------------------------------------------------
-- 2. Estoque baixava de novo ao editar venda antiga (D004)
-- ---------------------------------------------------------------------------
-- POR QUE
-- handle_stock_management() e manage_stock_on_sale() debitavam estoque de
-- qualquer venda fechada com stock_reduced = false, sem olhar OLD.status. A
-- migration 20261209020000 declarou que NAO faz backfill retroativo das 547
-- vendas antigas (stock_reduced ainda false), confiando em stock_reduced como
-- marca de idempotencia - mas a marca nunca foi preenchida nessas linhas, entao
-- qualquer UPDATE nelas debitava de novo. Medido em producao (transacao
-- revertida): um UPDATE que nao mudava nada em uma venda fechada de 15/12 tirou
-- 1 unidade do estoque do produto.
--
-- O QUE MUDA
-- O debito passa a exigir que a venda tenha FECHADO agora: INSERT, ou UPDATE
-- em que OLD ainda nao estava fechada. Edicao de venda ja fechada nao mexe mais
-- em estoque, o que preserva a decisao de nao fazer backfill retroativo.
-- O estorno de cancelamento ja exigia OLD fechada + stock_reduced verdadeiro e
-- continua igual.
CREATE OR REPLACE FUNCTION public.handle_stock_management()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NEW.status IN ('won', 'closed')
       AND NOT COALESCE(NEW.stock_reduced, false)
       AND NEW.product_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR OLD.status NOT IN ('won', 'closed')) THEN
        UPDATE public.products
        SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - 1),
            sales_count = COALESCE(sales_count, 0) + 1,
            updated_at = now()
        WHERE id = NEW.product_id;
    ELSIF TG_OP = 'UPDATE'
          AND OLD.status IN ('won', 'closed')
          AND NEW.status NOT IN ('won', 'closed')
          AND COALESCE(OLD.stock_reduced, false)
          AND OLD.product_id IS NOT NULL THEN
        UPDATE public.products
        SET stock_quantity = COALESCE(stock_quantity, 0) + 1,
            sales_count = GREATEST(0, COALESCE(sales_count, 0) - 1),
            updated_at = now()
        WHERE id = OLD.product_id;

        -- Libera a marca para que uma eventual reabertura da venda volte a
        -- debitar. Este trigger e AFTER e uma atribuicao em NEW nao persiste,
        -- entao a coluna e gravada pelo proprio UPDATE.
        UPDATE public.sales SET stock_reduced = FALSE WHERE id = NEW.id;
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.manage_stock_on_sale()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NEW.status IN ('won', 'closed')
       AND NOT COALESCE(NEW.stock_reduced, false)
       AND NEW.product_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR OLD.status NOT IN ('won', 'closed')) THEN
        UPDATE public.products
        SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - 1),
            sales_count = COALESCE(sales_count, 0) + 1,
            updated_at = now()
        WHERE id = NEW.product_id;

        NEW.stock_reduced := TRUE;
    END IF;
    RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION private.sync_client_total_value() IS
  'Mantem clients.total_value pela diferenca: estorna ao sair de fechada e ajusta pela variacao de amount (D003).';
COMMENT ON FUNCTION public.manage_stock_on_sale() IS
  'Debita estoque uma unica vez, quando a venda fecha; edicao de venda ja fechada nao mexe em estoque (D004).';
COMMENT ON FUNCTION public.handle_stock_management() IS
  'Complemento de manage_stock_on_sale(): estorna ao cancelar e libera stock_reduced (D004).';
