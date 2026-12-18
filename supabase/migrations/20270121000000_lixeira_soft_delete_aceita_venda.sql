-- Fecha a metade que faltou da Lixeira de vendas.
--
-- A migration 20261221007000_lixeira_aceita_vendas.sql acrescentou 'sales' à
-- allowlist de DUAS RPCs — o próprio cabeçalho dela diz "as duas RPCs da
-- Lixeira". São QUATRO. Estado em produção antes desta migration:
--
--   get_deleted_records      (supabase/schema.sql:20588)  aceita 'sales'  OK
--   restore_deleted_record   (supabase/schema.sql:25065)  aceita 'sales'  OK
--   soft_delete_record       (supabase/schema.sql:25805)  NÃO aceita      <-- aqui
--   hard_delete_record       (supabase/schema.sql:21535)  NÃO aceita      (fora do escopo, ver abaixo)
--
-- Efeito no negócio: a Lixeira LISTA e RESTAURA venda excluída, mas EXCLUIR
-- não passa pela RPC canônica — o front marca a exclusão com UPDATE direto em
-- src/services/salesService.ts:261-283, fora da guarda de admin/gestor e do
-- actor_mismatch que a RPC aplica. A funcionalidade existe, mas por fora.
--
-- Esta migration só acrescenta 'sales' à allowlist de soft_delete_record. O
-- resto da função é reproduzido byte a byte do dump em supabase/schema.sql
-- (:25787-25817): mesma assinatura, mesmo SECURITY DEFINER com
-- search_path = public (necessário para o UPDATE dinâmico passar pela RLS;
-- trocar para INVOKER quebraria a função — a regra de SECURITY INVOKER do
-- AGENTS.md §7 vale para função nova), mesma guarda de admin/gestor, mesmo
-- actor_mismatch, mesmas mensagens de erro, mesmo truncamento do motivo em 500.
--
-- `sales` tem as três colunas que o UPDATE dinâmico escreve:
--   supabase/schema.sql:4048  deleted_at
--   supabase/schema.sql:4049  deleted_by
--   supabase/schema.sql:4050  delete_reason
--
-- FORA DO ESCOPO, de propósito: `hard_delete_record` continua sem 'sales'.
-- Acrescentar lá daria poder NOVO de apagar venda em definitivo, sem volta —
-- decisão de negócio do dono (AGENTS.md §5.8), não de engenharia. O soft
-- delete, ao contrário, já acontece hoje; esta migration só o traz para dentro
-- da RPC que já tem as guardas.

CREATE OR REPLACE FUNCTION public.soft_delete_record(p_table_name text, p_record_id uuid, p_user_id uuid, p_reason text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sql text;
  v_actor uuid := auth.uid();
  v_affected integer;
BEGIN
  IF auth.role() <> 'service_role'
     AND (v_actor IS NULL OR NOT public.is_admin_or_manager(v_actor)) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF auth.role() <> 'service_role' AND p_user_id IS DISTINCT FROM v_actor THEN
    RAISE EXCEPTION 'actor_mismatch' USING ERRCODE = '42501';
  END IF;
  IF p_table_name NOT IN ('clients', 'activities', 'products', 'suppliers', 'teams', 'sales') THEN
    RAISE EXCEPTION 'unsupported_soft_delete_table' USING ERRCODE = '22023';
  END IF;

  v_sql := format(
    'UPDATE public.%I SET deleted_at = now(), deleted_by = $1, delete_reason = $2 WHERE id = $3 AND deleted_at IS NULL',
    p_table_name
  );
  EXECUTE v_sql USING COALESCE(v_actor, p_user_id), left(p_reason, 500), p_record_id;
  GET DIAGNOSTICS v_affected = ROW_COUNT;
  RETURN v_affected = 1;
END;
$function$;

COMMENT ON FUNCTION public.soft_delete_record(text, uuid, uuid, text) IS
  'Marca registro como excluído (deleted_at/deleted_by/delete_reason) nas '
  'tabelas da allowlist, com guarda de admin/gestor e actor_mismatch. '
  '''sales'' entrou em 20270121000000: a 20261221007000 ensinou a Lixeira a '
  'listar e restaurar venda, mas deixou de fora a RPC que exclui.';
