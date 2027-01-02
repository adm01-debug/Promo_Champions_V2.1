# CONTEXTO PARA AGENTES DE IA — ÍNDICE ÚNICO

> Gerado automaticamente por indice.py · 2027-01-02 14:05 UTC · HEAD `58cab96327` · Não edite à mão.

Um sistema, três fontes de verdade, três produtores independentes. **Leia este arquivo e vá direto à fonte certa.** Cada fato tem um dono: se duas fontes discordarem, vale o dono.

## Onde está cada coisa

| Preciso de… | Fonte (dona do fato) | Onde ler | Estado |
|---|---|---|---|
| Regras que não podem ser quebradas: RLS por operação, estados e transições, validações, fórmulas, prazos, erros de negócio, testes como especificação, inconsistências código×schema (NÃO VERIFICADO) e regras humanas (`manual/`) | **regras de negócio** | `docs/contexto/regras/07-REGRAS-DE-NEGOCIO.md` | ok · 1 min atrás (coleta 2027-01-02 14:04 UTC) |
| Tabelas, colunas, RLS/políticas, funções, triggers, cron, storage, lints — **como está em produção agora** | **banco real** | `docs/contexto/supabase/README.md` | desatualizado · 109 min atrás (coleta 2027-01-02 12:16 UTC) · ⚠️ desatualizado há 1h49 |
| Rotas, telas, módulos, hooks, edge functions, grafo de dependências, testes, scripts, convenções | **código** | `docs/contexto/codigo/INDEX.md` | ok · 0 min atrás (coleta 2027-01-02 14:05 UTC) |

## Ordem de leitura antes de qualquer tarefa ou planejamento

1. **regras de negócio** — Qualquer mudança de comportamento · Antes de criar status/valor/validação · Antes de planejar.
2. **banco real** — Vou tocar tabela/coluna/política/função SQL · Quero saber se algo existe de verdade no banco.
3. **código** — Vou mexer em tela/rota/hook/edge · Preciso saber onde uma coisa vive e quem a usa.

## Regras do protocolo

- Tabela/coluna/política existe? → **banco real**. Migrations do repo são histórico, não estado.
- Onde fica, quem chama, o que importa o quê? → **código**.
- Pode fazer isso? Qual estado vem depois? Qual o limite? → **regras de negócio** (inclui `manual/`, escrito por humanos, prioridade máxima).
- Item listado como **NÃO VERIFICADO** ou **inconsistência** em qualquer fonte: confirme na fonte dona antes de assumir.
- Nada aqui é editado à mão. Para registrar uma regra que só o negócio sabe, escreva em `manual/` da fonte de regras.

<details><summary>Arquivos de <b>banco real</b> (`docs/contexto/supabase/`)</summary>

- `docs/contexto/supabase/CHANGELOG.md`
- `docs/contexto/supabase/README.md`
- `docs/contexto/supabase/auth.md`
- `docs/contexto/supabase/cron-runs.md`
- `docs/contexto/supabase/cron.md`
- `docs/contexto/supabase/edge-functions.md`
- `docs/contexto/supabase/errors.md`
- `docs/contexto/supabase/extensions.md`
- `docs/contexto/supabase/foreign-servers.md`
- `docs/contexto/supabase/functions.md`
- `docs/contexto/supabase/grants.md`
- `docs/contexto/supabase/indexes.md`
- `docs/contexto/supabase/lints.md`
- `docs/contexto/supabase/manifest.json`
- `docs/contexto/supabase/migrations.md`
- `docs/contexto/supabase/policies.md`
- `docs/contexto/supabase/project-config.md`
- `docs/contexto/supabase/queues.md`
- `docs/contexto/supabase/realtime.md`
- `docs/contexto/supabase/relationships.md`
- `docs/contexto/supabase/roles.md`
- `docs/contexto/supabase/schemas.md`
- `docs/contexto/supabase/sequences.md`
- `docs/contexto/supabase/snapshot.json`
- `docs/contexto/supabase/stats.json`
- `docs/contexto/supabase/stats.md`
- `docs/contexto/supabase/storage.md`
- `docs/contexto/supabase/tables.md`
- `docs/contexto/supabase/tables/_supabase_internal_triggers.md`
- `docs/contexto/supabase/tables/private/acesso_dp.md`
- `docs/contexto/supabase/tables/private/alteracao_pedido_aprovador_previsto.md`
- `docs/contexto/supabase/tables/private/colaborador_dp.md`
- `docs/contexto/supabase/tables/private/colaborador_dp_trilha.md`
- `docs/contexto/supabase/tables/private/comissao_percentual_dp.md`
- `docs/contexto/supabase/tables/private/destino_ligado.md`
- `docs/contexto/supabase/tables/private/giros_creditados.md`
- `docs/contexto/supabase/tables/private/marca_de_teste_aplicada.md`
- `docs/contexto/supabase/tables/private/marca_de_teste_correcao.md`
- `docs/contexto/supabase/tables/private/marca_de_teste_historico.md`
- `docs/contexto/supabase/tables/private/pedido_cancelamento.md`
- `docs/contexto/supabase/tables/private/pedido_direcao.md`
- `docs/contexto/supabase/tables/private/pedido_teste_saida.md`
- `docs/contexto/supabase/tables/private/progressive_goal_sales.md`
- `docs/contexto/supabase/tables/private/singu_responsavel_aplicado.md`
- `docs/contexto/supabase/tables/private/singu_responsavel_pendente.md`
- `docs/contexto/supabase/tables/private/territorios_antes_20270348.md`
- `docs/contexto/supabase/tables/private/vendedor_dp.md`
- `docs/contexto/supabase/tables/public/ab_tests.md`
- `docs/contexto/supabase/tables/public/access_denied_logs.md`
- `docs/contexto/supabase/tables/public/account_activities.md`
- `docs/contexto/supabase/tables/public/account_contacts.md`
- `docs/contexto/supabase/tables/public/account_plans.md`
- `docs/contexto/supabase/tables/public/accounts.md`
- `docs/contexto/supabase/tables/public/achievements.md`
- `docs/contexto/supabase/tables/public/active_power_ups.md`
- `docs/contexto/supabase/tables/public/active_sessions.md`
- `docs/contexto/supabase/tables/public/activities.md`
- `docs/contexto/supabase/tables/public/activity_audit_logs.md`
- `docs/contexto/supabase/tables/public/activity_goals.md`
- `docs/contexto/supabase/tables/public/agenda_events.md`
- `docs/contexto/supabase/tables/public/ai_agent_actions.md`
- `docs/contexto/supabase/tables/public/ai_agent_runs.md`
- `docs/contexto/supabase/tables/public/ai_narrative_cache.md`
- `docs/contexto/supabase/tables/public/ai_sales_insights.md`
- `docs/contexto/supabase/tables/public/alteracao_pedido.md`
- `docs/contexto/supabase/tables/public/alteracao_pedido_aprovador.md`
- `docs/contexto/supabase/tables/public/alteracao_pedido_decisao.md`
- `docs/contexto/supabase/tables/public/api_tokens.md`
- `docs/contexto/supabase/tables/public/app_config.md`
- `docs/contexto/supabase/tables/public/approval_decisions.md`
- `docs/contexto/supabase/tables/public/approval_requests.md`
- `docs/contexto/supabase/tables/public/approval_workflows.md`
- `docs/contexto/supabase/tables/public/asset_usage_logs.md`
- `docs/contexto/supabase/tables/public/audit_log.md`
- `docs/contexto/supabase/tables/public/audit_logs.md`
- `docs/contexto/supabase/tables/public/auto_task_queue_settings.md`
- `docs/contexto/supabase/tables/public/automation_runs.md`
- `docs/contexto/supabase/tables/public/automation_workflows.md`
- `docs/contexto/supabase/tables/public/available_spins.md`
- `docs/contexto/supabase/tables/public/battle_participants.md`
- … +422

</details>

<details><summary>Arquivos de <b>código</b> (`docs/contexto/codigo/`)</summary>

- `docs/contexto/codigo/GRAPH_REPORT.md`
- `docs/contexto/codigo/INDEX.md`
- `docs/contexto/codigo/banco.json`
- `docs/contexto/codigo/baseline.json`
- `docs/contexto/codigo/componentes.json`
- `docs/contexto/codigo/convencoes.json`
- `docs/contexto/codigo/edge-functions.json`
- `docs/contexto/codigo/ferramentas.json`
- `docs/contexto/codigo/grafo-arestas.json`
- `docs/contexto/codigo/grafo-graphify.json`
- `docs/contexto/codigo/grafo.json`
- `docs/contexto/codigo/hooks.json`
- `docs/contexto/codigo/logica.json`
- `docs/contexto/codigo/manifest.json`
- `docs/contexto/codigo/modulos.json`
- `docs/contexto/codigo/rotas.json`
- `docs/contexto/codigo/scripts.json`
- `docs/contexto/codigo/testes.json`

</details>

<details><summary>Arquivos de <b>regras de negócio</b> (`docs/contexto/regras/`)</summary>

- `docs/contexto/regras/07-REGRAS-DE-NEGOCIO.md`
- `docs/contexto/regras/10-ACESSO-E-SEGURANCA.md`
- `docs/contexto/regras/11-GLOSSARIO-E-LACUNAS.md`
- `docs/contexto/regras/context.json`
- `docs/contexto/regras/manifest.json`
- `docs/contexto/regras/manual/README.md`
- `docs/contexto/regras/manual/TEMPLATE-regras-de-negocio.md`

</details>
