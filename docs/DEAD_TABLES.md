# DEAD TABLES — Tabelas sem referência no código

> Gerado em 2026-10-01 pelo pacote de auditoria BANCO DE DADOS/INTEGRIDADE.
> Método: 397 tabelas extraídas dos `CREATE TABLE` de `supabase/migrations/`
> foram greppadas (word-boundary) em `src/`, `supabase/functions/`,
> `tests/`, `scripts/` e `tools/` — excluindo `src/integrations/supabase/types.ts`
> (tipos gerados citam todas as tabelas e mascaram uso real). Resultado:
> 333 vivas, 54 sem referência em código de aplicação.
>
> Revisão 2026-10-18: `webauthn_credentials` e `webauthn_challenges` foram
> retiradas da lista A — passkeys estão ativas (edge `webauthn` + UI
> `PasskeySettings.tsx`). As demais candidatas seguem sob observação.
>
> Revisão 2026-11-24 (etapa 206): as 31 órfãs do inventário foram classificadas uma a uma — seção D.
> Duas saem da lista por uso real no front e três são de autenticação, não de produto.
>
> **Critério de drop:** candidata só pode ser dropada após **30 dias** de
> observação em produção (`SELECT count(*), max(created_at)` mensal) +
> confirmação de que nenhum job externo (n8n, Bitrix sync, ferramenta de
> desanonimização) escreve nela. O grep não enxerga escritores externos.

## A. Candidatas fortes — zero referência em código E zero escritor SQL interno

Nenhuma function/trigger/cron definida nas migrations alimenta estas tabelas:

| Tabela                       | Provável origem            | Nota                                                                                                                                                |
| ---------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ab_tests`                   | experimentos A/B legado    | app usa `cadence_ab_tests`                                                                                                                          |
| `ai_sales_insights`          | insights de IA             | sem produtor no repo                                                                                                                                |
| `buying_committee`           | comitê de compra (v1)      | substituída por `buying_committee_members`                                                                                                          |
| `cadence_ab_assignments`     | A/B de cadências           | sem produtor/leitor                                                                                                                                 |
| `cadence_advanced_stats`     | stats de cadencia (VIVA)   | **NAO e morta**: tem produtor (`refresh_cadence_advanced_stats`) e leitor (`useCadenceAbAssignments.ts:71`, painel `CadenceMetricsPanel.tsx`). Medido em 31/12: 22 linhas, 111 varreduras. |
| `call_intelligence_triggers` | gatilhos de CI de chamadas | sem produtor                                                                                                                                        |
| `call_tracking`              | tracking de ligações       | Twilio usa `twilio_call_sessions`                                                                                                                   |
| `cohort_analyses`            | cohort de BI               | sem produtor                                                                                                                                        |
| `competitors_pricing`        | pricing de concorrentes    | **NAO e morta**: tem leitor (`useCompetitorsPricing.ts`, `CompetitorRadarCard.tsx`). O que falta e produtor, nao leitor. |
| `experiment_assignments`     | framework de experimentos  | app usa `cadence_ab_tests`                                                                                                                          |
| `mql_qualifications`         | qualificação MQL           | sem produtor                                                                                                                                        |
| `password_history`           | histórico de senhas        | Auth gerencia senhas                                                                                                                                |
| `pipeline_inspections`       | inspeção de pipeline       | sem produtor                                                                                                                                        |
| `price_protection_rules`     | precificação               | verificar redundância vs. regras CPQ                                                                                                                |
| `pricing_rules`              | precificação               | idem                                                                                                                                                |
| `product_stock_log`          | estoque                    | verificar redundância vs. `stock_movements`                                                                                                         |
| `product_usage_events`       | product analytics          | sem produtor                                                                                                                                        |
| `race_user_preferences`      | prefs de gamificação       | sem leitor                                                                                                                                          |
| `sdr_performance_settings`   | settings SDR               | sem leitor                                                                                                                                          |
| `webhook_inbound_log`        | log de ingresso webhook    | **VIVA — saiu da lista** (2026-12-18): ganhou produtor em `_shared/webhook-inbound-log.ts`, chamado pelas 5 functions `receive-*`/`multichannel-status-webhook`; lida pelo painel de saúde operacional |
| `webhook_logs`               | log de webhook             | **superada por `webhook_deliveries`** — ver `docs/decisions/ADR-018-webhook-deliveries-geracao-unica.md`; nunca teve escritor, o dispatcher grava em `webhook_deliveries`                              |
| `website_visitor_logs`       | de-anon de visitantes      | **populada por ferramenta externa — NÃO dropar**; retenção LGPD aplicada neste pacote                                                               |
| `webauthn_credentials`       | passkeys                   | **VIVA — remover da lista de candidatas** (2026-10-18): a edge `webauthn` está ativa e `PasskeySettings.tsx`/`useWebAuthn.ts` gerenciam credenciais |
| `webauthn_challenges`        | passkeys                   | idem — **VIVA** (desafios transitórios do fluxo de passkeys)                                                                                        |

## B. Sem leitor no app, mas escritas por SQL interno do banco

Não são "mortas" no Postgres — functions/triggers/crons definidos nas
migrations as alimentam —, mas nada no front/edge as consome. Revisar
utilidade antes de propor drop:

`cadence_enrollments`, `call_metric_benchmarks`, `coaching_scorecard_config`,
`contact_send_time_profile`, `critical_moment_notifications`,
`cron_failure_alerts`, `data_access_log`, `db_rollback_snapshots`,
`dead_letter_replay_audit`, `embedded_report_tokens`, `entity_versions`,
`experiment_variants`, `experiments`, `lead_score_history`, `league_history`,
`maintenance_log`, `mfa_verification_attempts`, `migration_log`,
`monthly_sales_summary`, `quote_conversion_audit`, `race_daily_snapshots`,
`race_user_daily_checkins`, `report_schedules`,
`salesperson_performance_telemetry`, `security_events`, `session_activity`,
`sms_verification_codes`, `user_permissions_cache`, `webhook_events`.

Notas:

- `migration_log`, `maintenance_log`, `cron_failure_alerts`,
  `data_access_log`, `security_events`, `session_activity` — infra interna
  de auditoria/ops. **Manter**: custo é o de logs, não de dead table;
  ganharam política de retenção neste pacote.
- `sms_verification_codes`, `mfa_verification_attempts` — escritas pelas
  funções SQL do fluxo 2FA (MFA customizado incompleto — ver auditoria).
  Manter até decisão sobre MFA.
- `user_permissions_cache` — populada por SQL de `advanced_permissions` e
  consumida por RPC no banco. Manter.

## C. Procedimento de drop (quando confirmado)

```sql
-- 1. observar 30 dias:
SELECT count(*), max(created_at) FROM public.<tabela>;

-- 2. snapshot antes do drop (backup lógico):
CREATE TABLE public._tomb_<tabela> AS SELECT * FROM public.<tabela>;

-- 3. drop em migration NOVA (nunca editar migration histórica):
--    arquivo 20261101HHMMSS_drop_dead_<tabela>.sql
--    DROP TABLE public.<tabela>;  -- + policies/triggers órfãos se houver
```

## D. Classificação das 31 órfãs do inventário (etapa 206 — snapshot `medido_em 2026-11-12T14:07:03Z`)

Fonte: `inventario/estado/banco.json` → `tabelas_orfas` (critério do gerador: **0 linhas** + não citada
em função/view do banco + nenhum `.from()` em `src/` ou `supabase/functions/`). Cada categoria foi conferida
no código em 2026-11-24. **Nada foi apagado** — a remoção é a etapa 207 e depende de aval do dono, porque
a operação é irreversível.

Total: **31 tabelas**, 901.120 bytes, **55 policies**, **15 gatilhos** de manutenção morta.

| Tabela                              | Categoria                  | Criada em (migration)                                     | Bytes  | Policies | Triggers | Por quê                                                                                                                                                                           |
| ----------------------------------- | -------------------------- | --------------------------------------------------------- | ------ | -------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user_winloss_preferences`          | **Em uso — saiu da lista** | `20260421101729_9e60825c-1009-48b4-93e3-79030c85f9cd.sql` | 16.384 | 4        | 1        | `src/hooks/win-loss/useUserDashboardLayout.ts:52,80` usa `.from('user_winloss_preferences')`; o hook entrou em 2026-11-16, depois do snapshot                                     |
| `win_loss_insight_comments`         | **Em uso — saiu da lista** | `20260420210849_5e5fd280-33bb-4015-9d44-9aea02b83b83.sql` | 24.576 | 3        | 0        | `src/hooks/win-loss/useInsightComments.ts:26` define `const TABLE = 'win_loss_insight_comments'` e chama `.from(TABLE)` — a forma por variável que o gerador declara não resolver |
| `report_executions`                 | Manter (planejada)         | `20260416234424_66fbe1df-5677-4a6c-bea6-daf700e06009.sql` | 32.768 | 1        | 0        | histórico de execução dos relatórios agendados                                                                                                                                    |
| `report_schedules`                  | Manter (planejada)         | `20260416234424_66fbe1df-5677-4a6c-bea6-daf700e06009.sql` | 32.768 | 1        | 2        | agenda de relatórios de BI (feature de relatórios)                                                                                                                                |
| `webhook_events`                    | Manter (planejada)         | `20260104180000_webhooks_complete.sql`                    | 40.960 | 1        | 0        | log de ingresso de webhook; a migration de hardening exige `COMMENT`/`REVOKE` nela (`tests/migrations/authz_hardening_contract_test.ts:66-69`)                                    |
| `webhook_logs`                      | Superada (ADR-018)         | `20260104143931_webhooks_system.sql` (+1)                 | 40.960 | 1        | 0        | geração antiga do log de entrega; `webhook_deliveries` (`20260416180740`) é a que tem produtor e leitor — `docs/decisions/ADR-018-webhook-deliveries-geracao-unica.md`. DROP depende do dono |
| `password_history`                  | Investigar                 | `20260104183000_security_enhancements.sql`                | 24.576 | 1        | 0        | política de "não repetir senha" nunca implementada: 0 uso no código e nenhuma função do banco a cita                                                                              |
| `user_2fa`                          | Investigar                 | `20260104143929_2fa_system.sql` (+2)                      | 40.960 | 3        | 2        | versão caseira do 2FA; o app hoje usa o MFA nativo (`src/hooks/useMFA.ts:83`, `auth.mfa.listFactors()`) e `user_mfa_settings` está em uso                                         |
| `user_2fa_backup_codes`             | Investigar                 | `20260104200000_2fa_complete.sql` (+1)                    | 32.768 | 2        | 0        | idem `user_2fa` — códigos de recuperação do 2FA caseiro                                                                                                                           |
| `ab_tests` | **Manter (viva)** | `20260105000006_new_ab_tests.sql`                         | 8.192  | 1        | 0        | substituída por `cadence_ab_tests` (1 arquivo em `src/`), que está em uso                                                                                                         | **NAO APAGAR** (31/12/2026): `useRegistroDeDecisoes.ts:31` grava decisoes em `/admin/experimentos` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `ai_sales_insights` | **Manter (viva)** | `20260515113801_7da2c363-ac4a-44a6-99ae-5da8daa78f95.sql` | 24.576 | 1        | 0        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): `useAiSalesInsights.ts:20` le; `InsightsDeIaCard` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `cadence_advanced_stats`            | Manter (viva)              | `20260508134301_7ab33b60-c0d0-45ec-bb02-1821ac71c3aa.sql` | 24.576 | 1        | 0        | **NAO APAGAR**: tem produtor e leitor (ver secao D). Medido em 31/12: 22 linhas e 111 varreduras. A frase antiga "sem produtor e sem leitor" era falsa. |
| `call_intelligence_triggers` | **Manter (viva)** | `20260511191805_e49c3187-79d7-47b1-8a93-24c9c11ca33b.sql` | 24.576 | 1        | 0        | substituída por `twilio_call_sessions` (3 arquivos), que está em uso                                                                                                              | **NAO APAGAR** (31/12/2026): `CallTriggerSuggestions` + `AdminCoachingConfigPage` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `call_metric_benchmarks` | **Manter (viva)** | `20260418113523_148a16ea-d7a6-46cf-9ffc-ef8c5560b462.sql` | 49.152 | 2        | 1        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): `useCoachingConfig.ts:88` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `cohort_analyses` | **Manter (viva)** | `20260416234424_66fbe1df-5677-4a6c-bea6-daf700e06009.sql` | 24.576 | 1        | 2        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): `CohortAnalysesPanel.tsx:101` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `critical_moment_notifications` | **Manter (viva)** | `20260417202813_6803938d-e003-42c1-8b38-f8515132e8f5.sql` | 24.576 | 4        | 0        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): `useCriticalMoments.ts:192/252` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `deal_risk_signals` | **Manter (viva)** | `20260416195725_4d7ca4a9-1812-4b95-83ca-d216d7fc129c.sql` | 40.960 | 3        | 0        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): `SinaisDeRiscoCard` + `InspecoesDePipelineCard` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `enriched_company_intelligence` | **Manter (viva)** | `20260513164208_76631815-da68-40a2-a7f0-fa104eb5901f.sql` | 24.576 | 1        | 2        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): `enrich-lead/contract_test.ts:30` a cita; adotada na secao E. A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `experiment_assignments`            | Manter (viva)              | `20260104182000_additional_tables.sql`                    | 24.576 | 2        | 0        | **NAO APAGAR**: tem leitor (`useExperiments.ts:144/179/194`, `atribuicao.ts:93`, `AdminExperimentosPage`). A administracao de experimentos usa esta tabela. |
| `experiment_variants` | **Manter (viva)** | `20260104182000_additional_tables.sql`                    | 24.576 | 2        | 0        | substituída por `cadence_ab_tests`, que está em uso                                                                                                                               | **NAO APAGAR** (31/12/2026): `atribuicao.ts:7` + `AdminExperimentosPage` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `experiments` | **Manter (viva)** | `20260104182000_additional_tables.sql`                    | 16.384 | 2        | 0        | substituída por `cadence_ab_tests`, que está em uso                                                                                                                               | **NAO APAGAR** (31/12/2026): `useExperiments.ts` + `AdminExperimentosPage` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `mql_qualifications` | **Manter (viva)** | `20260511141928_1b5f75d8-ab43-4b45-bed6-e81c3d0a4169.sql` | 32.768 | 1        | 2        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): `QualificacaoMqlCard` + `lib/pipeline/qualificacaoMql.ts` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `pipeline_inspections` | **Manter (viva)** | `20260513194107_bb8ad733-bca3-4702-82b3-f9eeffc3cd1a.sql` | 32.768 | 2        | 0        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): `InspecoesDePipelineCard` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `pricing_rules` | **Manter (viva)** | `20260513180157_7b569e65-7319-4292-af0f-834390a6d501.sql` | 24.576 | 1        | 0        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): `/admin/regras-de-preco` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `product_stock_log` | **Manter (viva)** | `20260509153607_6ed3db5a-aaaf-4fe4-b1af-94fc3fd7846d.sql` | 24.576 | 1        | 0        | substituída por `stock_movements` (2 arquivos), que está em uso                                                                                                                   | **NAO APAGAR** (31/12/2026): historico de estoque (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `product_usage_events` | **Manter (viva)** | `20260416232618_f6dcab79-5212-4086-b46f-7ff5f3532a80.sql` | 32.768 | 2        | 0        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): aba Adocao do CS 360 (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `race_user_preferences` | **Manter (viva)** | `20260419022222_1e3af362-5ee7-465a-b3a4-247f2c0611f1.sql` | 32.768 | 4        | 2        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): Race Arena (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `salesperson_performance_telemetry` | **Manter (viva)** | `20260511192130_c4275dc5-b910-48d1-b4ac-77964f83aaee.sql` | 16.384 | 1        | 0        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): produtor `capture_salesperson_telemetry()` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `sdr_performance_settings` | **Manter (viva)** | `20260511141834_310eb6b0-f9b9-4a42-bac2-39a65a44f0e4.sql` | 24.576 | 1        | 1        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): `/admin/coaching-config` (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `win_calibration_buckets` | **Manter (viva)** | `20260418125205_353e42ff-a04d-4094-aff2-5aae8049e83c.sql` | 32.768 | 2        | 0        | 0 linhas, sem produtor e sem leitor em `src/`, `supabase/functions/` ou `tests/`                                                                                                  | **NAO APAGAR** (31/12/2026): Win/Loss (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |
| `win_probability_deal_calibrations` | **Manter (viva)** | `20260418125205_353e42ff-a04d-4094-aff2-5aae8049e83c.sql` | 49.152 | 2        | 0        | substituída por `win_probability_calibrations` (2 arquivos), que está em uso                                                                                                      | **NAO APAGAR** (31/12/2026): Win/Loss (secao E). A classificacao de 24/11 era anterior a decisao de 09/12 (secao E: nada e descartado, tudo ganha uso); migration `20261219320000` e no-op desarmado. |

### O que a classificação mudou

- **2 tabelas saem da lista por uso real**: o critério não enxerga `.from(variavel)` e o snapshot é de
  2026-11-12 — o hook de `user_winloss_preferences` entrou depois dele. Nenhuma das duas pode ser apagada.
- **4 são infra legítima** (ingresso e envio de webhook, agenda e execução de relatório): mantêm-se.
- **3 são de autenticação**: apagar só faz sentido depois de decidir se o 2FA caseiro e a política de senha
  serão retomados ou abandonados.
- **22 seguem candidatas a limpeza**: 7 porque a feature existe em outra tabela que está em uso, 15 porque
  não têm produtor nem leitor. O procedimento está na seção C.

Limite declarado: `.from(variavel)` não é resolvido e um job externo (n8n, Bitrix) pode escrever numa
tabela vazia no repo — por isso a seção C exige 30 dias de observação antes de qualquer drop.

## E. Destino das órfãs após a decisão do dono (2026-12-09): nada é descartado, tudo ganha uso

Decisão do dono: tabelas e funções órfãs **não** são apagadas; cada uma recebe UI, hook e regra. Reinventário
(51 tabelas e 29 funções de banco sem referência em `src/`, `supabase/functions/`, `tests/`, `scripts/`;
fonte: snapshot do banco real na branch `contexto`). Após a entrega, só `initialize_totp` e
`update_user_mfa_settings` seguem sem chamada (ver abaixo); `quote_conversion_audit` passou a ser lida direto
em `/admin/quote-conversions` (card de falhas recentes).

| Área                       | Tabelas / funções                                                                                                                                                                                                                                                                                                                                                                                       | Onde passou a ser usada                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Operações                  | `cron_failure_alerts`, `cron_job_last_run(_cursor)`, `db_rollback_snapshots`, `dead_letter_replay_audit`, `migration_log`, `internal_edge_job_allowlist`, `webhook_inbound_log`, `webhook_logs`, `webhook_dispatch_rate`, `plan_rollback_ddl`, `entity_versions`; `cleanup_old_records`, `fn_admin_cleanup_stale_logs`, `restore_record`, `archive_old_activities`; edge `winloss-webhook-replay-batch` | `/admin/saude-operacional`; replay em lote no painel de dead-letters                                                                              |
| Segurança                  | `session_activity`, `data_access_log`, `mfa_verification_attempts`, `password_history`, `user_2fa(_backup_codes)`, `website_visitor_logs`; funções de tentativas, país, dispositivo, MFA, `log_security_event`, `check_rate_limit`                                                                                                                                                                      | `/admin/seguranca`; "Minha atividade" e card do 2FA antigo em Configurações                                                                       |
| Pipeline                   | `buying_committee`, `deal_risk_signals`, `mql_qualifications`, `pipeline_inspections`, `ai_sales_insights`, calibrações de vitória, `cohort_analyses`, `monthly_sales_summary`; `calculate_deal_risk_score`, `get_stage_probability`, `bulk_update_deal_stages`, `update_lead_score`, `compute_cohort_retention`, `compute_customer_health_v2`, `mark_entity_for_reindex`                               | aba "Workspace do deal" em `/deal-intelligence`, funil, Win/Loss, coortes, CS 360, relatório de vendas, Client 360                                |
| Preço e experimentos       | `pricing_rules`, `price_protection_rules`, `product_stock_log`, `product_usage_events`, `experiments*`, `ab_tests`, `cadence_ab_assignments`, `cadence_advanced_stats`; `assign_cadence_variant`                                                                                                                                                                                                        | `/admin/regras-de-preco` (aplicada no orçamento), `/admin/experimentos`, histórico de estoque, A/B na inscrição de cadência, aba Adoção do CS 360 |
| Coaching, Race, relatórios | `coaching_scorecard_config`, `call_metric_benchmarks`, `call_intelligence_triggers`, `sdr_performance_settings`, `salesperson_performance_telemetry`, `race_*`, `league_history`, `report_schedules`, `report_executions`, `embedded_report_tokens`; `settle_performance_bets`, `get_embedded_report_by_token`                                                                                          | `/admin/coaching-config`, `/admin/apostas`, Race Arena, perfil gamificado, `/relatorios-custom`                                                   |

Uso deliberadamente parcial (não é falha de entrega; precisa de decisão):

- `initialize_totp`, `update_user_mfa_settings`: **mantidas, não descartadas.** A migration `20261216120000` as endurece
  (segredo por CSPRNG, e-mail do QR sempre o do usuário logado, recusa quem já migrou para o MFA nativo; a segunda
  recusa segredo e códigos de recuperação vindos do cliente). O app continua usando o MFA nativo e
  `set_mfa_preferred_method`; elas ficam como caminho legado seguro, sem botão duplicado na UI.
- `fn_test_mark_cron_failure` (só teste), `cleanup_old_audit_logs` (só `service_role`), `webhook_events` (deny-all por contrato): fora da UI por regra de acesso.
- `ab_tests` (só `id` e `created_at`): virou o registro de decisões de testes (hipótese, aprendizado, decisão adotar/descartar/repetir) em `/admin/experimentos`; migration `20261216110000`.
- `cadence_advanced_stats` e `salesperson_performance_telemetry` agora têm produtor (`refresh_cadence_advanced_stats()` e
  `capture_salesperson_telemetry()`, cron diário + botão para gestor; migration `20261216100000`).
- `password_history`: a regra "não reutilizar senha" depende de decisão (`docs/SENHA_HISTORICO_DECISAO.md`).

Migrations desta entrega aguardam aprovação do dono (DDL em produção): `20261215143417`, `20261216030000`,
`20261216051501..04`, `20261216093817`, `20261216100000`, `20261216110000`, `20261216120000`.

### Consequência para as etapas 207 e 208 do plano (fechadas como obsoletas em 13/12/2026)

A decisão do topo desta seção (`nada é descartado, tudo ganha uso`) invalida as duas etapas do plano que previam
limpeza das órfãs:

- **207 (remover policies e gatilhos)** pedia preparar as tabelas para o drop. Sem drop, remover a policy de uma
  tabela que passou a ser lida a deixaria insegura — o oposto do que a adoção entregou. Não foi executada.
- **208 (remover tabelas)** exigia lote de tabelas aprovadas nominalmente pelo dono para remoção. Não existe
  tabela nessa condição: as órfãs foram adotadas por painel e cada uma tem leitor.

Prova de que a adoção aconteceu no código (e não só no documento): `AdminSaudeOperacionalPage.tsx`,
`AdminSegurancaPage.tsx`, `AdminRegrasDePrecoPage.tsx`, `AdminExperimentosPage.tsx`, `AdminCoachingConfigPage.tsx`,
`AdminApostasPage.tsx` e `AdminQuoteConversionsPage.tsx` existem em `src/pages/admin/`, cada um com teste ao lado,
e as tabelas antes sem referência aparecem em `src/`, `supabase/functions/` ou `tests/`. Reabrir 207/208 só com uma
nova decisão do dono autorizando o descarte; nesse dia, refazer a contagem de linhas antes de dropar.

Migrations desta entrega aguardam aprovação do dono (DDL em produção): `20261215143417`, `20261216030000`,
`20261216051501..04`, `20261216093817`, `20261216100000`, `20261216110000`, `20261216120000`.

### Registro da aplicacao em producao (2026-12-12)

A migration `20261219320000_drop_tabelas_orfas_classificadas.sql` (lista da secao D, classificada em 24/11) rodou
em producao e **abortou na propria guarda**: as unicas duas tabelas com linha eram as que ganharam produtor em
`20261216100000` — `cadence_advanced_stats=2` e `salesperson_performance_telemetry=168`. Nenhum `DROP` executou.

Medicao que confirma a decisao da secao E: as 22 tabelas da secao D tem leitor em `src/` (hooks, paginas e
testes), e as do lote `20261215143417` (preco, estoque, experimentos, `ab_tests`, `cadence_ab_assignments`)
ganharam caminho de escrita sob RLS. Por isso a migration foi reescrita como **no-op desarmado**: a secao D fica
como historico, nao como fila de execucao. Remocao real de tabela morta volta a exigir o rito da secao C
(30 dias de observacao + medicao nova) e nasce como migration propria, curta.

### Divergencia do ledger: `call_tracking` (etapa 159)

`supabase/migrations/20260104182000_additional_tables.sql` cria `public.call_tracking` e **nenhum arquivo do
repositorio** tem `DROP TABLE ... call_tracking`. A tabela nao existe em producao (`GET /rest/v1/call_tracking`
devolve 404 `PGRST205`), nao esta em `supabase/schema.sql` nem em `banco.json`, e nada no codigo a consome: o
Twilio grava em `twilio_call_sessions`.

Mesmo assim a versao consta no ledger de migrations, porque
`20261117090000_marca_594_migrations_como_aplicadas.sql:20-22` marcou **594 migrations em bloco** — inclusive as
que nunca rodaram. Consequencia pratica: um ambiente novo montado a partir do ledger (`supabase db push`) recria
`call_tracking`, enquanto producao nao a tem. A divergencia fica registrada aqui para que essa diferenca nao
surpreenda na proxima montagem.

Nao crie a tabela "para alinhar": objeto morto e pior que divergencia documentada. Se a decisao for limpar, o
caminho e migration propria com `DROP TABLE IF EXISTS public.call_tracking;` — sem efeito em producao, apenas
alinhando o que o ledger reconstroi.

## Medicao de 2026-12-31 (producao, `pg_stat_user_tables`)

Medido direto em producao para separar "documento antigo" de "estado de hoje". Colunas: linhas vivas,
insercoes desde o ultimo reset de estatisticas, varreduras (`seq_scan`) e buscas por indice (`idx_scan`).

| Tabela                       | Linhas | Insercoes | seq_scan | idx_scan | Veredicto medido                                    |
| ---------------------------- | ------ | --------- | -------- | -------- | --------------------------------------------------- |
| `cadence_advanced_stats`     | 22     | 22        | 111      | 0        | **VIVA** - produtor e leitor confirmados no codigo   |
| `competitors_pricing`        | 0      | 251       | 74       | 0        | **VIVA** - tem leitor; falta produtor                |
| `experiment_assignments`     | 0      | 1         | 95       | 7        | **VIVA** - tem leitor (`useExperiments.ts`)          |
| `ab_tests`                   | 0      | 0         | 97       | 0        | sem escritor                                         |
| `cadence_ab_assignments`     | 0      | 0         | 205      | 0        | sem escritor                                         |
| `mql_qualifications`         | 0      | 0         | 9533     | 0        | so varredura (RPCs que a citam); sem escritor        |
| `buying_committee`           | 0      | 0         | 9530     | 0        | so varredura; sem escritor                           |
| `pipeline_inspections`       | 0      | 0         | 9608     | 0        | so varredura; sem escritor                           |
| `ai_sales_insights`          | 0      | 0         | 9622     | 0        | so varredura; sem escritor                           |
| `price_protection_rules`     | 0      | 0         | 1162     | 0        | so varredura; sem escritor                           |
| `pricing_rules`              | 0      | 0         | 1164     | 0        | so varredura; sem escritor                           |
| `product_usage_events`       | 0      | 0         | 262      | 0        | so varredura; sem escritor                           |
| `cohort_analyses`            | 0      | 0         | 139      | 0        | so varredura; sem escritor                           |
| `race_user_preferences`      | 0      | 0         | 76       | 0        | so varredura; sem escritor                           |
| `product_stock_log`          | 0      | 0         | 74       | 0        | so varredura; sem escritor                           |
| `call_intelligence_triggers` | 0      | 0         | 73       | 0        | so varredura; sem escritor                           |
| `password_history`           | 0      | 0         | 68       | 1        | so varredura; sem escritor                           |

**O que isto muda:** a tabela da secao A listava `cadence_advanced_stats`, `competitors_pricing` e
`experiment_assignments` como candidatas a apagar. As tres tem leitor em `src/` e apagar quebraria, em ordem,
o painel de metricas de cadencia, o Radar de Concorrentes e a pagina de Experimentos. As linhas foram
corrigidas acima. As demais seguem sem escritor e continuam candidatas sob o criterio de 30 dias.