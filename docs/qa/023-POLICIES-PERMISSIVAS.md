# 023 — Inventário das policies permissivas

**Achado:** A-43 · **Onda 1 · Alta · Banco (RLS)** · etapa 023 de `docs/qa/04-PLANO.md`

Gerado por `scripts/qa/inventario-policies.mjs`. Para regerar:

```bash
node scripts/qa/inventario-policies.mjs
```

## Como este inventário foi levantado

A etapa pede a varredura das policies `USING (true)` / `WITH CHECK (true)` que sobraram depois
das etapas 018–022. A consulta de apoio do plano é sobre `pg_policies`, e é ela que este
documento reproduz — **não** a leitura do texto das migrations:

- **Policies:** `docs/estado/policies-snapshot.json`, snapshot normalizado do banco real
  exportado por `scripts/check-rls-policies-diff.mjs --export` (1052 policies,
  1034 em `public`).
- **Colunas de cada tabela:** `supabase/schema.sql`, introspecção de catálogo do banco oficial
  (ref `usyxfpqlsspldubptrdl`) — não é `pg_dump` e não é replay de migration.

Isso importa porque A-43 é exatamente a divergência entre o que o repositório diz e o que o banco
faz: um inventário montado a partir de `supabase/migrations/` repetiria o erro que a etapa existe
para corrigir.

### Critério de decisão

Aplicado nesta ordem; o primeiro que casar decide.

1. **fora-do-escopo** — schema `storage`, `realtime` ou `cron`: pertencem à plataforma Supabase, não ao app. Listados à parte, sem decisão de correção aqui.
2. **descartada** — `roles` diferente de `authenticated`.
3. **investigar** — a tabela não existe em `supabase/schema.sql`: policy órfã (tratada pela etapa 207).
4. **corrigir** — a tabela tem coluna de **credencial** (`token`, `secret`, `password`, `api_key`…), de **pessoa** (`email`, `telefone`, `cpf`, `endereco`…, em nome exato) ou de **dinheiro de pessoa** (`comissao`, `bonus`, `premio`, `payment`, `salario`…).
5. **corrigir** — comando `ALL` com `USING` **e** `WITH CHECK` `true`: qualquer logado lê, insere, altera e apaga.
6. **investigar** — a tabela tem coluna de dono (`user_id`, `salesperson_id`, `owner_id`, `created_by`, `closer_id`…): a policy permissiva anula o filtro que a tabela foi desenhada para ter.
7. **investigar** — `INSERT` ou `UPDATE` com `WITH CHECK` `true`: qualquer logado escreve na tabela.
8. **intencional** — referência ou configuração compartilhada, ou agregado de BI: sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial.

Duas escolhas do critério merecem registro, porque a primeira versão do script errou nelas:

- **Agregado de BI não é "dinheiro".** `forecast_snapshots.weighted_amount`,
  `territories.total_revenue` e `products.price` são leitura ampla por desenho. O que entra em
  "corrigir" é o dinheiro que vai para uma pessoa: comissão, bônus, premiação, pagamento, salário.
- **Configuração de disparo não é "dado de pessoa".** `email_from`, `email_recipients`,
  `email_template_id` e `whatsapp_template` são ajustes de envio; `email`, `telefone` e `cpf` em
  nome exato são dado de pessoa.

Nenhuma policy foi removida nesta etapa. O plano é explícito: primeiro o inventário, depois etapas
de correção para o que for "corrigir".

## Resultado

| Decisão                                | Policies |
| -------------------------------------- | -------- |
| corrigir                               | 0        |
| investigar                             | 47       |
| intencional                            | 53       |
| descartada (`roles` ≠ `authenticated`) | 6        |
| fora do escopo (schema da plataforma)  | 1        |
| **total permissivas**                  | **107**  |

Tabelas distintas em `public` com policy permissiva: **103**.

## Leitura do resultado

- **"Corrigir" está em 0 porque as 4 policies `ALL` com `USING` e `WITH CHECK`
  `true` que ainda existem são de `service_role`, que ignora RLS por definição. As escritas abertas
  para `authenticated` já foram fechadas nas etapas 018–022.
- **O risco remanescente está em "investigar", e é horizontal:** 42 tabelas têm `SELECT true` e coluna
  de dono, o que permite a um vendedor ler o pipeline, as metas ou os clientes do outro — mas 14
  dessas 42 são de gamificação e ranking (`race_*`, `salesperson_*`, `league_*`, `kudos`),
  onde o placar precisar ver o de todos é desenho, não buraco; 4 policies
  estão sobre tabelas que não existem no catálogo (etapa 207); 1 `INSERT` com
  `WITH CHECK` `true` continua aberto.
- **O plano estima 110 policies permissivas e o snapshot tem 107.** A diferença é o próprio
  desvio que A-43 descreve: a estimativa do plano foi feita à mão, a deste documento sai do banco.
- **Nenhuma correção foi aplicada aqui.** A etapa 023 entrega o inventário; fechar cada caso de "investigar"
  é migration em produção e passa pela regra 8.

## Corrigir (0)

| Schema | Tabela | Comando | Policy | USING | WITH CHECK | Decisão | Por quê |
| ------ | ------ | ------- | ------ | ----- | ---------- | ------- | ------- |

## Investigar (47)

| Schema | Tabela                              | Comando | Policy                                             | USING | WITH CHECK | Decisão        | Por quê                                                                                                 |
| ------ | ----------------------------------- | ------- | -------------------------------------------------- | ----- | ---------- | -------------- | ------------------------------------------------------------------------------------------------------- |
| public | `achievements`                      | SELECT  | `Authenticated users can read achievements`        | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `cadence_ab_tests`                  | SELECT  | `Authenticated can view ab tests`                  | true  | —          | **investigar** | tabela tem coluna de dono (created_by) e a policy permissiva anula o filtro                             |
| public | `cadence_enrollment_rules`          | SELECT  | `Authenticated can view enrollment rules`          | true  | —          | **investigar** | tabela tem coluna de dono (created_by) e a policy permissiva anula o filtro                             |
| public | `call_coaching_scorecards`          | SELECT  | `ccs_read_authenticated`                           | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `coaching_opportunities`            | SELECT  | `coaching_opp_read_authenticated`                  | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `combo_tracking`                    | SELECT  | `Anyone can read combo_tracking`                   | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `executive_briefings`               | SELECT  | `Authenticated users can view briefings`           | true  | —          | **investigar** | tabela ausente de `supabase/schema.sql` — policy órfã (ver etapa 207)                                   |
| public | `external_seller_map`               | SELECT  | `Authenticated read seller map`                    | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `forecast_confidence_scores`        | SELECT  | `fcs_read_auth`                                    | true  | —          | **investigar** | tabela tem coluna de dono (owner_id) e a policy permissiva anula o filtro                               |
| public | `forecast_snapshots`                | SELECT  | `fs_read_auth`                                     | true  | —          | **investigar** | tabela tem coluna de dono (owner_id) e a policy permissiva anula o filtro                               |
| public | `intent_audit_logs`                 | INSERT  | `Authenticated users can insert intent audit logs` | —     | true       | **investigar** | INSERT com `WITH CHECK` `true` — qualquer logado escreve nesta tabela                                   |
| public | `kudos`                             | SELECT  | `Authenticated can view kudos`                     | true  | —          | **investigar** | tabela tem coluna de dono (from_salesperson_id, to_salesperson_id) e a policy permissiva anula o filtro |
| public | `lead_routing_rules`                | SELECT  | `Authenticated view routing rules`                 | true  | —          | **investigar** | tabela tem coluna de dono (created_by) e a policy permissiva anula o filtro                             |
| public | `league_members`                    | SELECT  | `Anyone can read league_members`                   | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `objections_library`                | SELECT  | `Authenticated users can read objections_library`  | true  | —          | **investigar** | tabela tem coluna de dono (created_by) e a policy permissiva anula o filtro                             |
| public | `pipeline_coverage_snapshots`       | SELECT  | `Authenticated users can view coverage snapshots`  | true  | —          | **investigar** | tabela tem coluna de dono (owner_id) e a policy permissiva anula o filtro                               |
| public | `prize_wheel_prizes`                | SELECT  | `Autenticado le premios da roleta`                 | true  | —          | **investigar** | tabela ausente de `supabase/schema.sql` — policy órfã (ver etapa 207)                                   |
| public | `quota_attainment_actions`          | SELECT  | `Authenticated can view quota actions`             | true  | —          | **investigar** | tabela ausente de `supabase/schema.sql` — policy órfã (ver etapa 207)                                   |
| public | `quota_attainment_alerts`           | SELECT  | `Authenticated read alerts`                        | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `quota_attainment_forecasts`        | SELECT  | `Authenticated can view quota forecasts`           | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `quota_attainment_predictions`      | SELECT  | `Authenticated read predictions`                   | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `race_badges`                       | SELECT  | `view_race_badges`                                 | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `race_cars`                         | SELECT  | `view_race_cars`                                   | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `race_daily_snapshots`              | SELECT  | `race_daily_snapshots_select_authenticated`        | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `race_events`                       | SELECT  | `view_race_events`                                 | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `race_powerups`                     | SELECT  | `view_powerups`                                    | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `race_reactions`                    | SELECT  | `Reactions readable by authenticated`              | true  | —          | **investigar** | tabela tem coluna de dono (reactor_user_id) e a policy permissiva anula o filtro                        |
| public | `sales_streaks`                     | SELECT  | `Anyone can read streaks`                          | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `sales_territories`                 | SELECT  | `Auth users can read territories`                  | true  | —          | **investigar** | tabela tem coluna de dono (current_owner_id) e a policy permissiva anula o filtro                       |
| public | `salesperson_badges`                | SELECT  | `Authenticated can view earned badges`             | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `salesperson_coaching_aggregates`   | SELECT  | `sca_read_authenticated`                           | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `salesperson_leagues`               | SELECT  | `Anyone can read leagues`                          | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `salesperson_xp`                    | SELECT  | `Authenticated users can read salesperson_xp`      | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `skill_assessments`                 | SELECT  | `Authenticated read skill_assessments`             | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `skill_development_tracks`          | SELECT  | `Authenticated read skill_tracks`                  | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `sla_policies`                      | SELECT  | `Authenticated can view SLA policies`              | true  | —          | **investigar** | tabela tem coluna de dono (created_by) e a policy permissiva anula o filtro                             |
| public | `squad_members`                     | SELECT  | `Squad members viewable by authenticated`          | true  | —          | **investigar** | tabela tem coluna de dono (user_id) e a policy permissiva anula o filtro                                |
| public | `squads`                            | SELECT  | `Squads viewable by authenticated`                 | true  | —          | **investigar** | tabela tem coluna de dono (created_by) e a policy permissiva anula o filtro                             |
| public | `stage_velocity_baselines`          | SELECT  | `auth read baselines`                              | true  | —          | **investigar** | tabela tem coluna de dono (owner_id) e a policy permissiva anula o filtro                               |
| public | `team_closers`                      | SELECT  | `Authenticated can view team closers`              | true  | —          | **investigar** | tabela tem coluna de dono (closer_id) e a policy permissiva anula o filtro                              |
| public | `teams`                             | SELECT  | `Authenticated users can read teams`               | true  | —          | **investigar** | tabela tem coluna de dono (sdr_id) e a policy permissiva anula o filtro                                 |
| public | `territories`                       | SELECT  | `Anyone can view territories`                      | true  | —          | **investigar** | tabela tem coluna de dono (current_owner_id) e a policy permissiva anula o filtro                       |
| public | `territory_history`                 | SELECT  | `Auth users can read territory history`            | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `tournament_participants`           | SELECT  | `Auth users can read participants`                 | true  | —          | **investigar** | tabela tem coluna de dono (salesperson_id) e a policy permissiva anula o filtro                         |
| public | `tournaments`                       | SELECT  | `Auth users can read tournaments`                  | true  | —          | **investigar** | tabela tem coluna de dono (created_by) e a policy permissiva anula o filtro                             |
| public | `webhook_inbound_log`               | SELECT  | `webhook_inbound_log_authenticated_read`           | true  | —          | **investigar** | tabela ausente de `supabase/schema.sql` — policy órfã (ver etapa 207)                                   |
| public | `win_probability_deal_calibrations` | SELECT  | `Authenticated read wpdc`                          | true  | —          | **investigar** | tabela tem coluna de dono (owner_id) e a policy permissiva anula o filtro                               |

## Intencional (53)

| Schema | Tabela                              | Comando | Policy                                                  | USING | WITH CHECK | Decisão         | Por quê                                                                                                                          |
| ------ | ----------------------------------- | ------- | ------------------------------------------------------- | ----- | ---------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| public | `ai_narrative_cache`                | SELECT  | `Authenticated users can read cache`                    | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `app_config`                        | SELECT  | `authenticated read app_config`                         | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `auto_task_queue_settings`          | SELECT  | `auto_task_queue_settings_read_auth`                    | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `cadence_ab_assignments`            | SELECT  | `Authenticated can view ab assignments`                 | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `cadence_alert_templates`           | SELECT  | `Authenticated read for alert templates`                | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `cadence_funnel_rules`              | SELECT  | `Authenticated users can view funnel rules`             | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `cadence_outcome_rules`             | SELECT  | `Authenticated read for outcome rules`                  | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `cadence_steps`                     | SELECT  | `Authenticated users can read cadence_steps`            | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `cadences`                          | SELECT  | `Authenticated users can read cadences`                 | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `call_conversation_metrics`         | SELECT  | `ccm_select_authenticated`                              | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `call_metric_benchmarks`            | SELECT  | `cmb_select_authenticated`                              | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `call_objections`                   | SELECT  | `Authenticated read call objections`                    | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `call_question_analysis`            | SELECT  | `auth read question analysis`                           | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `call_questions`                    | SELECT  | `auth read questions`                                   | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `category_metrics`                  | SELECT  | `Authenticated users can read category_metrics`         | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `churn_alert_settings`              | SELECT  | `Anyone authenticated can read churn alert settings`    | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `coaching_skill_benchmarks`         | SELECT  | `coaching_bench_read_authenticated`                     | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `committee_coverage_history`        | SELECT  | `auth read coverage history`                            | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `daily_challenges`                  | SELECT  | `Authenticated can view daily challenges`               | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `deal_probability_scores`           | SELECT  | `Authenticated read deal scores`                        | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `deal_stage_transitions`            | SELECT  | `auth read stage transitions`                           | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `deal_velocity_alerts`              | SELECT  | `auth read velocity alerts`                             | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `duplicate_block_logs`              | SELECT  | `Authenticated users can view duplicate block logs`     | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `entity_versions`                   | SELECT  | `Authenticated users can view versions`                 | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `expansion_playbooks`               | SELECT  | `Authenticated users can view expansion playbooks`      | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `feature_flags`                     | SELECT  | `Authenticated users can view feature flags`            | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `follow_up_settings`                | SELECT  | `Authenticated users can read follow_up_settings`       | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `forecast_accuracy`                 | SELECT  | `fa_read_auth`                                          | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `icp_parameters`                    | SELECT  | `All authenticated can view ICP parameters`             | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `intent_audit_logs`                 | SELECT  | `Authenticated users can view intent audit logs`        | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `lead_intelligence_metrics`         | SELECT  | `Authenticated read lead_intelligence_metrics`          | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `leagues`                           | SELECT  | `Anyone can read leagues`                               | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `objection_library`                 | SELECT  | `Authenticated read objection library`                  | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `pipeline_coverage_recommendations` | SELECT  | `Authenticated users can view coverage recommendations` | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `pipeline_stages`                   | SELECT  | `Authenticated users can view pipeline stages`          | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `pipelines`                         | SELECT  | `Authenticated users can view pipelines`                | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `playbook_items`                    | SELECT  | `Authenticated users can read playbook_items`           | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `playbooks`                         | SELECT  | `Authenticated users can read playbooks`                | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `products`                          | SELECT  | `Authenticated users can read products`                 | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `race_rivalries_persistent`         | SELECT  | `Authenticated users can view rivalries`                | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `race_scoring_rules`                | SELECT  | `read_scoring_rules_authenticated`                      | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `race_seasons`                      | SELECT  | `view_race_seasons`                                     | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `race_team_members`                 | SELECT  | `Authenticated users can view team members`             | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `race_teams`                        | SELECT  | `Authenticated users can view teams`                    | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `stage_inactivity_rules`            | SELECT  | `Authenticated can read stage inactivity rules`         | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `stage_probabilities`               | SELECT  | `stage_probabilities_select`                            | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `status_transitions`                | SELECT  | `authenticated read status transitions`                 | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `tournament_matches`                | SELECT  | `Auth users can read matches`                           | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `weekly_challenges`                 | SELECT  | `Authenticated can view weekly challenges`              | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `weekly_matchups`                   | SELECT  | `Anyone can read matchups`                              | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `win_calibration_buckets`           | SELECT  | `Authenticated read win_calibration_buckets`            | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `win_loss_patterns`                 | SELECT  | `wlp read auth`                                         | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |
| public | `win_probability_calibrations`      | SELECT  | `Authenticated read calibrations`                       | true  | —          | **intencional** | referência/configuração compartilhada, ou agregado de BI — sem coluna de dono, de pessoa, de dinheiro de pessoa ou de credencial |

## Descartada — `roles` ≠ `authenticated` (6)

| Schema | Tabela                | Comando | Policy                                            | USING | WITH CHECK | Decisão        | Por quê                                           |
| ------ | --------------------- | ------- | ------------------------------------------------- | ----- | ---------- | -------------- | ------------------------------------------------- |
| public | `ai_narrative_cache`  | ALL     | `Service role manages cache`                      | true  | true       | **descartada** | roles=service_role — não muda o que esse papel vê |
| public | `edge_job_locks`      | ALL     | `Service role can manage job locks`               | true  | true       | **descartada** | roles=service_role — não muda o que esse papel vê |
| public | `edge_retry_events`   | INSERT  | `service_role_can_insert_edge_retry_events`       | —     | true       | **descartada** | roles=service_role — não muda o que esse papel vê |
| public | `plan_rollback_ddl`   | ALL     | `Internal admin only - service_role bypasses RLS` | true  | true       | **descartada** | roles=service_role — não muda o que esse papel vê |
| public | `v4_callback_alerts`  | INSERT  | `Service role writes v4 callback alerts`          | —     | true       | **descartada** | roles=service_role — não muda o que esse papel vê |
| public | `webhook_inbound_log` | ALL     | `webhook_inbound_log_service_all`                 | true  | true       | **descartada** | roles=service_role — não muda o que esse papel vê |

## Fora do escopo — schema da plataforma (1)

| Schema   | Tabela     | Comando | Policy                                 | USING | WITH CHECK | Decisão            | Por quê                                                |
| -------- | ---------- | ------- | -------------------------------------- | ----- | ---------- | ------------------ | ------------------------------------------------------ |
| realtime | `messages` | ALL     | `Authenticated users can use realtime` | true  | true       | **fora-do-escopo** | schema `realtime` é da plataforma Supabase, não do app |

## O que este documento não prova

- **A consulta não foi executada contra o banco nesta rodada.** O snapshot é
  `docs/estado/policies-snapshot.json`; se ele estiver defasado, o inventário herda a
  defasagem. `scripts/check-rls-policies-diff.mjs --export` regenera o snapshot quando houver
  `SUPABASE_DB_URL`, e `node scripts/gerar-rls-matriz.mjs --check` acusa defasagem na CI.
- **A classificação é por coluna, não por linha.** Uma tabela entra em "corrigir" porque tem
  coluna de pessoa ou de dinheiro de pessoa, mesmo que a policy seja `SELECT` e o dado já esteja
  publicado em relatório. Cada caso de "corrigir" ainda precisa de confirmação antes de virar
  migration.
- **"Intencional" não é aprovação de segurança.** É a ausência dos sinais que este critério
  consegue ver; um dado de negócio sensível que não se chama `email` nem `commission` passa como
  intencional.
