-- Asserções da migration 20261219630000 (status oficial do orçamento só no Champions).
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Rodado em Postgres descartável
-- (supabase/postgres:17.6.1.171 + supabase/schema.sql + migrations 20261219200000/365000/630000).
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/sync_quote_status_oficial_assertions.sql
BEGIN;
INSERT INTO salespeople (id, name) VALUES ('00000000-0000-0000-0000-0000000000a1','Vendedor Teste');
INSERT INTO external_seller_map (external_id, external_source, salesperson_id) VALUES ('V1','gift_store','00000000-0000-0000-0000-0000000000a1');
CREATE OR REPLACE FUNCTION pg_temp.sync(p_ext text, p_status text, p_total numeric DEFAULT 100) RETURNS jsonb
LANGUAGE sql AS $$
  SELECT public.sync_quote_from_webhook(
    p_ext, 'N-'||p_ext, 'Orçamento '||p_ext, null, 'Cliente Teste', 'compras@acme.com.br', null,
    'Vendedor', 'V1', p_status,
    CASE p_status WHEN 'draft' THEN 'lead' WHEN 'sent' THEN 'proposal' WHEN 'approved' THEN 'won'
                  WHEN 'rejected' THEN 'lost' ELSE 'closed' END,
    p_total, p_total, 0, 0, '[]'::jsonb, null, null,
    CASE WHEN p_status='sent' THEN now() END,
    CASE WHEN p_status='approved' THEN now() END,
    CASE WHEN p_status='rejected' THEN now() END,
    null, 'Produto');
$$;

DO $$
DECLARE r jsonb; q record; s record;
BEGIN
  -- 1) orçamento novo já "approved" no Gifts -> entra sent, venda em proposal
  r := pg_temp.sync('T1', 'approved');
  SELECT * INTO q FROM quotes WHERE external_quote_id='T1';
  SELECT * INTO s FROM sales WHERE id = q.sale_id;
  ASSERT q.status = 'sent', 'T1 status='||q.status;
  ASSERT q.approved_at IS NULL, 'T1 approved_at preenchido';
  ASSERT q.sent_at IS NOT NULL, 'T1 sent_at nulo';
  ASSERT s.status = 'proposal', 'T1 venda='||s.status;
  ASSERT r->>'status_aplicado' = 'sent' AND r->>'status_recebido'='approved', 'T1 retorno '||r::text;
  RAISE NOTICE 'OK 1 novo approved -> sent / venda proposal';

  -- 2) existente sent + Gifts manda approved -> fica sent, sem approved_at
  r := pg_temp.sync('T1', 'approved', 150);
  SELECT * INTO q FROM quotes WHERE external_quote_id='T1';
  ASSERT q.status='sent' AND q.approved_at IS NULL, 'T2 '||q.status;
  ASSERT q.total_value = 150, 'T2 total nao sincronizou';
  RAISE NOTICE 'OK 2 approved do Gifts ignorado, demais campos sincronizam';

  -- 3) existente sent + Gifts manda rejected -> fica sent, sem rejected_at
  r := pg_temp.sync('T1', 'rejected');
  SELECT * INTO q FROM quotes WHERE external_quote_id='T1';
  ASSERT q.status='sent' AND q.rejected_at IS NULL, 'T3 '||q.status;
  RAISE NOTICE 'OK 3 rejected do Gifts ignorado';

  -- 4) existente draft + Gifts manda sent -> sent (fluxo atual)
  r := pg_temp.sync('T4', 'draft');
  ASSERT (SELECT status FROM quotes WHERE external_quote_id='T4')='draft', 'T4 draft';
  r := pg_temp.sync('T4', 'sent');
  ASSERT (SELECT status FROM quotes WHERE external_quote_id='T4')='sent', 'T4 sent';
  RAISE NOTICE 'OK 4 draft -> sent continua';

  -- 5) aprovado no Champions + Gifts manda draft -> continua approved
  -- Simula orçamento aprovado no Champions. Com a guarda da RN-24
  -- (20261219640000) aprovar exige prova; aqui o foco é o sync, então a
  -- guarda sai só para montar o cenário.
  IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_quotes_guard_client_approval') THEN
    ALTER TABLE quotes DISABLE TRIGGER trg_quotes_guard_client_approval;
  END IF;
  UPDATE quotes SET status='approved', approved_at=now() WHERE external_quote_id='T4';
  IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_quotes_guard_client_approval') THEN
    ALTER TABLE quotes ENABLE TRIGGER trg_quotes_guard_client_approval;
  END IF;
  r := pg_temp.sync('T4', 'draft', 999);
  SELECT * INTO q FROM quotes WHERE external_quote_id='T4';
  ASSERT q.status='approved' AND q.approved_at IS NOT NULL, 'T5 '||q.status;
  ASSERT q.total_value=999, 'T5 total';
  RAISE NOTICE 'OK 5 approved no Champions nao regride pelo Gifts';

  -- 6) recusado no Champions + Gifts reenvia (sent) -> reabre
  UPDATE quotes SET status='rejected', rejected_at=now() WHERE external_quote_id='T1';
  r := pg_temp.sync('T1', 'sent');
  ASSERT (SELECT status FROM quotes WHERE external_quote_id='T1')='sent', 'T6';
  RAISE NOTICE 'OK 6 rejected pode ser reaberto pelo Gifts';

  -- 7) converted do Gifts em orçamento novo -> sent
  r := pg_temp.sync('T7', 'converted');
  ASSERT (SELECT status FROM quotes WHERE external_quote_id='T7')='sent', 'T7';
  RAISE NOTICE 'OK 7 converted do Gifts ignorado';
END $$;
ROLLBACK;
