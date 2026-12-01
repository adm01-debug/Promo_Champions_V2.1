-- Credita XP de venda no SERVIDOR, terminando o que ficou pela metade.
--
-- NÃO APLICADA. Fica para o dono aprovar (AGENTS.md §5.8: DDL em produção).
--
-- ============================================================================
-- CAUSA
-- ============================================================================
-- `public.award_sale_xp(uuid)` existe, é idempotente (advisory lock por
-- sale_id + checagem em xp_history), valida o status ganho canônico
-- ('completed','won','closed') e já tem GRANT EXECUTE para service_role — o
-- caminho server-side foi PREVISTO e nunca foi ligado.
--
-- O único chamador da RPC hoje é o navegador:
--   src/hooks/salesRealtimeUtils.ts:99  (awardSaleXP)
--   src/hooks/sales/useSalesRealtime.ts:110
--   montado só em src/pages/Index.tsx:129
-- Ou seja: o XP só é creditado se alguém estiver com o dashboard aberto no
-- instante exato do INSERT. `grep -rn award_sale_xp supabase/functions` → 0.
-- Nenhum dos jobs de cron.job menciona XP.
--
-- O gatilho `auto_victory_post` (ligado, em public.sales) carrega a nota do
-- agente que parou no meio:
--   "NOTE: salespeople.xp / available_spins do not exist in this schema;
--    XP + spin reward is disabled here until that reward mechanism is
--    (re)wired to an actual column/table (e.g. xp_transactions, ...)"
-- A tabela que faltava existe hoje (xp_history + salesperson_xp). Esta
-- migration é o "(re)wire" que ficou pendente.
--
-- ============================================================================
-- ESTADO MEDIDO EM PRODUÇÃO (01/12/2026, usyxfpqlsspldubptrdl)
-- ============================================================================
--   public.xp_history                               ->   0 linhas
--   public.salesperson_xp                           ->   0 linhas
--   public.sales com status ganho                   -> 550 vendas
--   public.weekly_matchups status='finished'        ->  63 linhas
--   dessas, com winner_id preenchido                ->   0  (!)
--   public.salespeople is_active                    ->  12 vendedores
--
-- `public.resolve_weekly_matchups()` apura o vencedor somando `xp_amount` de
-- xp_history na semana. Com a tabela vazia, score_a = score_b = 0, winner_id
-- fica NULL e o prêmio de 250 XP nunca é pago: 63 duelos semanais seguidos
-- terminaram 0 a 0, de 07/09 a 23/11. Os crons weekly-matchmaking e
-- weekly-matchups-resolution rodaram com status 'succeeded' — o agendamento
-- funciona; o que falta é o PRODUTOR de XP.
--
-- Como a entrada de vendas é server-side (sync Bitrix24), sem este gatilho o
-- XP continuará zerado quando as vendas voltarem: não há navegador aberto no
-- instante do INSERT.
--
-- ============================================================================
-- DECISÃO DE PROJETO
-- ============================================================================
-- 1. AFTER (não BEFORE): award_sale_xp faz SELECT na própria linha; num BEFORE
--    INSERT a linha ainda não existe e a RPC levantaria 'Venda não encontrada'.
-- 2. Dispara em INSERT e em UPDATE OF status, porque a venda nasce 'pending' e
--    vira ganha depois — os dois caminhos existem no sistema.
-- 3. Falha de XP NÃO pode derrubar o registro da venda. award_sale_xp levanta
--    28000 quando não há nem JWT nem service_role (p.ex. job interno rodando
--    como postgres). Sem o EXCEPTION abaixo, esse caso abortaria o INSERT da
--    venda — trocaria um placar errado por perda de venda. O WARNING fica no
--    log do Postgres.
-- 4. Idempotência é da própria RPC (advisory lock + xp_history), então o
--    gatilho pode disparar mais de uma vez para a mesma venda sem creditar em
--    dobro.
--
-- NÃO INCLUÍDO DE PROPÓSITO: backfill das 550 vendas ganhas já existentes.
-- Creditar XP retroativo muda nível, liga e ranking de todo mundo de uma vez,
-- e redistribui 63 duelos já encerrados — isso é decisão de negócio do dono,
-- não de engenharia. O script está no fim, comentado, para ser rodado só se
-- ele pedir.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.trg_award_sale_xp()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Só quando a venda ESTÁ ganha e (nasceu ganha ou acabou de virar ganha).
  IF NEW.status IS NOT NULL
     AND NEW.status = ANY (ARRAY['completed', 'won', 'closed'])
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status)
  THEN
    BEGIN
      PERFORM public.award_sale_xp(NEW.id);
    EXCEPTION WHEN OTHERS THEN
      -- XP não vale derrubar o registro da venda (ver decisão 3 no topo).
      RAISE WARNING 'award_sale_xp falhou para a venda %: % (%)',
        NEW.id, SQLERRM, SQLSTATE;
    END;
  END IF;

  RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION public.trg_award_sale_xp() IS
  'Credita XP de venda no servidor chamando award_sale_xp. Idempotente pela '
  'própria RPC. Falha de XP vira WARNING: nunca aborta o INSERT/UPDATE da '
  'venda. Substitui a dependência do navegador em useSalesRealtime.ts:110.';

REVOKE ALL ON FUNCTION public.trg_award_sale_xp() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_award_sale_xp ON public.sales;

CREATE TRIGGER trg_award_sale_xp
  AFTER INSERT OR UPDATE OF status ON public.sales
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_award_sale_xp();

-- ============================================================================
-- PROVA A RODAR DEPOIS DE APLICAR (não altera dado de negócio)
-- ============================================================================
-- select now() as server_time,
--        (select count(*) from public.xp_history) as xp_antes;
--
-- -- Uma venda de teste, ganha, com vendedor real:
-- insert into public.sales (client_name, product_name, amount, status, salesperson_id)
-- values ('__teste_xp__', 'teste', 5000, 'won',
--         (select id from public.salespeople where is_active limit 1))
-- returning id;
--
-- -- Esperado: uma linha nova em xp_history com source_type='sale' e
-- -- xp_amount = floor(5000/1000) * SALE_PER_1000 (10 por padrão) = 50.
-- select xp_amount, source_type, source_id from public.xp_history
--  where source_id = '<id devolvido acima>';
--
-- -- Limpeza:
-- delete from public.sales where client_name = '__teste_xp__';
--
-- ============================================================================
-- BACKFILL RETROATIVO — SÓ SE O DONO PEDIR (muda ranking e nível de todos)
-- ============================================================================
-- do $$
-- declare v record;
-- begin
--   for v in select id from public.sales
--             where status = any (array['completed','won','closed'])
--             order by created_at
--   loop
--     perform public.award_sale_xp(v.id);
--   end loop;
-- end $$;
