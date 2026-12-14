-- RECONCILIAÇÃO RETROATIVA (sem DDL novo em produção).
--
-- A mudança já está em produção: ledger supabase_migrations.schema_migrations
-- tem a linha version='20261220002600'
-- name='20261220002600_taxa_mensal_por_vendedor_e_fonte_unica_de_regra', com
-- `statements` NULL (texto original da migration não ficou gravado). Este
-- arquivo documenta o estado atual via introspecção do catálogo
-- (pg_get_functiondef, information_schema.routine_privileges, medidos em
-- 2026-12-13), não foi possível recuperar o DDL textual original.
--
-- OBJETOS IDENTIFICADOS:
--
--   A "fonte única de regra" (private.fn_commission_rule_for) já existe no
--   banco e já está documentada em
--   supabase/migrations/20261219660000_comissao_sem_regra_vai_para_revisao.sql
--   (reconciliação de outra versão do ledger, também com `statements` NULL).
--   Essa função já inclui a etapa de "taxa mensal por vendedor"
--   (public.salesperson_commission_configs como override por mês, vencendo
--   as regras genéricas de public.commission_rules) — não é redefinida aqui
--   para não duplicar/arriscar divergir do que já está committado.
--
--   O que esta versão (20261220002600) acrescenta e que NÃO aparece em
--   nenhum outro arquivo do repo — confirmado por busca textual em todo
--   supabase/migrations/ — são os dois wrappers públicos que expõem essa
--   fonte única como RPC para a aplicação:
--
--   (a) public.fn_commission_rate_for — taxa efetiva (percentage) de um
--       vendedor, dado categoria/valor/mês; delega 100% para
--       private.fn_commission_rule_for.
--
--   (b) public.fn_commission_rates_for_salespeople — mesma resolução em lote
--       para uma lista de vendedores (uso esperado: painel do gestor
--       listando a taxa vigente de cada vendedor do time).
--
--   Ambas SECURITY DEFINER (confirmado ao vivo via pg_get_functiondef, não
--   suposição) — necessário porque o schema `private` só tem USAGE para
--   postgres/service_role (information_schema não lista grant para
--   authenticated) e as tabelas-fonte (commission_rules,
--   salesperson_commission_configs) não são de leitura livre pelo vendedor
--   comum; a função expõe só a taxa calculada, nunca as linhas cruas.
--   `SET search_path TO 'public'` mitiga sequestro de search_path, igual às
--   demais SECURITY DEFINER do projeto.
--
--   Nenhuma tabela nova. Nenhuma duplicata encontrada: a varredura por
--   tabelas com nome parecido não achou outra fonte de taxa de comissão
--   além de commission_rules + salesperson_commission_configs, ambas já
--   unificadas dentro de private.fn_commission_rule_for.

CREATE OR REPLACE FUNCTION public.fn_commission_rate_for(p_salesperson_id uuid, p_category text DEFAULT NULL::text, p_amount numeric DEFAULT 0, p_month date DEFAULT NULL::date)
 RETURNS numeric
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT r.percentage FROM private.fn_commission_rule_for(
    p_salesperson_id, p_category, p_amount, p_month
  ) AS r;
$function$;

GRANT EXECUTE ON FUNCTION public.fn_commission_rate_for(uuid, text, numeric, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_commission_rate_for(uuid, text, numeric, date) TO service_role;

CREATE OR REPLACE FUNCTION public.fn_commission_rates_for_salespeople(p_ids uuid[])
 RETURNS TABLE(salesperson_id uuid, rule_id uuid, percentage numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT i.id, r.rule_id, r.percentage
  FROM unnest(COALESCE(p_ids, ARRAY[]::uuid[])) AS i(id)
  LEFT JOIN LATERAL private.fn_commission_rule_for(i.id, NULL, 0, NULL) AS r ON true;
$function$;

GRANT EXECUTE ON FUNCTION public.fn_commission_rates_for_salespeople(uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_commission_rates_for_salespeople(uuid[]) TO service_role;
