-- Sete motivos de perda, cobrados no banco (decisao do dono, 15/12/2026).
--
-- Aos quatro motivos que ja existiam (Valor, Prazo, Atendimento, Desistiu da
-- compra) o dono acrescentou "perdeu para concorrente", "sem resposta" e "sem
-- estoque/produto". A tela ja obrigava a escolher da lista; o banco aceitava
-- qualquer texto. Aqui a regra passa a valer no servidor, nos dois pontos onde
-- se perde negocio:
--   * public.sales.loss_reason       (cartao que vai para Perdido);
--   * public.quotes.rejection_reason (orcamento rejeitado, motivo obrigatorio).
--
-- So vale para gente logada (auth.uid() preenchido) e so quando o valor MUDA:
-- integracao/service_role segue passando e linha antiga nao trava ao ser editada
-- em outro campo. Nenhum dado e regravado.
--
-- A lista espelha supabase/functions/_shared/motivos-de-perda.ts; o teste
-- src/components/pipeline/motivosDePerdaNoBanco.guard.test.ts reprova se divergir.
--
-- Rollback:
--   DROP TRIGGER IF EXISTS trg_sales_motivo_de_perda_da_lista ON public.sales;
--   DROP TRIGGER IF EXISTS trg_quotes_motivo_de_perda_da_lista ON public.quotes;
--   DROP FUNCTION IF EXISTS private.tg_sales_motivo_de_perda_da_lista(), private.tg_quotes_motivo_de_perda_da_lista(), private.eh_motivo_de_perda(text);

CREATE OR REPLACE FUNCTION private.eh_motivo_de_perda(p_motivo text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT COALESCE(p_motivo = ANY (ARRAY[
    'Valor',
    'Prazo',
    'Atendimento',
    'Desistiu da compra',
    'Perdeu para concorrente',
    'Sem resposta',
    'Sem estoque/produto'
  ]::text[]), false)
$$;

CREATE OR REPLACE FUNCTION private.tg_sales_motivo_de_perda_da_lista()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NULLIF(btrim(NEW.loss_reason), '') IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.loss_reason IS NOT DISTINCT FROM OLD.loss_reason THEN
    RETURN NEW;
  END IF;
  -- Copia do motivo do proprio orcamento rejeitado (tr_sync_quote_to_sale): o
  -- orcamento ja passou pela lista, ou e anterior a ela.
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;
  IF NOT private.eh_motivo_de_perda(NEW.loss_reason) THEN
    RAISE EXCEPTION '[MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista de perda.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.tg_quotes_motivo_de_perda_da_lista()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_rejeitando boolean := NEW.status = 'rejected'
    AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'rejected');
  v_mudou boolean := TG_OP = 'INSERT'
    OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF (v_rejeitando OR (v_mudou AND NULLIF(btrim(NEW.rejection_reason), '') IS NOT NULL))
     AND NOT private.eh_motivo_de_perda(NEW.rejection_reason) THEN
    RAISE EXCEPTION '[MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista para rejeitar o orcamento.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.eh_motivo_de_perda(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_sales_motivo_de_perda_da_lista() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_quotes_motivo_de_perda_da_lista() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_sales_motivo_de_perda_da_lista ON public.sales;
CREATE TRIGGER trg_sales_motivo_de_perda_da_lista
  BEFORE INSERT OR UPDATE OF loss_reason ON public.sales
  FOR EACH ROW EXECUTE FUNCTION private.tg_sales_motivo_de_perda_da_lista();

DROP TRIGGER IF EXISTS trg_quotes_motivo_de_perda_da_lista ON public.quotes;
CREATE TRIGGER trg_quotes_motivo_de_perda_da_lista
  BEFORE INSERT OR UPDATE OF status, rejection_reason ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION private.tg_quotes_motivo_de_perda_da_lista();
