-- Fecha o execute de `anon` nas funcoes SECURITY DEFINER de trigger que
-- restaram abertas no banco (achado do hardening de 2027-01-04).
--
-- Todas as funcoes abaixo sao executadas pelo motor de trigger, nunca por RPC
-- do cliente (`src/` e `functions/` nao chamam nenhuma delas). Trigger roda com
-- os privilegios do DONO da tabela, entao o REVOKE nao muda o comportamento de
-- escrita: apenas remove a possibilidade de um visitante chamar a funcao pela
-- API REST com os privilegios do definer.
--
-- FORA deste lote, de proposito: os helpers de identidade (is_admin_or_manager,
-- get_current_salesperson_id, get_user_role, has_role, is_country_blocked,
-- is_email_opted_out). Mantem EXECUTE para anon porque sao avaliados dentro de
-- policies aplicadas a PUBLIC; revogar trocaria um retorno benigno (false) por
-- erro 42501. Esta decisao esta registrada em
-- 20261001203300_deny_dead_tables_revoke_anon_grants.sql e continua valendo.
DO $$
DECLARE
  fn text;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'registrar_versao_cadencia',
    'incrementar_versao_cadencia_por_passo',
    'registrar_historico_excecao',
    'tg_credit_enqueue_from_order',
    'tg_order_marca_primeira_venda',
    'tg_sales_outbox_from_order',
    'tg_supply_enqueue_from_order_item',
    'tg_webhook_outbox_from_approval',
    'tg_webhook_outbox_from_client',
    'tg_webhook_outbox_from_sale',
    'tg_webhook_outbox_from_task',
    'tg_winloss_enqueue_from_sale',
    'channel_credentials_limpa_segredos',
    'auto_enroll_quote_cadence',
    'auto_pause_cadence_on_response'
  ]
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM public, anon', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated, service_role', fn);
  END LOOP;
END
$$;
