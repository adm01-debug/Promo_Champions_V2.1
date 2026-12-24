-- types-drift: pre-migration
-- Alinha a constraint de `sales_outbox` entre o repositorio e producao.
--
-- Causa (docs/integracoes/outbox-kit-champions.md, secao 2): producao aceita
-- 'quarentena' e 'historico' alem dos quatro status originais, mas a alteracao
-- entrou por fora do ledger e a migration 20261211120000 so declara
-- pending/processing/delivered/dead. Consequencia: recriar a tabela (ou
-- reproduzir o repo em ambiente limpo) falha ou descarta as 241 linhas que
-- estao em 'quarentena' de proposito, esperando decisao do dono.
--
-- Nenhuma linha e tocada: so o CHECK muda. NOT VALID entra sem varrer a tabela
-- e VALIDATE confirma contra as linhas existentes sem bloquear escrita.

ALTER TABLE public.sales_outbox
  DROP CONSTRAINT IF EXISTS sales_outbox_status_check;

ALTER TABLE public.sales_outbox
  ADD CONSTRAINT sales_outbox_status_check
  CHECK (status = ANY (ARRAY['pending', 'processing', 'delivered', 'dead', 'quarentena', 'historico']::text[]))
  NOT VALID;

ALTER TABLE public.sales_outbox
  VALIDATE CONSTRAINT sales_outbox_status_check;