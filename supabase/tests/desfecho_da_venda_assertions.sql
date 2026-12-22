-- pre-migration: SELECT CASE WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_registra_desfecho_da_venda' AND tgrelid = 'public.sales'::regclass AND NOT tgisinternal) THEN 1 ELSE 0 END
-- Produtor de public.deal_outcomes (migration 20270134000000).
--
-- A tabela tinha 12 leitores e nenhum escritor no app: o unico INSERT do
-- repositorio era scripts/seed-deal-outcomes.ts:51. O gatilho
-- trg_registra_desfecho_da_venda passa a registrar o desfecho a partir de
-- sales.deal_status.
--
-- O que esta suite protege, e por que cada item ja quebrou ou quebraria:
--   1. o gatilho precisa ser AFTER: deal_status e coluna GENERATED e so tem
--      valor depois do BEFORE (em BEFORE viria NULL e nada seria registrado);
--   2. precisa disparar tambem em loss_reason, nao so em status. O dialogo do
--      motivo "abre depois da transicao" (src/components/pipeline/PipelineBoard.tsx:401):
--      a linha nasce com "Nao informado" e e a segunda gravacao, so de
--      loss_reason, que corrige o motivo. Reduzir o gatilho a `OF status`
--      devolveria a tabela ao estado de hoje — motivo nenhum;
--   3. reabertura precisa apagar o desfecho, senao o negocio reaberto segue
--      contando como perdido nos relatorios;
--   4. os literais gravados ('won'/'lost') precisam continuar validos no CHECK
--      da tabela.
--
-- Somente leitura: prova pelo catalogo e pela definicao da funcao, sem tocar em
-- dado de producao (venda de teste dispararia comissao, XP, estoque e webhook).
DO $t$
DECLARE
  v_tgtype smallint;
  v_colunas text[];
  v_def text;
BEGIN
  SELECT t.tgtype,
         (SELECT array_agg(a.attname ORDER BY a.attname)
            FROM unnest(t.tgattr::smallint[]) AS col(attnum)
            JOIN pg_attribute a
              ON a.attrelid = t.tgrelid AND a.attnum = col.attnum)
    INTO v_tgtype, v_colunas
    FROM pg_trigger t
   WHERE t.tgrelid = 'public.sales'::regclass
     AND t.tgname = 'trg_registra_desfecho_da_venda'
     AND NOT t.tgisinternal;

  IF v_tgtype IS NULL THEN
    RAISE EXCEPTION 'gatilho_do_desfecho_sumiu_de_sales';
  END IF;

  -- bit 0 = FOR EACH ROW, bit 1 = BEFORE.
  IF (v_tgtype & 1) = 0 THEN
    RAISE EXCEPTION 'gatilho_do_desfecho_nao_e_for_each_row';
  END IF;
  IF (v_tgtype & 2) <> 0 THEN
    RAISE EXCEPTION 'gatilho_do_desfecho_virou_before_e_deal_status_chega_nulo';
  END IF;

  -- bit 2 = INSERT, bit 4 = UPDATE: venda que ja nasce fechada tambem conta.
  IF (v_tgtype & 4) = 0 OR (v_tgtype & 16) = 0 THEN
    RAISE EXCEPTION 'gatilho_do_desfecho_nao_cobre_insert_e_update';
  END IF;

  -- Lista de colunas vazia = UPDATE de qualquer coluna, que cobre os dois casos.
  -- Com lista, status e loss_reason precisam estar nela.
  IF v_colunas IS NOT NULL THEN
    IF NOT ('loss_reason' = ANY (v_colunas)) THEN
      RAISE EXCEPTION 'gatilho_do_desfecho_nao_dispara_em_loss_reason_motivo_ficaria_nao_informado';
    END IF;
    IF NOT ('status' = ANY (v_colunas)) THEN
      RAISE EXCEPTION 'gatilho_do_desfecho_nao_dispara_em_status';
    END IF;
  END IF;

  SELECT pg_get_functiondef('private.registra_desfecho_da_venda()'::regprocedure) INTO v_def;

  IF position('INSERT INTO public.deal_outcomes' in v_def) = 0 THEN
    RAISE EXCEPTION 'funcao_do_desfecho_nao_grava_em_deal_outcomes';
  END IF;
  IF position('UPDATE public.deal_outcomes' in v_def) = 0 THEN
    RAISE EXCEPTION 'funcao_do_desfecho_nao_corrige_o_motivo_gravado_antes';
  END IF;
  IF position('DELETE FROM public.deal_outcomes' in v_def) = 0 THEN
    RAISE EXCEPTION 'funcao_do_desfecho_nao_limpa_a_linha_na_reabertura';
  END IF;

  -- Os dois literais que a funcao grava precisam passar no CHECK da tabela.
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.deal_outcomes'::regclass
       AND conname = 'deal_outcomes_outcome_check'
  ) THEN
    RAISE EXCEPTION 'check_de_outcome_sumiu_da_deal_outcomes';
  END IF;
END
$t$;
