-- Limpa de public.territories as linhas que nasceram de venda de teste.
--
-- CAUSA
-- Ate 20261208541000 o trigger `update_territories_on_sale` criava um
-- territorio por NOME a cada venda, com `COALESCE(product_name, category,
-- 'Outros')` (20260512174635_d8463aa2-20ec-4b60-afa0-3be56d306bca.sql:27-32).
-- Toda venda de teste E2E/probe deixou um territorio para tras. A medicao em
-- producao esta no cabecalho de 20261208541000_territorio_fonte_unica.sql:18-20:
-- "`sales` tem 42 territorios; 27 sao residuo de teste ('E2E Concurrent Won x5
-- · item x1', 'Prod E2E x1', 'probe'...)". Essa migration desligou o criador
-- (:211 DROP TRIGGER) mas declarou ":41 nenhuma alteracao de dado" — as linhas
-- continuam la.
--
-- EFEITO NA TELA
-- O mapa de territorios (src/components/territories/TerritoriesBoard.tsx via
-- src/hooks/useTerritories.ts) e o hub de otimizacao
-- (supabase/functions/territory-optimization/index.ts) leem public.territories.
-- Com o residuo dentro, as duas telas mostram mais lixo de teste do que
-- territorio real.
--
-- CRITERIO (nada de lista de nomes chumbada: tudo e provado em SQL na hora)
-- Uma linha de public.territories so e apagada quando as QUATRO condicoes
-- valem ao mesmo tempo:
--   1. nenhuma venda aponta para ela (public.sales.territory_id);
--   2. nenhuma linha de public.territory_history aponta para ela — essencial,
--      porque a FK territory_history_territory_id_fkey e ON DELETE CASCADE e
--      apagar o territorio apagaria o historico de conquista em silencio;
--   3. o nome nao e nome de nenhum produto (public.products.name);
--   4. o nome nao e nenhuma categoria de produto (public.products.category).
-- 3 e 4 sao o que separa territorio real de residuo: todo nome em
-- public.territories veio de product_name/category de uma venda, e as vendas
-- de teste usaram nomes inventados que nao existem no catalogo.
--
-- SALVAGUARDAS
--   - aborta se o banco nao for o oficial (as 5 tabelas do CRM, AGENTS §7);
--   - aborta se mais de 35 linhas casarem o critério (producao tem ~42 no
--     total, das quais ~27 de residuo — acima de 35 o critério pegou algo que
--     nao devia e e melhor nao apagar nada);
--   - registra no log do apply-migration a contagem antes, os nomes no alvo
--     e a contagem depois. Esse log e a evidencia do que foi apagado.
--
-- Para ver o que seria apagado ANTES de mergear, rode o SELECT equivalente
-- (read-only) no banco oficial: esta no corpo da PR.

DO $$
DECLARE
  v_crm    integer;
  v_antes  integer;
  v_alvo   integer;
  v_depois integer;
  v_nomes  text;
BEGIN
  -- AGENTS §7: provar a identidade do banco antes de qualquer escrita.
  SELECT count(*) INTO v_crm
    FROM pg_tables
   WHERE schemaname = 'public'
     AND tablename IN (
       'sales', 'salespeople', 'email_bulk_drafts',
       'call_coaching_scorecards', 'cadence_enrollment_rules'
     );
  IF v_crm <> 5 THEN
    RAISE EXCEPTION
      'Banco errado: esperava as 5 tabelas do CRM em public, encontrei %. Nada foi apagado.',
      v_crm;
  END IF;

  CREATE TEMP TABLE _territorio_residuo ON COMMIT DROP AS
  SELECT t.id, t.name
    FROM public.territories t
   WHERE NOT EXISTS (
           SELECT 1 FROM public.sales s WHERE s.territory_id = t.id
         )
     AND NOT EXISTS (
           SELECT 1 FROM public.territory_history h WHERE h.territory_id = t.id
         )
     AND NOT EXISTS (
           SELECT 1 FROM public.products p WHERE p.name = t.name
         )
     AND NOT EXISTS (
           SELECT 1 FROM public.products p WHERE p.category = t.name
         );

  SELECT count(*) INTO v_antes FROM public.territories;
  SELECT count(*) INTO v_alvo  FROM _territorio_residuo;
  SELECT string_agg(name, ' | ' ORDER BY name) INTO v_nomes FROM _territorio_residuo;

  RAISE NOTICE 'territories antes: % linha(s); alvo da limpeza: % linha(s)', v_antes, v_alvo;
  RAISE NOTICE 'nomes no alvo: %', COALESCE(v_nomes, '(nenhum)');

  IF v_alvo > 35 THEN
    RAISE EXCEPTION
      'Limpeza abortada: % linhas casaram o critério (teto 35). Nada foi apagado — o critério precisa ser revisto antes.',
      v_alvo;
  END IF;

  DELETE FROM public.territories t
   USING _territorio_residuo r
   WHERE t.id = r.id;

  SELECT count(*) INTO v_depois FROM public.territories;
  RAISE NOTICE 'territories depois: % linha(s)', v_depois;
END
$$;
