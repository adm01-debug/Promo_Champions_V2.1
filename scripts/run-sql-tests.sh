#!/usr/bin/env bash
# Executor das suites SQL de RLS/contrato (supabase/tests/).
#
# Modos:
#   static — verificações que não precisam de banco:
#     1. gate de higiene de migrations (scripts/check-migrations.mjs, quando
#        presente no checkout — entregue pelo pacote db-migration-hygiene);
#     2. matriz de cobertura public × suite (scripts/sql-coverage-matrix.mjs),
#        escrita em sql-coverage-matrix.md para upload como artefato.
#   remote — executa as suites contra o banco real via psql. Requer o secret
#     SUPABASE_DB_URL (postgres://postgres:<senha>@db.<ref>.supabase.co:5432/postgres
#     — em CI, preferir a URL do pooler IPv4, aws-<regiao>.pooler.supabase.com,
#     pois runners GitHub não alcançam o host direto db.<ref> que é IPv6-only).
#     Sem o secret, ou com o banco inalcançável: imprime o comando manual e sai
#     0 (skip com ::warning::), nunca reprova por credencial/conectividade.
#
# Uso:
#   scripts/run-sql-tests.sh static
#   SUPABASE_DB_URL=postgres://... scripts/run-sql-tests.sh remote
#   scripts/run-sql-tests.sh all        # static + remote (se houver secret)
set -u

cd "$(dirname "$0")/.."
MODE="${1:-all}"
FAILED=0

static_checks() {
  echo "[sql-tests] static — higiene de migrations"
  if [ -f scripts/check-migrations.mjs ]; then
    if [ -n "${GITHUB_BASE_REF:-}" ]; then
      node scripts/check-migrations.mjs --base "origin/${GITHUB_BASE_REF}" || FAILED=1
    else
      node scripts/check-migrations.mjs || FAILED=1
    fi
  else
    echo "::warning::scripts/check-migrations.mjs ainda não existe neste checkout — gate de higiene pulado (chega com o pacote db-migration-hygiene)."
  fi

  echo "[sql-tests] static — matriz de cobertura public × suite"
  node scripts/sql-coverage-matrix.mjs --output sql-coverage-matrix.md || FAILED=1

  # Fase 3 do SEC-08 (:64): nenhuma funcao nova nasce com a service_role key
  # crua. E ratchet (comparado a scripts/service-role-baseline.json), nao gate
  # total: as 107 legadas seguem validas ate serem migradas uma a uma.
  echo "[sql-tests] static — service_role so via getServiceClient (ratchet)"
  node scripts/check-service-role-usage.mjs || FAILED=1
}

# Suites novas que cobram uma migration da propria PR nao podem ficar verdes aqui.
# Migrations so chegam a producao pelo auto-apply-migrations, depois do merge - o job
# roda na PR contra producao sem aplica-las. Essas suites declaram no cabecalho:
#   -- pre-migration: SELECT ... (query que devolve 0 enquanto a migration nao rodou)
# e o runner as pula com aviso enquanto a query devolver 0.
suite_aguarda_migration() {
  local file="$1"
  local query
  # Ancorado em '^-- pre-migration:' e SEM tolerar preenchimento antes dos dois
  # tracos: o cabecalho das suites cita a expressao "se declara pre-migration:"
  # no meio de uma frase de prosa, e um sed frouxo casava essa linha de
  # comentario, mandava texto nao-SQL para o psql, a query falhava e a suite
  # rodava mesmo assim ? o marcador nunca funcionou.
  query=$(sed -n 's/^-- pre-migration: *//p' "supabase/tests/$file" | head -1)
  [ -z "$query" ] && return 1
  local pronto
  pronto=$(psql "$SUPABASE_DB_URL" -tAc "$query" 2>/dev/null | tr -d '[:space:]')
  [ "$pronto" = "1" ] && return 1
  echo "[sql-tests] PULADO $file - a migration dele ainda nao esta em producao (so aplica apos merge)"
  return 0
}

remote_suite_psql() {
  # Suites que rodam inteiras dentro de transação própria ou toleram -f direto.
  local file="$1"; shift
  # Nao usar `suite_aguarda_migration "$file" && return 0`: quando a suite e pulada
  # a funcao retorna 0, o `&&` externo devolve 1 e quem chamou faz `|| rc=1`
  # — o job ficava vermelho justamente nas suites marcadas `-- pre-migration:`.
  if suite_aguarda_migration "$file"; then
    return 0
  fi
  psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 "$@" -f "supabase/tests/$file"
}

remote_checks() {
  # rc acumula: uma suite vermelha NAO pode esconder o resultado das seguintes.
  # Foi o que aconteceu em 01/12 — db01_default_acl_assertions.sql abortou e as
  # duas sondas read-only depois dela nem rodaram.
  local rc=0
  if [ -z "${SUPABASE_DB_URL:-}" ]; then
    echo "::warning::SUPABASE_DB_URL não configurado — suites SQL remotas puladas."
    echo "::warning::Para rodar localmente: SUPABASE_DB_URL=postgres://postgres:<senha>@db.usyxfpqlsspldubptrdl.supabase.co:5432/postgres scripts/run-sql-tests.sh remote"
    return 0
  fi
  if ! command -v psql >/dev/null 2>&1; then
    echo "::error::SUPABASE_DB_URL presente mas psql não está instalado no runner."
    return 1
  fi

  # Pre-flight de conectividade: runners GitHub não alcançam o host direto
  # db.<ref>.supabase.co (IPv6-only) — é preciso a URL do pooler IPv4.
  if ! PGCONNECT_TIMEOUT=10 psql "$SUPABASE_DB_URL" -tAc 'select 1' >/dev/null 2>&1; then
    local host
    host=$(printf '%s' "$SUPABASE_DB_URL" | sed -E 's|.*@([^:/]+).*|\1|')
    echo "::warning::Banco inalcançável em $host — suites SQL remotas puladas."
    echo "::warning::Confira SUPABASE_DB_URL: hosts db.<ref>.supabase.co são IPv6-only; use a URL do pooler IPv4 (aws-<regiao>.pooler.supabase.com) do projeto usyxfpqlsspldubptrdl."
    return 0
  fi

  echo "[sql-tests] remote — rls_test_suite.sql (transacional, RLS das tabelas críticas)"
  remote_suite_psql rls_test_suite.sql || rc=1

  echo "[sql-tests] remote — canonical_post_migration_assertions.sql (single-transaction)"
  psql "$SUPABASE_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -f supabase/tests/canonical_post_migration_assertions.sql || rc=1

  echo "[sql-tests] remote — canonical_role_simulation.sql (single-transaction)"
  psql "$SUPABASE_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -f supabase/tests/canonical_role_simulation.sql || rc=1

  echo "[sql-tests] remote — funcoes_internas_sem_execute_assertions.sql (funcoes internas fechadas)"
  remote_suite_psql funcoes_internas_sem_execute_assertions.sql || rc=1
  echo "[sql-tests] remote — combo_liga_escrita_direta_assertions.sql (vendedor nao grava o proprio combo/XP de liga)"
  remote_suite_psql combo_liga_escrita_direta_assertions.sql || rc=1
  echo "[sql-tests] remote — xp_do_admin_chega_ao_vendedor_assertions.sql (XP do admin no placar)"
  remote_suite_psql xp_do_admin_chega_ao_vendedor_assertions.sql || rc=1
  # Preco de concorrente, humor do dia e token de API voltam a gravar (triggers
  # desalinhados). Transacao propria; respeita `-- pre-migration:`.
  echo "[sql-tests] remote -- gravacoes_que_sempre_falham_assertions.sql (preco, humor e token gravam)"
  remote_suite_psql gravacoes_que_sempre_falham_assertions.sql || rc=1
  # Vendedor ve o que e dele (ids salespeople x auth.users). Transacao propria
  # (BEGIN/ROLLBACK). Respeita `-- pre-migration:`.
  echo "[sql-tests] remote -- vendedor_ve_o_que_e_dele_assertions.sql (follow-up, WhatsApp, churn, avisos e lead quente)"
  remote_suite_psql vendedor_ve_o_que_e_dele_assertions.sql || rc=1
  echo "[sql-tests] remote -- follow_up_rotina_diaria_assertions.sql (alertas de cadencia e tarefa de Classe A sem duplicar nem retroagir)"
  remote_suite_psql follow_up_rotina_diaria_assertions.sql || rc=1
  # Badges colecionaveis: concessao por unlock_condition, sem retroativo. Roda em
  # BEGIN/ROLLBACK e declara `-- pre-migration:`.
  echo "[sql-tests] remote -- concede_badges_assertions.sql (badges concedidos pelo banco)"
  remote_suite_psql concede_badges_assertions.sql || rc=1
  # Arena: venda ganha alimenta a meta progressiva e o alerta de ultrapassagem.
  # Declara `-- pre-migration:` ate a 20270320000000 estar em producao.
  echo "[sql-tests] remote -- arena_metas_e_ultrapassagem_assertions.sql (meta progressiva e ultrapassagem)"
  remote_suite_psql arena_metas_e_ultrapassagem_assertions.sql || rc=1

  echo "[sql-tests] remote -- retry_dispatcher_assertions.sql (contrato do dispatcher e do reconciler)"
  psql "$SUPABASE_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -f supabase/tests/retry_dispatcher_assertions.sql || rc=1

  # Etapa 26 do plano (F0407): diff revisavel de policies contra o snapshot
  # versionado. Fica no remote porque a fonte e o catalogo vivo do banco.
  echo "[sql-tests] remote — check-rls-policies-diff.mjs (policies × snapshot)"
  node scripts/check-rls-policies-diff.mjs || rc=1

  # O trigger de conquista passou a usar deal_status e a RECOMPUTAR os totais.
  # A fonte unica private.sincronizar_territorio nasce na migration
  # 20261202210000 (resgate das #906/#908) e o Auto Apply roda so depois do
  # merge: a suite declara `-- pre-migration:` e e pulada com aviso ate la.
  echo "[sql-tests] remote — conquista_territorio_e_conversao_coaching_assertions.sql (conquista e conversao usam deal_status)"
  remote_suite_psql conquista_territorio_e_conversao_coaching_assertions.sql --single-transaction || rc=1

  echo "[sql-tests] remote — combo_liga_escrita_direta_assertions.sql (vendedor nao grava o proprio combo/XP de liga)"
  remote_suite_psql combo_liga_escrita_direta_assertions.sql || rc=1

  echo "[sql-tests] remote — quote-to-sale-stress.sql (auto-descobre admin + salesperson)"
  ADMIN=$(psql "$SUPABASE_DB_URL" -tAc \
    "SELECT user_id FROM public.user_roles WHERE role='admin' LIMIT 1") || rc=1
  SP=$(psql "$SUPABASE_DB_URL" -tAc \
    "SELECT id FROM public.salespeople LIMIT 1") || rc=1
  if [ -z "$ADMIN" ] || [ -z "$SP" ]; then
    echo "::error::Não foi possível descobrir admin/salesperson para o stress de quote→sale."
    rc=1
  else
    remote_suite_psql quote-to-sale-stress.sql \
      -v admin_uuid="'$ADMIN'" -v salesperson_uuid="'$SP'" || rc=1
  fi

  echo "[sql-tests] remote — commission_status_transitions_assertions.sql (matriz 4x4 de status de comissão)"
  psql "$SUPABASE_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -f supabase/tests/commission_status_transitions_assertions.sql || rc=1

  echo "[sql-tests] remote — role_helpers_matrix_assertions.sql (is_admin_or_manager / get_user_role)"
  psql "$SUPABASE_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -f supabase/tests/role_helpers_matrix_assertions.sql || rc=1

  echo "[sql-tests] remote — db01_default_acl_assertions.sql (default ACL de anon/authenticated)"
  psql "$SUPABASE_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -f supabase/tests/db01_default_acl_assertions.sql || rc=1

  # Etapa 029: nenhuma das tabelas ja fechadas pode voltar a aceitar `anon`.
  # O teste existe desde a etapa 025 mas nunca rodava em lugar nenhum -- era a
  # guarda que faltava para as etapas 025/026/027 nao se desfazerem sozinhas com
  # o default ACL do Supabase. Respeita `-- pre-migration:` (report_embed_tokens)
  # e so vale depois que as revogacoes correspondentes estiverem em producao.
  echo "[sql-tests] remote — grant_anon_nucleo_de_negocio_assertions.sql (grant anonimo nao volta nas tabelas fechadas)"
  remote_suite_psql grant_anon_nucleo_de_negocio_assertions.sql --single-transaction || rc=1

  # Transacional (BEGIN/ROLLBACK proprio), por isso sem --single-transaction.
  echo "[sql-tests] remote — sales_trigger_profile_assertions.sql (triggers redundantes de sales removidos)"
  remote_suite_psql sales_trigger_profile_assertions.sql || rc=1

  # Apagar orcamento precisa levar junto a prova da RN-24 e a candencia (tres FKs
  # RESTRICT -> CASCADE). Respeita `-- pre-migration:` e pula com aviso ate a
  # migration 20270261000000 ser aplicada em producao.
  echo "[sql-tests] remote — apagar_orcamento_leva_prova_e_cadencia_assertions.sql (cadeia de exclusao do orcamento)"
  remote_suite_psql apagar_orcamento_leva_prova_e_cadencia_assertions.sql --single-transaction || rc=1

  # Etapas 199-205: nenhuma tabela com dois gatilhos de `updated_at` e nenhum
  # indice com `indexdef` identico. Respeita `-- pre-migration:`.
  echo "[sql-tests] remote — dedup_updated_at_e_indices_assertions.sql (gatilho/indice duplicado nao volta)"
  remote_suite_psql dedup_updated_at_e_indices_assertions.sql || rc=1

  # Etapa 239: reabrir e refechar uma venda nao pode abortar a comissao.
  # Respeita `-- pre-migration:` e pula com aviso ate a migration ser aplicada.
  echo "[sql-tests] remote — comissao_reabertura_venda_assertions.sql (refechamento nao trava a venda)"
  remote_suite_psql comissao_reabertura_venda_assertions.sql || rc=1

  # Etapa 237: quorum de aprovacao, decisao repetida do mesmo aprovador, prazo
  # vencido e rejeicao. Respeita `-- pre-migration:` (a funcao
  # decide_approval_request chega ao banco pelo canal de DDL do dono).
  echo "[sql-tests] remote — quorum_aprovacao_assertions.sql (quorum, decisao repetida e prazo)"
  remote_suite_psql quorum_aprovacao_assertions.sql || rc=1

  # EX-05: cadence_tasks_status_check tinha que aceitar 'processing'/'failed'
  # (gravados por claim_pending_cadence_tasks e pela edge process-cadence-tasks)
  # mas nunca foi ampliada. Respeita `-- pre-migration:` e pula com aviso ate a
  # migration ser aplicada.
  echo "[sql-tests] remote — cadence_tasks_status_check_assertions.sql (processing/failed aceitos)"
  remote_suite_psql cadence_tasks_status_check_assertions.sql || rc=1

  # EX-07: rejeicao de orcamento grava sales.loss_reason. Somente leitura.
  # Respeita `-- pre-migration:` e pula com aviso ate a migration ser aplicada.
  echo "[sql-tests] remote — sync_quote_rejection_loss_reason_assertions.sql (rejeicao de orcamento grava loss_reason)"
  remote_suite_psql sync_quote_rejection_loss_reason_assertions.sql || rc=1

  # As duas abaixo cobram a migration da propria PR: em producao o job do Bitrix24
  # ainda esta agendado e o auto-enroll ainda nao grava a ausencia de regra. Vao
  # por remote_suite_psql para respeitar o marcador `-- pre-migration:` e pular
  # com aviso ate o merge aplicar a migration.
  echo "[sql-tests] remote — auto_enroll_log_assertions.sql (auto-enroll registra quando não há regra)"
  remote_suite_psql auto_enroll_log_assertions.sql --single-transaction || rc=1

  # A pausa de cadencia por resposta tem de respeitar cadences.stop_on_reply: o
  # gatilho vivo apontava para a copia private, que pausa sempre. A suite roda
  # em transacao propria (BEGIN/ROLLBACK) e declara `-- pre-migration:`, entao
  # pula com aviso ate a 20270121000000 estar em producao.
  echo "[sql-tests] remote — auto_pause_cadence_on_response_assertions.sql (resposta so pausa cadencia com stop_on_reply)"
  remote_suite_psql auto_pause_cadence_on_response_assertions.sql || rc=1

  echo "[sql-tests] remote — bitrix_fora_do_ecossistema_assertions.sql (nenhum cron chama Bitrix24)"
  remote_suite_psql bitrix_fora_do_ecossistema_assertions.sql --single-transaction || rc=1
  echo "[sql-tests] remote - icp_nativo_sem_bitrix_assertions.sql (icp_data mantido sem Bitrix24)"
  remote_suite_psql icp_nativo_sem_bitrix_assertions.sql || rc=1

  # Etapa 237: quorum de aprovacao e contagem de pessoas distintas, nao de
  # cliques; prazo vencido fecha como expirada. Grava fixture em auth.users
  # dentro da transacao e desfaz no ROLLBACK. Respeita `-- pre-migration:`.
  echo "[sql-tests] remote — quorum_aprovacao_assertions.sql (quorum conta pessoas, nao cliques)"
  remote_suite_psql quorum_aprovacao_assertions.sql || rc=1

  # Etapa 235 (A-43, A-148): nenhuma das tabelas de desempenho/previsao/aprovacao
  # pode ter policy permissiva USING(true) -- por OR, uma so reabre a tabela
  # inteira. Declara `-- pre-migration:` e e pulada ate as etapas 018-022
  # estarem em producao.
  echo "[sql-tests] remote — rls_desempenho_por_papel_assertions.sql (RLS das tabelas de desempenho)"
  remote_suite_psql rls_desempenho_por_papel_assertions.sql --single-transaction || rc=1

  # Etapa 237 (A-135): fluxo de aprovacao com quorum e prazo fica em
  # quorum_aprovacao_assertions.sql (acima). approval_quorum_assertions.sql foi
  # consolidado nele em 09d1fb98ef (caso (9), FAIL(237.23)) e removido; chamar
  # o arquivo antigo aqui quebrava a suite inteira com "No such file".
  # Etapa 236 (A-148): escopo por papel na cadeia de dinheiro. Assume o papel de
  # verdade (SET LOCAL ROLE authenticated) e prova que um usuario sem papel nao
  # le nem escreve comissao/premio de outro. Roda sempre -- nao depende de
  # migration pendente, e e ela que pega a reabertura de uma policy.
  echo "[sql-tests] remote — rls_cadeia_de_dinheiro_assertions.sql (escopo por papel da cadeia de dinheiro)"
  remote_suite_psql rls_cadeia_de_dinheiro_assertions.sql --single-transaction || rc=1

  # Etapa 029 (A-04): o grant de anon nao volta nas tabelas de venda, cliente,
  # dinheiro, orcamento, pedido e segredo. A suite existia no repo desde a
  # etapa 025 e nunca era chamada aqui -- a guarda estava desligada. Ela declara
  # `-- pre-migration:` e se auto-desativa se a migration de fechamento nao
  # estiver em producao.
  echo "[sql-tests] remote — grant_anon_nucleo_de_negocio_assertions.sql (grant de anon revogado no nucleo de negocio)"
  remote_suite_psql grant_anon_nucleo_de_negocio_assertions.sql || rc=1

  # Etapa 147 (A-07, A-08): a concessao de premiacao decide no servidor. Prova
  # pela definicao em producao e por comportamento sintetico em BEGIN/ROLLBACK.
  # Declara `-- pre-migration:` enquanto a 20261219110000 nao estiver aplicada.
  # Etapa 181 (A-05): o grant de anon tambem nao volta nas views de telemetria
  # e ranking sem sessao. Declara `-- pre-migration:` e se auto-desativa
  # enquanto a 20261219550000 nao estiver em producao.
  echo "[sql-tests] remote -- grant_anon_views_telemetria_assertions.sql (grant de anon revogado nas views de telemetria)"
  remote_suite_psql grant_anon_views_telemetria_assertions.sql || rc=1

  # Etapa 35: a coleta dos relatorios de CSP so aceita service_role e nao
  # devolve grant de escrita a anon/authenticated. Declara `-- pre-migration:`.
  echo "[sql-tests] remote — csp_violation_reports_assertions.sql (coleta de relatorios de CSP fechada)"
  remote_suite_psql csp_violation_reports_assertions.sql || rc=1

  echo "[sql-tests] remote — award_bonus_if_eligible_assertions.sql (concessao de premiacao decide no servidor)"
  remote_suite_psql award_bonus_if_eligible_assertions.sql || rc=1

  # Etapa 145 (A-144, A-148): o que os testes de contrato afirmavam sobre o TEXTO
  # da migration passa a ser afirmado no catalogo vivo. A suite de hardening
  # declara `-- pre-migration:` e se auto-desativa enquanto as views da migration
  # 20260831130000 nao estiverem com security_invoker em producao.
  echo "[sql-tests] remote — hardening_catalogo_assertions.sql (security_invoker, EXECUTE de anon, search_path, idempotencia)"
  remote_suite_psql hardening_catalogo_assertions.sql || rc=1

  # Etapa 145: policy permissiva USING(true) em qualquer tabela sensivel anula as
  # restritivas por OR. Baseline docs/estado/policies-snapshot.json: nenhuma das
  # 16 tabelas esta aberta, por isso e gate e nao ratchet.
  echo "[sql-tests] remote — policy_permissiva_tabela_sensivel_assertions.sql (nenhuma USING(true) nas tabelas de negocio)"
  remote_suite_psql policy_permissiva_tabela_sensivel_assertions.sql || rc=1

  # Etapa 163 (A-24) varredura de PII: as duas suites estavam no repo desde as
  # migrations F2720 e F3066 e nunca eram chamadas -- guarda desligada, mesmo
  # padrao da etapa 029. Ambas rodam em transacao propria (BEGIN/ROLLBACK) e
  # declararam o que precisam para se auto-desativar se a migration nao estiver
  # aplicada (coluna jsonb / edge_call_failures).
  echo "[sql-tests] remote — jsonb_pii_varredura_assertions.sql (PII em coluna jsonb livre e varrida)"
  remote_suite_psql jsonb_pii_varredura_assertions.sql --single-transaction || rc=1
  echo "[sql-tests] remote — quote_to_sale_audit_failure_assertions.sql (falha de auditoria na conversao fica visivel)"
  remote_suite_psql quote_to_sale_audit_failure_assertions.sql --single-transaction || rc=1

  # 31/12/2026: `public.create_channel_credential` existia so no banco de producao
  # (nenhuma migration a criava; o schema.sql era retrato de la). A migration
  # 20270378000000 devolve a funcao ao repo com o corpo de producao; a suite
  # prende as duas guardas que ela carrega (segredo fora do jsonb da linha,
  # visitante sem EXECUTE).
  echo "[sql-tests] remote ? create_channel_credential_assertions.sql (canal multichannel grava segredo no cofre, nao na linha)"
  remote_suite_psql create_channel_credential_assertions.sql --single-transaction || rc=1

  # 31/12/2026: a passagem do barramento 0.23.0 -> 0.23.1 perdeu o `to_regprocedure`
  # da conferencia de permissoes (`20270342000000:1205`). A 20270388 traz a guarda de
  # volta; a suite prova, no banco, que a conferencia nao voltou a passar texto direto.
  echo "[sql-tests] remote ? conferencia_do_barramento_assertions.sql (funcao ausente barra a conferencia)"
  remote_suite_psql conferencia_do_barramento_assertions.sql --single-transaction || rc=1

  echo "[sql-tests] remote ? sinal_e_modo_fiscal_travam_assertions.sql (pedido sem sinal pago e modo fiscal nao produz)"
  remote_suite_psql sinal_e_modo_fiscal_travam_assertions.sql --single-transaction || rc=1

  # Etapa 164 (auditoria 2026-12-26): 31 tabelas de public tem dado real e nao
  # tinham nenhuma suite. A suite cobre as invariantes que quebram o produto
  # quando violam: FK orfa, data no futuro, par de data invertido, score fora
  # da faixa, contador negativo, outbox de credito travada, sessao expirada em
  # uso e serie de score com buraco. E gate: orfao ou score invalido e bug.
  echo "[sql-tests] remote — integridade_tabelas_com_dados_assertions.sql (invariantes das tabelas com dado)"
  remote_suite_psql integridade_tabelas_com_dados_assertions.sql --single-transaction || rc=1
  # Nucleo comercial (orcamento, pedido, venda, comissao, estoque): 37 FKs e
  # as regras de valor destas tabelas nao tinham suite. Aqui o erro custa
  # dinheiro -- total que nao fecha, comissao acima da base, preco negativo.
  echo "[sql-tests] remote — integridade_comercial_assertions.sql (orçamento, pedido, venda, comissão, estoque)"
  remote_suite_psql integridade_comercial_assertions.sql --single-transaction || rc=1
  # Barramento: fato sem destino ativo continua na outbox (kit 0.20.7 guarda em
  # private.champions_fato_publicar). Reaproveita o invariante da PR #1751.
  echo "[sql-tests] remote — champions_fato_sem_destino_fica_na_outbox_assertions.sql (fato não some)"
  remote_suite_psql champions_fato_sem_destino_fica_na_outbox_assertions.sql --single-transaction || rc=1
  # Sonda read-only da fila de entrega ao Supply (#731): relatório, não gate.
  # Não falha por dado — fila vazia é estado válido; falha só se o SQL quebrar.
  echo "[sql-tests] remote — supply_outbox_diagnostics.sql (sonda read-only da fila)"
  psql "$SUPABASE_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -f supabase/tests/supply_outbox_diagnostics.sql || rc=1

  # Sondas read-only: relatório, não gate (mesma regra do diagnostics acima).
  echo "[sql-tests] remote — supply_outbox_estado.sql (segredos do dispatcher + backfill pendente)"
  psql "$SUPABASE_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -f supabase/tests/supply_outbox_estado.sql || rc=1

  echo "[sql-tests] remote — internal_edge_job_allowlist_assertions.sql (allowlist vem da tabela, cobre todo job ativo)"
  remote_suite_psql internal_edge_job_allowlist_assertions.sql --single-transaction || rc=1

  echo "[sql-tests] remote — cron_jobs_diagnostics.sql (agendamento real dos processos periódicos)"
  psql "$SUPABASE_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -f supabase/tests/cron_jobs_diagnostics.sql || rc=1

  echo "[sql-tests] remote — dados_de_teste_diagnostics.sql (peso do dado semeado na receita)"
  psql "$SUPABASE_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -f supabase/tests/dados_de_teste_diagnostics.sql || rc=1

  echo "[sql-tests] remote — credenciais_grants_diagnostics.sql (quem alcanca credencial Twilio/Meta)"
  psql "$SUPABASE_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -f supabase/tests/credenciais_grants_diagnostics.sql || rc=1

  # Etapa 263: a carteira do cliente segue o responsavel que o Singu define, e
  # o pedido de qualquer site entra no vendedor da carteira. Roda em BEGIN/ROLLBACK e
  # declara `-- pre-migration:` ate a 20270419000000 estar em producao.
  echo "[sql-tests] remote — carteira_do_singu_assertions.sql (carteira segue o responsavel do Singu)"
  remote_suite_psql carteira_do_singu_assertions.sql || rc=1

  return "$rc"
}

case "$MODE" in
  static) static_checks ;;
  remote) remote_checks || FAILED=1 ;;
  all) static_checks; remote_checks || FAILED=1 ;;
  *) echo "modo desconhecido: $MODE (use static|remote|all)" >&2; exit 2 ;;
esac

if [ "$FAILED" -ne 0 ]; then
  echo "[sql-tests] FALHOU"
  exit 1
fi
echo "[sql-tests] ok"
