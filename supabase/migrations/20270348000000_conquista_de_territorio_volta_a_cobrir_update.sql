-- types-drift: pre-migration
-- Restaura o conserto de conquista de territorio que a 20261209050000 desfez.
--
-- CAUSA
-- Duas migrations resolveram o mesmo defeito em ordem invertida:
--   20261208540000 + 20261208541000  ->  trigger AFTER INSERT OR UPDATE OF
--       status, amount, salesperson_id; handler delega para
--       private.sincronizar_territorio(), que RECOMPUTA por SUM/COUNT.
--   20261209050000 (posterior)       ->  DROP + CREATE do trigger voltando a
--       "AFTER INSERT" e CREATE OR REPLACE do handler voltando ao ACUMULADOR
--       (total_revenue + NEW.amount). Por ser posterior, ela venceu.
--
-- Efeito medido em producao (usyxfpqlsspldubptrdl, 29/12/2026):
--   tgtype = 5 (row, INSERT) -> venda que vira ganha por UPDATE nao conquista;
--   private.sincronizar_territorio existe mas nao e chamada por ninguem;
--   a suite conquista_territorio_e_conversao_coaching_assertions.sql falha em
--   "tr_territory_conquest voltou a ser so AFTER INSERT".
-- Como o CRM grava a venda pending/negotiation/proposal e a fecha por UPDATE,
-- o caminho normal de venda nao conquista territorio nenhum.
--
-- A 20261209050000 justificou o AFTER INSERT dizendo que a funcao ACUMULA e que
-- disparar em UPDATE contaria a mesma venda duas vezes. Isso era verdade para a
-- funcao que a 20261208541000 ja havia substituido por recomputo; para o
-- recomputo, disparar a mais e inofensivo (o total e derivado, nao somado).
--
-- O que esta migration NAO faz: backfill das vendas ja gravadas. Territorio de
-- venda existente nao e recalculado aqui (escrita de dado em producao, decisao
-- do dono). O recompute diario da rotina de territorio cobre isso quando agir.

-- ============================================================================
-- (1) handler volta a ser casca fina sobre o nucleo unico
-- ============================================================================
DROP TRIGGER IF EXISTS tr_territory_conquest ON public.sales;
DROP FUNCTION IF EXISTS private.handle_territory_conquest();

CREATE FUNCTION private.handle_territory_conquest()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM private.sincronizar_territorio(COALESCE(NEW.territory_id, OLD.territory_id));
  RETURN COALESCE(NEW, OLD);
END;
$function$;

REVOKE ALL ON FUNCTION private.handle_territory_conquest() FROM PUBLIC;

DO $grant$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    GRANT EXECUTE ON FUNCTION private.handle_territory_conquest() TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION private.handle_territory_conquest() TO service_role;
  END IF;
END;
$grant$;

-- ============================================================================
-- (2) trigger cobre INSERT e as tres colunas que mudam o resultado
-- ============================================================================
-- Sem WHEN: a funcao tolera NEW/OLD nulos e sai cedo quando os dois
-- territory_id sao nulos, entao disparar a mais e barato e inofensivo. Com
-- WHEN em deal_status o trigger nao cobriria a troca de salesperson_id/amount
-- de uma venda ja ganha.
CREATE TRIGGER tr_territory_conquest
  AFTER INSERT OR UPDATE OF status, amount, salesperson_id ON public.sales
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_territory_conquest();