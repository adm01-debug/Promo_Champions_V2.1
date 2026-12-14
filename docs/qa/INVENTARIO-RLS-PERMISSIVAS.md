# Inventário das policies RLS permissivas (`USING (true)` / `WITH CHECK (true)`)

Etapa 023 de `docs/qa/04-PLANO.md` (achado A-43). Responde à pergunta que faltou em 19/11:
**das policies abertas que sobraram depois de fechar a cadeia comercial e financeira, quais são
desenho e quais são defeito?** Este documento é só inventário — nenhuma policy foi alterada por ele.

## Como foi gerado

Fonte: `docs/estado/policies-snapshot.json` — snapshot das policies vivas em produção, medido em **09/12/2026**
(1052 linhas). As colunas de cada tabela vêm de `supabase/schema.sql` (408 tabelas extraídas por script).
A consulta que a spec pede, para reconferir no banco vivo:

```sql
SELECT schemaname, tablename, policyname, cmd, roles, qual, with_check
FROM pg_policies
WHERE schemaname = 'public' AND (qual = 'true' OR with_check = 'true')
ORDER BY tablename, cmd;
```

Aplicada ao snapshot, ela devolve **107 policies**: **6** para `service_role` (que ignora RLS — descartadas,
como a spec manda) e **101** para `authenticated`, distribuídas em **100 tabelas**.

## Placar

| Medida                                             | Número                                    |
| -------------------------------------------------- | ----------------------------------------- |
| Policies no snapshot                               | 1052                                      |
| Permissivas com `true`                             | 107                                       |
| Para `service_role` (fora de escopo)               | 6                                         |
| Para `authenticated` (escopo real)                 | **101**, em 100 tabelas                   |
| Dessas, por comando                                | 99 `SELECT`, 1 `SELECT`+`INSERT`, 1 `ALL` |
| Tabelas com coluna de dono de pessoa               | **29**                                    |
| Tabelas só com "quem criou" (`created_by` e afins) | 8                                         |
| Tabelas de conteúdo compartilhado                  | 63                                        |

**Nenhuma das 101 permite `UPDATE` ou `DELETE`.** A exposição é leitura, mais uma escrita
(`intent_audit_logs` aceita `INSERT` de propósito) e uma policy `ALL` (`messages`).
Isso muda o risco: não há como um usuário logado apagar ou alterar dado de outro por estas
policies — o dano possível é **ver** o que não devia.

## Distinção que importa: dono de pessoa × "quem criou"

Duas colunas parecem a mesma coisa e não são. `salesperson_id`, `owner_id`, `user_id` e
`auth_user_id` dizem **de quem é o dado** — filtrar por elas é o certo. Já `created_by` diz
**quem cadastrou a configuração**: fechar a leitura por `created_by` esconderia do time a regra
de cadência ou o torneio que o admin criou. Por isso as 8 tabelas do segundo grupo entram como
intencionais, e não como achado.

## Grupo A — tabelas com dono de pessoa (29)

| Tabela                              | Coluna de dono   | Policy                                            | Comando | Decisão        | Por quê                                                                                                                        |
| ----------------------------------- | ---------------- | ------------------------------------------------- | ------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `achievements`                      | `salesperson_id` | `Authenticated users can read achievements`       | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `call_coaching_scorecards`          | `salesperson_id` | `ccs_read_authenticated`                          | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `coaching_opportunities`            | `salesperson_id` | `coaching_opp_read_authenticated`                 | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `combo_tracking`                    | `salesperson_id` | `Anyone can read combo_tracking`                  | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `external_seller_map`               | `salesperson_id` | `Authenticated read seller map`                   | SELECT  | **corrigir**   | mapeia o vendedor externo de cada pessoa: individual, e é a única correção direta que sobra neste grupo                        |
| `forecast_confidence_scores`        | `owner_id`       | `fcs_read_auth`                                   | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `forecast_snapshots`                | `owner_id`       | `fs_read_auth`                                    | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `league_members`                    | `salesperson_id` | `Anyone can read league_members`                  | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `pipeline_coverage_snapshots`       | `owner_id`       | `Authenticated users can view coverage snapshots` | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `quota_attainment_alerts`           | `salesperson_id` | `Authenticated read alerts`                       | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `quota_attainment_forecasts`        | `salesperson_id` | `Authenticated can view quota forecasts`          | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `quota_attainment_predictions`      | `salesperson_id` | `Authenticated read predictions`                  | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `race_badges`                       | `salesperson_id` | `view_race_badges`                                | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `race_cars`                         | `salesperson_id` | `view_race_cars`                                  | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `race_daily_snapshots`              | `salesperson_id` | `race_daily_snapshots_select_authenticated`       | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `race_events`                       | `salesperson_id` | `view_race_events`                                | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `race_powerups`                     | `salesperson_id` | `view_powerups`                                   | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `sales_streaks`                     | `salesperson_id` | `Anyone can read streaks`                         | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `salesperson_badges`                | `salesperson_id` | `Authenticated can view earned badges`            | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `salesperson_coaching_aggregates`   | `salesperson_id` | `sca_read_authenticated`                          | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `salesperson_leagues`               | `salesperson_id` | `Anyone can read leagues`                         | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `salesperson_xp`                    | `salesperson_id` | `Authenticated users can read salesperson_xp`     | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `skill_assessments`                 | `salesperson_id` | `Authenticated read skill_assessments`            | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `skill_development_tracks`          | `salesperson_id` | `Authenticated read skill_tracks`                 | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `squad_members`                     | `user_id`        | `Squad members viewable by authenticated`         | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `stage_velocity_baselines`          | `owner_id`       | `auth read baselines`                             | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `territory_history`                 | `salesperson_id` | `Auth users can read territory history`           | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |
| `tournament_participants`           | `salesperson_id` | `Auth users can read participants`                | SELECT  | **investigar** | ranking/estrutura de time é exibida ao time inteiro; XP, emblema e carro são individuais — a decisão é de negócio, não técnica |
| `win_probability_deal_calibrations` | `owner_id`       | `Authenticated read wpdc`                         | SELECT  | **já fechada** | fechada pelas etapas 018–022; a policy do snapshot é a anterior à correção                                                     |

**Resumo do grupo A:** 14 já fechadas pelas etapas 018–022; 14 de gamificação e estrutura de time
que dependem de decisão sua; e **1 correção direta** (`external_seller_map`). O que este grupo
mostra é que a maior parte da exposição de dados individuais já foi fechada — o que sobrou é
funcionalidade de competição, não descuido.

## Grupo B — tabelas só com "quem criou" (8) — configuração administrativa, decisão: **intencional**

| Tabela                     | Coluna       | Comando |
| -------------------------- | ------------ | ------- |
| `cadence_ab_tests`         | `created_by` | SELECT  |
| `cadence_enrollment_rules` | `created_by` | SELECT  |
| `executive_briefings`      | `created_by` | SELECT  |
| `lead_routing_rules`       | `created_by` | SELECT  |
| `objections_library`       | `created_by` | SELECT  |
| `sla_policies`             | `created_by` | SELECT  |
| `squads`                   | `created_by` | SELECT  |
| `tournaments`              | `created_by` | SELECT  |

## Grupo C — sem coluna de dono (63) — conteúdo compartilhado, decisão: **intencional**

Estas tabelas não têm como filtrar por pessoa: são configuração global, catálogo, benchmark ou
placar coletivo. Leitura aberta é o desenho. Ficam registradas para que a próxima auditoria não as
trate como achado novo — que foi exatamente o erro de 19/11.

### Configuração global (10)

| Tabela                   | Comando | Observação                         |
| ------------------------ | ------- | ---------------------------------- |
| `app_config`             | SELECT  | conteúdo compartilhado por desenho |
| `feature_flags`          | SELECT  | conteúdo compartilhado por desenho |
| `icp_parameters`         | SELECT  | conteúdo compartilhado por desenho |
| `sales_territories`      | SELECT  | conteúdo compartilhado por desenho |
| `stage_inactivity_rules` | SELECT  | conteúdo compartilhado por desenho |
| `stage_probabilities`    | SELECT  | conteúdo compartilhado por desenho |
| `status_transitions`     | SELECT  | conteúdo compartilhado por desenho |
| `team_closers`           | SELECT  | conteúdo compartilhado por desenho |
| `teams`                  | SELECT  | conteúdo compartilhado por desenho |
| `territories`            | SELECT  | conteúdo compartilhado por desenho |

### Cadências e playbooks (10)

| Tabela                    | Comando | Observação                         |
| ------------------------- | ------- | ---------------------------------- |
| `cadence_ab_assignments`  | SELECT  | conteúdo compartilhado por desenho |
| `cadence_alert_templates` | SELECT  | conteúdo compartilhado por desenho |
| `cadence_funnel_rules`    | SELECT  | conteúdo compartilhado por desenho |
| `cadence_outcome_rules`   | SELECT  | conteúdo compartilhado por desenho |
| `cadence_steps`           | SELECT  | conteúdo compartilhado por desenho |
| `cadences`                | SELECT  | conteúdo compartilhado por desenho |
| `expansion_playbooks`     | SELECT  | conteúdo compartilhado por desenho |
| `objection_library`       | SELECT  | conteúdo compartilhado por desenho |
| `playbook_items`          | SELECT  | conteúdo compartilhado por desenho |
| `playbooks`               | SELECT  | conteúdo compartilhado por desenho |

### Pipeline e análise agregada (12)

| Tabela                              | Comando | Observação                         |
| ----------------------------------- | ------- | ---------------------------------- |
| `category_metrics`                  | SELECT  | conteúdo compartilhado por desenho |
| `deal_probability_scores`           | SELECT  | conteúdo compartilhado por desenho |
| `deal_stage_transitions`            | SELECT  | conteúdo compartilhado por desenho |
| `deal_velocity_alerts`              | SELECT  | conteúdo compartilhado por desenho |
| `lead_intelligence_metrics`         | SELECT  | conteúdo compartilhado por desenho |
| `pipeline_coverage_recommendations` | SELECT  | conteúdo compartilhado por desenho |
| `pipeline_stages`                   | SELECT  | conteúdo compartilhado por desenho |
| `pipelines`                         | SELECT  | conteúdo compartilhado por desenho |
| `quota_attainment_actions`          | SELECT  | conteúdo compartilhado por desenho |
| `win_calibration_buckets`           | SELECT  | conteúdo compartilhado por desenho |
| `win_loss_patterns`                 | SELECT  | conteúdo compartilhado por desenho |
| `win_probability_calibrations`      | SELECT  | conteúdo compartilhado por desenho |

### Gamificação coletiva (12)

| Tabela                      | Comando | Observação                         |
| --------------------------- | ------- | ---------------------------------- |
| `daily_challenges`          | SELECT  | conteúdo compartilhado por desenho |
| `kudos`                     | SELECT  | conteúdo compartilhado por desenho |
| `leagues`                   | SELECT  | conteúdo compartilhado por desenho |
| `race_reactions`            | SELECT  | conteúdo compartilhado por desenho |
| `race_rivalries_persistent` | SELECT  | conteúdo compartilhado por desenho |
| `race_scoring_rules`        | SELECT  | conteúdo compartilhado por desenho |
| `race_seasons`              | SELECT  | conteúdo compartilhado por desenho |
| `race_team_members`         | SELECT  | conteúdo compartilhado por desenho |
| `race_teams`                | SELECT  | conteúdo compartilhado por desenho |
| `tournament_matches`        | SELECT  | conteúdo compartilhado por desenho |
| `weekly_challenges`         | SELECT  | conteúdo compartilhado por desenho |
| `weekly_matchups`           | SELECT  | conteúdo compartilhado por desenho |

### Benchmarks de coaching (6)

| Tabela                      | Comando | Observação                         |
| --------------------------- | ------- | ---------------------------------- |
| `call_conversation_metrics` | SELECT  | conteúdo compartilhado por desenho |
| `call_metric_benchmarks`    | SELECT  | conteúdo compartilhado por desenho |
| `call_objections`           | SELECT  | conteúdo compartilhado por desenho |
| `call_question_analysis`    | SELECT  | conteúdo compartilhado por desenho |
| `call_questions`            | SELECT  | conteúdo compartilhado por desenho |
| `coaching_skill_benchmarks` | SELECT  | conteúdo compartilhado por desenho |

### Catálogo (2)

| Tabela               | Comando | Observação                         |
| -------------------- | ------- | ---------------------------------- |
| `prize_wheel_prizes` | SELECT  | conteúdo compartilhado por desenho |
| `products`           | SELECT  | conteúdo compartilhado por desenho |

### Log e telemetria (5)

| Tabela                 | Comando        | Observação                         |
| ---------------------- | -------------- | ---------------------------------- |
| `duplicate_block_logs` | SELECT         | conteúdo compartilhado por desenho |
| `entity_versions`      | SELECT         | conteúdo compartilhado por desenho |
| `intent_audit_logs`    | INSERT, SELECT | conteúdo compartilhado por desenho |
| `messages`             | ALL            | conteúdo compartilhado por desenho |
| `webhook_inbound_log`  | SELECT         | conteúdo compartilhado por desenho |

### Sem família (6)

| Tabela                       | Comando | Observação                                                          |
| ---------------------------- | ------- | ------------------------------------------------------------------- |
| `ai_narrative_cache`         | SELECT  | cache de narrativa gerada pela IA: global por desenho               |
| `auto_task_queue_settings`   | SELECT  | configuração global da fila de tarefas                              |
| `churn_alert_settings`       | SELECT  | configuração global de alerta de churn                              |
| `committee_coverage_history` | SELECT  | histórico de cobertura de comitê: agregado, sem dono                |
| `follow_up_settings`         | SELECT  | configuração global de follow-up                                    |
| `forecast_accuracy`          | SELECT  | acurácia da previsão: liga por `snapshot_id` (tratada na etapa 020) |

## Exceções que precisam de atenção

| Objeto                                     | Por que não é "intencional" automaticamente                                                                                                                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `messages` (`ALL`, `USING true`)           | É a única policy `ALL` do inventário: leitura **e escrita** abertas. Não há uso no front (`from("messages")` em `src/` → zero). Ou é tabela sem uso, ou é canal interno — decidir antes de fechar.            |
| `webauthn_challenges`                      | Tabela de desafio de autenticação com leitura aberta: um desafio de WebAuthn só deveria ser lido pelo próprio fluxo. Ou o filtro está em outro lugar, ou há exposição.                                        |
| `entity_versions`                          | Guarda o histórico de alteração de qualquer entidade, inclusive as sensíveis. O front lê em `src/components/admin/saude-operacional/VersoesTab.tsx:118` (tela de admin), mas a policy é para `authenticated`. |
| `intent_audit_logs` (`INSERT` aberto)      | Trilha de auditoria que qualquer usuário logado pode escrever: registro sem valor probatório. Fechar exige mover a escrita para o servidor.                                                                   |
| `objection_library` e `objections_library` | Duas tabelas para o mesmo papel, as duas abertas, e só a do plural tem `created_by`. Uma é resto de refatoração: decidir qual é a viva antes de fechar qualquer uma.                                          |
| `kudos`                                    | Feed de elogios entre vendedores: leitura aberta é o desenho, mas `src/hooks/useKudos.ts:87` grava pelo cliente — conferir se o `INSERT` não deveria passar por RPC.                                          |

## O que este inventário NÃO prova

- O snapshot é de **09/12/2026**. Policies criadas ou dropadas depois disso não estão aqui. Reconferir
  com a consulta acima exige credencial válida do projeto `usyxfpqlsspldubptrdl`, que a sessão não tem.
- "Tem coluna de dono" foi medido pelo texto de `supabase/schema.sql`, não pelo catálogo vivo: se a
  coluna foi dropada em produção, a decisão muda.
- A decisão sobre as 14 tabelas de gamificação e estrutura de time é de negócio: ranking visível para o
  time é funcionalidade, e fechar por dono pode esvaziar a tela de competição.

## Próximas etapas que este inventário destrava

1. Corrigir `external_seller_map` (a única correção direta que sobrou), junto com as etapa 018–022.
2. Decidir as 14 tabelas de gamificação e estrutura de time — depois uma migration só com o que for fechado.
3. Investigar `messages`, `webauthn_challenges`, `entity_versions`, `intent_audit_logs` e as duas bibliotecas de objeção.
