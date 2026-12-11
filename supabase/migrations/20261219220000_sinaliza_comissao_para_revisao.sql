-- types-drift: pre-migration
-- Etapa 068 do plano de QA (docs/qa/04-PLANO.md) — Achado A-129.
--
-- PROBLEMA
-- Nao ha gatilho que reavalie `commissions` quando a venda que a gerou muda
-- de valor (`20261001213000_status_transitions_state_machine.sql`), e
-- cancelada ou recebe exclusao logica (`deleted_at`, de
-- `20261001193000_soft_delete_business_tables.sql:27-38`). A comissao e
-- criada por `private.handle_sale_commissions()` no primeiro fechamento e,
-- fora da recalculo que ja existe para reabertura/refechamento (etapa 067,
-- `20261212040000_comissao_idempotente_na_reabertura.sql`), nunca mais e
-- revista. A tela de aprovacao (`src/hooks/useCommissions.ts`) lista tudo
-- que esta `pending` igualmente, entao uma comissao sobre venda cancelada,
-- com valor alterado ou excluida aparece como qualquer outra.
--
-- CAUSA RAIZ
-- A comissao e criada por evento (fechamento da venda) e nunca revista
-- depois, mesmo quando o fato que a gerou muda.
--
-- CAMINHO ESCOLHIDO (o mais seguro, como o plano recomenda)
-- Nao apagar nem alterar a comissao em silencio: apenas SINALIZAR. Duas
-- colunas novas em `commissions`:
--   needs_review  boolean — true quando a venda associada mudou depois que
--                  a comissao foi criada/recalculada.
--   review_reason text    — texto curto explicando o que mudou, para a tela
--                  de aprovacao mostrar ao gestor.
-- Um trigger em `sales` (AFTER UPDATE OF amount, status, deleted_at) marca
-- as comissoes do `sale_id` que ainda estejam `pending`/`approved`.
--
-- Por que so pending/approved (nao paid/cancelled):
--   - Respeita a etapa 066 (`20261201160000_fecha_transicoes_de_comissao_
--     paga_e_cancelada.sql`): comissao `paid` nao volta para pendente NEM
--     para revisao — dinheiro ja saiu, estorno e fluxo proprio (RPC
--     `transition_commission_status`, caminho paid -> cancelled).
--   - `cancelled` e historico financeiro (nao tocar, nao reabrir sozinho).
--   - Mesmo padrao ja adotado em `handle_sale_commissions()` (etapa 067),
--     que so recalcula `WHERE status IN ('pending', 'approved')`.
--
-- Por que o trigger ignora o evento de PRIMEIRO fechamento:
--   `tr_handle_sale_commissions` (nome ordena alfabeticamente antes de
--   `trg_flag_commission_for_review`, entao roda primeiro no mesmo evento)
--   CRIA a comissao exatamente quando a venda sai de um estado nao-terminal
--   para `completed`/`won`/`deal_status = 'completed'`. Sem excluir esse
--   caso, a comissao recem-criada nasceria ja sinalizada para revisao, o
--   que nao e o problema que esta etapa resolve (o problema e a venda
--   mudar DEPOIS que a comissao existe).
--
-- Nao inclui `cancelled -> apagar a comissao` (historico financeiro) nem
-- altera valor de comissao automaticamente (decisao de negocio do dono,
-- fora do escopo desta etapa — o gatilho so sinaliza).
--
-- Idempotente: ADD COLUMN IF NOT EXISTS, CREATE OR REPLACE FUNCTION,
-- DROP TRIGGER IF EXISTS + CREATE TRIGGER.

ALTER TABLE public.commissions
  ADD COLUMN IF NOT EXISTS needs_review boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS review_reason text;

COMMENT ON COLUMN public.commissions.needs_review IS
  'true quando a venda associada mudou (valor, status ou exclusao logica) depois que esta comissao foi criada/recalculada. Sinalizacao apenas — nunca altera status ou valor sozinho. Etapa 068 do plano de QA.';
COMMENT ON COLUMN public.commissions.review_reason IS
  'Motivo da sinalizacao em needs_review, para a tela de aprovacao exibir ao gestor.';

CREATE INDEX IF NOT EXISTS idx_commissions_needs_review
  ON public.commissions (needs_review)
  WHERE needs_review = true;

CREATE OR REPLACE FUNCTION private.flag_commission_for_review()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_reason text;
  v_is_first_close boolean;
BEGIN
  -- Evento de primeiro fechamento: handle_sale_commissions ainda vai criar
  -- a comissao nesta mesma transacao (ou ja criou, se o trigger dele correu
  -- antes pela ordem alfabetica) — nao sinalizar o nascimento da comissao
  -- como se fosse uma revisao necessaria.
  -- Mesma expressao de private.handle_sale_commissions() (etapa 067), de
  -- proposito: precisa concordar bit a bit com a condicao que cria a
  -- comissao, inclusive o NULL-propagation quando deal_status ainda nao
  -- existe (venda pre-etapa que nao tenha a coluna GENERATED populada).
  v_is_first_close := COALESCE(
    (NEW.status IN ('completed', 'won') OR NEW.deal_status = 'completed')
    AND (OLD.status NOT IN ('completed', 'won') AND OLD.deal_status != 'completed'),
    false
  );

  IF v_is_first_close THEN
    RETURN NEW;
  END IF;

  IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at AND NEW.deleted_at IS NOT NULL THEN
    v_reason := 'Venda excluída (soft delete) em ' || to_char(NEW.deleted_at, 'DD/MM/YYYY HH24:MI');
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    v_reason := 'Status da venda mudou de "' || OLD.status || '" para "' || NEW.status || '"';
  ELSIF NEW.amount IS DISTINCT FROM OLD.amount THEN
    v_reason := 'Valor da venda mudou de ' || OLD.amount::text || ' para ' || NEW.amount::text;
  END IF;

  IF v_reason IS NOT NULL THEN
    UPDATE public.commissions
       SET needs_review = true,
           review_reason = v_reason
     WHERE sale_id = NEW.id
       AND status IN ('pending', 'approved');
  END IF;

  RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION private.flag_commission_for_review() IS
  'Etapa 068 do plano de QA: sinaliza (needs_review + review_reason) a comissao pending/approved de uma venda quando amount, status ou deleted_at mudam, sem apagar ou alterar valor/status. Nao sinaliza o evento de primeiro fechamento (criacao da comissao).';

DROP TRIGGER IF EXISTS trg_flag_commission_for_review ON public.sales;
CREATE TRIGGER trg_flag_commission_for_review
  AFTER UPDATE OF amount, status, deleted_at ON public.sales
  FOR EACH ROW
  EXECUTE FUNCTION private.flag_commission_for_review();
