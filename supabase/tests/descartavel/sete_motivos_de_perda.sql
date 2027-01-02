-- SO EM BANCO DESCARTAVEL (cria venda e orcamento de teste). Nao entra no
-- run-sql-tests.sh, que roda contra producao.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270330000000_sete_motivos_de_perda_no_banco.sql
--   psql <url> -f supabase/migrations/20270339000000_orcamento_vencido_sai_com_motivo.sql
--   psql <url> -f supabase/migrations/20270430000000_motivo_de_perda_em_todo_orcamento_perdido.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/sete_motivos_de_perda.sql
BEGIN;
CREATE FUNCTION pg_temp.logar(p uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true),
         set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true),
         set_config('request.jwt.claim.role', CASE WHEN p IS NULL THEN 'service_role' ELSE 'authenticated' END, true);
$$;
CREATE FUNCTION pg_temp.deve_falhar(p_sql text, p_trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE p_sql;
  EXCEPTION WHEN OTHERS THEN
    IF position(p_trecho IN SQLERRM) = 0 THEN
      RAISE EXCEPTION 'erro inesperado em [%]: %', p_sql, SQLERRM;
    END IF;
    RETURN;
  END;
  RAISE EXCEPTION 'deveria ter falhado: %', p_sql;
END $$;

INSERT INTO auth.users (id, email) VALUES ('a0000000-0000-4000-8000-000000000001', 'vend1@teste.local');
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Vendedor 1', 'a0000000-0000-4000-8000-000000000001');
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'Cliente', 'Caneta', 100, 'proposal', 'b0000000-0000-4000-8000-000000000001');
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, sale_id) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'Cliente', 'Orc', 100, 'sent', 'b0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000001');

SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
-- rejeitar sem motivo, ou com texto livre, nao passa
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'rejected' WHERE id = 'd0000000-0000-4000-8000-000000000001'$$, 'MOTIVO_DE_PERDA_INVALIDO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'rejected', rejection_reason = 'caro' WHERE id = 'd0000000-0000-4000-8000-000000000001'$$, 'MOTIVO_DE_PERDA_INVALIDO');
SELECT pg_temp.deve_falhar($$UPDATE public.sales SET loss_reason = 'caro' WHERE id = 'c0000000-0000-4000-8000-000000000001'$$, 'MOTIVO_DE_PERDA_INVALIDO');
-- cada um dos 7 grava na venda
DO $$ DECLARE m text; BEGIN
  FOREACH m IN ARRAY ARRAY['Valor','Prazo','Atendimento','Desistiu da compra','Perdeu para concorrente','Sem resposta','Sem estoque/produto'] LOOP
    UPDATE public.sales SET loss_reason = m WHERE id = 'c0000000-0000-4000-8000-000000000001';
  END LOOP;
  UPDATE public.sales SET loss_reason = NULL WHERE id = 'c0000000-0000-4000-8000-000000000001';
END $$;
-- rejeitar com motivo novo grava e o motivo chega na venda
UPDATE public.quotes SET status = 'rejected', rejection_reason = 'Sem estoque/produto' WHERE id = 'd0000000-0000-4000-8000-000000000001';
DO $$ BEGIN
  IF (SELECT loss_reason FROM public.sales WHERE id = 'c0000000-0000-4000-8000-000000000001') IS DISTINCT FROM 'Sem estoque/produto' THEN
    RAISE EXCEPTION 'motivo do orcamento nao chegou na venda';
  END IF;
END $$;
-- integracao (sem usuario) nao e barrada, e linha antiga pode ser editada em outro campo
SELECT pg_temp.logar(NULL);
UPDATE public.sales SET loss_reason = 'texto antigo' WHERE id = 'c0000000-0000-4000-8000-000000000001';
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
UPDATE public.sales SET notes = 'obs' WHERE id = 'c0000000-0000-4000-8000-000000000001';
-- vencer sem resposta tambem e perda: motivo sai sozinho e chega na venda; o que ja havia fica
SELECT pg_temp.logar(NULL);
INSERT INTO public.sales (id, client_name, product_name, amount, status) VALUES
  ('c0000000-0000-4000-8000-000000000008', 'C', 'P', 10, 'proposal'),
  ('c0000000-0000-4000-8000-000000000009', 'C', 'P', 10, 'proposal');
INSERT INTO public.quotes (id, client_name, title, total_value, status, sent_at, sale_id, rejection_reason) VALUES
  ('d0000000-0000-4000-8000-000000000008', 'C', 'vence calado', 5000, 'sent', now(), 'c0000000-0000-4000-8000-000000000008', NULL),
  ('d0000000-0000-4000-8000-000000000009', 'C', 'vence com motivo', 5000, 'sent', now(), 'c0000000-0000-4000-8000-000000000009', 'Prazo');
UPDATE public.quotes SET status = 'expired' WHERE id IN
  ('d0000000-0000-4000-8000-000000000008', 'd0000000-0000-4000-8000-000000000009');
DO $$ BEGIN
  IF (SELECT string_agg(q.rejection_reason || '/' || s.loss_reason, ',' ORDER BY q.id)
        FROM public.quotes q JOIN public.sales s ON s.id = q.sale_id
       WHERE q.status = 'expired' AND q.title LIKE 'vence%') IS DISTINCT FROM 'Sem resposta/Sem resposta,Prazo/Prazo' THEN
    RAISE EXCEPTION 'orcamento vencido saiu sem motivo';
  END IF;
END $$;
-- Orcamento perdido SEM venda ligada: a perda so existe em quotes. E o que o
-- relatorio (useVendasPerdidas) passou a ler depois da E390. As duas linhas
-- abaixo provam que sem venda nao ha copia em sales e que o motivo fica no
-- orcamento, para o relatorio conseguir agrupar.
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by) VALUES
  ('d0000000-0000-4000-8000-000000000021', 'Sem venda', 'orfa rejeitada', 900, 'sent',
   'b0000000-0000-4000-8000-000000000001'),
  ('d0000000-0000-4000-8000-000000000022', 'Sem venda', 'orfa vencida', 900, 'sent',
   'b0000000-0000-4000-8000-000000000001');
UPDATE public.quotes SET status = 'rejected', rejection_reason = 'Perdeu para concorrente'
 WHERE id = 'd0000000-0000-4000-8000-000000000021';
UPDATE public.quotes SET status = 'expired'
 WHERE id = 'd0000000-0000-4000-8000-000000000022';
DO $$ BEGIN
  IF (SELECT count(*) FROM public.quotes
       WHERE id IN ('d0000000-0000-4000-8000-000000000021','d0000000-0000-4000-8000-000000000022')
         AND sale_id IS NOT NULL) <> 0 THEN
    RAISE EXCEPTION 'orcamento orfao ganhou venda';
  END IF;
  IF (SELECT string_agg(rejection_reason, ',' ORDER BY id) FROM public.quotes
       WHERE id IN ('d0000000-0000-4000-8000-000000000021','d0000000-0000-4000-8000-000000000022'))
     IS DISTINCT FROM 'Perdeu para concorrente,Sem resposta' THEN
    RAISE EXCEPTION 'motivo do orcamento orfao nao ficou gravado';
  END IF;
END $$;


-- ── E390 (20270430000000): motivo obrigatorio pra TODA sessao, inclusive sem
-- usuario logado (integracao/Gifts), e a trava da venda de orcamento indo para
-- Perdido pelo caminho canonico (transition_sale_status) e pelo lote.
-- Texto vazio/espacos e tratado como sem motivo.
SELECT pg_temp.logar(NULL);
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'rejected', rejection_reason = '' WHERE id = 'd0000000-0000-4000-8000-000000000001'$$, 'MOTIVO_DE_PERDA_INVALIDO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'rejected', rejection_reason = '   ' WHERE id = 'd0000000-0000-4000-8000-000000000001'$$, 'MOTIVO_DE_PERDA_INVALIDO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'rejected', rejection_reason = NULL WHERE id = 'd0000000-0000-4000-8000-000000000001'$$, 'MOTIVO_DE_PERDA_INVALIDO');
-- Venda de orcamento indo para Perdido via RPC: sem motivo ou motivo fora da lista nao passa.
SELECT pg_temp.deve_falhar($$SELECT public.transition_sale_status('c0000000-0000-4000-8000-000000000001', 'lost')$$, 'MOTIVO_DE_PERDA_INVALIDO');
SELECT pg_temp.deve_falhar($$SELECT public.transition_sale_status('c0000000-0000-4000-8000-000000000001', 'lost', NULL, NULL, 'caro')$$, 'MOTIVO_DE_PERDA_INVALIDO');
DO $$ BEGIN
  IF (SELECT status FROM public.sales WHERE id = 'c0000000-0000-4000-8000-000000000001') IS DISTINCT FROM 'proposal' THEN
    RAISE EXCEPTION 'a recusa nao manteve a situacao: venda saiu de proposal';
  END IF;
END $$;
-- Com motivo da lista passa e o motivo e gravado junto com a transicao.
UPDATE public.sales SET loss_reason = NULL WHERE id = 'c0000000-0000-4000-8000-000000000001';
SELECT public.transition_sale_status('c0000000-0000-4000-8000-000000000001', 'lost', NULL, NULL, 'Valor');
DO $$ BEGIN
  IF (SELECT status || '/' || COALESCE(loss_reason, '') FROM public.sales WHERE id = 'c0000000-0000-4000-8000-000000000001')
     IS DISTINCT FROM 'lost/Valor' THEN
    RAISE EXCEPTION 'a transicao com motivo nao gravou lost/Valor';
  END IF;
END $$;
-- Reabrir (lost -> proposal) e perder de novo: a entrada em Perdido continua cobrando o
-- motivo (sem motivo e recusado); com motivo valido a venda e UMA so e fica com um dos 7.
SELECT public.transition_sale_status('c0000000-0000-4000-8000-000000000001', 'proposal');
SELECT pg_temp.deve_falhar($$SELECT public.transition_sale_status('c0000000-0000-4000-8000-000000000001', 'lost')$$, 'MOTIVO_DE_PERDA_INVALIDO');
SELECT public.transition_sale_status('c0000000-0000-4000-8000-000000000001', 'lost', NULL, NULL, 'Prazo');
DO $$ BEGIN
  IF (SELECT count(*) FROM public.sales WHERE id = 'c0000000-0000-4000-8000-000000000001') <> 1
     OR (SELECT loss_reason FROM public.sales WHERE id = 'c0000000-0000-4000-8000-000000000001')
        NOT IN ('Valor','Prazo','Atendimento','Desistiu da compra','Perdeu para concorrente','Sem resposta','Sem estoque/produto') THEN
    RAISE EXCEPTION 'segunda perda deveria manter 1 venda com um dos 7 motivos';
  END IF;
END $$;
-- Lote: mesma cobranca, venda a venda. Zera o motivo para o lote gravar o dele.
UPDATE public.sales SET loss_reason = NULL WHERE id = 'c0000000-0000-4000-8000-000000000001';
SELECT public.transition_sale_status('c0000000-0000-4000-8000-000000000001', 'proposal');
DO $$ DECLARE r record; BEGIN
  SELECT * INTO r FROM public.bulk_transition_sale_status(ARRAY['c0000000-0000-4000-8000-000000000001'::uuid], 'lost');
  IF r.p_updated <> 0 OR NOT (r.p_skipped::text LIKE '%MOTIVO_DE_PERDA_INVALIDO%') THEN
    RAISE EXCEPTION 'lote sem motivo deveria recusar a venda; veio updated=% skipped=%', r.p_updated, r.p_skipped;
  END IF;
END $$;
DO $$ DECLARE r record; BEGIN
  SELECT * INTO r FROM public.bulk_transition_sale_status(ARRAY['c0000000-0000-4000-8000-000000000001'::uuid], 'lost', 'Atendimento');
  IF r.p_updated <> 1 OR jsonb_array_length(r.p_skipped) <> 0 THEN
    RAISE EXCEPTION 'lote com motivo deveria mover 1; veio updated=% skipped=%', r.p_updated, r.p_skipped;
  END IF;
  IF (SELECT status || '/' || COALESCE(loss_reason, '') FROM public.sales WHERE id = 'c0000000-0000-4000-8000-000000000001')
     IS DISTINCT FROM 'lost/Atendimento' THEN
    RAISE EXCEPTION 'lote com motivo nao gravou lost/Atendimento';
  END IF;
END $$;
-- Gravacao direta em sales (service_role / sessao de sistema) indo para Perdido sem motivo
-- tambem e barrada quando ha orcamento ligado -- por qualquer sessao.
SELECT pg_temp.logar(NULL);
SELECT pg_temp.deve_falhar($$UPDATE public.sales SET status = 'lost' WHERE id = 'c0000000-0000-4000-8000-000000000009'$$, 'MOTIVO_DE_PERDA_INVALIDO');
SELECT pg_temp.logar('a0000000-0000-4000-8000-000000000001');
SELECT pg_temp.deve_falhar($$UPDATE public.sales SET status = 'lost' WHERE id = 'c0000000-0000-4000-8000-000000000009'$$, 'MOTIVO_DE_PERDA_INVALIDO');
SELECT pg_temp.logar(NULL);
-- Venda sem orcamento ligado continua indo para Perdido (nao ha motivo a escolher).
INSERT INTO public.sales (id, client_name, product_name, amount, status) VALUES
  ('c0000000-0000-4000-8000-000000000030', 'Sem orcamento', 'P', 10, 'proposal');
SELECT public.transition_sale_status('c0000000-0000-4000-8000-000000000030', 'lost');
UPDATE public.sales SET status = 'proposal' WHERE id = 'c0000000-0000-4000-8000-000000000030';
UPDATE public.sales SET status = 'lost' WHERE id = 'c0000000-0000-4000-8000-000000000030';
-- Historico: linha antiga ja perdida sem motivo continua intocada e pode ser
-- editada em outro campo; a cobranca so acontece na ENTRADA em Perdido.
INSERT INTO public.sales (id, client_name, product_name, amount, status) VALUES
  ('c0000000-0000-4000-8000-000000000031', 'Antiga', 'P', 10, 'lost');
UPDATE public.sales SET notes = 'obs antiga' WHERE id = 'c0000000-0000-4000-8000-000000000031';
DO $$ BEGIN
  IF (SELECT status || '/' || COALESCE(loss_reason, 'sem motivo') FROM public.sales WHERE id = 'c0000000-0000-4000-8000-000000000031')
     IS DISTINCT FROM 'lost/sem motivo' THEN
    RAISE EXCEPTION 'historico de perda antiga foi alterado';
  END IF;
END $$;
DO $$ BEGIN RAISE NOTICE 'OK sete_motivos_de_perda'; END $$;
ROLLBACK;
