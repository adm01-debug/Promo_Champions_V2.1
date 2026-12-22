-- public.deal_outcomes nunca recebeu escrita do produto.
--
-- Doze leitores dependem dela -- Win/Loss (src/hooks/useWinLossAnalysis.ts:38),
-- competencias (src/hooks/useCompetencyData.ts:33), linha do tempo do negocio
-- (src/hooks/useDealTimeline.ts:65), coaching do vendedor
-- (src/hooks/sales/useSalespersonCoaching.ts:59), BI do closer
-- (src/hooks/bi/useBICloser.ts:163), comparativo e benchmark
-- (src/hooks/usePerformanceComparison.ts:74, src/hooks/useSelfBenchmark.ts:41),
-- ICP (src/components/icp/ICPPerformanceChart.tsx:24) e quatro edge functions
-- (next-best-action, sales-assistant-chat, deal-probability,
-- salesperson-coaching) -- e o unico INSERT do repositorio estava em
-- scripts/seed-deal-outcomes.ts:51, um script de semente fora do app.
--
-- A escrita estava prevista no desenho desde sempre: a policy "Users can insert
-- own outcomes" (supabase/schema.sql:30169) existe e nunca teve quem a usasse.
-- Faltava o PRODUTOR, nao tela.
--
-- POR QUE GATILHO, E NAO REMENDO DE TELA
-- O fechamento entra por tres caminhos: cartao unico do kanban
-- (src/components/pipeline/PipelineBoard.tsx:401), lote do kanban
-- (src/hooks/useBulkTransitionSales.ts:64) e qualquer chamada de
-- transition_sale_status ou integracao que mova sales.status. Gravar na tela
-- cobriria um caminho e deixaria os outros dois fora.
--
-- POR QUE DISPARA TAMBEM EM loss_reason
-- O dialogo do motivo "abre depois da transicao" (comentario do proprio
-- PipelineBoard.tsx:401): quando o cartao cai em Perdido o status ja mudou e o
-- motivo ainda e nulo; a gravacao do motivo que vem a seguir mexe so em
-- loss_reason/competitor_name/notes (montarAtualizacao,
-- src/components/pipeline/motivoDePerda.ts:112-116), sem tocar status. Um
-- gatilho apenas em status registraria "Nao informado" e nunca mais corrigiria
-- -- exatamente o numero sem lastro que esta tabela ja tem hoje.
--
-- POR QUE AFTER
-- deal_status e coluna GENERATED a partir de status (supabase/schema.sql:1899)
-- e so tem valor em gatilho AFTER. Ela ja resolve o vocabulario de status de
-- qualquer pipeline: 'completed' cobre completed/won/closed e 'lost' cobre
-- lost/cancelled. Mesma leitura usada por tg_winloss_enqueue_from_sale.
--
-- POR QUE SECURITY DEFINER
-- Pelo mesmo motivo de tg_winloss_enqueue_from_sale: a RLS de deal_outcomes
-- barra INSERT com EXCEPTION (nao com filtro, como no SELECT), entao venda sem
-- vendedor, ou fechada por quem nao e o dono, derrubaria o UPDATE da venda
-- inteira. O bloco EXCEPTION no fim garante que registrar o desfecho nunca
-- impeca fechar a venda -- a falha fica como WARNING no log do Postgres, mesma
-- decisao do gatilho de outbox de win/loss e do de XP (20261201200000).
--
-- UMA LINHA POR (sale_id, outcome)
-- Os leitores contam linhas para taxa de ganho e para o agrupamento por motivo;
-- duplicata viraria numero errado. Por isso o UPDATE-entao-INSERT (e nao
-- ON CONFLICT): a tabela nao tem indice unico em (sale_id, outcome) e criar um
-- agora falharia se a semente ja tiver deixado par repetido em producao.
--
-- Reabriu (saiu de ganho/perdido): a linha de desfecho e removida, senao o
-- negocio reaberto continuaria contando como perdido nos relatorios -- mesma
-- decisao de trg_sales_stamp_closed_at, que limpa closed_at na reabertura.
--
-- Idempotente.

CREATE OR REPLACE FUNCTION private.registra_desfecho_da_venda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_outcome text;
  v_reason text;
  v_notes text;
BEGIN
  v_outcome := CASE NEW.deal_status
                 WHEN 'completed' THEN 'won'
                 WHEN 'lost'      THEN 'lost'
                 ELSE NULL
               END;

  -- Saiu de um status terminal: o desfecho anterior deixou de valer.
  IF v_outcome IS NULL THEN
    IF TG_OP = 'UPDATE' THEN
      DELETE FROM public.deal_outcomes WHERE sale_id = NEW.id;
    END IF;
    RETURN NEW;
  END IF;

  -- Venda em lixeira (soft delete) nao vira desfecho.
  IF NEW.deleted_at IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- Vocabulario que win_loss_analyses ja usa para o que nao foi classificado:
  -- perda sem motivo = 'Nao informado'; ganho = 'Nao classificado', porque o
  -- produto nao pergunta o motivo do ganho em lugar nenhum. Inventar um rotulo
  -- de ganho aqui seria dado falso no relatorio.
  IF v_outcome = 'lost' THEN
    v_reason := COALESCE(NULLIF(btrim(NEW.loss_reason), ''), 'Não informado');
  ELSE
    v_reason := 'Não classificado';
  END IF;

  v_notes := NULLIF(btrim(COALESCE(NEW.notes, '')), '');

  UPDATE public.deal_outcomes
     SET reason = v_reason,
         notes = v_notes,
         salesperson_id = NEW.salesperson_id
   WHERE sale_id = NEW.id
     AND outcome = v_outcome;

  IF NOT FOUND THEN
    INSERT INTO public.deal_outcomes (sale_id, salesperson_id, outcome, reason, notes)
    VALUES (NEW.id, NEW.salesperson_id, v_outcome, v_reason, v_notes);
  END IF;

  -- Ganhou depois de ter sido perdido (ou o contrario): so um desfecho vale.
  DELETE FROM public.deal_outcomes
   WHERE sale_id = NEW.id
     AND outcome <> v_outcome;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'desfecho da venda % nao registrado: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$;

-- Funcao de trigger nao e chamavel pelo cliente (o disparo nao checa EXECUTE do
-- invocador): mesma higiene de 20270116000000, sem superficie de RPC.
REVOKE ALL ON FUNCTION private.registra_desfecho_da_venda() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.registra_desfecho_da_venda() TO service_role;

DROP TRIGGER IF EXISTS trg_registra_desfecho_da_venda ON public.sales;
CREATE TRIGGER trg_registra_desfecho_da_venda
  AFTER INSERT OR UPDATE OF status, loss_reason ON public.sales
  FOR EACH ROW EXECUTE FUNCTION private.registra_desfecho_da_venda();

COMMENT ON FUNCTION private.registra_desfecho_da_venda() IS
  'Registra em deal_outcomes o desfecho (won/lost) da venda a partir de sales.deal_status, cobrindo cartao unico, lote do kanban e integracoes. Dispara tambem em loss_reason porque o motivo e gravado depois da transicao.';
