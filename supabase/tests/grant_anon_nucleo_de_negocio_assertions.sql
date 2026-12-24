-- Etapa 029: impede que o grant anônimo volte nas tabelas já fechadas.
--
-- Causa raiz: as default privileges do Supabase no schema public concedem
-- SELECT/INSERT/UPDATE/DELETE a `anon` em toda tabela nova. Sem esta guarda,
-- as etapas 025, 026 e 027 se desfazem sozinhas com o tempo.
--
-- Este teste é um RATCHET, não um gate total: a allowlist abaixo cresce
-- conforme as etapas 028 e 191-198 forem fechando mais tabelas.
--
-- Medido no catálogo em 2026-12-24: das 438 tabelas de `public`, 437 não têm
-- NENHUM grant para `anon`; a única restante é `error_logs`, que expõe só
-- INSERT de propósito (o front anônimo grava o próprio erro) e tem leitura
-- presa a admin/admin_or_manager por policy. O event trigger
-- `revoga_anon_em_ddl_public` revoga `ALL` de `anon` em toda tabela nova de
-- `public`, qualquer que seja o papel criador.
--
-- pre-migration: SELECT CASE WHEN NOT has_table_privilege('anon', 'public.report_embed_tokens', 'SELECT') THEN 1 ELSE 0 END
--
-- Somente leitura.

DO $t$
DECLARE
  v_tabelas text[] := ARRAY[
    -- etapa 025: venda, cliente e dinheiro
    'sales',
    'clients',
    'client_portfolio',
    'commissions',
    'commission_bonus_awards',
    'salespeople',
    'sales_goals',
    'user_roles',
    -- etapa 026: orçamento e pedido
    'quotes',
    'quote_items',
    'quotes_inbound',
    'quote_sync_inbound_log',
    'quote_conversion_audit',
    'orders',
    'order_items',
    'order_status_events',
    'report_embed_tokens',
    -- etapa 027: segredo e configuração sensível
    '_internal_secrets',
    'daily_challenge_rotations'
  ];
  v_tabela text;
  v_reabertas text[] := '{}';
BEGIN
  FOREACH v_tabela IN ARRAY v_tabelas LOOP
    -- A tabela precisa existir: se sumiu, o teste perdeu o objeto que protege.
    IF to_regclass('public.' || v_tabela) IS NULL THEN
      RAISE EXCEPTION 'tabela_protegida_desapareceu: public.%', v_tabela;
    END IF;

    IF has_table_privilege('anon', 'public.' || v_tabela, 'SELECT')
       OR has_table_privilege('anon', 'public.' || v_tabela, 'INSERT')
       OR has_table_privilege('anon', 'public.' || v_tabela, 'UPDATE')
       OR has_table_privilege('anon', 'public.' || v_tabela, 'DELETE') THEN
      v_reabertas := v_reabertas || v_tabela;
    END IF;

    -- O fechamento é só do papel anônimo: usuário logado e serviço precisam
    -- continuar com acesso, senão a correção quebra as telas.
    IF v_tabela NOT IN ('_internal_secrets', 'daily_challenge_rotations') THEN
      IF NOT has_table_privilege('authenticated', 'public.' || v_tabela, 'SELECT') THEN
        RAISE EXCEPTION 'grant_de_authenticated_foi_removido_em_%', v_tabela;
      END IF;
    END IF;

    IF NOT has_table_privilege('service_role', 'public.' || v_tabela, 'SELECT') THEN
      RAISE EXCEPTION 'grant_de_service_role_foi_removido_em_%', v_tabela;
    END IF;
  END LOOP;

  IF array_length(v_reabertas, 1) > 0 THEN
    RAISE EXCEPTION 'grant_anonimo_voltou_em: %', array_to_string(v_reabertas, ', ');
  END IF;

  -- Segredos também não podem ficar com usuário logado.
  IF has_table_privilege('authenticated', 'public._internal_secrets', 'SELECT') THEN
    RAISE EXCEPTION 'authenticated_ainda_le_internal_secrets';
  END IF;
END
$t$;
