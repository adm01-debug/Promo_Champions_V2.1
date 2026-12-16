-- EX-07: rejeitar um orçamento tem que gravar o motivo em sales.loss_reason,
-- não só em quotes.rejection_reason — senão a venda cancelada fica fora de
-- analyze-win-loss, ObjectionsLibraryPage e do webhook win/loss, que só leem
-- sales.loss_reason.
-- pre-migration: SELECT CASE WHEN position('rejection_reason' in pg_get_functiondef('public.sync_quote_to_sale_status()'::regprocedure)) > 0 THEN 1 ELSE 0 END
-- Somente leitura: não cria, altera nem apaga linha nenhuma. Qualquer divergência aborta.
DO $$
DECLARE
  v_def text;
BEGIN
  v_def := pg_get_functiondef('public.sync_quote_to_sale_status()'::regprocedure);

  -- 1. A gravação do motivo de rejeição em sales.loss_reason não pode sair
  --    de novo da função (regressão do EX-07).
  IF position('rejection_reason' IN v_def) = 0 THEN
    RAISE EXCEPTION 'sync_quote_to_sale_status_parou_de_gravar_loss_reason_na_rejeicao';
  END IF;

  -- 2. Só grava quando a rejeição é de orçamento (status = 'rejected'); não
  --    inventa motivo para 'expired', que não exige um (rejeicaoValida só
  --    cobra motivo para 'rejected').
  IF position('rejected' IN v_def) = 0 THEN
    RAISE EXCEPTION 'sync_quote_to_sale_status_sem_a_condicao_de_status_rejected';
  END IF;

  -- 3. Não sobrescreve um loss_reason que outro caminho (MotivoDePerdaDialog
  --    do /pipeline) já tenha gravado — a condição precisa checar NULL antes
  --    de escrever.
  IF position('loss_reason IS NULL' IN v_def) = 0 THEN
    RAISE EXCEPTION 'sync_quote_to_sale_status_sobrescreveria_loss_reason_existente';
  END IF;

  -- 4. Guarda-mestre contra downgrade de estado terminal (regressão do fix de
  --    20260718000001, que esta migration reescreve por inteiro): estado
  --    terminal ainda tem que ser protegido.
  IF position('completed' IN v_def) = 0 OR position('v_current_sale_status IN' IN v_def) = 0 THEN
    RAISE EXCEPTION 'sync_quote_to_sale_status_perdeu_a_protecao_de_estado_terminal';
  END IF;
END $$;
