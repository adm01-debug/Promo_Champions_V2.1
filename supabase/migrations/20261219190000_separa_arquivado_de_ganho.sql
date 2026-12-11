-- [Etapa 043 — 04-PLANO.md] Separa "Arquivado" de "Ganho".
--
-- Problema: a coluna "Arquivado" do quadro (src/hooks/usePipeline.ts) escrevia
-- literalmente status = 'closed' via transition_sale_status. 'closed' é um
-- alias de venda GANHA gravado pelo sync Bitrix24 (86 vendas em produção,
-- medidas em 01/12/2026 — ver supabase/functions/_shared/sale_status_won_lint_test.ts
-- e supabase/migrations/20261201103000_...sql) e tratado como fechamento em
-- toda a base: deal_status GENERATED (20261001220100_sales_status_canonico.sql:49),
-- trigger de comissão (private.handle_sale_commissions,
-- 20261013130000_comissao_regras_e_split_sdr.sql:33), crédito de XP
-- (20261201200000_credita_xp_de_venda_no_servidor.sql:82) e probabilidade de
-- estágio (stage_probabilities, 20261001220000_stage_probabilities.sql:44).
-- Arquivar um negócio pelo quadro disparava os três.
--
-- Correção: um status PRÓPRIO para arquivamento ('archived'), fora de
-- WON_SALE_STATUSES/deal_status='completed'/qualquer lista de "ganho". NÃO
-- reaproveita nem redefine 'closed' — esse valor continua sinônimo de ganho
-- (é dado real de integração; ver "Não tocar" da Etapa 043 em 04-PLANO.md).
-- Nenhuma linha existente é alterada por esta migration.
--
-- Medição do estrago (04-PLANO.md, Etapa 043, passo 1) pendente: esta sessão
-- não teve acesso a SQL de produção (gateway MCP e Management API
-- respondem "401 Invalid access token" — mesma limitação registrada em
-- docs/qa/04-PLANO.md, seção "Limitações do ambiente"). Antes do merge, o
-- dono deve rodar em produção:
--   SELECT count(*) FROM public.sales WHERE status = 'closed';
--   SELECT count(*) FROM public.commissions c JOIN public.sales s ON s.id = c.sale_id WHERE s.status = 'closed';
-- (não é bloqueio para esta migration — ela não toca nenhuma linha existente
-- e nenhum negócio será reclassificado automaticamente; é só o número que o
-- dono precisa ver antes de aprovar o merge.)
--
-- Verificado localmente contra Postgres 16 descartável (initdb/pg_ctl em
-- diretório temporário, replicando sales_status_check + status_transitions +
-- is_valid_status_transition do schema atual) — não contra produção. A
-- aplicação real depende do merge desta PR + auto-apply-migrations.yml.

-- 1) Novo valor aceito na constraint canônica de status.
ALTER TABLE public.sales DROP CONSTRAINT IF EXISTS sales_status_check;
ALTER TABLE public.sales ADD CONSTRAINT sales_status_check
  CHECK (status = ANY (ARRAY[
    'completed'::text, 'pending'::text, 'cancelled'::text, 'lead'::text,
    'qualified'::text, 'proposal'::text, 'negotiation'::text, 'closed'::text,
    'prospecting'::text, 'won'::text, 'lost'::text, 'archived'::text
  ]));

-- 2) Máquina de estados: estados abertos podem arquivar; arquivado pode
-- reabrir (mesmo padrão já usado para 'lost'/'closed' em
-- 20261001213000_status_transitions_state_machine.sql).
INSERT INTO public.status_transitions (entity, status_origem, status_destino)
SELECT 'sales', o.s, 'archived'
FROM (VALUES ('lead'), ('pending'), ('qualified'), ('proposal'), ('negotiation'), ('draft'), ('prospecting')) o(s)
ON CONFLICT DO NOTHING;

INSERT INTO public.status_transitions (entity, status_origem, status_destino)
SELECT 'sales', 'archived', d.d
FROM (VALUES ('lead'), ('qualified'), ('proposal'), ('negotiation'), ('cancelled')) d(d)
ON CONFLICT DO NOTHING;
