-- Apagar um orçamento volta a funcionar: a prova da RN-24 e a cadência saem junto.
--
-- PROBLEMA
--   Desde a RN-24 (20261221050000) nenhum orçamento com prova de aprovação pode
--   ser apagado, por ninguém:
--     * quote_client_approval_evidence.quote_id -> quotes(id) ON DELETE RESTRICT
--       barra o DELETE em quotes; e
--     * `authenticated` só tem SELECT, INSERT em
--       quote_client_approval_evidence (a prova é imutável para usuário, por
--       desenho), então não há como apagar a prova antes.
--   Resultado: `update or delete on table "quotes" violates foreign key
--   constraint "quote_client_approval_evidence_quote_id_fkey"`, sem saída.
--
--   A mesma trava existe na cadência: trg_auto_enroll_quote_cadence cria
--   prospect_cadences quando o orçamento vai para 'sent'. A FK
--   prospect_cadences.quote_id -> quotes é CASCADE, mas os filhos dela
--   (cadence_tasks, cadence_ab_assignments) são RESTRICT e `authenticated` não
--   tem DELETE em prospect_cadences nem em cadence_tasks — o cascade morre no
--   meio com `update or delete on table "prospect_cadences" violates foreign
--   key constraint "cadence_tasks_prospect_cadence_id_fkey"`.
--
--   Quem bate nisso hoje: a suíte E2E quote-to-sale (cleanupQuote falha em todo
--   run, deixando orçamento de teste preso no banco) e a própria Lixeira/botão
--   "Excluir orçamento" do /orcamentos para qualquer orçamento já aprovado.
--
-- O QUE MUDA
--   Três FKs passam de RESTRICT para CASCADE, completando a cadeia de exclusão
--   do orçamento:
--     quotes
--       ├─ quote_items                     (já era CASCADE)
--       ├─ quote_client_approval_evidence  RESTRICT -> CASCADE
--       └─ prospect_cadences               (já era CASCADE)
--            ├─ cadence_tasks              RESTRICT -> CASCADE
--            └─ cadence_ab_assignments     RESTRICT -> CASCADE
--
--   NÃO afrouxa a RN-24 nem a RLS:
--     * ninguém ganha DELETE em quote_client_approval_evidence — a prova
--       continua imutável para `authenticated` (SELECT/INSERT só);
--     * a ação de CASCADE é executada pelo próprio Postgres, que não passa pelos
--       GRANTs nem pela RLS do chamador;
--     * quem pode apagar orçamento continua sendo só admin/gestor
--       (policy admin_delete_quotes em public.quotes);
--     * quotes.approval_evidence_id -> quote_client_approval_evidence(id)
--       segue RESTRICT: a prova não some enquanto houver orçamento vivo
--       apontando para ela. Na exclusão do orçamento não há conflito: a linha de
--       `quotes` é removida antes de o cascade apagar a prova, então o RESTRICT
--       não encontra referência.
--
-- DECISÃO (21/12/2026, sessão autorizada pelo dono a decidir como dev sênior)
--   Mantido o CASCADE: o botão "Excluir orçamento" já promete remoção
--   permanente e hoje falha para qualquer orçamento aprovado/enviado; o E2E
--   precisa limpar o que semeia. A prova de aprovação continua imutável para
--   `authenticated`, inalcançável por RLS e só some junto com o orçamento; o
--   arquivo do e-mail no bucket `quote-approval-evidence` permanece lá (storage
--   não participa de FK).
--
-- Rollback (volta ao estado de hoje, que trava a exclusão):
--   ALTER TABLE public.quote_client_approval_evidence
--     DROP CONSTRAINT quote_client_approval_evidence_quote_id_fkey,
--     ADD CONSTRAINT quote_client_approval_evidence_quote_id_fkey
--       FOREIGN KEY (quote_id) REFERENCES public.quotes(id) ON DELETE RESTRICT;
--   ALTER TABLE public.cadence_tasks
--     DROP CONSTRAINT cadence_tasks_prospect_cadence_id_fkey,
--     ADD CONSTRAINT cadence_tasks_prospect_cadence_id_fkey
--       FOREIGN KEY (prospect_cadence_id) REFERENCES public.prospect_cadences(id) ON DELETE RESTRICT;
--   ALTER TABLE public.cadence_ab_assignments
--     DROP CONSTRAINT cadence_ab_assignments_prospect_cadence_id_fkey,
--     ADD CONSTRAINT cadence_ab_assignments_prospect_cadence_id_fkey
--       FOREIGN KEY (prospect_cadence_id) REFERENCES public.prospect_cadences(id) ON DELETE RESTRICT;
--
-- Verificação depois de aplicar:
--   select conrelid::regclass as tabela, conname, confdeltype
--     from pg_constraint
--    where conname in ('quote_client_approval_evidence_quote_id_fkey',
--                      'cadence_tasks_prospect_cadence_id_fkey',
--                      'cadence_ab_assignments_prospect_cadence_id_fkey');
--   -- confdeltype tem de ser 'c' (cascade) nas três.
--   select now() as server_time;

-- ============================================================================
-- 1. Prova da RN-24 sai junto com o orçamento
-- ============================================================================
ALTER TABLE public.quote_client_approval_evidence
  DROP CONSTRAINT IF EXISTS quote_client_approval_evidence_quote_id_fkey;

ALTER TABLE public.quote_client_approval_evidence
  ADD CONSTRAINT quote_client_approval_evidence_quote_id_fkey
  FOREIGN KEY (quote_id) REFERENCES public.quotes(id) ON DELETE CASCADE;

-- ============================================================================
-- 2. Cadência do orçamento: tarefas e sorteio A/B saem com a inscrição
-- ============================================================================
ALTER TABLE public.cadence_tasks
  DROP CONSTRAINT IF EXISTS cadence_tasks_prospect_cadence_id_fkey;

ALTER TABLE public.cadence_tasks
  ADD CONSTRAINT cadence_tasks_prospect_cadence_id_fkey
  FOREIGN KEY (prospect_cadence_id) REFERENCES public.prospect_cadences(id) ON DELETE CASCADE;

ALTER TABLE public.cadence_ab_assignments
  DROP CONSTRAINT IF EXISTS cadence_ab_assignments_prospect_cadence_id_fkey;

ALTER TABLE public.cadence_ab_assignments
  ADD CONSTRAINT cadence_ab_assignments_prospect_cadence_id_fkey
  FOREIGN KEY (prospect_cadence_id) REFERENCES public.prospect_cadences(id) ON DELETE CASCADE;

-- ============================================================================
-- 3. Prova viva: a cadeia de CASCADE tem que existir em producao
-- ============================================================================
-- A suite supabase/tests/apagar_orcamento_leva_prova_e_cadencia_assertions.sql
-- confere as tres FKs (ON DELETE CASCADE). Ela se declara `-- pre-migration:`
-- e fica PULADA pelo runner ate esta migration ser aplicada.