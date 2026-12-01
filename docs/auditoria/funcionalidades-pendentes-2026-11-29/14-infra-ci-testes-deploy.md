# Infra, CI, testes e deploy

[Voltar ao índice](README.md)

702 itens não implementados, parciais ou não verificáveis neste domínio.

## Não implementado (166)

### F1166 · Etapa 35 (Graphify): Publicar visualização privada e utilizável

- **Tipo:** Componente
- **O que os docs afirmam:** HTML local por comunidade/filtro sem tela no produto; escape e a11y.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:323-328`
- **O que falta:** nada a refutar; confirma ausência total do artefato.
- **Evidência:** docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:323-328 (pendente); docs/graphify/BASELINE_AST_SRC_2026-09-11.md:39 'não foi gerado HTML nem clusterização'; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:485 etapa 35 = NI, 'graph.html ignorado; nenhuma alternativa'. `grep -rn -i 'html\\|escape\\|visualiz' scripts/graphify-local.mjs scripts/graphify/*.mjs` → 0 resultados (só docs/graphify/README.md:83, que proíbe publicar HTML).| cético: `grep -rn -i 'html\|escape\|visualiz' scripts/graphify-local.mjs scripts/graphify-local.unit.mjs` → 0 resultados; nenhum diretório .graphify-local/ com HTML gerado no repo.

### F3612 · Agendamento (cron) fn_check_slo_burn_rate (2 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Agendamento do SLO burn-rate no pg_cron está pendente.| NÃO INICIADO: função criada em 20261002000100_slo_burn_rate.sql sem cron.schedule.
- **Fontes:** `docs/runbooks/alertas-operacionais.md:65`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:321`
- **O que falta:** Falta o job pg_cron chamando public.fn_check_slo_burn_rate(), versionado em migration.
- **Evidência:** nenhum job em pg_cron para "fn_check_slo_burn_rate" (cron.md, 45 jobs)| cético: A função existe no banco real: contexto/supabase/functions.md:179 (public.fn_check_slo_burn_rate, grant só service_role). Nenhum job a agenda: grep -i slo cron.md → 0 resultados entre os 45 jobs. A migration supabase/migrations/20261002000100_slo_burn_rate.sql não contém cron.schedule.

### F3613 · Cron versionado `reindex-tables`

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** O doc lista `reindex-tables` entre os 25 jobs pg_cron versionados em migrations (não verificado no banco).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:5`
- **O que falta:** Falta o cron.schedule('reindex-tables') ativo e versionado. A afirmação do doc de que ele é 'versionado' é falsa.
- **Evidência:** nenhum job em pg_cron para "reindex-tables" (cron.md, 45 jobs)| cético: O cron nunca foi versionado de verdade. supabase/migrations/20260104184000_performance_indexes_additional.sql:64 só tem a linha comentada '-- SELECT cron.schedule('reindex-tables', ...)'. grep reindex cron.md → 0 resultados. A função public.reindex_tables existe no banco (functions.md:322), com grant anon, authenticated e service_role.

### F3615 · Etapa 052 (CI): Schedule de smoke diário para edge-functions-bundle (deno check de 170 funções)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Detecta esm.sh/npm: quebrado sem PR.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:124`
- **O que falta:** Falta adicionar 'schedule: - cron' diário em edge-functions-bundle.yml.
- **Evidência:** nenhum job em pg_cron para "edge-functions-bundle" (cron.md, 45 jobs)| cético: .github/workflows/edge-functions-bundle.yml:3-20 só dispara em push/pull_request. grep -c schedule .github/workflows/edge-functions-bundle.yml → 0.

### F1170 · Etapa 100 (CI): Revisão trimestral automatizada no N8N (actionlint/zizmor, actions desatualizadas, falhas de schedule)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** 1º dia do trimestre reabre este documento.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:187`
- **O que falta:** nada a refutar; confirma ausência total.
- **Evidência:** docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:187 (planejado). `grep -rn -i 'trimestr\\|quarter' .github/workflows/*.yml` → 0 resultados; única integração N8N no repo é .github/workflows/ci-failure-alert.yml:4-5,46-54 (alerta de falha em main). Nenhum artefato (workflow, script ou doc de fluxo) de revisão trimestral.| cético: `grep -rn -i 'trimestr\|quarter' .github/workflows/*.yml` → 0 resultados; único uso de N8N no repo é ci-failure-alert.yml (alerta de falha de CI, não revisão trimestral).

### F3617 · Lembrete automático de rotação de secrets

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** docs/SECRETS_ROTATION.md:69-70 prevê lembrete; não existe.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:65`
- **O que falta:** Falta um workflow agendado (.github/workflows/secrets-rotation-reminder.yml) que abra issue de rotação trimestral/semestral.
- **Evidência:** nenhum job em pg_cron para "secrets-rotation-reminder" (cron.md, 45 jobs)| cético: Não há workflow de lembrete: grep -rni 'rotation\|rotação\|secrets-rotation' .github/workflows → 0 resultados. A política de cadência existe só como texto em docs/SECRETS_ROTATION.md:65-72.

### F1187 · 3 SLOs formais documentados no RUNBOOK (disponibilidade log-web-vitals, p95 top 5 functions, taxa DLQ)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc aponta SLOs sem definição auditável; ação: documentar 3 SLOs com query pronta no RUNBOOK.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:235,240,577`
- **O que falta:** confirma: criar seção 'SLOs' em docs/RUNBOOK.md com os 3 targets e queries.
- **Evidência:** `grep -rn -i slo docs/RUNBOOK.md` → 0 resultados (368 linhas). docs/PROCESSOS.md:68-77 'Revisão mensal de SLOs' declara os 3 SLOs como Pendente. docs/runbooks/alertas-operacionais.md:50-66 documenta só burn-rate (fn_check_slo_burn_rate, thresholds em app_config) com agendamento pg_cron pendente — não são os 3 SLOs (disponibilidade log-web-vitals, p95 top 5 functions, taxa DLQ) com query pronta. Fonte: AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:240.| cético: `grep -n -i slo docs/RUNBOOK.md` → 0 resultados (arquivo existe mas sem seção de SLO).

### F1200 · Achado U: Lighthouse com upload.target temporary-public-storage e numberOfRuns 3

- **Tipo:** Doc/config
- **O que os docs afirmam:** Relatório em URL pública; 3 runs por PR.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:49`
- **O que falta:** Trocar upload.target para filesystem e/ou reduzir numberOfRuns para 1.
- **Evidência:** .lighthouserc.json:7 `"numberOfRuns": 3` e :23-25 `"upload": {"target": "temporary-public-storage"}` inalterados; usado por pr-checks.yml:631-634 (treosh/lighthouse-ci-action, uploadArtifacts: true) e qa-exhaustive.yml:117. Nenhum doc registra aceite da URL pública.| cético: .lighthouserc.json: "numberOfRuns": 3 e "upload":{"target":"temporary-public-storage"} inalterados; usado em pr-checks.yml:631-634 (treosh/lighthouse-ci-action, uploadArtifacts:true).

### F1204 · ADR de topologia (destino de rapjs)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 3 P: decisão em IDENTIDADE_BANCO e CLAUDE.md, sem ADR.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:21`
- **O que falta:** Criar ADR-011 de topologia/banco canônico.
- **Evidência:** ausente: `grep -rln 'rapjs\\|topologia\\|usyxf' docs/decisions/*.md` → 0 resultados; docs/decisions tem ADR-001..010 (RBAC, React Query, RLS, circuit breaker, idempotência, request-id, retenção, SECURITY DEFINER, sessionStorage/CSP, service layer, WebAuthn), nenhum sobre topologia/banco canônico. A decisão de fato segue em docs/estado/IDENTIDADE_BANCO_2026-09-13.md e AGENTS.md §7, como aponta docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:21.| cético: grep -rln 'rapjs\\|topologia\\|usyxf' docs/decisions/*.md → 0 resultados; os 11 ADRs existentes (001-010, com dois ADR-010) cobrem RBAC, React Query, RLS, circuit breaker, idempotência, request-id, retenção, SECURITY DEFINER, sessionStorage/CSP, service layer e WebAuthn — nenhum sobre topologia de banco.

### F1207 · Ambiente de staging

- **Tipo:** Doc/config
- **O que os docs afirmam:** Não existe staging; docs/STAGING.md contradiz.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:125`
- **O que falta:** Decisão de custo do dono: criar projeto Supabase de staging e configurar secrets.
- **Evidência:** docs/STAGING.md:3: 'Hoje existe um único projeto Supabase de produção (usyxfpqlsspldubptrdl)'; §7 'CI com staging (futuro)' (STAGING.md:66-70). Nenhum workflow sobe banco efêmero: `grep -nE 'supabase (start\|db start)\|services:\|image: (postgres\|supabase)' .github/workflows/*.yml` → 0; sql-tests usa `SUPABASE_DB_URL` de produção (pr-checks.yml:384,396-400); e2e roda no environment pr-preview contra o backend real (pr-checks.yml:472, quote-to-sale-e2e.yml:66,107). Não há secrets STAGING_* (API list_actions_secrets: 10 secrets, nenhum STAGING).| cético: grep -nE 'supabase (start\|db start)\|services:\|image: (postgres\|supabase)' .github/workflows/_.yml → 0 resultados; lista de 12 secrets do GitHub (github_list_actions_secrets) não contém nenhum STAGING__.

### F1215 · Arquivo tests/components/TelemetryCharts.test.tsx citado em TELEMETRY_MODULE_DOCS.md nunca existiu

- **Tipo:** Doc/config
- **O que os docs afirmam:** Citado como prova em TELEMETRY_MODULE_DOCS.md; git log --all mostra que nunca existiu no repositório.
- **Fontes:** `docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:139`
- **O que falta:** Criar o spec de gráficos de telemetria ou remover a tabela/exemplos da seção 9 (docs/TELEMETRY_MODULE_DOCS.md:692-756).
- **Evidência:** ausente: ls tests/components/TelemetryCharts.test.tsx → No such file; git log --all --oneline -- tests/components/TelemetryCharts.test.tsx (histórico completo, 12.915 commits após --unshallow) → 0 commits. Doc ainda cita: docs/TELEMETRY_MODULE_DOCS.md:8, :695 ("38 testes"), :731, :754; o próprio cabeçalho docs/TELEMETRY_MODULE_DOCS.md:7-11 admite que os arquivos não existem (verificado 2026-10-18). Único teste de telemetria que já existiu: src/components/admin/telemetry/**tests**/TelemetryModule.test.tsx (commit bd52c0991), também ausente no HEAD.| cético: ausente: ls tests/components/TelemetryCharts.test.tsx → No such file; git log --all --oneline -- tests/components/TelemetryCharts.test.tsx → 0 commits (repo não shallow, 13.743 commits). Doc ainda cita: docs/TELEMETRY_MODULE_DOCS.md:8, :695 ("38" testes), :731, :754; cabeçalho docs/TELEMETRY_MODULE_DOCS.md:6-11 já admite que não exist…

### F1216 · Arquivo tests/lib/external-db-bridge-telemetry.test.ts citado em TELEMETRY_MODULE_DOCS.md nunca existiu

- **Tipo:** Doc/config
- **O que os docs afirmam:** Citado como prova em TELEMETRY_MODULE_DOCS.md; git log --all mostra que nunca existiu no repositório.
- **Fontes:** `docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:141`
- **O que falta:** Criar o teste de emitTelemetry da external-db-bridge ou remover docs/TELEMETRY_MODULE_DOCS.md:697 e :753-756.
- **Evidência:** ausente: ls tests/lib/external-db-bridge-telemetry.test.ts → No such file; git log --all -- tests/lib/external-db-bridge-telemetry.test.ts (histórico completo) → 0 commits. Citado em docs/TELEMETRY_MODULE_DOCS.md:9, :697 ("67 testes"), :756; cabeçalho :7-11 reconhece a inexistência.| cético: ausente: ls tests/lib/external-db-bridge-telemetry.test.ts → No such file; git log --all -- tests/lib/external-db-bridge-telemetry.test.ts → 0 commits. Citado em docs/TELEMETRY_MODULE_DOCS.md:9, :697 ("67"), :756; cabeçalho :6-11 reconhece a inexistência.

### F1217 · Arquivo tests/lib/telemetry-logic.test.ts citado em TELEMETRY_MODULE_DOCS.md nunca existiu

- **Tipo:** Doc/config
- **O que os docs afirmam:** Citado como prova em TELEMETRY_MODULE_DOCS.md; git log --all mostra que nunca existiu no repositório.
- **Fontes:** `docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:140`
- **O que falta:** Criar o spec de lógica pura (thresholds/severidade/CSV) ou remover docs/TELEMETRY_MODULE_DOCS.md:694 e :704-730.
- **Evidência:** ausente: ls tests/lib/telemetry-logic.test.ts → No such file; git log --all -- tests/lib/telemetry-logic.test.ts (histórico completo) → 0 commits. Citado em docs/TELEMETRY_MODULE_DOCS.md:8, :694 ("77 testes"), :704, :753; cabeçalho :7-11 reconhece a inexistência.| cético: ausente: ls tests/lib/telemetry-logic.test.ts → No such file; git log --all -- tests/lib/telemetry-logic.test.ts → 0 commits. Citado em docs/TELEMETRY_MODULE_DOCS.md:8, :694 ("77"), :704, :753.

### F1218 · Arquivo tests/pages/AdminTelemetriaPage.test.tsx citado em TELEMETRY_MODULE_DOCS.md nunca existiu

- **Tipo:** Doc/config
- **O que os docs afirmam:** Citado como prova em TELEMETRY_MODULE_DOCS.md; git log --all mostra que nunca existiu no repositório.
- **Fontes:** `docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:138`
- **O que falta:** Criar teste da página /admin/telemetria ou remover docs/TELEMETRY_MODULE_DOCS.md:696 e :755.
- **Evidência:** ausente: ls tests/pages/AdminTelemetriaPage.test.tsx → No such file; git log --all -- tests/pages/AdminTelemetriaPage.test.tsx e -- tests/pages/AdminTelemetria.test.tsx (histórico completo) → 0 commits cada. O doc cita a variante tests/pages/AdminTelemetria.test.tsx em docs/TELEMETRY_MODULE_DOCS.md:9 e :696 ("47 testes"); cabeçalho :7-11 reconhece a inexistência. docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:134 registra "nunca existiu".| cético: ausente: ls tests/pages/AdminTelemetriaPage.test.tsx e tests/pages/AdminTelemetria.test.tsx → No such file; git log --all -- (ambos) → 0 commits. Doc cita a variante AdminTelemetria.test.tsx em docs/TELEMETRY_MODULE_DOCS.md:9, :696 ("47"), :755.

### F1228 · Baseline de tráfego/erros 30-90 dias

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 20 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:34`
- **O que falta:** Inventário de consumidores reais 30-90 dias a partir de logs de edges/cron_runs/error_logs, versionado em inventario/estado/ ou docs/estado/.
- **Evidência:** ausente: grep -rniE 'baseline de tr[aá]fego\|tr[aá]fego/erros\|inventário de consumidores' docs → só as listas de pendência (docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:34 "\| 20| Baseline de tráfego/erros \| NI \| ausente \|", AUDITORIA_EXAUSTIVA_2026-08-26, STATUS_100_ETAPAS_2026-08-30); grep em scripts/ e .github/ → 0 artefatos de baseline de tráfego. \| cético: ausente: grep -rliE 'consumidores reais\|baseline de tr[aá]fego\|tr[aá]fego 30\|inventário de consumidores' docs inventario scripts → só listas de pendência (A_planos_execucao.md:34, AUDITORIA_EXAUSTIVA_2026-08-26, STATUS_100_ETAPAS_2026-08-30, C_estado_runbooks.md:224 que trata de feature flags). inventario/estado/edges.json só tem chave sem_chamador_no_repo (chamadores estáticos no código, não tráfego).

### F1265 · Congelamento de deploys destrutivos registrado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 2 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:20`
- **O que falta:** Registrar formalmente a janela de congelamento (doc em docs/execucao/) ou declarar a etapa obsoleta, como já apontado pelo verificador inicial.
- **Evidência:** ausente: grep -rniE 'janela de mudan\|change freeze\|freeze window' docs/ CHANGELOG.md (fora de docs/auditoria e docs/execucao/STATUS_100_ETAPAS) → 0 resultados. Único registro é o status pendente: docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:20 ('NI; nenhuma janela registrada') e docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:120 ('🔶 Decisão do operador'). Migrations continuaram até supabase/migrations/20261119700000_fix_rls_sales_activities_using_true.sql.| cético: Confirmado: grep -rniE 'janela de mudan\|change freeze\|freeze window\|congelamento' docs/ CHANGELOG.md só retorna citações do próprio plano pendente (docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:658, docs/auditoria/funcionalidades-pendentes-2026-11-28/14-infra-ci-testes-deploy.md:2395-2397) e nenhum registro formal de janela de congelamento em docs/execucao/. Nenhum artefato…

### F1271 · Contatos de plantão preenchidos (placeholders {{ ... }})

- **Tipo:** Doc/config
- **O que os docs afirmam:** Tabela de contatos (primário, backup, PO, admin infra, dono de credenciais) tem placeholders a preencher.
- **Fontes:** `docs/runbooks/on-call.md:15-23`
- **O que falta:** Dono preencher a tabela com dados reais (dado de negócio, não inferível do código).
- **Evidência:** docs/runbooks/on-call.md:15 '## Contatos (preencher)'; :19-23 ainda com placeholders '{{ NOME_PLANTAO_PRIMARIO }}', '{{ NOME_BACKUP }}', '{{ NOME_PO }}', '{{ NOME_ADMIN_INFRA }}', '{{ NOME_DONO_CREDENCIAIS }}' e '{{ CANAL/TELEFONE }}'. ausente: grep -rn 'Plantão primário\|NOME_PLANTAO' docs/ fora de on-call.md → 0 resultados.| cético: Confirmado em docs/runbooks/on-call.md:15-23: tabela ainda com placeholders literais '{{ NOME_PLANTAO_PRIMARIO }}', '{{ NOME_BACKUP }}', '{{ NOME_PO }}', '{{ NOME_ADMIN_INFRA }}', '{{ NOME_DONO_CREDENCIAIS }}', '{{ CANAL/TELEFONE }}' não preenchidos.

### F1284 · D9: CODEOWNERS referencia @promo-ops inexistente (6 erros)

- **Tipo:** Doc/config
- **O que os docs afirmam:** API codeowners/errors retorna 6 erros.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:18,58`
- **O que falta:** Criar a conta @promo-ops ou remover o handle das 6 linhas, como já indicado.
- **Evidência:** GET repos/adm01-debug/Promo_Champions_V2.1/codeowners/errors (2026-11-20) → errors.length = 6, todos 'Unknown owner @promo-ops'. .github/CODEOWNERS:8 '* @adm01-debug @promo-ops', :16-18 (/supabase/, /supabase/migrations/, /supabase/functions/) e :21-22 (/.github/, /.github/workflows/) referenciam @promo-ops; comentário em :5-7 reconhece que a conta ainda precisa ser provisionada. gh api users/promo-ops bloqueado pelo proxy (sessão restrita ao repo).| cético: Confirmado em .github/CODEOWNERS:5-8,16-18,21-22: @promo-ops ainda referenciado em 6 linhas (* global, /supabase/, /supabase/migrations/, /supabase/functions/, /.github/, /.github/workflows/), com comentário próprio (:5-7) admitindo que a conta ainda precisa ser provisionada — confirma que @promo-ops não existe/não foi criada.

### F1292 · DEP-02: @types/react fixado em 18.3 documentado em ADR

- **Tipo:** Doc/config
- **O que os docs afirmam:** @types/react fixado em 18.3 por bloqueio consciente do react-leaflet; recomenda documentar a decisão em ADR.
- **Fontes:** `docs/reports/AUDIT_2026-07-13.md:46-46`
- **O que falta:** Não há ADR. A premissa (pin em 18.3) está obsoleta: registrar ADR da migração para React 19 / react-leaflet 5 ou marcar DEP-02 como obsoleto em docs/reports/AUDIT_2026-07-13.md:46.
- **Evidência:** ADR ausente: `grep -rln "@types/react" docs/decisions` → 0 resultados; docs/decisions contém apenas ADR-001..ADR-010 (rbac, react-query, rls, circuit-breaker, idempotency, request-id, log-retention, security-definer, csp, service-layer, webauthn). Premissa obsoleta: package.json:164 `@types/react ^19.3.0` (não 18.3), package.json:133 `react ^19.3.1`, package.json:139 `react-leaflet ^5.0.0` – migração em d620c119e (2026-11-14, #398). `grep -rln -i "react 19\|react-leaflet" docs/decisions CHANGELOG.md` → 0.| cético: package.json:164 `@types/react ^19.3.0` (lock 19.3.0), não 18.3; package.json:139 `react-leaflet ^5.0.0`. `ls docs/decisions` → só ADR-001..ADR-010, nenhum sobre @types/react. A mudança veio do commit Dependabot d620c119e 'chore(deps): bump the react-core group ... (#398)', que não registra remoção deliberada, então REMOVIDO_INTENCIONALMENTE não se aplica.

### F1294 · Dependabot com cooldown, ignore de major e grupo catch-all

- **Tipo:** Doc/config
- **O que os docs afirmam:** .github/dependabot.yml sem cooldown, ignore de major e grupo catch-all.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:69`
- **O que falta:** Adicionar `cooldown`, `ignore` de semver-major e um grupo catch-all `patterns: ["*"]` nos dois ecossistemas de .github/dependabot.yml.
- **Evidência:** `grep -n -E "cooldown\|ignore\|update-types\|semver-major" .github/dependabot.yml` → 0 resultados. Groups existem (:18-41 radix-ui/react-core/testing/build-tools; :55-63 actions-core/actions-runtime) mas nenhum com `patterns: ["*"]` (catch-all): `grep -n '"\*"' .github/dependabot.yml` → 0.| cético: .github/dependabot.yml:1-63 lido inteiro: não tem `cooldown`, `ignore` nem `update-types`. Os grupos de :18-41 e :55-63 são por padrão específico, e nenhum usa `"*"` (catch-all).

### F1318 · Deploy pós-hotfix via 'Publish' no Lovable (desatualizado — produção é Vercel)

- **Tipo:** Doc/config
- **O que os docs afirmam:** HOTFIX.md manda publicar no Lovable após merge; DEPLOYMENT.md diz que a Vercel publica a main automaticamente.
- **Fontes:** `docs/HOTFIX.md:34-35,8`
- **O que falta:** Reescrever docs/HOTFIX.md:10 e :34-35 para 'merge na main → Vercel publica automaticamente; confirmar status check Vercel (docs/agentes/vercel-deploy.md)'.
- **Evidência:** docs/HOTFIX.md:10 ainda diz 'produção = o que está publicado no Lovable a partir da main' e docs/HOTFIX.md:34-35 manda 'então **Publish** no Lovable' — contradiz docs/DEPLOYMENT.md:19-24 e docs/RUNBOOK.md:27 ('sem botão Publish — o deploy saiu do Lovable em out/2026'). A correção do HOTFIX.md não foi feita.| cético: Confirmado: docs/HOTFIX.md:10 diz 'produção = o que está publicado no Lovable a partir da main' e docs/HOTFIX.md:34-35 manda 'aplicar migration ... antes do Publish; ... então **Publish** no Lovable'. Isso contradiz docs/RUNBOOK.md:27 ('sem botão "Publish" — o deploy saiu do Lovable em out/2026'). A correção não foi feita.

### F1330 · docs/auditoria/RELATORIO_E2E.md

- **Tipo:** Doc/config
- **O que os docs afirmam:** A.4 #40 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:243`
- **O que falta:** Criar docs/auditoria/RELATORIO_E2E.md com o resultado real da última execução e2e (run id, data e resultado por spec).
- **Evidência:** ausente: `ls docs/auditoria/RELATORIO_E2E.md` → No such file; `find docs -name 'RELATORIO_E2E*'` → 0 resultados. docs/auditoria/ contém RELATORIO_FALHAS.md e RELATORIO_FINAL.md, mas nenhum relatório E2E (relatórios de QA existentes ficam em docs/reports/QA_EXHAUSTIVE_2026-07-15.md e QUOTE_TO_SALE_QA_REPORT.md, fora do contrato A.4 #40).| cético: ausente: `ls docs/auditoria` não lista RELATORIO_E2E.md. `git ls-files \| grep -i -E 'e2e.*(relat\|report)\|(relat\|report).*e2e'` só retorna tests/e2e/helpers/quote-to-sale-failure-reporter.ts e tests/e2e/pages-reports-hubs.spec.ts, que são código de teste e não relatório. docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:243 marca o item como NI.

### F1344 · Environment ci-integration com secrets fora do nível do repo

- **Tipo:** Doc/config
- **O que os docs afirmam:** Não existe environment ci-integration.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:63`
- **O que falta:** Criar environment `ci-integration`, mover os secrets de integração para ele e referenciá-lo nos jobs correspondentes de pr-checks.yml.
- **Evidência:** GitHub API repos/adm01-debug/Promo_Champions_V2.1/environments (20/11/2026) → 4 environments: copilot, pr-preview, Preview, Production; nenhum `ci-integration`. Secrets continuam no nível do repo (API actions/secrets → 10 secrets, incl. SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ACCESS_TOKEN, E2E_TEST_*). .github/ENVIRONMENTS.md:36-41 documenta explicitamente que ficam no nível do repositório. docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:74 ainda lista como etapa 33 a criar.| cético: Chamada própria a github_list_environments(adm01-debug/Promo_Champions_V2.1) retornou exatamente 4 environments: copilot, pr-preview, Preview, Production — nenhum `ci-integration`. .github/ENVIRONMENTS.md:36-41 (lido) documenta explicitamente que os secrets de CI ficam no nível do repositório, não em environment dedicado.

### F1346 · Esforço S/M/L e quick wins no RELATORIO_FALHAS

- **Tipo:** Doc/config
- **O que os docs afirmam:** A.4 #26/#27 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:235-236`
- **O que falta:** Adicionar coluna Esforço (S/M/L) por achado e seção 'Quick wins' em docs/auditoria/RELATORIO_FALHAS.md.
- **Evidência:** ausente: grep -c -i 'esforço\|quick win' docs/auditoria/RELATORIO_FALHAS.md → 0. Confirmado por docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:235-236 (#26/#27 NI).| cético: grep -n -i 'esfor\|quick win' docs/auditoria/RELATORIO_FALHAS.md → 0 resultados (rc=1, sem matches), confirmando ausência.

### F1348 · ESTADO_ATUAL.md com cabeçalho de validade (não cita rapjs como produção)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 95 P.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:94`
- **O que falta:** Inserir bloco de validade no topo do doc indicando que é snapshot histórico de banco desativado e qual é o banco canônico atual.
- **Evidência:** docs/estado/ESTADO_ATUAL.md:3 ainda diz 'Banco de produção `rapjswienfhkobhlamxb`' sem cabeçalho de validade/obsolescência (linhas 1-5 só trazem 'Medição: 2026-08-16'); banco canônico é usyxfpqlsspldubptrdl (AGENTS.md §7). docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:94 confirma pendência.| cético: docs/estado/ESTADO_ATUAL.md:1-5 (lido): cabeçalho diz apenas 'Medição: 2026-08-16. Banco de produção `rapjswienfhkobhlamxb`' sem qualquer aviso de obsolescência/validade; banco canônico atual é usyxfpqlsspldubptrdl (AGENTS.md §7) — nenhuma menção a isso nas linhas lidas.

### F1353 · Etapa 012 (CI): Publicar docs/execucao/STATUS_CI_2026-09.md

- **Tipo:** Doc/config
- **O que os docs afirmam:** Tabela workflow × último verde × causa da última falha como baseline.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:75`
- **O que falta:** Criar o arquivo com a tabela workflow × último run verde × causa da última falha.
- **Evidência:** ausente: find docs -iname '_STATUS_CI_' → 0 resultados (docs/execucao/ tem só STATUS_100_ETAPAS_2026-08-30.md).| cético: find docs -iname '_STATUS_CI_' → 0 resultados (nenhuma saída), confirmando que docs/execucao/STATUS_CI_2026-09.md não existe.

### F1354 · Etapa 014 (CI): Ativar sha_pinning_required: true nas Actions permissions

- **Tipo:** Doc/config
- **O que os docs afirmam:** Via github_set_actions_permissions, após etapa 13.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:80`
- **O que falta:** Dono habilitar sha_pinning_required=true (Settings → Actions → General, ou via API/MCP de escrita).
- **Evidência:** GitHub API repos/adm01-debug/Promo_Champions_V2.1/actions/permissions (20/11/2026) → {"enabled":true,"allowed_actions":"all","sha_pinning_required":false}.| cético: Chamada própria a github_get_actions_permissions(adm01-debug/Promo_Champions_V2.1) retornou `{"enabled":true,"allowed_actions":"all","sha_pinning_required":false}` — campo explicitamente false.

### F1355 · Etapa 015 (CI): Restringir allowed_actions para selected com allowlist

- **Tipo:** Doc/config
- **O que os docs afirmam:** actions/_, github/_, denoland/setup-deno, supabase/setup-cli, treosh/lighthouse-ci-action, astral-sh/setup-uv.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:81`
- **O que falta:** Dono definir allowed_actions=selected com a allowlist especificada.
- **Evidência:** GitHub API actions/permissions → allowed_actions="all"; actions/permissions/selected-actions → 409 'All actions and workflows are allowed on this repository'.| cético: Mesma chamada confirma `allowed_actions:"all"` (não 'selected'), ou seja, não há allowlist restrita configurada.

### F1356 · Etapa 019 (CI): Registrar regra "nunca usar pull_request_target" em .github/workflows/README.md

- **Tipo:** Doc/config
- **O que os docs afirmam:** Hoje não é usado; manter assim.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:85`
- **O que falta:** Documentar a regra em .github/workflows/README.md e decidir/justificar a exceção já existente em dependabot-fix-lockfile.yml.
- **Evidência:** ausente: grep -i pull_request_target .github/workflows/README.md → 0 resultados (README.md:1-40 só descreve workflows). Além disso a premissa 'hoje não é usado' deixou de valer: .github/workflows/dependabot-fix-lockfile.yml:3-6 usa `on: pull_request_target` com permissões do repo base.| cético: grep -n pull_request_target .github/workflows/*.yml confirma que .github/workflows/dependabot-fix-lockfile.yml:3,6 usa `pull_request_target` com comentário 'Roda com permissões do repo base' — ou seja, a premissa do item ('hoje não é usado') já não vale, e a regra documental não existe (.github/workflows/README.md sem menção ao termo).

### F1359 · Etapa 023 (CI): Habilitar secret_scanning_non_provider_patterns e validity_checks

- **Tipo:** Doc/config
- **O que os docs afirmam:** Hoje disabled.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:89`
- **O que falta:** Dono habilitar os dois em Settings → Code security → Secret scanning.
- **Evidência:** GitHub API repos/adm01-debug/Promo_Champions_V2.1 (20/11/2026) security_and_analysis: secret_scanning=enabled, push_protection=enabled, secret_scanning_non_provider_patterns=disabled, secret_scanning_validity_checks=disabled.| cético: Chamada própria a github_get_repo(adm01-debug/Promo_Champions_V2.1) retornou `security_and_analysis.secret_scanning_non_provider_patterns.status:"disabled"` e `secret_scanning_validity_checks.status:"disabled"`.

### F1360 · Etapa 027 (CI): actionlint + zizmor em pre-commit via lint-staged

- **Tipo:** Doc/config
- **O que os docs afirmam:** Para .github/workflows/*.yml.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:93`
- **O que falta:** Adicionar chave lint-staged para `.github/workflows/*.yml` com actionlint e zizmor, e documentar instalação.
- **Evidência:** package.json:191-199 lint-staged só cobre `*.{ts,tsx}` (eslint/prettier) e `*.{css,json,md}` (prettier); .husky/pre-commit = `npx lint-staged`. ausente: grep 'actionlint\|zizmor' package.json .husky .lintstagedrc* → 0 resultados (zizmor aparece só como comentário `# zizmor: ignore[...]` em contexto.yml:310, inventario-estado-semanal.yml:43, types-sync.yml:143).| cético: package.json:191-200 (lido) lint-staged cobre só `*.{ts,tsx}` e `*.{css,json,md}` — sem entrada para `.github/workflows/*.yml`. grep -rn 'actionlint\|zizmor' package.json .husky/ → 0 resultados.

### F1361 · Etapa 028 (CI): Adicionar Edge Functions Lint, Security Audit e Bundle Size aos required checks

- **Tipo:** Doc/config
- **O que os docs afirmam:** Não adicionar E2E/Lighthouse até fase 5.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:97`
- **O que falta:** Decisão de governança: incluir os 3 jobs no ci-gate/ruleset, ou formalizar o descarte da etapa citando pr-checks.yml:705-707.
- **Evidência:** Ruleset main-protection (id 22148182, API 20/11/2026) required_status_checks = só ["CI Gate"]. .github/workflows/pr-checks.yml:704-711 job ci-gate `needs: [lint-and-typecheck, test, build, instrucoes-agentes]` com comentário :708-710 'security-audit e edge-functions-lint são informativos — intencionalmente fora do gate'; bundle-size (pr-checks.yml:636) também fora. docs/agentes/github-ci.md:24-30 documenta a decisão de manter security-audit fora do CI Gate. Branch protection clássica (github-ci.md:23) não legível (API 403 'Resource not accessible by integration').| cético: Chamada própria a github_get_ruleset(22148182) confirma `required_status_checks: [{"context":"CI Gate"}]` — único check obrigatório. pr-checks.yml:704-711 (lido): job ci-gate com `needs: [lint-and-typecheck, test, build, instrucoes-agentes]` e comentário explícito ':705-707 security-audit e edge-functions-lint são inf…

### F1362 · Etapa 029 (CI): Ativar strict_required_status_checks_policy: true

- **Tipo:** Doc/config
- **O que os docs afirmam:** Branch precisa estar atualizada com main.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:98`
- **O que falta:** Dono marcar 'Require branches to be up to date before merging' no ruleset main-protection.
- **Evidência:** Ruleset main-protection (API 20/11/2026) rule required_status_checks: strict_required_status_checks_policy=false. docs/agentes/github-ci.md:24 confirma 'strict: false'.| cético: Mesma chamada ao ruleset confirma `strict_required_status_checks_policy:false` no rule type required_status_checks.

### F1364 · Etapa 031 (CI): required_linear_history e allowed_merge_methods só squash

- **Tipo:** Doc/config
- **O que os docs afirmam:** Hoje permite merge.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:100`
- **O que falta:** Dono adicionar regra required_linear_history ao ruleset e restringir allowed_merge_methods a ["squash"]; desabilitar allow_merge_commit/allow_rebase_merge no repositório.
- **Evidência:** Ruleset main-protection (API 20/11/2026) rules = pull_request, required_status_checks, deletion, non_fast_forward — sem `required_linear_history`; pull_request.allowed_merge_methods=["squash","merge"]. Repo: allow_merge_commit=true, allow_rebase_merge=true, allow_squash_merge=true.| cético: Chamada própria ao ruleset confirma as 4 rules presentes (pull_request, deletion, non_fast_forward, required_status_checks) SEM `required_linear_history`; `allowed_merge_methods:["squash","merge"]`. github_get_repo confirma `allow_merge_commit:true, allow_rebase_merge:true` no nível do repositório.

### F1366 · Etapa 039 (CI): Regra de ruleset code_scanning exigindo 0 high/critical novos por PR

- **Tipo:** Doc/config
- **O que os docs afirmam:** Gate CodeQL.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:108`
- **O que falta:** Dono adicionar regra code_scanning ao ruleset main-protection em Settings → Rules.
- **Evidência:** GitHub API rulesets (github_list_rulesets): único ruleset `main-protection` (id 22148182); github_get_branch_rules main → regras `pull_request`, `required_status_checks` (só `CI Gate`), `deletion`, `non_fast_forward`; nenhuma regra `code_scanning`. .github/workflows/codeql.yml existe mas sem gate no ruleset.| cético: github_list_rulesets (live) → único ruleset 'main-protection' (id 22148182); github_get_branch_rules main → tipos pull_request, deletion, non_fast_forward, required_status_checks (só 'CI Gate'); nenhuma regra code_scanning em nenhum ruleset.

### F1367 · Etapa 04 (Graphify): Registrar ADR de arquitetura local-first

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR em docs/decisions/ com versão candidata, runtime isolado, licença e alternativas.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:94-99`
- **O que falta:** Escrever ADR dedicado ao Graphify local-first em docs/decisions/.
- **Evidência:** ausente: `grep -rli graphify docs/decisions/` → 0 resultados (ADR-001..ADR-010 existentes não citam Graphify); `grep -rn 'local-first' docs/decisions` → 0. Critério secundário atendido: `grep -n graphify package.json` só retorna scripts (linhas 48-55), nenhuma dependência no bundle React.| cético: docs/decisions/ lista ADR-001 a ADR-010 (ls confirmado); `grep -rli graphify docs/decisions/` → 0 resultados.

### F1368 · Etapa 048 (CI): Pinar @lhci/cli como devDependency e usar npx lhci

- **Tipo:** Doc/config
- **O que os docs afirmam:** Remove npm install -g sem lock.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:120`
- **O que falta:** Adicionar @lhci/cli em devDependencies e trocar para `npx lhci autorun`.
- **Evidência:** .github/workflows/qa-exhaustive.yml:109 (`npm install -g @lhci/cli@0.14.x`) e :117 (`lhci autorun`); ausente: `grep -n lhci package.json` → 0 resultados (não é devDependency).| cético: .github/workflows/qa-exhaustive.yml:109 `npm install -g @lhci/cli@0.14.x` e :117 `lhci autorun`; `grep -n lhci package.json` → 0 resultados.

### F1371 · Etapa 061 (CI): npm run lint e lint:complexity em um único eslint run

- **Tipo:** Doc/config
- **O que os docs afirmam:** --max-warnings por regra via config.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:136`
- **O que falta:** Unificar numa única passada de eslint com as regras na config.
- **Evidência:** package.json:27 (`lint`: eslint --max-warnings 0) e :28 (`lint:complexity`: segunda invocação de eslint com `--rule` inline e `--max-warnings 131`); .github/workflows/pr-checks.yml:119 e qa-exhaustive.yml:48 rodam `npm run lint:complexity` como passo separado; ausente: `grep -n 'max-warnings\\|complexity' eslint.config.js` → 0 resultados (regras não estão na config).| cético: package.json:27-28 mantém dois scripts eslint separados (lint e lint:complexity com --max-warnings 131); eslint.config.js não tem `max-warnings`/`complexity`/`max-lines` (grep → 0 resultados).

### F1372 · Etapa 063 (CI): engines.npm e check de versão do npm vs lockfileVersion no setup

- **Tipo:** Doc/config
- **O que os docs afirmam:** Garante npm compatível com package-lock.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:138`
- **O que falta:** Adicionar engines.npm e step de verificação no setup.
- **Evidência:** package.json:188-190 (`engines` só com `node: >=22.0.0`, sem `npm`); package-lock.json:4 (`lockfileVersion: 3`); ausente: `grep -rn 'lockfileVersion\\|npm --version\\|engines' .github/workflows/*.yml` → 0 resultados (nenhum check de versão do npm no setup).| cético: package.json:188-190 `engines` só tem node >=22.0.0, sem npm; nenhum workflow checa versão do npm vs lockfileVersion.

### F1374 · Etapa 072 (CI): Tornar E2E Tests required após 10 runs verdes consecutivos

- **Tipo:** Doc/config
- **O que os docs afirmam:** Registrar contagem na etapa 12.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:150`
- **O que falta:** Tornar o contexto E2E required no ruleset após histórico de runs verdes.
- **Evidência:** GitHub API github_get_branch_rules main → `required_status_checks` contém apenas `{"context":"CI Gate"}`; nenhum check E2E required. Nenhum registro de contagem de 10 runs verdes nos docs (`grep -rn '10 runs' docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md` só na própria etapa).| cético: github_get_branch_rules (live) → required_status_checks contém apenas {"context":"CI Gate"}, nenhum check de E2E required.

### F1376 · Etapa 075 (CI): lint:complexity teto 126 → 100 com ratchet automático

- **Tipo:** Doc/config
- **O que os docs afirmam:** Script lê número atual e falha se subir.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:153`
- **O que falta:** Criar ratchet automático de complexidade com teto decrescente até 100.
- **Evidência:** package.json:28 (`lint:complexity` com `--max-warnings 131` — teto subiu de 126 para 131, não caiu para 100); scripts/debt-report.mjs:6 (`vs teto 126`, só relatório); scripts/ci/lint-ratchet.mjs:8-13 é ratchet de `npm run lint` com baseline vazia, não da complexidade; ausente: `grep -rn 'complexity' scripts/ci/` → 0 resultados.| cético: package.json:28 tem `--max-warnings 131` (subiu de 126, não caiu para 100); scripts/ci/ não tem nenhum arquivo com 'complexity' no nome ou conteúdo (grep → 0).

### F1378 · Etapa 081 (CI): Protection rule em Production (required reviewer = dono)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Preview sem regra.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:162`
- **O que falta:** Dono configurar Required reviewers em Settings → Environments → Production.
- **Evidência:** GitHub API github_get_environment Production → `protection_rules: []`, `deployment_branch_policy: null`, `can_admins_bypass: true` (environments copilot, pr-preview, Preview idem). .github/workflows/deploy.yml:119 (`environment: production`) e :8-10 só funcionam como gate 'enquanto o ambiente tiver Required reviewers' — não tem.| cético: github_get_environment 'production' (live) → protection_rules: [], deployment_branch_policy: null, can_admins_bypass: true.

### F1379 · Etapa 088 (CI): Remover/atualizar seção "Evidência Pós-Aplicação" do PR template quando etapa 80 ativa

- **Tipo:** Doc/config
- **O que os docs afirmam:** Ou referenciar run de deploy.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:169`
- **O que falta:** Nada a mudar enquanto SUPABASE_DB_PASSWORD não existir; quando existir, atualizar o template.
- **Evidência:** .github/pull_request_template.md:28-47 mantém a seção '🗄️ Evidência Pós-Aplicação' com `server_time: (SELECT now();)` sem referência a run de deploy; a etapa 80 está só parcialmente ativa: deploy.yml:131-148 deploya edge functions com SUPABASE_ACCESS_TOKEN (secret existe), mas deploy.yml:158-161 exige `SUPABASE_DB_PASSWORD` para migrations e esse secret não existe (github_list_actions_secrets: 10 nomes, sem SUPABASE_DB_PASSWORD) — migrations seguem manuais, e AGENTS.md §5.6 exige a evidência com server_time.| cético: .github/pull_request_template.md:28-47 mantém seção 'Evidência Pós-Aplicação' com server_time, sem referência a run de deploy; deploy.yml:159-161 ainda exige SUPABASE_DB_PASSWORD, que não existe na lista de secrets (12 secrets confirmados ao vivo, sem esse nome) — migrations automáticas via deploy.yml seguem bloqueadas, confirmando que o modelo manual documentado no templa…

### F1381 · Etapa 090 (CI): dependabot.yml cooldown 7 dias para majors e versioning-strategy increase

- **Tipo:** Doc/config
- **O que os docs afirmam:** dependabot.yml cooldown 7 dias para majors e versioning-strategy increase
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:174`
- **O que falta:** Adicionar cooldown de 7 dias para majors e versioning-strategy increase.
- **Evidência:** ausente: `grep -n 'cooldown\\|versioning-strategy' .github/dependabot.yml` → 0 resultados (arquivo tem 63 linhas: schedule, assignees, labels, commit-message, groups).| cético: Conteúdo integral de .github/dependabot.yml lido — não há `cooldown` nem `versioning-strategy` em lugar nenhum do arquivo.

### F1384 · Etapa 094 (CI): Adicionar ecossistema uv (tools/graphify) ao Dependabot

- **Tipo:** Doc/config
- **O que os docs afirmam:** Formalizar o "Graph Update: uv".
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:178`
- **O que falta:** Adicionar ecossistema uv apontando para tools/graphify.
- **Evidência:** .github/dependabot.yml:4 e :44 — só `package-ecosystem: npm` e `github-actions`; ausente: `grep -n 'uv' .github/dependabot.yml` → 0 resultados; ausente: `grep -rn -i 'uv lock\\|Graph Update' .github/workflows/*.yml` → 0 resultados (nenhum workflow de atualização do uv.lock).| cético: Conteúdo integral de .github/dependabot.yml só tem package-ecosystem npm e github-actions; nenhuma entrada 'uv'.

### F1390 · Etapa 100: matriz workflow × gatilho × required × secrets × custo em docs/estado/CI_ESTADO_<data>.md

- **Tipo:** Doc/config
- **O que os docs afirmam:** Reauditoria em 30 dias.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:172`
- **O que falta:** Criar docs/estado/CI_ESTADO_<data>.md com a matriz workflow × gatilho × required × secrets × custo de todos os workflows atuais e data da reauditoria em 30 dias.
- **Evidência:** ausente: ls docs/estado/| grep -i CI_ESTADO → 0 resultados; única menção é o próprio plano (docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:162). Existe tabela parcial Workflow × Gatilho × Bloqueante em docs/estado/12_INFRA_CI_TESTES.md:49, sem colunas required/secrets/custo e fora do arquivo previsto. \| cético: ausente: ls docs/estado \| grep CI_ESTADO → 0 (pasta só tem 01..15, ESTADO_ATUAL, IDENTIDADE_BANCO, PLANO_CI_WORKFLOWS, README); grep -rl CI_ESTADO docs → só docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md. A tabela de docs/estado/12_INFRA_CI_TESTES.md:47-52 é Workflow×Gatilho×Bloqueante, sem secrets/custo, e ainda cita lint.yml (desatualizada).

### F1391 · Etapa 12: adicionar Edge Functions Lint (deno), Bundle e withRequestId lint aos required checks

- **Tipo:** Doc/config
- **O que os docs afirmam:** Ampliar required checks.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:48`
- **O que falta:** Decisão do dono: incluir edge-functions-lint no needs do ci-gate (pr-checks.yml:711) e os checks de bundle e withRequestId no ruleset main-protection.
- **Evidência:** Ruleset main-protection (GET /repos/.../rulesets/22148182) required_status_checks = apenas [{context:'CI Gate'}]. .github/workflows/pr-checks.yml:704-711: job ci-gate needs [lint-and-typecheck, test, build, instrucoes-agentes]; comentário linhas 708-709: 'security-audit e edge-functions-lint são informativos — intencionalmente fora do gate'. Jobs 'Bundle every edge function…' (.github/workflows/edge-functions-bundle.yml:34) e 'withRequestId adoption lint…' (.github/workflows/edge-functions-request-id.yml:34) estão em workflows separados, não listados no ruleset.| cético: GET /repos/adm01-debug/Promo_Champions_V2.1/rulesets/22148182 (lido 2026-11-28, updated_at 2026-11-21): required_status_checks = [{context:'CI Gate'}] apenas. .github/workflows/pr-checks.yml:708-711: ci-gate needs [lint-and-typecheck, test, build, instrucoes-agentes]; comentário diz edge-functions-lint 'intencionalmente…

### F1394 · Etapa 15: corrigir CODEOWNERS (remover @promo-ops ou criar conta)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Decisão do dono.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:51`
- **O que falta:** Decisão do dono: remover @promo-ops das 6 linhas ou criar a conta com acesso Write; confirmar codeowners/errors vazio.
- **Evidência:** .github/CODEOWNERS:8,16,17,18,21,22 ainda referenciam @promo-ops (comentário linhas 5-7 diz 'conta de serviço a provisionar'). GET /repos/adm01-debug/Promo_Champions_V2.1/codeowners/errors (2026-11-20) retorna 6 erros 'Unknown owner on line N: make sure @promo-ops exists and has write access'.| cético: .github/CODEOWNERS:8,16,17,18,21,22 ainda com @promo-ops; GET codeowners/errors (2026-11-28) retorna 6 erros 'Unknown owner on line N: make sure @promo-ops exists and has write access'.

### F1395 · Etapa 16: require_code_owner_review só para .github/workflows/ e supabase/migrations/

- **Tipo:** Doc/config
- **O que os docs afirmam:** Governança seletiva.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:52`
- **O que falta:** Depois de F1394, ativar require_code_owner_review (ruleset por path para .github/workflows/** e supabase/migrations/**) com pelo menos 1 aprovação.
- **Evidência:** Ruleset main-protection (rulesets/22148182) rule pull_request: require_code_owner_review=false, required_approving_review_count=0. CODEOWNERS tem entradas para /.github/workflows/ (linha 22) e /supabase/migrations/ (linha 17), mas com owner inválido @promo-ops (codeowners/errors). Não há ruleset separado por path (lista de rulesets tem só 1).| cético: Ruleset main-protection (rulesets/22148182, lido 2026-11-28): pull_request.require_code_owner_review=false, required_approving_review_count=0. CODEOWNERS tem /supabase/migrations/ (linha 17) e /.github/workflows/ (linha 22), mas com owner inválido @promo-ops.

### F1398 · Etapa 18: só squash como método de merge

- **Tipo:** Doc/config
- **O que os docs afirmam:** Histórico linear.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:54`
- **O que falta:** Definir allow_merge_commit=false e allow_rebase_merge=false, e allowed_merge_methods=['squash'] no ruleset (decisão do dono).
- **Evidência:** GET /repos/adm01-debug/Promo_Champions_V2.1 (2026-11-20): allow_merge_commit=true, allow_rebase_merge=true, allow_squash_merge=true. Ruleset main-protection allowed_merge_methods=['squash','merge'].| cético: GET /repos/adm01-debug/Promo_Champions_V2.1 (2026-11-28): allow_merge_commit=true, allow_rebase_merge=true, allow_squash_merge=true. Ruleset main-protection allowed_merge_methods=['squash','merge'].

### F1403 · Etapa 29 (Graphify): Priorizar achados sem aplicar correções automáticas

- **Tipo:** Doc/config
- **O que os docs afirmam:** Backlog deduplicado com hipótese, reprodução e responsável.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:279-284`
- **O que falta:** docs/graphify/BACKLOG_ACHADOS_<data>.md deduplicado com hipótese, reprodução e responsável (depende de F1402).
- **Evidência:** ausente: grep -ril 'backlog deduplicado\|reprodução mínima' docs/graphify → 0 resultados; docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:163 etapa 29 PENDENTE 'backlog funcional deduplicado do produto depende da matriz ainda ausente'. O diretório docs/auditoria/funcionalidades-pendentes-2026-10-12/ lista pendências, mas sem hipótese/reprodução/responsável por item e não deriva do grafo.| cético: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:163 etapa 29 PENDENTE. ls docs/graphify → só BASELINE, EXECUCAO_LOTE_A..F, README, REVISAO e revisao-20260911/ (reproduzir.mjs, resultados.json), sem backlog.

### F1407 · Etapa 40 (Graphify): Definir manutenção e atualização de dependências

- **Tipo:** Doc/config
- **O que os docs afirmam:** Responsável, revisão periódica, changelog, licença, teste lado a lado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:360-365`
- **O que falta:** docs/graphify/MANUTENCAO.md com responsável, cadência, licença, teste lado a lado e rollback de versão.
- **Evidência:** ausente: grep -i 'manutenção\|changelog\|licença\|atualização de depend' docs/graphify/*.md → só REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:174 (etapa 40 PENDENTE: 'Pinagem presente não equivale a rotina de atualização, licença, migração de formato e rollback testado'). Só existe o pin graphifyy==0.9.48 (docs/graphify/README.md:14).| cético: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:174 etapa 40 PENDENTE; grep -rliE 'handoff\|rollback\|runbook\|manuten' docs/graphify → só REVISAO_EXAUSTIVA_PLANO; docs/runbooks/ (16 arquivos) sem graphify (grep -il graphify → 0).

### F1408 · Etapa 47 (Graphify): Expandir por domínios e registrar integrações bloqueadas

- **Tipo:** Doc/config
- **O que os docs afirmam:** Uso rotineiro em todos os domínios; matriz domínio→fonte→cobertura→owner.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:413-418`
- **O que falta:** docs/graphify/MATRIZ_DOMINIOS.md domínio→fonte→cobertura→owner→estado.
- **Evidência:** ausente: grep -iE 'domínio.*fonte._cobertura\|owner' docs/graphify/_.md → só REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:181 (etapa 47 PENDENTE: 'Faltam todos os domínios com fonte, owner, atualização e perfil estático formal; catálogo indisponível'). O índice gerado docs/contexto/codigo/modulos.json (branch contexto) lista módulos, mas sem owner/estado de atualização e não é a matriz da etapa.| cético: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:181 etapa 47 PENDENTE 'Faltam todos os domínios com fonte, owner…'; ls docs/graphify → nenhuma matriz de domínios.

### F1410 · Etapa 49 (Graphify): Entregar handoff e treinar uso responsável

- **Tipo:** Doc/config
- **O que os docs afirmam:** Exemplos para dev, Cline e Codex; limites de confiança; política de acesso.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:427-432`
- **O que falta:** docs/graphify/HANDOFF.md com exemplos dev/Cline/Codex, limites de confiança, política de acesso e reprodução por terceiro.
- **Evidência:** ausente: grep -ril handoff docs/graphify docs/agentes → só docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:183 (etapa 49 PENDENTE: 'Handoff específico com comandos finais e reprodução por outra pessoa não foi entregue').| cético: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:183 etapa 49 PENDENTE. O único handoff é docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md (anterior ao plano Graphify, de outro plano); grep -il graphify docs/handoff/* → 0.

### F1415 · Etapa 88: badges de status dos workflows críticos no README

- **Tipo:** Doc/config
- **O que os docs afirmam:** Visibilidade.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:152`
- **O que falta:** Badges de status (pr-checks.yml, deploy.yml, codeql.yml, migrations-drift.yml) no topo de README.md.
- **Evidência:** ausente: grep -n 'badge\\|actions/workflows\\|shields.io' README.md → 0 resultados. README.md:60 só cita 'CI/Lint| ESLint + Prettier + Husky + Lighthouse CI' em tabela de stack, sem badge de status. \| cético: ausente: grep -n -i 'badge\\|shields\\|actions/workflows' README.md → 0 resultados (HEAD 90170947d). Confirma o verificador.

### F1416 · Etapa 9: ruleset com strict_required_status_checks_policy=true

- **Tipo:** Doc/config
- **O que os docs afirmam:** PR precisa estar atualizada com main.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:45`
- **O que falta:** Alterar o ruleset main-protection para strict_required_status_checks_policy=true (ou merge queue); decisão do dono (AGENTS.md §5.8).
- **Evidência:** gh api repos/adm01-debug/Promo_Champions_V2.1/rulesets/22148182 (ruleset 'main-protection', enforcement active, updated 2026-11-06): rules.required_status_checks.parameters.strict_required_status_checks_policy = false; required_status_checks = [{context:'CI Gate'}]; rules = pull_request, required_status_checks, deletion, non_fast_forward. docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:45 pede strict=true.| cético: gh api repos/adm01-debug/Promo_Champions_V2.1/rulesets/22148182 --jq '.rules[]\|select(.type=="required_status_checks")\|.parameters.strict_required_status_checks_policy' → false (lido nesta sessão). Pedido em docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:45.

### F1418 · Etapa 91: Dependabot ignore de majors arriscadas (tailwind 3→4, #152)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Majors tratadas à parte.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:159`
- **O que falta:** Bloco ignore para majors arriscadas no ecosystem npm (tailwind já está em 4; aplicar a vitest/vite/react-router etc.).
- **Evidência:** ausente: grep -c ignore .github/dependabot.yml → 0. O arquivo (76 linhas) tem só ecosystems npm '/' e github-actions, com groups radix-ui/react-core/testing/build-tools/actions-core/actions-runtime. CHANGELOG.md:185 cita 'ignore de majors do vitest' (a24228771), mas o bloco foi removido depois (git log -S'ignore:' -- .github/dependabot.yml → 859276aed). Nenhum ignore para tailwindcss.| cético: .github/dependabot.yml:1-63 lido inteiro: só ecosystems npm (linhas 4-41) e github-actions (44-63), nenhum bloco ignore (grep -c ignore → 0). Observação: o motivo específico (tailwind 3→4) já foi ultrapassado — package.json:180 "tailwindcss": "^4.3.5"; o ignore de majors arriscadas segue inexistente.

### F1419 · Etapa 92: grupo catch-all minor-and-patch no Dependabot

- **Tipo:** Doc/config
- **O que os docs afirmam:** Reduz PRs.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:160`
- **O que falta:** Grupo catch-all minor-and-patch (patterns ['*'], update-types ['minor','patch']) no ecosystem npm.
- **Evidência:** .github/dependabot.yml:17-39 groups do npm = radix-ui, react-core, testing, build-tools (todos por patterns de pacote); .github/dependabot.yml:54-62 groups de actions = actions-core, actions-runtime. ausente: grep -n 'minor-and-patch\\|update-types' .github/dependabot.yml → 0 resultados.| cético: .github/dependabot.yml:18-41 groups radix-ui, react-core, testing, build-tools (por patterns); :55-63 actions-core, actions-runtime. ausente: grep -n 'minor-and-patch\\|update-types' .github/dependabot.yml → 0.

### F1422 · Etapa 95: ecossistema npm/uv para tools/graphify no Dependabot

- **Tipo:** Doc/config
- **O que os docs afirmam:** Se houver lockfile próprio.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:163`
- **O que falta:** Entrada package-ecosystem 'uv' (ou 'pip') com directory '/tools/graphify'.
- **Evidência:** tools/graphify/ tem lockfile próprio: ls tools/graphify → pyproject.toml, uv.lock, graphify/. .github/dependabot.yml só declara package-ecosystem npm (directory '/') e github-actions (directory '/'); ausente: grep -n 'uv\\|pip\\|tools/graphify' .github/dependabot.yml → 0 resultados.| cético: ls tools/graphify → pyproject.toml, uv.lock (lockfile próprio existe). .github/dependabot.yml:4-5 e :44-45 só npm e github-actions em directory '/'; ausente: grep -n 'uv\\|pip\\|tools/graphify' .github/dependabot.yml → 0.

### F1438 · FAQ cita Lovable como host do frontend (VITE_SUPABASE_PUBLISHABLE_KEY (Lovable), integração Lovable→Supabase)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Referências desatualizadas ao host.
- **Fontes:** `docs/FAQ_TROUBLESHOOTING.md:58,61`
- **O que falta:** Reescrever FAQ_TROUBLESHOOTING.md:58 e :61 para Vercel.
- **Evidência:** docs/FAQ_TROUBLESHOOTING.md:58 '`VITE_SUPABASE_PUBLISHABLE_KEY` (Lovable) vs `.env` local' e :61 'Integração Lovable→Supabase apontando pro projeto antigo' permanecem no texto atual (grep -n -i lovable docs/FAQ_TROUBLESHOOTING.md → linhas 13, 58, 61; a 13 é LOVABLE_API_KEY, env legítima). Host real é Vercel (AGENTS.md §6, docs/agentes/vercel-deploy.md).| cético: docs/FAQ_TROUBLESHOOTING.md:58 '`VITE_SUPABASE_PUBLISHABLE_KEY` (Lovable) vs `.env` local' e :61 'Integração Lovable→Supabase apontando pro projeto antigo' seguem no texto atual (lidos).

### F1439 · Feature flag USE_USER_CLIENT_${FN_NAME} para canário

- **Tipo:** Doc/config
- **O que os docs afirmam:** Mitigação: deploy canário por feature flag por function.
- **Fontes:** `docs/SEC-08_SERVICE_ROLE_AUDIT.md:54`
- **O que falta:** Ler Deno.env.get(`USE_USER_CLIENT_${FN_NAME}`) nas functions-alvo da SEC-08 ou registrar descarte da mitigação.
- **Evidência:** ausente: grep -rn 'USE_USER_CLIENT' supabase/ src/ scripts/ .github/ → 0 resultados. Única menção: docs/SEC-08_SERVICE_ROLE_AUDIT.md:54 (mitigação planejada 'deploy em canário via feature-flag USE_USER_CLIENT_${FN_NAME}').| cético: grep -rln 'USE_USER_CLIENT' . (fora de node_modules) → só docs: docs/SEC-08_SERVICE_ROLE_AUDIT.md, docs/estado/08_ADMIN_SEGURANCA.md, docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md; 0 em supabase/functions.

### F1455 · Graphify: conjunto de perguntas de negócio/avaliação

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 03 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:467`
- **O que falta:** Criar docs/graphify/ com conjunto de ≥20 perguntas, respostas de referência independentes e métricas (plano :87-92).
- **Evidência:** ausente: `grep -rni 'pergunta' docs/graphify/README.md` → 0 resultados; `ls docs/graphify/` lista só BASELINE_AST_SRC, EXECUCAO_LOTE_A..F, README, REVISAO_EXAUSTIVA e revisao-20260911 — nenhum conjunto de perguntas de negócio/avaliação. docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:467 confirma 'Etapa 03 NI — ausente em docs/graphify/'.| cético: ls docs/graphify/ → nenhum arquivo de perguntas; grep -rli 'pergunta\|questions' docs/graphify tools/graphify scripts/graphify → só REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:137, que registra etapa 03 como PENDENTE. Só há 2 exemplos em texto de plano (docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:90), não um artefato de avaliação.

### F1469 · Hook pre-commit roda typecheck/testes

- **Tipo:** Doc/config
- **O que os docs afirmam:** .husky/pre-commit só roda lint-staged (eslint --fix + prettier).
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:368-370`
- **O que falta:** Criar .husky/pre-push com `npm run typecheck && npx vitest related --run` (ou adicionar tsc --noEmit ao lint-staged).
- **Evidência:** .husky/pre-commit (1 linha): `npx lint-staged`; lint-staged em package.json:191-200 roda só `eslint --fix`, `prettier --write`, `eslint --max-warnings 0` — nenhum tsc nem vitest. `ls .husky/` → commit-msg, post-checkout, post-commit, pre-commit: não existe pre-push. `grep -rn 'tsc\\|vitest' .husky/ package.json#lint-staged` → 0. Typecheck/testes só no CI (.github/workflows/pr-checks.yml:112,122,220).| cético: .husky/pre-commit (conteúdo integral): `npx lint-staged`. package.json:191-199 (bloco lint-staged) roda só `eslint --fix`, `prettier --write`, `eslint --max-warnings 0` — nenhuma menção a tsc/vitest. `ls .husky/` → commit-msg, post-checkout, post-commit, pre-commit (sem pre-push).

### F1491 · Logs de invocação de EF via Management API

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO INICIADO: "quem chama" só estático.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:297`
- **O que falta:** Criar script que consulte os logs de edge functions via Management API/analytics e gere relatório de invocações; integrar ao workflow de contexto.
- **Evidência:** Nenhum artefato coleta logs de invocação de edge functions. Management API só é usada para inventário de banco e metadados: scripts/inventario/gerar-banco.mjs:12,36 (POST /database/query/read-only), scripts/inventario/README.md:9 (só /database/query/read-only e GET /functions), scripts/supabase_snapshot/README.md:56,126 (metadados, não logs). `grep -rni 'function_edge_logs\|/analytics/\|invocations\|edge_logs' scripts .github/workflows` → 0 resultados. Snapshot contexto/supabase/edge-functions.md:3: 'Management API desabilitada'. 'Quem chama' em contexto/codigo/edge-functions.json continua estático (chaves: edges, chamadas_sem_pasta).| cético: Confirmado: `grep -rni 'function_edge_logs\|/analytics/\|invocations\|edge_logs' scripts .github/workflows` não retorna nenhum artefato de coleta de logs de invocação de EF (as únicas ocorrências de '/analytics/' são caminhos de rota do frontend, …

### F1512 · on-call: escala de contatos preenchida

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO INICIADO: placeholders {{ … }}.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:329`
- **O que falta:** Preencher a tabela com nomes e canais reais (decisão do dono, fora do alcance de um agente de engenharia).
- **Evidência:** docs/runbooks/on-call.md:19-23: todos os contatos são placeholders ({{ NOME_PLANTAO_PRIMARIO }}, {{ NOME_BACKUP }}, {{ NOME_PO }}, {{ NOME_ADMIN_INFRA }}, {{ NOME_DONO_CREDENCIAIS }}, {{ CANAL/TELEFONE }}); :3 avisa que os campos devem ser preenchidos.| cético: Confirmei docs/runbooks/on-call.md linhas ~19-23 (tabela 'Contatos (preencher)'): todos os campos são placeholders {{ NOME_PLANTAO_PRIMARIO }}, {{ NOME_BACKUP }}, {{ NOME_PO }}, {{ NOME_ADMIN_INFRA }}, {{ NOME_DONO_CREDENCIAIS }}, {{ CANAL/TELEFONE }} — nenhum preenchido.

### F1518 · Permissions-Policy camera=(), microphone=(self), geolocation=(self)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Restringe APIs do browser ao que o app usa.
- **Fontes:** `docs/SECURITY_HEADERS.md:28`
- **O que falta:** Igual ao original: adicionar o header Permissions-Policy ao bloco de headers do vercel.json.
- **Evidência:** vercel.json:9-56 (blocos `/((?!embed/).*)` e `/embed/(.*)`) tem X-Content-Type-Options, X-Frame-Options, CSP frame-ancestors, Referrer-Policy, HSTS e X-DNS-Prefetch-Control — sem Permissions-Policy. `grep -rn "Permissions-Policy" --include=*.json --include=*.ts --include=*.html --include=*.toml .` → apenas index.html:48 (comentário que afirma ser aplicado via vercel.json, o que não ocorre). docs/SECURITY_HEADERS.md:28 lista como recomendado.| cético: Confirmado: `grep -n Permissions-Policy vercel.json` → 0 resultados. index.html:48 só comenta que o header "é aplicado pelo hosting via HTTP (vercel.json)", mas não está. docs/SECURITY_HEADERS.md:28 lista o header como recomendação, não como implementado.

### F1520 · Plano 30/08 etapa 1 (P001): Congelamento temporário de releases até classificar P0/P1

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 1 do plano de 100 etapas (auditoria 30/08; = P001 do handoff): Instituir congelamento de releases; saída: registro de exceções e responsáveis.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:647-647`
- **O que falta:** Igual ao original: criar registro formal de congelamento/decisão em docs/execucao/.
- **Evidência:** `grep -rn -i congelamento docs --include=*.md` → só a própria etapa (AUDITORIA_EXAUSTIVA_2026-08-30...:647) e STATUS_100_ETAPAS_2026-08-30.md:279,323 (congelamento da origem Lovable, outro tema). docs/execucao/ sem registro de freeze/exceções. A_planos_execucao.md:113 confirma "Congelar releases| NI \| sem registro". Ruleset da main (gh api rules/branches/main): PR obrigatória com 0 aprovações + status check `CI Gate`, sem congelamento. \| cético: Confirmado: docs/execucao/ não tem nenhum arquivo de congelamento (ls docs/execucao/ lista apenas HARDENING_CANONICO, MIGRATION_RENAME_MAP, PLANO_WORKFLOWS..., RECONCILIACAO..., ROLLBACK_HARDENING..., STATUS_100_ETAPAS, VALIDACAO_ADVERSARIAL, catchup-migrations-2026-10-20 — nenhum sobre congelamento de releases). docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:279,323 tratam de congelamento da origem Lovable, tema distinto.

### F1531 · Plano graphify com tabela de status por etapa

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 50 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:497`
- **O que falta:** Igual ao original: adicionar tabela etapa\|status\|evidência\|data ao plano.
- **Evidência:** docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md existe (fases A–J, linhas 71-404) mas sem tabela de status por etapa (`grep -n -i "^\|.*status"` → 0). A_planos_execucao.md:497: "50| Auditar as 50 etapas \| NI \| o plano segue sem tabela de status por etapa". \| cético: Confirmado: `grep -n "^\|.*[Ss]tatus" docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md` → 0 resultados (nenhuma tabela de status por etapa no documento).

### F1542 · PR template com backup/dry-run/rollback

- **Tipo:** Doc/config
- **O que os docs afirmam:** P020 NI: pull_request_template.md sem esses itens.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:130`
- **O que falta:** Seção de backup/dry-run/rollback para PRs de migration/infra.
- **Evidência:** .github/pull_request_template.md (lido inteiro) tem checklists de qualidade, evidência pós-aplicação, segurança, performance e a11y; ausente: grep -n -i 'backup\|dry-run\|rollback' .github/pull_request_template.md → 0 resultados.| cético: .github/pull_request_template.md lido inteiro (linhas 1-60+): checklists de tipo, evidência pós-aplicação (migrations/functions), segurança e performance; grep -ni 'backup\|dry-run\|rollback' .github/pull_request_template.md → 0 resultados.

### F1543 · Previews da Vercel apontam para staging (hoje produção por default de env.ts)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Sem env, build cai no default de produção (env.ts:4-12), contrariando STAGING.md:49.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:157`
- **O que falta:** Projeto Supabase de staging (F1546) + env de preview na Vercel apontando para ele.
- **Evidência:** src/integrations/supabase/env.ts:4-5 e 9-12 — sem env, o bundle usa https://usyxfpqlsspldubptrdl.supabase.co (produção). docs/STAGING.md:3 afirma que só existe projeto de produção; supabase/config.staging.toml não tem project ref (site_url staging.salespro.com, template). docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:157 'Previews da Vercel batem em produção — DIVERGENTE'. docs/agentes/vercel-deploy.md:19-22 registra que o MCP Vercel não acessa o projeto; painel da Vercel não foi consultável nesta sessão (curl ao domínio bloqueado pelo proxy). Sem projeto de staging, não há destino para a env de preview.| cético: src/integrations/supabase/env.ts:1-12 confirma default de produção (https://usyxfpqlsspldubptrdl.supabase.co) sem env; supabase/config.staging.toml:15-16 é template sem project ref (site_url staging.salespro.com); grep -rn -i staging .github/work…

### F1546 · Projeto Supabase de staging promo-champions-staging

- **Tipo:** Doc/config
- **O que os docs afirmam:** Guia para provisionar projeto de staging; hoje só existe produção.
- **Fontes:** `docs/STAGING.md:3-16`
- **O que falta:** Provisionar projeto Supabase de staging e referenciá-lo em config.staging.toml/docs/STAGING.md/workflows.
- **Evidência:** docs/STAGING.md:3 'Hoje existe um único projeto Supabase de produção'; STAGING.md:11 só sugere o nome promo-champions-staging. supabase/config.staging.toml existe (commit 326ec2dbf) mas é template de CLI local sem project ref (config.staging.toml:15-16 site_url = https://staging.salespro.com). Nenhum workflow referencia staging: grep -rn -i 'staging\|STAGING_PROJECT_REF' .github/workflows/_.yml → 0 resultados. G_infra_ci_integracoes.md:155 'Staging NÃO INICIADO; config.staging.toml não é usado'. Organização Supabase não acessível nesta sessão (MCPs disponíveis são de outros projetos), mas nenhum artefato do repo aponta para um ref de staging.| cético: grep -rn -i 'staging' .github/workflows/_.yml → 0 resultados; supabase/config.staging.toml:15-16 só tem site_url template (staging.salespro.com), sem project_id de staging.

### F1550 · react-hooks/exhaustive-deps como error sem disables em massa

- **Tipo:** Doc/config
- **O que os docs afirmam:** Regra é warn e há 60 `eslint-disable-next-line react-hooks/exhaustive-deps` (13 em RaceArena.tsx).
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:317-321`
- **O que falta:** Promover regra a 'error' e eliminar os 50 disables.
- **Evidência:** eslint.config.js:44 'react-hooks/exhaustive-deps': 'warn' (não 'error'). Disables: grep -rn 'eslint-disable.*react-hooks/exhaustive-deps' src → 50 ocorrências (doc dizia 60), 13 em src/components/race/RaceArena.tsx.| cético: eslint.config.js:44 'react-hooks/exhaustive-deps': 'warn' (não error); grep -rn 'eslint-disable.*react-hooks/exhaustive-deps' src → 50 ocorrências (doc citava 60), 13 confirmadas em src/components/race/RaceArena.tsx.

### F1554 · Referências a Lovable (championgifts.lovable.app, painel Lovable → History) no runbook de plantão

- **Tipo:** Doc/config
- **O que os docs afirmam:** Runbook instrui reprodução em championgifts.lovable.app e rollback via painel Lovable, enquanto RUNBOOK.md diz que o deploy saiu do Lovable em out/2026 (domínio legado).
- **Fontes:** `docs/runbooks/on-call.md:27-34,46`
- **O que falta:** Atualizar docs/runbooks/on-call.md:22,28,30,46 para Vercel/promochampions.com.br.
- **Evidência:** docs/runbooks/on-call.md:27-28 'reprodução manual em championgifts.lovable.app'; :29 'frontend (Lovable)'; :30 'rollback Lovable'; :46 'Deploy/rollback frontend: painel Lovable → History'; :22 'Admin Supabase/Lovable'. Contradiz docs/RUNBOOK.md:27 ('o deploy saiu do Lovable em out/2026') e :49 (championgifts.lovable.app é legado) e docs/agentes/vercel-deploy.md:10. Inconsistência confirmada; on-call.md não foi atualizado.| cético: docs/runbooks/on-call.md:22,28,30,46 citam Lovable/championgifts.lovable.app como produção/rollback; docs/RUNBOOK.md:27,48 confirmam que o deploy saiu do Lovable em out/2026 e que o domínio é legado — inconsistência não corrigida em on-call.md.

### F1560 · Registros "Conclusão P0nn" por etapa

- **Tipo:** Doc/config
- **O que os docs afirmam:** §16 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:203`
- **O que falta:** Registro 'Conclusão P0nn' padronizado por etapa concluída.
- **Evidência:** grep -rn 'Conclusão P0' docs → 2 resultados: docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:203 (o próprio achado 'nenhum registro') e docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:107 ('Conclusão P0-004', um único parágrafo sobre service_role, não um registro padronizado por etapa). Não há registro 'Conclusão P0nn' para as demais etapas.| cético: grep -rn 'Conclusão P0' docs/ → apenas 2 ocorrências fora do próprio achado-fonte: A_planos_execucao.md:203 (registra a ausência) e STATUS_100_ETAPAS_2026-08-30.md:107 ('Conclusão P0-004', parágrafo único sobre service_role, não um registro padronizado por etapa).

### F1563 · RELATORIO_E2E.md com resultados por ferramenta

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 40: registrar RELATORIO_E2E.md com resultados.
- **Fontes:** `docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md:121`
- **O que falta:** Executar bateria E2E dirigida e publicar docs/auditoria/RELATORIO_E2E.md com resultados reais.
- **Evidência:** ausente: ls docs/auditoria/RELATORIO_E2E.md → No such file; find docs -iname '_E2E_' → 0 resultados. docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md:121 (etapa 40) e :142 (Fase 3 pendente). RELATORIO_FINAL.md:71-72 trata só do gate E2E vazio (C3), sem resultados por ferramenta/função.| cético: find docs -iname '_E2E_' → 0 resultados (nenhum RELATORIO_E2E.md ou similar).

### F1566 · Remoção da sonda **probe**

- **Tipo:** Doc/config
- **O que os docs afirmam:** ONDA_0 bloq. 7 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:400`
- **O que falta:** Apagar scripts/seed-probe.ts e as entradas em scripts/automation.config.json e docs/AUTOMACAO_LOCAL.md:122; em produção, confirmar e remover o registro **probe** em `activities`.
- **Evidência:** Sonda ainda presente: scripts/seed-probe.ts:28-36 insere em `activities` com notes: '**probe**' usando service_role (requireSupabaseAdminEnv, scripts/seed-probe.ts:2-3). Registrado como manual em docs/AUTOMACAO_LOCAL.md:122 e scripts/automation.config.json:714. Doc confirma pendente: A_planos_execucao.md:400 (NI). Snapshot não traz linhas de `activities`, logo não é possível saber se há registro **probe** gravado em produção.| cético: Confirmado: scripts/seed-probe.ts:28-31 ainda insere `notes: '__probe__'` em `activities` via service_role; `grep -rn __probe__` no repo retorna scripts/seed-probe.ts:31, scripts/automation.config.json:714-715 ('legacy-678ca5ce3c4ca5cb', files: scripts/seed-probe.ts) e docs/AUTOMACAO_LOCAL.md:122 (linha da tabela citando scripts/seed-probe.ts). Doc de origem confirma NI: A_planos_execucao.md:400.

### F1570 · Reverter env/secret no painel Supabase ou Lovable Cloud (desatualizado: Vercel)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Rollback de variáveis menciona Lovable Cloud em vez de Vercel.
- **Fontes:** `docs/ROLLBACK.md:27-30`
- **O que falta:** Editar docs/ROLLBACK.md:5,7,27-30 removendo 'Lovable' e apontando para Vercel → Settings → Environment Variables + Redeploy, e Supabase → Edge Functions → Secrets.
- **Evidência:** docs/ROLLBACK.md:29 ainda diz 'Revertas os valores no painel do Supabase ou Lovable Cloud'; docs/ROLLBACK.md:5,7 'Lovable/Vercel'. Host real é Vercel: docs/agentes/vercel-deploy.md:8-9 (projeto `promo-champions-v2-1`), .github/workflows/deploy.yml:24-29. `grep -n Vercel docs/ROLLBACK.md` só encontra as menções mistas 'Lovable/Vercel' (linhas 5,7).| cético: Confirmado por leitura direta: docs/ROLLBACK.md:5 ('painel do Lovable/Vercel'), :7, :29 ('Revertas os valores no painel do Supabase ou Lovable Cloud') — nenhuma menção isolada e correta a 'Vercel → Environment Variables'. Host real é Vercel (docs/RUNBOOK.md:22-27; .github/workflows/deploy.yml:24-29).

### F1575 · Ruleset main-protection com strict, aprovações e code owners

- **Tipo:** Doc/config
- **O que os docs afirmam:** Ruleset 22148182 exige só o check CI Gate, strict=false, 0 aprovações, sem code owner, permite squash e merge.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:9,29`
- **O que falta:** Dono decide (regra 5.8): PUT em rulesets/22148182 com strict_required_status_checks_policy=true, required_approving_review_count>=1, require_code_owner_review=true.
- **Evidência:** `gh api …/rulesets/22148182` (ao vivo, 20/11/2026): required_approving_review_count=0, require_code_owner_review=false, strict_required_status_checks_policy=false, allowed_merge_methods ['squash','merge']. Exatamente o estado descrito como pendente em G_infra_ci_integracoes.md:9,29. Nenhum dos três reforços (strict, ≥1 aprovação, code owners) está ativo.| cético: Mesma chamada ao vivo `gh api .../rulesets/22148182` confirma: required_approving_review_count=0, require_code_owner_review=false, strict_required_status_checks_policy=false, allowed_merge_methods:['squash','merge'] — nenhum dos três reforços (strict/aprovação/code owners) está ativo, batendo com G_infra_ci_integracoes.md:9,29.

### F1580 · RUNBOOK: procedimento de inserção de secrets em _internal_secrets

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO INICIADO (bloqueante).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:347`
- **O que falta:** Adicionar em docs/RUNBOOK.md (seção Secrets) o procedimento: `INSERT INTO public._internal_secrets(key,value) VALUES (...) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()` + `SELECT key FROM public._internal_secrets ORDER BY key` esperando 3 linhas; executar em produção.
- **Evidência:** docs/RUNBOOK.md:53-56 apenas lista as chaves `coaching_cron_secret`, `anon_key`, `functions_base_url` em public._internal_secrets; não há procedimento de inserção nem `SELECT key` de verificação (`grep -n 'INSERT\\|SELECT key' docs/RUNBOOK.md` → 0). Banco real: 1 linha na tabela (snapshot stats.md:238) — chaves faltando. Estado idêntico ao 'NÃO INICIADO' de C_estado_runbooks.md:347.| confirmado manualmente nesta sessão (2ª leitura independente): confirmado nesta sessão: docs/RUNBOOK.md:53-56 só lista as 3 chaves, sem INSERT/procedimento; grep -n "INSERT\|SELECT key" docs/RUNBOOK.md → 0 ocorrências na seção de secrets

### F1587 · Scorecard de prontidão atualizado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 10 P: STATUS §4 e ESTADO_ATUAL (08-16, sobre rapjs).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:27`
- **O que falta:** Reescrever docs/estado/ESTADO_ATUAL.md com medição sobre usyxfpqlsspldubptrdl.
- **Evidência:** docs/estado/ESTADO_ATUAL.md:3 ainda 'Medição: 2026-08-16. Banco de produção `rapjswienfhkobhlamxb`' (banco antigo; oficial é usyxfpqlsspldubptrdl, AGENTS.md §7); último commit do arquivo 1309366ed 2026-08-16. `find . -name STATUS.md` → 0 (a 'matriz em STATUS §4' citada em A_planos_execucao.md:27 não existe no repo).| cético: Confirmado: docs/estado/ESTADO_ATUAL.md:3 ainda 'Medição: 2026-08-16. Banco de produção `rapjswienfhkobhlamxb`' — banco antigo, não o oficial usyxfpqlsspldubptrdl (AGENTS.md §7); `git log -1 -- docs/estado/ESTADO_ATUAL.md` → commit 1309366ed de 16/08/2026 (sem atualização desde então).

### F1589 · Scripts do package.json sem uso removidos

- **Tipo:** Doc/config
- **O que os docs afirmam:** Scripts que nunca rodam no CI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:293`
- **O que falta:** Decidir quais scripts manter e remover do package.json os sem chamador, ou ligá-los a um workflow/CI.
- **Evidência:** package.json declara 63 scripts; apenas 15 comandos `npm run …` distintos aparecem em .github/workflows/_.yml. Varredura (grep 'run <nome>' em .github, .husky, scripts/, docs/agentes, AGENTS.md, README.md, package.json) → 38 scripts sem nenhuma referência, ex.: maintenance:doctor/check/heal, build:bun/node, test:deno, test:sql, test:load, flaky:report, debt:report, graphify:verify/impact/catalog/reconcile/docs, automation:_ (10). Nenhuma remoção feita; fonte funcionalidades-pendentes README.md:293 continua válida.| cético: Confirmado independentemente: package.json declara 63 scripts; varredura própria (grep 'run <nome>' em .github, .husky, scripts/, docs/agentes, AGENTS.md, README.md, package.json) encontrou 38 scripts sem nenhum chamador, incluindo maintenance:doctor/check/heal, build:bun/node, test:deno/sql/load, flaky:report, debt:report, graphify:verify/impact/catalog/reconcile/doc…

### F1603 · Segundo admin (bus factor) definido

- **Tipo:** Doc/config
- **O que os docs afirmam:** @promo-ops não existe (CODEOWNERS, DR_PLAN).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:162`
- **O que falta:** Criar a segunda conta admin no GitHub e no Supabase e atualizar CODEOWNERS e docs/DR_PLAN.md.
- **Evidência:** .github/CODEOWNERS:5-8 declara '@promo-ops = conta de serviço/segundo admin a provisionar (bus factor)' e `* @adm01-debug @promo-ops`; github_get_user('promo-ops') → 404 Not Found (usuário não existe); github_list_collaborators → apenas adm01-debug (role admin). Segunda conta admin no Supabase não verificável (sem acesso ao painel/organização xkwxmfhdzgjzbkmbozcg).| cético: .github/CODEOWNERS:5-8 marca '@promo-ops = conta de serviço/segundo admin a provisionar (bus factor)' e `* @adm01-debug @promo-ops`. github_get_user('promo-ops') → 404 Not Found (consultado hoje). O handle é um placeholder sem conta real.

### F1609 · Status page pública

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO INICIADO: "_pendente_".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:349`
- **O que falta:** Deployar `health` e criar a status page no provedor de uptime, registrando o link em RUNBOOK.md:118.
- **Evidência:** docs/RUNBOOK.md:118 'Status page pública (opcional): o próprio provedor gera — link a registrar'; docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:349 'NÃO INICIADO'. ausente: `grep -rniE 'statuspage\|uptimerobot\|betteruptime\|instatus\|status\.promo' src .github vercel.json` → 0 resultados (único hit 'StatusPage' é RetryTestStatusPage.tsx, página interna de testes de retry, não status page pública).| cético: docs/RUNBOOK.md:118 'Status page pública (opcional): ... link a registrar'. ausente: `grep -rniE 'statuspage\|uptimerobot\|betteruptime\|instatus' src .github vercel.json` → 0 resultados. A única rota com 'status' é /admin/retry-test-status (src/routes/AppRoutes.tsx:1093-1096), uma página interna de testes. Além disso, a function `health` nem está deployada (fora da allowlist de deploy.yml:144).

### F1610 · supabase/.temp rastreado (estado de máquina/projeto)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Candidato a limpeza listado na auditoria: supabase/.temp rastreado (estado de máquina/projeto); nenhuma exclusão autorizada sem aprovação nominal.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:602-624`
- **O que falta:** `git rm -r --cached supabase/.temp` e adicionar `supabase/.temp/` ao .gitignore, com nota de que `supabase link --project-ref usyxfpqlsspldubptrdl` regenera a pasta.
- **Evidência:** `git ls-files supabase/.temp` → 8 arquivos rastreados (gotrue-version, linked-project.json, pooler-url, postgres-version, project-ref, rest-version, storage-migration, storage-version), introduzidos no commit b722848dd (`git log -- supabase/.temp`). `.gitignore` não contém 'supabase' nem '.temp' (`grep -n 'temp\\|supabase' .gitignore` → 0). Limpeza pendente desde docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:602-624.| cético: `git ls-files supabase/.temp` → 8 arquivos rastreados. ausente: `grep -n -i 'temp\\|supabase' .gitignore` → 0 resultados.

### F1616 · supabase/config.toml sem blocos [functions.<nome>] para funções de segurança

- **Tipo:** Doc/config
- **O que os docs afirmam:** Sem declaração de verify_jwt para webauthn, new-device-alert, access-denied-alerts, send-password-reset, get-client-ip; default não lido.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:296`
- **O que falta:** Declarar [functions.<nome>] verify_jwt explicitamente em supabase/config.toml para as 5 funções e registrar a decisão em docs/estado/08_ADMIN_SEGURANCA.md:296.
- **Evidência:** ausente: grep -n 'webauthn\\|new-device-alert\\|access-denied-alerts\\|send-password-reset\\|get-client-ip' supabase/config.toml → 0 resultados (blocos existentes só em config.toml:3-89, nenhum para essas 5). Pastas existem (supabase/functions/{webauthn,new-device-alert,access-denied-alerts,send-password-reset,get-client-ip}/). Sem bloco vale o default do Supabase (verify_jwt=true). Na allowlist deploy.yml:144 só webauthn e access-denied-alerts; new-device-alert, send-password-reset e get-client-ip estão fora (não rodam em produção).| cético: ausente: grep -nE 'webauthn\|new-device-alert\|access-denied-alerts\|send-password-reset\|get-client-ip' supabase/config.toml → 0 resultados. Na allowlist deploy.yml:144 estão webauthn e access-denied-alerts (1 cada); new-device-alert, send-password-reset e get-client-ip não estão (0 cada).

### F1634 · UAT registrado

- **Tipo:** Doc/config
- **O que os docs afirmam:** P098 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:187`
- **O que falta:** Criar o registro de UAT (roteiro, data, executor, resultado) em docs/uat/.
- **Evidência:** ausente: grep -rln 'UAT' docs → só docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:187 ('\| 98| UAT \| NI \| ausente \|'), AUDITORIA_EXAUSTIVA_2026-08-30 e handoff (planos). ls docs/uat docs/UAT → No such file; grep UAT em src/ tests/ e2e/ → 0 resultados. Nenhum roteiro, ata ou evidência de aceitação pelo usuário. \| cético: ausente: git grep -il '\bUAT\b\|aceitação do usuário\|user acceptance' → só planos (A_planos_execucao.md, AUDITORIA_EXAUSTIVA_2026-08-30, HANDOFF_CLINE) e um falso positivo binário (public/icon-192.png). ls docs \| grep -iE 'uat\|aceite\|homolog' → 0 resultados.

### F1647 · Visualização privada do grafo

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 35 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:485`
- **O que falta:** Nenhuma forma de visualização privada do grafo foi implementada (nem artifact de CI, nem doc alternativo).
- **Evidência:** .gitignore:49-51 ignora /graphify-out/* exceto GRAPH_REPORT.md e manifest.json (graph.html ignorado); ls graphify-out → só GRAPH_REPORT.md e manifest.json; grep -niE 'html\|upload-artifact\|pages' .github/workflows/graphify.yml → 0 resultados; grep -rniE 'graph.html\|visualiza' docs/graphify/README.md docs/agentes/contexto-gerado.md → 0 resultados. Nenhuma alternativa de visualização privada.| cético: .gitignore:49-51 ignora /graphify-out/* exceto GRAPH_REPORT.md e manifest.json (graph.html fica de fora, nunca versionado); ls graphify-out → só GRAPH_REPORT.md e manifest.json; .github/workflows/graphify.yml sem menção a html/upload-artifact/pages.

### F1682 · Remoção das 17 functions órfãs

- **Tipo:** Edge function
- **O que os docs afirmam:** Onda 4: remover 17 functions órfãs após observação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:370`
- **O que falta:** Remover as 17 pastas órfãs ou ligar chamador/cron (duas delas, check-quote-expiration e process-scheduled-sends, já têm cron ativo real confirmado em cron.md:42-43 mas seguem fora da allowlist de deploy).
- **Evidência:** As 17 órfãs de docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:285-306 continuam todas no repo (ls -d supabase/functions/{check-quote-expiration,send-quote-to-client,process-scheduled-sends,sequence-record-reply,analyze-pipeline-coverage,generate-loss-coaching,admin-conversion-trail,ai-copilot,generate-coaching-actions,predict-deal-velocity,ranking-api,new-device-alert,send-push-notification,winloss-webhook-replay-batch,elevenlabs-stt,get-client-ip,simulate-load} → 17 existem). git log --diff-filter=D em supabase/functions/*/index.ts só mostra migrate-helper, calibrate-win-probabilities e refresh-stage-baselines. Snapshot codigo/edge-functions.json hoje marca 31 functions orfa=true.| cético: Todas as 17 pastas citadas confirmadas existentes nesta sessão (teste direto: check-quote-expiration, send-quote-to-client, process-scheduled-sends, sequence-record-reply, an…

### F1700 · Status page pública do provedor de uptime

- **Tipo:** Integração externa
- **O que os docs afirmam:** Status page pública opcional gerada pelo provedor; link a registrar no runbook quando criado — marcado como pendente.
- **Fontes:** `docs/RUNBOOK.md:110-111`
- **O que falta:** Criar monitor externo (F1697) e então ativar e registrar o link da status page em docs/RUNBOOK.md.
- **Evidência:** docs/RUNBOOK.md:118-119: 'Status page pública (opcional): o próprio provedor gera — link a registrar aqui quando criado: _pendente_.' Ausente: grep -rni 'status page\\|statuspage\\|status\.' docs/RUNBOOK.md → só essa linha; nenhum link de provedor em docs/ (grep -rni 'betteruptime.com\\|statuspage.io\\|uptimerobot.com\\|checklyhq.com' docs/ → 0). Depende de F1697 (monitor externo não criado).| cético: Depende de F1697 (status page de provedor de uptime), que por sua vez depende de um monitor externo não criado; nenhum artefato de status page encontrado.

### F1706 · Etapa 03 (Graphify, revisão 11/09): Perguntas e sucesso mensurável

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 3 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:137`
- **O que falta:** Criar conjunto de avaliação com ≥20 perguntas, respostas de referência, fontes e métricas.
- **Evidência:** Aceite da etapa 03 (plano:87-92): ≥20 perguntas com respostas de referência, fontes e métricas. Ausente: grep -rln -i 'respostas de referência\\|perguntas de referência\\|20 perguntas' docs/ scripts/ → só docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:90 (o próprio plano). docs/graphify/ (ls: BASELINE_AST_SRC, EXECUCAO_LOTE_A–F, README, REVISAO_EXAUSTIVA, revisao-20260911/) não contém conjunto de avaliação; docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:137 classifica PENDENTE.| cético: docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:87-92 (Etapa 03) exige conjunto de ≥20 perguntas com respostas de referência; nenhum artefato desse tipo encontrado em docs/graphify/ ou scripts/.

### F1742 · Etapa 39 (Graphify, revisão 11/09): Alertas calibrados

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 39 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:173`
- **O que falta:** Observar PRs reais, calibrar limiares com owner e exceções documentadas antes de qualquer required check.
- **Evidência:** .github/workflows/graphify.yml:47-51 e pr-checks.yml:143-144 executam apenas `npm run graphify:test` e uma extração de fumaça — nenhum gate baseado em métricas do grafo, limiar, baseline ou política de exceção; ausente: grep -rli 'limiar\\|política de exceção' docs/graphify scripts/graphify → só REVISAO_EXAUSTIVA_PLANO_2026-09-11.md; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:488 registra etapa 39 como NI.| cético: Confirmado: `grep -rli 'limiar\\|política de exceção' docs/graphify scripts/graphify` → só docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md (a própria declaração de pendência), nenhum documento de limiares/política de exceção por domínio. graphify.yml:47-51 e pr-checks.yml só rodam testes unitários e extração de fumaça, sem gate de métricas de grafo.

### F1747 · Etapa 44 (Graphify, revisão 11/09): Qualidade e benefício

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 44 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:178`
- **O que falta:** Corpus de perguntas com gabarito, medição de acertos/tempo publicada.
- **Evidência:** ausente: grep -rli 'benchmark' docs/graphify → 0 resultados; grep -rli 'gabarito\\|tempo frio' docs/graphify scripts/graphify → 0; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:492 etapa 44 NI. docs/graphify/BASELINE_AST_SRC_2026-09-11.md traz apenas contagens (nós/relações), não comparação com referências independentes.| cético: Confirmado: `grep -rli benchmark docs/graphify` e `grep -rli 'gabarito\\|tempo frio' docs/graphify scripts/graphify` retornam apenas a própria REVISAO_EXAUSTIVA_PLANO_2026-09-11.md (que declara a etapa pendente), nenhum benchmark real.

### F1749 · Etapa 46 (Graphify, revisão 11/09): Piloto em PR real

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 46 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:180`
- **O que falta:** Executar e documentar piloto em PR real com reprodução por mantenedor.
- **Evidência:** ausente: grep -rli 'piloto' docs/graphify → apenas REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:180 (que o declara pendente); nenhum caso de uso antes/depois com SHA reproduzido por mantenedor; A_planos_execucao.md:494 etapa 46 NI.| cético: Confirmado: `grep -rli piloto docs/graphify` → só REVISAO_EXAUSTIVA_PLANO_2026-09-11.md (declara pendente). Nenhum relatório de piloto em PR real encontrado.

### F1757 · Alerta de teste chegando a humano em ≤ 15 min com agendador desligado em staging

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Prova de que o monitoramento externo funciona: alerta em ≤15 min com pg_cron desligado em staging.
- **Fontes:** `docs/postmortems/2026-08-30_cron_outage.md:90-91`
- **O que falta:** Heartbeat externo, ambiente staging, e registro do teste no postmortem.
- **Evidência:** docs/postmortems/2026-08-30_cron_outage.md:90-91 lista o teste como critério de fechamento sem registro de execução; ausente: grep -rn -i 'staging' .github/workflows/*.yml .github/ENVIRONMENTS.md supabase/config.toml → 0 resultados (não existe ambiente staging); ausente: grep -rn -i 'heartbeat\\|healthchecks.io\\|betterstack\\|uptimerobot\\|cronitor' .github/workflows → 0 (nenhum monitor externo ao pg_cron); .github/workflows/cron-monitoring.yml:1-20 é só regressão Deno diária do cron-failure-alerter; ausente: grep -rn -i 'alerta de teste\\|agendador desligado' docs → só o postmortem.| cético: Confirmado: `grep -rn -i staging .github/workflows/*.yml .github/ENVIRONMENTS.md supabase/config.toml` → 0 resultados; `grep -rn -i 'heartbeat\\|healthchecks.io\\|betterstack\\|uptimerobot\\|cronitor' .github/workflows` → 0 resultados. Nenhum ambiente staging ou monitor externo ao pg_cron existe.

### F1758 · Aplicação prévia em staging equivalente antes do canônico

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Ordem de reconciliação exige aplicar primeiro em staging equivalente e rodar testes de contrato/RLS/RPC/Edge.
- **Fontes:** `docs/execucao/RECONCILIACAO_GITHUB_SUPABASE_2026-08-31.md:169-179`
- **O que falta:** Provisionar staging Supabase e rodar testes nele antes do canônico.
- **Evidência:** docs/execucao/RECONCILIACAO_GITHUB_SUPABASE_2026-08-31.md:169-179 exige 'aplicar primeiro em staging equivalente'; scripts/run-sql-tests.sh:5-20 só tem modos `static` e `remote` (banco real via SUPABASE_DB_URL); ausente: grep -rn -i 'staging' .github/workflows/*.yml .github/ENVIRONMENTS.md supabase/config.toml → 0; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:155 'Replay em banco efêmero — NI'. Única referência é `.temp` do Supabase e AGENTS.md §7 que define o canônico como único banco do repo.| cético: Confirmado: scripts/run-sql-tests.sh:1-30 só tem modos `static` (sem banco) e `remote` (contra o banco real via SUPABASE_DB_URL, não um staging); `grep -rn -i staging .github/workflows/*.yml .github/ENVIRONMENTS.md supabase/config.toml` → 0 resultados confirmando ausência de staging.

### F1775 · Divisão de src/components em lotes abaixo de 500 arquivos

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Ainda falta dividir src/components (1.259 arquivos) em lotes e executar baseline por domínio.
- **Fontes:** `docs/graphify/EXECUCAO_LOTE_A_2026-09-11.md:50`
- **O que falta:** Dividir src/components (cerca de 1.226 arquivos) em lotes de menos de 500 por domínio e rodar o baseline de cada um.
- **Evidência:** docs/graphify/EXECUCAO_LOTE_A_2026-09-11.md:50 registra a pendência; nenhum lote posterior a cobre (grep -n 'src/components' docs/graphify/EXECUCAO_LOTE_[B-F]*.md → 0 resultados). .github/workflows/graphify.yml:51 extrai só --scope src/lib/revenueForecast; .github/workflows/contexto.yml:159 roda 'graphify update . --force' no repo inteiro, sem divisão por domínio. .graphify-local/ não existe no checkout e está em .gitignore:54 — nenhum snapshot por domínio <500 arquivos versionado ou gerado.| cético: grep -rn "src/components" docs/graphify/ → 1 resultado só: a pendência em EXECUCAO_LOTE_A_2026-09-11.md:50. Os lotes B a F não tratam src/components; não há escopo por domínio em .graphifyignore nem em .github/workflows/graphify.yml (paths só nas linhas 5 e 14).

### F1784 · Etapa 058 (CI): Limpar caches órfãos e política de máx 5 caches Deno ativos

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Via github_delete_actions_cache_by_key após etapa 57.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:133`
- **O que falta:** Criar o workflow ou script de limpeza de caches órfãos com limite de 5 caches Deno.
- **Evidência:** github_list_actions_caches key='deno-Linux' em 2026-11-20: total_count 16 caches Deno ativos (~221-257 MB cada; 6 em refs/heads/main, 10 em refs/pull/*/merge), acima do máximo 5. Total geral de caches: 183. Nenhum workflow de limpeza: grep -rln 'cache delete\|actions-cache\|delete_actions_cache\|cache-cleanup' .github/workflows/ → 0 resultados.| cético: grep -rn -i "actions/caches\\|gh cache\\|delete.*cache" .github/workflows scripts → 0 resultados relevantes. A chave de cache Deno é única por hash do lockfile (edge-functions-bundle.yml:46-52, também cron-monitoring.yml:54 e pr-checks.yml:359), então o baixo número de caches Deno é incidental, sem política de limpeza.

### F1795 · Etapa 39 (Graphify): Calibrar alertas antes de criar bloqueios

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Observar ≥3 PRs reais; gates por integridade/vazamento/reprodutibilidade.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:353-358`
- **O que falta:** Observar ≥3 PRs reais e registrar limiares documentados, como já apontado.
- **Evidência:** Nenhum limiar/política de exceção documentado para gates do grafo: `grep -rniE 'limiar\|threshold' docs/graphify scripts/graphify .github/workflows/graphify.yml` → só REVISAO_EXAUSTIVA:83 (crítica) e :173 ('39| Alertas calibrados \| PENDENTE'). .github/workflows/graphify.yml:50-51 só roda `npm run graphify:test` e extração smoke, sem gate por integridade/vazamento/reprodutibilidade nem observação de PRs. \| cético: Sem evidência nova; aceito a leitura original de que não há limiares/gates calibrados documentados fora dos planos (docs/graphify/ só tem arquivos de 2026-09-11, nenhum registro de observação de PRs ou limiares).

### F1796 · Etapa 46 (Graphify): Pilotar em revisão real de mudança pequena

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** PR real de baixo risco com consulta→fontes→impacto→testes.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:406-411`
- **O que falta:** Escolher PR pequena, rodar graphify query/impact no SHA dela e documentar, como já apontado.
- **Evidência:** Caso de uso documentado de piloto em PR real: ausente. `grep -rnE 'pull/[0-9]+\|PR #[0-9]+' docs/graphify/*.md` → só PRs do próprio plano (#125, #131, #132) em REVISAO_EXAUSTIVA:7,19-20,120-124; REVISAO_EXAUSTIVA:180 '46| Piloto em PR real \| PENDENTE — Não existe caso concluído do fluxo consulta→fontes→impacto→testes'. Nenhum doc posterior em docs/graphify (últimos de 2026-09-11). \| cético: Confirmado: `ls -la docs/graphify/` mostra apenas arquivos datados de 2026-09-11 (mtime Nov 20, mas conteúdo referente a essa data), sem nenhum PILOTO_PR_<n>.md ou caso de uso de piloto em PR real.

### F1801 · Etapa 98 do plano: Fazer canário com rollback automático

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Aplicar correções aprovadas em staging/canário, observar SLOs e tráfego real. Saída esperada: evidência de estabilidade. Gate: autorização de release.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:781-781`
- **O que falta:** Provisionar staging/canário com rollback automático, como já apontado.
- **Evidência:** Nenhum canário/staging com rollback automático: vercel.json só tem rewrites/headers; `grep -rliE 'can[áa]rio\|canary' .github vercel.json` → 0; `grep -rn 'staging' .github/workflows/*.yml` → 0; docs/STAGING.md é guia para criar um projeto que não existe ('Hoje existe um único projeto Supabase de produção'). Previews de PR da Vercel existem (docs/agentes/vercel-deploy.md:11-12) mas não há observação de SLO nem rollback automático; docs/DEPLOYMENT.md:21 publica main direto. STATUS_100_ETAPAS:263 🔒.| cético: Confirmado: `grep -rliE 'can[áa]rio\|canary' .github vercel.json docs/agentes docs/STAGING.md` → 0 resultados (comando executado, sem saída).

### F1802 · Etapa canônica 26/08 nº 100: Certificar ou rejeitar prontidão (go/no-go)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 100 (plano 26/08, matriz de status 30/08, estado 🔒): P0/P1 fechados, CI verde, reconciliação, restore, tráfego saudável; ata go/no-go e backlog residual.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:265-265`
- **O que falta:** Redigir ata go/no-go após fechar restore drill e canário, como já apontado.
- **Evidência:** Ata go/no-go ausente: `ls docs/execucao` → HARDENING_CANONICO, MIGRATION_RENAME_MAP, PLANO_WORKFLOWS, RECONCILIACAO, ROLLBACK_HARDENING, STATUS_100_ETAPAS, VALIDACAO_ADVERSARIAL, catchup-migrations-2026-10-20 (nenhum go-no-go*); `grep -rliE 'go[/ -]?no[- ]?go' docs` → só planos/status (STATUS_100_ETAPAS:265 pendente 🔒). Pré-requisitos também abertos (F1800 restore, F1801 canário).| cético: Confirmado: `ls docs/execucao/` (lido) → HARDENING_CANONICO_2026-08-31.md, MIGRATION_RENAME_MAP.md, PLANO_WORKFLOWS_..., RECONCILIACAO_..., ROLLBACK_HARDENING_..., STATUS_100_ETAPAS_2026-08-30.md, VALIDACAO_ADVERSARIAL_..., catchup-migrations-2026-10-20 — nenhum arquivo go-no-go*. Pré-requisitos (F1800 restore drill, F1801 canário) confirmados ausentes nesta mesma sessão.

### F1807 · Etapa canônica 26/08 nº 97: Submeter lote de remoção ao proprietário

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 97 (plano 26/08, matriz de status 30/08, estado 🔶): evidência, impacto, rollback, backup por item; aprovação nominal.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:262-262`
- **O que falta:** Montar docs/execucao/LOTE_REMOCAO_<data>.md com aprovação nominal registrada, como já apontado.
- **Evidência:** Nenhum lote de remoção submetido com aprovação nominal: `grep -rniE 'aprova[çc][ãa]o nominal' docs` → só planos (STATUS_100_ETAPAS:262 🔶, HANDOFF, AUDITORIA); docs/DEAD_TABLES.md:14-17 define apenas critério de drop (30 dias de observação) e lista candidatas, sem evidência/impacto/rollback/backup por item nem aprovação; `ls docs/execucao` sem documento de lote de remoção.| cético: Confirmado: `grep -rniE 'aprovação nominal\|APROVADO' docs/execucao docs/DEAD_TABLES.md` retorna só menções a etapas pendentes/planejadas de aprovação nominal (ex. STATUS_100_ETAPAS_2026-08-30.md:258-260, 'Aguarda aprovação'), nunca um registro real de lote de remoção aprovado nominalmente.

### F1808 · Etapa canônica 26/08 nº 98: Canário com rollback automático

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 98 (plano 26/08, matriz de status 30/08, estado 🔒): staging/canário; SLOs; tráfego real; evidência de estabilidade.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:263-263`
- **O que falta:** Ver F1801: staging/canário com rollback automático, como já apontado.
- **Evidência:** Mesma evidência de F1801: `grep -rliE 'can[áa]rio\|canary' .github vercel.json docs/agentes` → 0; vercel.json só rewrites/headers; deploy.yml:168-180 publica direto e só faz health check sem rollback; docs/STAGING.md descreve projeto ainda inexistente; STATUS_100_ETAPAS:263 🔒.| cético: Mesma evidência de F1801, confirmada na mesma busca: `grep -rliE 'can[áa]rio\|canary' .github vercel.json docs/agentes` → 0 resultados.

### F1811 · Filtrar rollbacks de teste do alerta de baseline (PERF-02)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Rollbacks gerados por quote-to-sale-stress.sql; ação: filtrar rollbacks de teste do alerta de baseline.
- **Fontes:** `docs/reports/BACKEND_DEEP_AUDIT_V2_2026-07-11.md:57-91`
- **O que falta:** Marcar/filtrar execuções de stress do alerta de baseline, como já apontado.
- **Evidência:** Nenhum filtro de rollbacks de teste: função real `admin_capture_rollback_snapshot` (contexto/supabase/functions/public/admin_capture_rollback_snapshot__12ae32cb1ec02d01.sql:15-23) grava xact_rollback bruto de pg_stat_database (cron.md:17 job 13 `*/5`); painel src/components/admin/connections/DbRollbackRatePanel.tsx:22 `ROLLBACK_ALERT_THRESHOLD = 50` sem distinção de origem; `grep -niE 'rollback\|stress\|baseline' supabase/functions/wal-health-alert/index.ts` → 0. supabase/tests/quote-to-sale-stress.sql existe (linha 41 advisory lock). Fonte docs/reports/BACKEND_DEEP_AUDIT_V2_2026-07-11.md:57,91 mantém PERF-02 como 'Desejável'.| cético: Confirmado: src/components/admin/connections/DbRollbackRatePanel.tsx:22 `ROLLBACK_ALERT_THRESHOLD = 50` sem nenhuma lógica de filtro por origem (linhas 22,62,94,114,181,185, todas lidas, nenhuma menção a 'stress' ou 'teste'); `grep -niE 'rollback\|stress\…

### F1813 · Handoff P019: Documentar e testar restauração em ambiente isolado

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Fila canônica do handoff (onda 2): Documentar e testar restauração em ambiente isolado. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:300-300`
- **O que falta:** Escrever docs/runbooks/restore.md e executar/registrar restore real, como já apontado.
- **Evidência:** Runbook de restauração ausente: `ls docs/runbooks` → access-denied, alertas-operacionais, bitrix24, cron-failures, deal-risk-digest, edge-retry, elevenlabs, email-transacional, n8n, on-call, race-arena, smoke-target-backend, twilio, wal-health, whatsapp-multichannel, winloss-webhooks (nenhum restore*). docs/DR_PLAN.md:79 apenas prescreve teste trimestral; `grep -rniE 'drill\|restaura[çc][ãa]o executad' docs` → 0 evidência de execução. O único teste é `pg_restore --list` em db-backup.yml:111-125 (valida formato, não restaura).| cético: Confirmado: `ls docs/runbooks/` (lido integralmente) → access-denied.md, alertas-operacionais.md, bitrix24.md, cron-failures.md, deal-risk-digest.md, edge-retry.md, elevenlabs.md, email-transacional.md, n8n.md, on-call.md, race-arena.md, smoke-target-backend.md, twilio.md, wal-health.md, whatsapp-multichannel.md, winloss-webhooks.md — nenhum restore*.md. d…

### F1817 · Handoff P095: Canário com parcela controlada de tráfego

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Fila canônica do handoff (onda 10): Canário com parcela controlada de tráfego. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:416-416`
- **O que falta:** Mecanismo de canário/rollout parcial.
- **Evidência:** ausente: grep -rni 'canary\|canário\|canario' .github/ vercel.json package.json scripts/ → 0 resultados. vercel.json:1-30 contém apenas rewrites e headers de segurança (sem split de tráfego). A_planos_execucao.md:184 registra P095 = NI 'ausente'. Configuração de canário no painel Vercel não é verificável daqui.| cético: grep -rni 'canary\|canário\|canario' .github/ vercel.json package.json scripts/ → 0 resultados confirmado.

### F1819 · Handoff P098: UAT com casos reais por módulo

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Fila canônica do handoff (onda 10): UAT com casos reais por módulo. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:419-419`
- **O que falta:** docs/uat/<modulo>.md com casos reais e aceite de negócio.
- **Evidência:** ausente: ls docs/uat/ → diretório inexistente; find docs -iname '_uat_' → 0 resultados. A_planos_execucao.md:187 registra P098 'UAT| NI \| ausente'. Handoff :419 mantém `[ ] P098`. \| cético: ls docs/uat → 'No such file or directory' confirmado; find docs -iname '_uat_' → 0 confirmado.

### F1821 · Handoff P100: Implantação gradual em produção com janela de estabilidade

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Fila canônica do handoff (onda 10): Implantação gradual em produção com janela de estabilidade. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:421-421`
- **O que falta:** Rollout gradual + janela de estabilidade documentada.
- **Evidência:** O deploy de produção é automático e integral a cada merge em main (AGENTS.md §5.10; vercel.json sem regras de rollout); ausente: grep -rni 'canary\|gradual\|rollout\|traffic' .github/ vercel.json → 0 resultados; A_planos_execucao.md:189 P100 = NI 'ausente'; handoff :421 `[ ] P100`. Não há registro de janela de estabilidade nem métricas x SLO.| cético: grep -rni 'canary\|gradual\|rollout\|traffic' .github/ vercel.json → 0 resultados confirmado; A_planos_execucao.md:189 (linha final da tabela) confirma 'Implantação gradual com tráfego real \| NI \| ausente'.

### F1824 · Implantação gradual com tráfego real

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** P100 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:189`
- **O que falta:** Idem F1821.
- **Evidência:** Mesmo item que F1821/F1832: A_planos_execucao.md:189 '100| Implantação gradual com tráfego real \| NI \| ausente'; ausente: grep -rni 'canary\|gradual\|rollout' .github/ vercel.json → 0 resultados; deploy Vercel é integral por merge (AGENTS.md §5.10). \| cético: Mesma evidência de F1821 (grep 0 resultados, deploy integral por merge) confirmada.

### F1832 · Plano 30/08 etapa 100 (P100): Implantação gradual em produção com janela de estabilidade

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 100 do plano de 100 etapas (auditoria 30/08; = P100 do handoff): Métricas dentro dos SLOs, ausência de regressão e aceite final — critério de pronto.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:773-773`
- **O que falta:** Idem F1821.
- **Evidência:** Idem F1821: docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:773 define o critério (métricas dentro dos SLOs, janela de estabilidade); A_planos_execucao.md:189 P100 = NI; ausente: grep -rni 'canary\|gradual\|rollout' .github/ vercel.json → 0 resultados; SLOs sem alertas agendados (ver F1818).| cético: Mesma evidência de F1821/F1824 confirmada (grep 0 resultados).

### F1837 · Plano 30/08 etapa 95 (P095): Canário com parcela controlada de tráfego

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 95 do plano de 100 etapas (auditoria 30/08; = P095 do handoff): Comparação de erros, latência, autorização e métricas contra baseline.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:768-768`
- **O que falta:** Mecanismo de canário + comparação contra baseline.
- **Evidência:** Idem F1817: ausente: grep -rni 'canary\|canário' .github/ vercel.json package.json scripts/ → 0 resultados; vercel.json só rewrites/headers; A_planos_execucao.md:184 P095 = NI 'ausente'.| cético: Mesma evidência de F1817 confirmada (grep canário → 0 resultados).

### F1839 · Plano 30/08 etapa 98 (P098): UAT com casos reais por módulo

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 98 do plano de 100 etapas (auditoria 30/08; = P098 do handoff): Funcionalidades completas, parciais e adiadas registradas com aceite de negócio.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:771-771`
- **O que falta:** docs/uat/<modulo>.md por módulo.
- **Evidência:** Idem F1819: ausente: ls docs/uat/ → inexistente; find docs -iname '_uat_' → 0 resultados; A_planos_execucao.md:187 P098 = NI.| cético: Mesma evidência de F1819 confirmada (docs/uat inexistente).

### F1840 · Plano 30/08 etapa 99 (P099): Backup restaurável, rollback ensaiado e go/no-go

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 99 do plano de 100 etapas (auditoria 30/08; = P099 do handoff): Go/no-go assinado, sem pressupor que código mergeado está pronto.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:772-772`
- **O que falta:** Criar docs/runbooks/release.md com checklist go/no-go (backup restaurado em staging, rollback ensaiado, assinatura) e registrar uma ata datada em docs/execucao/. Antes disso, confirmar que o SUPABASE_DB_URL do db-backup.yml aponta para usyxfpqlsspldubptrdl.
- **Evidência:** ausente: ls docs/runbooks/release* → 0 resultados (docs/runbooks/ tem 16 runbooks, nenhum de release). docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:188 ('\| 99| Backup restaurável e go/no-go \| NI \| ausente'). docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:264 (etapa 99 '🔒 Aguarda janela'). Restore nunca ensaiado: docs/SIZING.md:10 (db-backup.yml inoperante, secret aponta para outro projeto); .github/workflows/db-backup.yml:116-123 só faz pg_restore --list (valida dump, não restaura). \| cético: Confirmado: ls docs/runbooks/ → 19 runbooks, nenhum release*; grep -rliE 'go/no-go' docs → só planos/auditorias (AUDITORIA_EXAUSTIVA_2026-08-26/08-30, STATUS_100_ETAPAS, HANDOFF, A_planos_execucao), nenhuma ata. O único artefato próximo é docs/execucao/ROLLBACK_HARDENING_CANONICO_2026-08-31.md:1-15, que é um plano de rollback de um lote específico, sem registro de en…

### F1841 · Publicação das 71 Edge Functions

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** A.8 #8 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:366`
- **O que falta:** Decisão do dono: subir o plano Supabase ou escolher quais functions entram na allowlist (deploy.yml:144) no lugar de outras. Opcionalmente, apagar do repo as functions sem chamador listadas em inventario/estado/edges.json:sem_chamador_no_repo.
- **Evidência:** Repo: ls supabase/functions| grep -v _shared \| wc -l → 171 pastas. Allowlist ACTIVE em .github/workflows/deploy.yml:144 contém exatamente 100 nomes (contagem de separadores \n = 99) → 71 functions fora da allowlist não são deployadas. Snapshot do banco não confirma lista deployada: contexto/supabase/edge-functions.md:3 ('Management API desabilitada'). AGENTS.md §7: plano limita a 100 deployadas. \| cético: A allowlist ACTIVE em .github/workflows/deploy.yml:144 tem 100 nomes (extraí para allow.txt → 100 linhas). Repo: 171 pastas. deploy.yml:139-142 registra que deployar as 171 estoura 402 na 101ª e que só as 100 da allowlist são deployadas. docs/DEPLOYMENT.md:52-54: 'dezenas existem apenas no código e respondem 404'. inventario/estado/edges.json não tem campo de estado de deploy, e o snapshot de edge-functions.md diz 'Management API desabilitada'. Não há nenhuma evidência de que as 71 t…

### F1842 · Revisão trimestral de workflows (P100 #100)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Planejado, inexistente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:72`
- **O que falta:** Criar .github/workflows/quarterly-review.yml (cron trimestral) que abra uma issue com checklist de revisão dos 28 workflows.
- **Evidência:** ausente: ls .github/workflows/quarterly-review.yml → inexistente; grep -rliE 'quarterly\|trimestral' .github/ scripts/ → 0 resultados. Lista de 28 workflows em .github/workflows/ (a11y-sweep … types-sync) não contém revisão periódica. docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:72 ('revisão trimestral (P100 #100)' em 'Workflows planejados inexistentes').| cético: ausente: ls .github/workflows/quarterly-review.yml → inexistente. grep -n 'cron:' .github/workflows/*.yml → 11 schedules (codeql semanal, contexto de hora em hora, cron-monitoring/db-backup/dependabot-automerge/migrations-drift diários, inventario-estado-semanal, pr-review-sla em dias úteis, qa-exhaustive semanal, types-sync semanal), nenhum trimestral. inventario-estado-semanal.yml:1-9 regenera o inventário de banco/rotas/edges, mas não revisa workflows. grep -rliE 'trimestr\|quarterly' .githu…

### F1843 · Rotinas de checklist semanal/mensal/trimestral (inclui teste PITR)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** A.13 NI ×4.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:457`
- **O que falta:** Criar um registro datado por rotina (docs/execucao/checklists/) e um lembrete via schedule. Criar um monitor agendado de circuit breaker/DLQ. O teste de PITR depende de upgrade de plano.
- **Evidência:** ausente: grep -rliE 'checklist (semanal\|mensal\|trimestral)\|rotina semanal\|execução do checklist' docs/execucao docs/postmortems docs/*.md → 0 resultados; grep -rliE 'restore\|PITR\|drill' docs/postmortems → 0 (único postmortem: docs/postmortems/2026-08-30_cron_outage.md). docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:457 ('Rotinas semanal/mensal/trimestral/tempo real| NI ×4 \| sem registro de execução (inclusive teste de PITR)'). PITR indisponível no plano: docs/SIZING.md:11 (PITR só em Pro→Team). \| cético: O checklist de origem é docs/auditoria_enterprise_v5.md:88-91, com as 4 rotinas desmarcadas ('- [ ]'): revisão semanal de /audit-logs, auditoria mensal de roles, teste trimestral de PITR e monitoramento em tempo real de circuit breakers/DLQ. ausente: registro de execução em docs/execucao ou docs/postmortems (ls → só 2026-08-30_cron_outage.md). A única …

### F1847 · Stress tests executados em schema descartável (não poluir métricas)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Recomenda excluir stress tests do ambiente compartilhado ou rodar em schema stress_test.* para não gerar rollbacks em prod.
- **Fontes:** `docs/reports/BACKEND_DEEP_AUDIT_2026-07-11.md:87-89`
- **O que falta:** Rodar o stress só em staging ou branch Supabase, ou num schema stress_test isolado. Ou tirar quote-to-sale-stress.sql do tier remoto de pr-checks.yml e deixá-lo só em workflow manual.
- **Evidência:** supabase/tests/quote-to-sale-stress.sql:4,36,124 ('Executa toda a suíte dentro de BEGIN/ROLLBACK para NÃO sujar produção' … BEGIN; … ROLLBACK;) — roda no schema public do banco alvo, não em schema isolado: grep -nE 'CREATE SCHEMA\|stress_test\|search_path' no arquivo → 0. Executado contra o banco remoto em CI: .github/workflows/pr-checks.yml:384 (SUPABASE_DB_URL: secrets) e :400 (scripts/run-sql-tests.sh all); scripts/run-sql-tests.sh:81-90 ('remote — quote-to-sale-stress.sql' via psql $SUPABASE_DB_URL). grep -niE 'stress' contexto/supabase/tables.md → 0 (sem schema stress_test no banco real). Recomendação em docs/reports/BACKEND_DEEP_AUDIT_2026-07-11.md:89 permanece sem artefato.| cético: supabase/tests/quote-to-sale-stress.sql:4,36,124 roda em BEGIN/ROLLBACK no schema public, que é exatamente o que gera rollbacks em produção (docs/reports/BACKEND_DEEP_AUDIT_2026-07-11.md:87-89, PERF-0…

### F1850 · Teste de restore (DR drill)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** DR afirma PITR mas SIZING indica plano Free; restore trimestral pendente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:123`
- **O que falta:** Corrigir o secret do db-backup.yml, restaurar o dump em staging e registrar o RPO/RTO medidos em docs/execucao/.
- **Evidência:** docs/DR_PLAN.md:79 ('deve ser realizado trimestralmente' — intenção, sem registro); docs/SIZING.md:10-11 (plano Free; db-backup.yml inoperante em 2026-10-18, secret aponta para outro projeto; PITR só em Pro→Team). .github/workflows/db-backup.yml:116-123 só valida o dump (pg_restore --list), não restaura. ausente: grep -rliE 'restore\|restaur.*backup\|PITR\|drill' docs/postmortems docs/execucao → nenhum registro de restore com RPO/RTO. docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:552 ('Sem restore testado, sem staging').| cético: docs/DR_PLAN.md:79 só declara a intenção ('deve ser realizado trimestralmente em ambiente de staging'). docs/STAGING.md:3: hoje existe um único projeto, o de produção. grep -rliE 'dr drill\|restore executado\|RTO medido\|RPO medido' docs → só planos/auditorias. ls docs/postmortems → só 2026-08-30_cron_outage.md. docs/SIZING.md:10: db-…

### F1851 · Teste de restore de backup documentado (trimestral no RUNBOOK)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Doc aponta ausência de teste de restore no repo; ação: agendar teste trimestral no RUNBOOK.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:120,125`
- **O que falta:** Adicionar ao RUNBOOK a seção 'Teste trimestral de restore' com o procedimento e registrar a primeira execução datada.
- **Evidência:** docs/RUNBOOK.md:61-73 (seção Rollback cobre só Vercel e migrations; grep -niE 'restore\|restaur\|PITR\|drill' docs/RUNBOOK.md → apenas 'Restaurar' de deploy Vercel, linha 66); grep -nE 'trimestr\|teste de restore' docs/RUNBOOK.md → 0 para backup (única menção trimestral é do monitor externo, linha 123). docs/DR_PLAN.md:79 só declara a intenção. ausente: registro de teste em docs/postmortems ou docs/execucao (grep → 0).| cético: grep -niE 'restore\|restaur\|PITR' docs/RUNBOOK.md → só a linha 66 ('3. Restaurar', rollback de deploy Vercel). A única menção trimestral no RUNBOOK é a do monitor externo (RUNBOOK.md:121-124). Não há registro de teste em docs/execucao nem em docs/postmortems.

### F1852 · Teste semestral de acesso emergencial (recovery code)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Exercitar login via recovery code 1x por semestre; primeira execução pendente de agendamento.
- **Fontes:** `docs/DR_PLAN.md:68-70`
- **O que falta:** Executar o login supervisionado via recovery code e registrar em docs/postmortems/<data>_teste_acesso_emergencial.md.
- **Evidência:** docs/DR_PLAN.md:68-70 ('deve ser exercitado pelo menos 1x por semestre … primeira execução pendente de agendamento'). ausente: grep -rliE 'recovery code' docs/postmortems docs/execucao → 0 resultados; ls docs/postmortems → só 2026-08-30_cron_outage.md.| cético: docs/DR_PLAN.md:68-70 ('primeira execução pendente de agendamento pelo responsável técnico'). grep -rliE 'recovery code\|código de recupera' docs → só docs/DR_PLAN.md. ls docs/postmortems → só 2026-08-30_cron_outage.md.

### F1853 · Teste trimestral de recuperação de desastres (Supabase PITR)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Checklist: teste trimestral de integridade de recuperação via PITR.
- **Fontes:** `docs/auditoria_enterprise_v5.md:90`
- **O que falta:** Decisão de custo: habilitar PITR ou substituir o item por teste de restore do dump. Depois, registrar a execução.
- **Evidência:** PITR não está disponível no plano atual: docs/SIZING.md:11 ('Pro → Team/Enterprise| PITR'), :10 (plano Free). docs/DR_PLAN.md:79 e docs/auditoria_enterprise_v5.md:90 só prescrevem o teste. ausente: grep -rliE 'PITR' docs/postmortems docs/execucao → 0 registros de execução; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:457 ('inclusive teste de PITR' sem registro). \| cético: O checklist de origem está desmarcado: docs/auditoria_enterprise_v5.md:90 ('- [ ] **Trimestral**: Teste de integridade ... (Supabase PITR)'). PITR não está disponível no plano atual (docs/SIZING.md:10-11). Nenhum registro de PITR em docs/execucao nem em docs/postmortems.

### F1854 · Teste trimestral de restauração de backup em staging

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Restaurar backup em staging trimestralmente para validar integridade.
- **Fontes:** `docs/DR_PLAN.md:77-79`
- **O que falta:** Provisionar staging (custo, decisão do dono), restaurar o backup nele e registrar.
- **Evidência:** Não há staging: docs/STAGING.md:3 ('Hoje existe um único projeto Supabase de produção (usyxfpqlsspldubptrdl)'); AGENTS.md §7 (nenhum outro Supabase é deste repo). docs/DR_PLAN.md:79 só prescreve o teste trimestral. ausente: registro de restauração (grep -rliE 'restaur\|restore' docs/execucao docs/postmortems → 0 relevantes).| cético: docs/STAGING.md:3-5 diz que só existe o projeto de produção e que o guia serve para provisionar staging, que ainda não existe. docs/DR_PLAN.md:79 só prescreve o teste. Não há registro de restauração.

### F1906 · Particionamento de telemetria (marcado como futuro)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** mig/20260712220049:2 registra particionamento de telemetria como futuro.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:269`
- **O que falta:** Particionamento RANGE por tempo continua apenas planejado.
- **Evidência:** supabase/migrations/20260712220049_acf458b7-….sql:1-4 declara particionamento como futuro e implementa purge diária. Banco real: tables/public/query_telemetry.md, race_overlay_telemetry.md, salesperson_performance_telemetry.md sem qualquer indicação de partição (grep -i partition → 0; tipo 'table' simples em tables.md:261,276,311). O que existe é retenção: cron.md:12 purge-telemetry-retention-daily (public.purge_telemetry_retention) e :14 enforce-telemetry-retention-daily; functions.md:156,304.| cético: supabase/migrations/20260712220049_*.sql:1-5 confirma literalmente: 'hook para partitioning futuro... por ora, purge basta'; só implementa purge_old_telemetry (DELETE por retenção). grep -in 'partition' no snapshot real de tables.md → 0 resultados.

### F1938 · E2E completo em staging efêmero ou tenant descartável

- **Tipo:** Teste
- **O que os docs afirmam:** Execução E2E completa deve rodar em staging efêmero ou com fixture/tenant descartável, não contra produção.
- **Fontes:** `docs/execucao/HARDENING_CANONICO_2026-08-31.md:193-196`
- **O que falta:** Não existe ambiente isolado: o E2E roda contra produção, com limpeza de dados só na sub-suíte quote-to-sale.
- **Evidência:** ausente: `grep -rni staging .github/workflows/*.yml playwright*.ts docs/agentes/*.md` → 0 resultados em workflows/config (única menção é comentário em docs/agentes/replay-do-repo-261117.md:90). playwright.config.ts:26 baseURL localhost + secrets VITE_SUPABASE_URL do projeto canônico; quote-to-sale-e2e.yml:29-31 declara que suíte e invariantes "batem na MESMA base de produção" e pr-checks.yml:554-557 confirma que a suíte grava vendas reais no banco compartilhado. Nenhum Supabase branch/preview ou tenant descartável configurado.| cético: .github/workflows/pr-checks.yml:551 `VITE_SUPABASE_PROJECT_ID: ${{ steps.precheck.outputs.project_ref \|\| 'usyxfpqlsspldubptrdl' }}`, fallback para o projeto de produção. Nenhum workflow cria staging efêmero (`grep -n staging .github/workflows/pr-checks.yml .github/workflows/quote-to-sale-e2e.yml playwright.config.ts` → 0 resultados).

### F1943 · E2E/quote-to-sale/invariantes contra staging ou banco efêmero (hoje produção)

- **Tipo:** Teste
- **O que os docs afirmam:** pr-checks.yml:422-509 e quote-to-sale-e2e.yml:106,167-181 gravam e apagam vendas reais no banco oficial.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:89,156`
- **O que falta:** Banco de staging ou efêmero (`supabase start` no runner) e troca da URL/secrets nos jobs e2e de pr-checks.yml e quote-to-sale-e2e.yml.
- **Evidência:** Suítes continuam apontando para o projeto oficial: .github/workflows/pr-checks.yml:548-551 (VITE_SUPABASE_URL de secrets, fallback VITE_SUPABASE_PROJECT_ID 'usyxfpqlsspldubptrdl'), pr-checks.yml:554-556 comentário 'grava vendas reais no banco compartilhado'; .github/workflows/quote-to-sale-e2e.yml:30 e :60 ('o check bate em produção'), :171-176. ausente: grep -nE 'staging\|STAGING\|ephemeral\|efêmero\|supabase start\|supabase db' .github/workflows/pr-checks.yml .github/workflows/quote-to-sale-e2e.yml → 0 resultados.| cético: Os alvos continuam em produção: .github/workflows/pr-checks.yml:551 (fallback 'usyxfpqlsspldubptrdl'); :556 ('grava vendas reais no banco compartilhado'); .github/workflows/quote-to-sale-e2e.yml:30 e :60 ('o check bate em produção'). ausente: `grep -niE 'staging\|ephemeral\|efêmer\|supabase start' pr-checks.yml quote-to-sale-e2e.yml` → 0 resultados.

### F1944 · Edge functions e tests/ sem cobertura medida por nenhum runner

- **Tipo:** Teste
- **O que os docs afirmam:** Nenhum runner mede cobertura de supabase/functions ou tests/.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:365`
- **O que falta:** `deno test --coverage` mais `deno coverage --lcov` no job deno-tests ou em scripts/deno-test-suite.mjs, e cobertura para tests/.
- **Evidência:** Cobertura só do Vitest sobre src/: vitest.config.ts:23-24 (include 'src/**/\*.{test,spec}.{ts,tsx}', exclude tests/e2e, tests/load) e :38 (coverage include 'src/**'); pr-checks.yml:253 `npx vitest run --coverage`, deploy.yml:88 `npm run test:coverage`. Testes Deno rodam sem cobertura: pr-checks.yml:367,370 (`node scripts/deno-test-suite.mjs --mode unit\|live`), cron-monitoring.yml:85 (`deno test --frozen …`). ausente: grep -rnE '\-\-coverage' .github/workflows/*.yml scripts/deno-test-suite.mjs filtrando vitest → 0 resultados para deno.| cético: ausente: `grep -rnE 'deno coverage\|coverage=' --include=*.yml --include=*.mjs --include=*.ts --include=*.json --include=*.sh .` → 0 resultados. Só o Vitest mede cobertura (package.json:20; pr-checks.yml:253; deploy.yml:88), restrita a src/** (vitest.config.ts:38). scripts/deno-test-suite.mjs:76-86 roda `deno test` sem --coverage.

### F1949 · Etapa 03 (Graphify): Definir 20 perguntas de negócio técnico e sucesso mensurável

- **Tipo:** Teste
- **O que os docs afirmam:** Conjunto de avaliação com respostas de referência independentes do grafo.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:87-92`
- **O que falta:** Conjunto de ≥20 perguntas com resposta de referência, fonte e métrica (ex.: docs/graphify/avaliacao.md).
- **Evidência:** docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:137 — '\| 03| Perguntas e sucesso mensurável \| PENDENTE \| Há exemplos no plano, mas não conjunto de 20 perguntas com respostas independentes e métricas.' ausente: `ls tests/graphify` → não existe; grep -rliE 'perguntas' docs/graphify tools/graphify scripts/graphify → só a própria revisão. \| cético: `grep -rlniE '20 perguntas' docs` → só docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md (:137 PENDENTE) e docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md (o plano). `ls tests/graphify` → não existe.

### F1955 · Etapa 44 (Graphify): Medir qualidade das respostas e benefício operacional

- **Tipo:** Teste
- **O que os docs afirmam:** Comparar respostas do grafo com referências; tempo frio/quente; tokens só com modelo.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:390-395`
- **O que falta:** Benchmark reproduzível que compare o grafo ao gabarito, com tempo frio/quente e relatório versionado.
- **Evidência:** ausente: grep -rliE 'benchmark\|frio/quente\|tempo frio' scripts/graphify docs/graphify tools/graphify → 0 resultados. docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:178 '\| 44| Qualidade e benefício \| PENDENTE'. Depende da etapa 03 (F1949), também ausente. \| cético: `grep -rlniE 'tempo frio\|benchmark.*graphify\|graphify.*benchmark' docs scripts` → só docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md (o plano). docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:178 marca PENDENTE. Depende do gabarito F1949, que também não existe.

### F2023 · Simulação Graphify: Cache de PR não confiável → não contaminar artefato da main

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Criar o pipeline de artefato por ref e um teste que recuse promover para main um artefato gerado em outra ref.
- **Evidência:** .github/workflows/graphify.yml:38-51: único cache é `actions/setup-node` com `cache: npm`; não há cache/artefato de grafo nem promoção para main (passo final :51 extrai smoke em .graphify-local/ci-smoke e descarta). grep -rniE 'cache' em scripts/graphify* → só `__pycache__` (graphify-local.mjs:40), `ls-files --cached` (:389) e fleet.lock (:1014). Nenhum teste em scripts/graphify/_.test.mjs ou scripts/graphify-local.unit.mjs cobre cache de PR vs main.| cético: Confirmado: .github/workflows/graphify.yml:38-51 não tem cache de grafo nem promoção de artefato para main; o único cache é o de npm (:42). Nenhum teste em scripts/graphify/_.test.mjs, graphify-local.unit.mjs ou automation.unit.mjs cobre cache de PR contra main.

### F2030 · Simulação Graphify: HTML/prompt malicioso em rótulo/documento → nenhum script executado

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Teste com rótulo ou documento contendo `<script>` e uma instrução de prompt, verificando que vira texto inerte e que nenhum subprocesso roda.
- **Evidência:** ausente: grep -rniE 'HTML\|prompt\|<script\|sanitiz\|injec' scripts/graphify/_.test.mjs scripts/graphify-local.unit.mjs → só imports de sanitizeMetadata (graphify-utils.test.mjs:3,84), que redige chaves sensíveis, não HTML/prompt. docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:175 registra etapa 41 como PARCIAL: 'faltam ... casos de ... prompt/HTML'.| cético: Nenhum caso de HTML ou prompt malicioso nas suítes: grep de '<script\|prompt\|HTML' em scripts/graphify/_.test.mjs e scripts/graphify-local.unit.mjs dá 0, fora sanitizeMetadata, que trata chaves sensíveis.

### F2033 · Simulação Graphify: Migration no ledger com definição divergente → achado sem reparo automático

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Implementar a comparação migration × supabase_migrations.schema_migrations, que emite achado sem reparar, com teste.
- **Evidência:** scripts/graphify/static-contracts.mjs:220-247 só parseia arquivos de supabase/migrations/ (versão repetida vira lacuna :241); não lê ledger (grep 'ledger\|schema_migrations\|supabase_migrations' em static-contracts.mjs reconcile-catalog.mjs → 0). scripts/graphify/reconcile-catalog.mjs e catalog-adapter.mjs:165-185 reconciliam referências de código vs catálogo (tabelas/funções), não definição de migration vs ledger. Nenhum teste em scripts/graphify/*.test.mjs cobre divergência de migration.| cético: static-contracts.mjs só parseia arquivos de migration; o grep de 'ledger\|schema_migrations' em scripts/graphify dá 0. Nenhum teste compara a definição da migration com o ledger.

### F2038 · Simulação Graphify: Tabela vazia usada por rota dinâmica → não classificar como lixo

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Se houver classificação de objetos ociosos, testar uma tabela sem linhas referenciada por rota dinâmica e verificar que ela não é marcada como lixo.
- **Evidência:** ausente: grep -rniE 'tabela vazia\|rota din\|lixo\|vazia\|rowCount\|rows\|empty' scripts/graphify scripts/graphify-local.unit.mjs → só catalog-adapter.mjs:69 (recusa linhas de negócio). Nenhuma heurística de 'tabela não usada/lixo' existe para ser testada; a única limitação registrada é textual em catalog-adapter.mjs:185 ('Ausência no catálogo observado não prova perda'). Plano :469 marca cenário como desenho (etapas 25, 28).| cético: Não existe heurística de 'tabela ociosa/lixo' em scripts/graphify. O único texto relacionado é a limitação em catalog-adapter.mjs:185 ('Ausência no catálogo observado não prova perda'). Nenhum teste de tabela vazia usada por rota dinâmica.

### F5371 · smoke.spec.ts assere título real 'PROMO CHAMPIONS'

- **Tipo:** Teste
- **O que os docs afirmam:** smoke afirma toHaveTitle(/vite/i) mas título real é 'PROMO CHAMPIONS…'.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:328-331`
- **O que falta:** Trocar para toHaveTitle(/PROMO CHAMPIONS/i) em tests/e2e/smoke.spec.ts:8.
- **Evidência:** tests/e2e/smoke.spec.ts:8 continua 'await expect(page).toHaveTitle(/vite/i); // Adjust based on actual app title', enquanto index.html:8 é '<title>PROMO CHAMPIONS - Plataforma de Gestão de Vendas</title>'. O spec roda no projeto chromium-desktop (playwright.config.ts:61-63; pr-checks.yml:558). Não existe asserção do título real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3670 · Teste telemetry-logic.test.ts (2 afirmações nos docs)

- **Tipo:** Teste
- **O que os docs afirmam:** tests/lib/telemetry-logic.test.ts, tests/components/TelemetryCharts.test.tsx, tests/pages/AdminTelemetriaPage.test.tsx, tests/lib/external-db-bridge-telemetry.test.ts e src/pages/admin/AdminTelemetriaPage.tsx não existem; página real é AdminTelemetria em /admin/telemetria. DIVERGENTE.| Spec de lógica pura (thresholds, severidade, offenders, formatação, CSV/PDF, buckets); doc afirma que NÃO existe no repo (verificado 2026-10-18).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:95`, `docs/TELEMETRY_MODULE_DOCS.md:7-12,686-709`
- **O que falta:** Criar os testes da lógica pura de telemetria contra os arquivos reais (src/components/admin/telemetry/*, src/pages/AdminTelemetria.tsx), ou corrigir o doc que cita caminhos inexistentes.
- **Evidência:** arquivo de teste telemetry-logic.test.ts ausente| cético: ausente: find src tests e2e -iname '_telemetr_' → nenhum arquivo de teste (só componentes em src/components/admin/telemetry/* e a página src/pages/AdminTelemetria.tsx). git log --all -- tests/lib/telemetry-logic.test.ts → 0 commits, o arquivo nunca existiu. grep -rln 'classifySeverity' src tests → 0.

### F3671 · Teste tests/components/TelemetryCharts.test.tsx (38 testes)

- **Tipo:** Teste
- **O que os docs afirmam:** Spec do componente de gráficos; doc afirma que NÃO existe no repo.
- **Fontes:** `docs/TELEMETRY_MODULE_DOCS.md:7-12,686-700,729-747`
- **O que falta:** Criar o teste de TelemetryCharts.tsx cobrindo a renderização de 'Alertas ao Longo do Tempo'.
- **Evidência:** arquivo de teste TelemetryCharts.test.tsx ausente| cético: ausente: tests/components/TelemetryCharts.test.tsx não existe e git log --all → 0 commits. grep -rln 'TelemetryCharts' src tests --include=_.test._ → 0. O componente existe em src/components/admin/telemetry/TelemetryCharts.tsx (contém 'Alertas ao Longo do Tempo'), mas não tem teste.

### F3672 · Teste tests/lib/external-db-bridge-telemetry.test.ts (67 testes)

- **Tipo:** Teste
- **O que os docs afirmam:** Spec da edge function (emitTelemetry, classificação, cache, mapeamento); doc afirma que NÃO existe no repo.
- **Fontes:** `docs/TELEMETRY_MODULE_DOCS.md:7-12,686-700`
- **O que falta:** Criar tests/lib/external-db-bridge-telemetry.test.ts (ou equivalente em src/**, já que vitest.config.ts:23 só inclui src/**/*.{test,spec}.{ts,tsx}) cobrindo emitTelemetry/classificação/cache da edge external-db-bridge.
- **Evidência:** arquivo de teste external-db-bridge-telemetry.test.ts ausente| cético: ausente: git ls-files \| grep -i external-db-bridge-telemetry → 0 resultados (só existe supabase/functions/external-db-bridge/index.ts); a pasta tests/ tem apenas a11y, e2e, migrations e JSONs; o próprio docs/TELEMETRY_MODULE_DOCS.md:7-11 e :686-688 registra que o arquivo 'não existe no repo (verificado 2026-10-18)' e trata como backlog.

### F3673 · Teste tests/pages/AdminTelemetria.test.tsx (47 testes)

- **Tipo:** Teste
- **O que os docs afirmam:** Spec da página completa (UI, filtros, exportação); doc afirma que NÃO existe no repo.
- **Fontes:** `docs/TELEMETRY_MODULE_DOCS.md:7-12,686-700`
- **O que falta:** Criar teste da página AdminTelemetria (em src/**, pois vitest.config.ts:23 não inclui tests/) cobrindo UI, filtros e exportação.
- **Evidência:** arquivo de teste AdminTelemetria.test.tsx ausente| cético: ausente: git ls-files \| grep -i AdminTelemetria → só src/pages/AdminTelemetria.tsx (nenhum .test); grep de AdminTelemetria em arquivos _.test._/_.spec._ → 0 resultados; docs/TELEMETRY_MODULE_DOCS.md:7-11 confirma que tests/pages/AdminTelemetria.test.tsx não existe.

### F3674 · Teste useDemandForecast.test.tsx

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useDemandForecast.test.tsx` (previsão de demanda) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/useDemandForecast.test.tsx.
- **Evidência:** arquivo de teste useDemandForecast.test.tsx ausente| cético: ausente: git ls-files \| grep -i useDemandForecast → só src/hooks/useDemandForecast.ts (sem .test); grep -rl useDemandForecast em _.test._/_.spec._ → 0 resultados. Doc de origem: docs/DOCUMENTACAO_SISTEMA.md:1552.

### F3675 · Teste useFunnelData.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useFunnelData.test.ts` (dados do funil) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/dashboard/useFunnelData.test.ts.
- **Evidência:** arquivo de teste useFunnelData.test.ts ausente| cético: ausente: git ls-files \| grep -i useFunnelData → só src/hooks/dashboard/useFunnelData.ts; nenhum teste o referencia. Doc: docs/DOCUMENTACAO_SISTEMA.md:1553.

### F3676 · Teste useGamificationData.test.tsx

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useGamificationData.test.tsx` (dados de gamificação) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/gamification/useGamificationData.test.tsx.
- **Evidência:** arquivo de teste useGamificationData.test.tsx ausente| cético: ausente: git ls-files \| grep -i useGamificationData → só src/hooks/gamification/useGamificationData.ts; nenhum teste. Doc: docs/DOCUMENTACAO_SISTEMA.md:1554.

### F3678 · Teste useLeadScoring.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useLeadScoring.test.ts` (pontuação de leads) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/useLeadScoring.test.ts.
- **Evidência:** arquivo de teste useLeadScoring.test.ts ausente| cético: ausente: git ls-files \| grep -i useLeadScoring → src/hooks/useLeadScoring.ts e src/hooks/scoring/useLeadScoringMetrics.ts, nenhum .test; grep em _.test._ → 0 resultados. Doc: docs/DOCUMENTACAO_SISTEMA.md:1556.

### F3679 · Teste useNextBestAction.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useNextBestAction.test.ts` (próxima melhor ação) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/useNextBestAction.test.ts.
- **Evidência:** arquivo de teste useNextBestAction.test.ts ausente| cético: ausente: git ls-files \| grep -i useNextBestAction → só src/hooks/useNextBestAction.ts; nenhum teste. Doc: docs/DOCUMENTACAO_SISTEMA.md:1557.

### F3680 · Teste usePerformanceComparison.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `usePerformanceComparison.test.ts` (comparação de performance) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/usePerformanceComparison.test.ts.
- **Evidência:** arquivo de teste usePerformanceComparison.test.ts ausente| cético: ausente: git ls-files \| grep -i usePerformanceComparison → só src/hooks/usePerformanceComparison.ts; nenhum teste. Doc: docs/DOCUMENTACAO_SISTEMA.md:1558.

### F3682 · Teste useProducts.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useProducts.test.ts` (produtos) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/useProducts.test.ts.
- **Evidência:** arquivo de teste useProducts.test.ts ausente| cético: ausente: git ls-files \| grep -i useProducts → só src/hooks/useProducts.ts; nenhum teste do hook (apenas mocks em testes de componentes). Doc: docs/DOCUMENTACAO_SISTEMA.md:1560.

### F3683 · Teste useReportData.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useReportData.test.ts` (dados de relatórios) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/useReportData.test.ts.
- **Evidência:** arquivo de teste useReportData.test.ts ausente| cético: ausente: git ls-files \| grep -i useReportData → só src/hooks/useReportData.ts; nenhum teste. Doc: docs/DOCUMENTACAO_SISTEMA.md:1561.

### F3684 · Teste useSalesAssistant.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useSalesAssistant.test.ts` (assistente de vendas) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/sales/useSalesAssistant.test.ts.
- **Evidência:** arquivo de teste useSalesAssistant.test.ts ausente| cético: ausente: git ls-files \| grep -i useSalesAssistant → só src/hooks/sales/useSalesAssistant.ts; nenhum teste. Doc: docs/DOCUMENTACAO_SISTEMA.md:1562.

### F3685 · Teste useSalesData.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useSalesData.test.ts` (dados de vendas) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/sales/useSalesData.test.ts.
- **Evidência:** arquivo de teste useSalesData.test.ts ausente| cético: ausente: git ls-files \| grep -i useSalesData → só src/hooks/sales/useSalesData.ts; nenhum teste. Doc: docs/DOCUMENTACAO_SISTEMA.md:1563.

### F3686 · Teste useSalesForecast.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useSalesForecast.test.ts` (previsão de vendas) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** O próprio hook useSalesForecast não existe; doc de testes está desatualizado. Criar hook+teste ou remover a linha do doc.
- **Evidência:** arquivo de teste useSalesForecast.test.ts ausente| cético: ausente: git ls-files \| grep -i useSalesForecast → 0 resultados e grep -rn useSalesForecast src → 0 resultados. Nem o hook existe (ainda menos que o dito: não há o que testar). Doc: docs/DOCUMENTACAO_SISTEMA.md:1564.

### F3687 · Teste useSalespeople.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useSalespeople.test.ts` (vendedores) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/sales/useSalespeople.test.ts.
- **Evidência:** arquivo de teste useSalespeople.test.ts ausente| cético: ausente: git ls-files \| grep -i useSalespeople → src/hooks/sales/useSalespeople.ts, useSalespeopleList.ts, useSalespeopleMin.ts, nenhum .test. Doc: docs/DOCUMENTACAO_SISTEMA.md:1565.

### F3688 · Teste useSalespersonCoaching.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useSalespersonCoaching.test.ts` (coaching) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/sales/useSalespersonCoaching.test.ts.
- **Evidência:** arquivo de teste useSalespersonCoaching.test.ts ausente| cético: ausente: git ls-files \| grep -i useSalespersonCoaching → só src/hooks/sales/useSalespersonCoaching.ts; nenhum teste. Doc: docs/DOCUMENTACAO_SISTEMA.md:1566.

### F3689 · Teste useSuppliers.test.tsx

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useSuppliers.test.tsx` (fornecedores) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/useSuppliers.test.tsx.
- **Evidência:** arquivo de teste useSuppliers.test.tsx ausente| cético: ausente: git ls-files \| grep -i useSuppliers → só src/hooks/useSuppliers.ts; nenhum teste. Doc: docs/DOCUMENTACAO_SISTEMA.md:1567.

### F3690 · Teste useTasks.test.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista o teste de hook `useTasks.test.ts` (tarefas) entre os 17 testes.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1548-1568`
- **O que falta:** Criar src/hooks/useTasks.test.ts.
- **Evidência:** arquivo de teste useTasks.test.ts ausente| cético: ausente: git ls-files \| grep -i useTasks → só src/hooks/useTasks.ts; o hook aparece apenas mockado em src/components/tasks/CreateTaskDialog.test.tsx (teste do componente, não do hook). Doc: docs/DOCUMENTACAO_SISTEMA.md:1568.

### F2069 · Testes para knownDeviceService.ts e clientService.ts

- **Tipo:** Teste
- **O que os docs afirmam:** A.12 P: sem teste.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:440`
- **O que falta:** Criar knownDeviceService.test.ts e clientService.test.ts exercitando a lógica real dos serviços.
- **Evidência:** ausente: ls src/services/knownDeviceService.test.ts src/services/clientService.test.ts → 0 resultados; grep -rl 'knownDeviceService\\|clientService' src --include='_.test._' → só src/components/security/KnownDevices.test.tsx, que faz vi.mock('@/services/knownDeviceService') na linha 9 (mocka o serviço, não o testa). clientService.ts é usado por src/hooks/crm/useClients.ts, src/pages/Clientes.tsx, Deduplication.tsx, ImportExport.tsx sem nenhum teste.| cético: src/components/security/KnownDevices.test.tsx:9-14 faz vi.mock('@/services/knownDeviceService', ...) — só o componente é testado, serviço mockado. grep -rn clientService src --include='_.test._' → 0 resultados, confirmando ausência total de teste para clientService.ts.

### F2075 · tests/graphify/ corpus sintético

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 10 P: fixtures dentro de *.test.mjs; diretório não existe.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:470`
- **O que falta:** Criar tests/graphify/ com corpus sintético dedicado, ou formalizar que as fixtures ficam inline (decisão de produto).
- **Evidência:** ausente: ls tests/graphify → 'No such file or directory'. Fixtures continuam embutidas nos 6 arquivos scripts/graphify/_.test.mjs (37 testes passam). Nenhum doc/commit registra decisão de não criar o diretório.| cético: ls tests/graphify → 'No such file or directory'. Diretório realmente não existe; fixtures continuam inline em scripts/graphify/_.test.mjs.

### F2100 · CI/CD para customizações

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Falta CI/CD para customizações.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:213`
- **O que falta:** Definir o que é 'pacote de customização' antes de criar qualquer pipeline — não há artefato de código hoje.
- **Evidência:** docs/GAPS_CLASSE_MUNDIAL.md:213 é item de wishlist ('Developer Platform'); `grep -rin customiza .github/workflows/` → 0 resultados; não existe pacote de customização nem pipeline correspondente em .github/workflows/ (27 arquivos listados).| cético: docs/GAPS_CLASSE_MUNDIAL.md:145 (seção '12. Customização Enterprise') e :213 ('🚀 CI/CD para customizações') confirmam que é item de wishlist; `grep -in customiza .github/workflows/*.yml` → 0 resultados. Nenhum pipeline ou artefato de código correspondente existe.

### F6305 · Deploy automático via tag do release-please não aciona deploy.yml (GH_PAT ausente)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** release-please.yml cria tag usando o GITHUB_TOKEN padrão; GitHub suprime disparo de outros workflows (deploy.yml) por tags criadas com esse token. Correção documentada (token: secrets.GH_PAT) ausente no YAML atual.
- **Fontes:** `PENDENCIAS.md item 10`, `.github/workflows/release-please.yml:25-28`
- **O que falta:** adicionar 'with: token: ${{ secrets.GH_PAT }}' ao step release-please-action em .github/workflows/release-please.yml.
- **Evidência:** .github/workflows/release-please.yml:25-28 — step googleapis/release-please-action sem campo token:, usando GITHUB_TOKEN implícito| cético: .github/workflows/release-please.yml:27-30 — step 'uses: googleapis/release-please-action@45996ed...' sem campo 'token:', logo usa o GITHUB_TOKEN padrão do job; .github/workflows/deploy.yml:38-39 confirma 'on: push: tags:' como gatilho — ou seja, a tag criada pelo GITHUB_TOKEN padrão do release-please realmente não terá permissão de re-disparar esse workflow (limitação documentada do GitHub Actions).

### F2118 · Etapa 22: job actionlint em PRs que tocam .github/workflows/**

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Lint de workflows.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:62`
- **O que falta:** Adicionar job com actionlint (pinado por SHA) disparado em pull_request com paths '.github/workflows/**'.
- **Evidência:** ausente: `grep -rn -i actionlint .github/ package.json scripts/` → 0 resultados. O que existe é scripts/ci/check-workflow-pins-resolvem.unit.mjs (pr-checks.yml:158), que valida pins de actions, não lint de sintaxe de workflow.| cético: `grep -rni actionlint .github/ package.json scripts/` → 0 resultados, confirmado nesta sessão. Não existe job de lint de sintaxe de workflow no repo.

### F2120 · Etapa 38: unificar VITE_SUPABASE_PROJECT_ID em variável de repo (vars.)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Hoje secret num workflow e hardcoded em outro.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:82`
- **O que falta:** Criar variável de repositório VITE_SUPABASE_PROJECT_ID e substituir os dois usos acima (e o PROJECT_REF fixo de types-sync.yml) por vars.VITE_SUPABASE_PROJECT_ID.
- **Evidência:** ausente: `grep -rn 'vars.VITE_SUPABASE_PROJECT_ID' .github/workflows/` → 0 resultados (vars. só em db-backup.yml:44-45,147 e pr-checks.yml:424 para outras variáveis). Hoje: pr-checks.yml:551 `steps.precheck.outputs.project_ref|\| 'usyxfpqlsspldubptrdl'` (hardcoded), quote-to-sale-e2e.yml:176 `steps.precheck.outputs.project_ref \|\| secrets.VITE_SUPABASE_PROJECT_ID` (secret), types-sync.yml:44 `PROJECT_REF: usyxfpqlsspldubptrdl` (hardcoded). \| cético: Confirmado: `grep -rn VITE_SUPABASE_PROJECT_ID .github/workflows/*.yml` só retorna pr-checks.yml:551 (fallback hardcoded 'usyxfpqlsspldubptrdl') e quote-to-sale-e2e.yml:176 (secrets.VITE_SUPABASE_PROJECT_ID). Nenhum uso de vars.VITE_SUPABASE_PROJECT_ID.

### F2127 · Etapa 89: job semanal medindo taxa de falha/flaky por workflow

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Publicado no Summary.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:153`
- **O que falta:** Criar workflow semanal que calcule taxa de falha/flaky por workflow via listWorkflowRunsForRepo e publique no Summary.
- **Evidência:** ausente: nenhum workflow agendado consulta a API de runs para medir taxa de falha por workflow — `grep -rn -i 'flaky\\|taxa de falha\\|failure rate' .github/workflows/` só retorna pr-checks.yml:249-275 (scripts/flaky-report.mjs, relatório de specs flaky do vitest por PR, não por workflow); `listWorkflowRunsForRepo` aparece apenas em inventario-estado-semanal.yml:134 e types-sync.yml:253 para aprovar runs action_required. Schedules existentes (codeql, contexto, cron-monitoring, db-backup, dependabot-automerge, inventario, migrations-drift, pr-review-sla, qa-exhaustive, types-sync) não medem falhas/flaky.| cético: Confirmado: nenhuma ocorrência de 'flaky'/'failure rate'/'taxa de falha' associada a workflow agendado que meça taxa por workflow; listWorkflowRunsForRepo só aparece em inventario-estado-semanal.yml:133 e types-sync.yml:257, para fins distintos (aprovar runs/alerta de types). O …

### F2138 · Heartbeat de cron fora do banco (GitHub Actions a cada 15 min)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Ação 2: workflow GitHub Actions verifica cron.job/health a cada 15 min; exige SUPABASE_DB_URL read-only como secret.
- **Fontes:** `docs/postmortems/2026-08-30_cron_outage.md:77`
- **O que falta:** Criar .github/workflows/cron-heartbeat.yml com schedule */15, psql read-only via SUPABASE_DB_URL consultando cron.job_run_details e alertando quando parado.
- **Evidência:** ausente: `grep -rn '\*/15' .github/workflows/*.yml` → 0 resultados; `ls .github/workflows/*heartbeat*` → inexistente. cron-monitoring.yml:16-21 é suíte Deno de regressão do cron-failure-alerter, diária (cron '0 6 * * *'), não consulta cron.job via SUPABASE_DB_URL. db-probe.yml só roda sob workflow_dispatch e sonda existência de objetos. O próprio postmortem registra o item como pendente (docs/postmortems/2026-08-30_cron_outage.md:77). O monitoramento existente é interno ao banco (edge function cron-failure-alerter na allowlist deploy.yml:144 + jobs pg_cron em …/contexto/supabase/cron.md), que é exatamente o que o heartbeat externo deveria cobrir quando o pg_cron parar.| cético: Confirmado: `grep -rn '\*/15' .github/workflows/*.yml` → 0 resultados; nenhum arquivo .github/workflows/_heartbeat_ existe (`ls .github/workflows/ \| grep -i heartbeat` → vazio). Nenhum workflow externo ao banco …

### F2140 · Job CI `enterprise-quality` ignora 0028 para as 11 funções via allowlist em `scripts/ci-check-forbidden.sh`

- **Tipo:** Workflow CI
- **O que os docs afirmam:** ADR-008: o job enterprise-quality ignora o warning 0028 para as 11 funções via allowlist em scripts/ci-check-forbidden.sh.
- **Fontes:** `docs/decisions/ADR-008-anon-executable-security-definer.md:45-45`
- **O que falta:** Criar allowlist das 11 funções para o warning 0028 e um job real que a execute; hoje nada no repo faz isso.
- **Evidência:** scripts/ci-check-forbidden.sh:4 — FORBIDDEN_PATTERNS=("LGPDConsentBanner" "InstallPrompt" "UpdatePrompt" "LGPD"): o script é um grep de padrões proibidos no front, não tem allowlist de funções nem menção a 0028 (grep -rn "0028" scripts/ .github/ → 0 resultados). Job enterprise-quality não existe: .github/workflows/enterprise-quality.yml foi apagado no commit a24228771 ("consolida CI"); .github/workflows/pr-checks.yml:3 só menciona a consolidação. Nenhum workflow executa o script (grep ci-check-forbidden .github/workflows/*.yml → 0; scripts/automation.config.json:211-215 o classifica como 'legado sem chamador').| cético: scripts/ci-check-forbidden.sh lido por completo: só verifica os padrões LGPDConsentBanner/InstallPrompt/UpdatePrompt/LGPD, sem allowlist de funções ou 0028/anon/SECURITY DEFINER (confirmado: grep '0028\|anon_security_definer\|SECURITY DEFINER' em scripts/ci-check-forbidd…

### F3698 · Relatório mensal de minutos de Actions (P100 #65)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Planejado, inexistente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:72`
- **O que falta:** Workflow agendado (mensal) que consulte o uso de Actions e publique relatório.
- **Evidência:** .github/workflows/actions-usage-report.yml ausente| cético: ausente: grep -rln 'actions/usage\\|billing/actions\\|minutes_used\\|total_minutes' .github/workflows scripts → 0 resultados; nenhum dos 28 workflows em .github/workflows/ gera relatório de minutos (os crons listados por grep -n 'cron:' são codeql, contexto, cron-monitoring, db-backup, dependabot-automerge, inventario-estado-semanal, migrations-drift, pr-review-sla, qa-exhaustive, types-sync).

### F2164 · scripts/quality-gate.sh

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Script quality-gate.sh: ESLint + tsgo + Vitest + Deno + load-test + E2E.
- **Fontes:** `docs/reports/QA_EXHAUSTIVE_2026-07-15.md:64-64`
- **O que falta:** Criar scripts/quality-gate.sh agregando ESLint+typecheck+Vitest+Deno+load-test+E2E; hoje esses passos existem espalhados sem um único script agregador.
- **Evidência:** ausente: ls scripts/quality-gate.sh → 'No such file or directory'; grep -rln quality-gate scripts .github package.json → 0 resultados. O equivalente funcional hoje é o script npm `ci` (package.json) + jobs de pr-checks.yml (ESLint, tsc, Vitest, Deno, k6 smoke :444-458, e2e :460).| cético: find . -iname 'quality-gate*' (fora de node_modules) e grep -rln quality-gate .github/workflows/ package.json scripts/ → nenhum resultado em ambos; arquivo não existe no repositório atual.

### F2173 · Workflow _notify.yml reutilizável

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Planejado (P100 #42), inexistente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:72,39`
- **O que falta:** Criar .github/workflows/_notify.yml como workflow_call reutilizável e migrar os 4 jobs duplicados para chamá-lo.
- **Evidência:** ausente: `ls .github/workflows/_notify.yml` → No such file; `grep -rn '_notify\\|workflow_call' .github/workflows/` → 0 resultados. A notificação está duplicada inline em 4 workflows (pr-checks.yml:724-752, cron-monitoring.yml:100-122, qa-exhaustive.yml:164-186, codeql.yml:52-74) e existe .github/workflows/ci-failure-alert.yml:1-25 (workflow_run → N8N_ALERT_WEBHOOK_URL, secret também ausente na listagem) — nenhum é reutilizável via workflow_call.| cético: Confirmado: `ls .github/workflows/_notify.yml` → 'No such file or directory' (rodei eu mesmo). `grep -rl "workflow_call" .github/workflows/*.yml` → 0 resultados. Os 4 jobs notify-failure permanecem duplicados e independentes em codeql.yml:52, cron-monitoring.yml:100, pr-checks.yml:724, qa-exhaustive.yml:164.

### F3700 · Workflow CI action.yml (2 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** checkout + node + npm ci repetido 12×.| Só 2 de 5 usos têm cache.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:130`, `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:132`
- **O que falta:** Criar .github/actions/setup-node-deps/action.yml e .github/actions/setup-deno/action.yml e usá-las nos workflows.
- **Evidência:** .github/workflows/action.yml ausente| cético: ausente: ls .github/ → CODEOWNERS, ENVIRONMENTS.md, ISSUE_TEMPLATE, dependabot.yml, pull_request_template.md, workflows (sem pasta actions/); grep -n 'uses: \./' .github/workflows/*.yml → 0 resultados; git log --all -- .github/actions → 0 commits (nunca existiu). Os workflows repetem setup-node/setup-deno inline (ex.: deploy.yml setup-node e denoland/setup-deno).

### F3706 · Workflow CI stale.yml (2 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Marcar, não fechar.| Planejado, inexistente.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:179`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:72`
- **O que falta:** Criar .github/workflows/stale.yml (actions/stale, mensal, PRs com mais de 30 dias sem atividade, só marcar, sem fechar), conforme PLANO_WORKFLOWS...:179.
- **Evidência:** .github/workflows/stale.yml ausente| cético: Ausente: `git log --all --oneline -- .github/workflows/stale.yml` → 0 resultados. `grep -rln actions/stale .github` → 0 resultados. `grep -rn stale .github/workflows/*.yml` → 0 resultados. A doc docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:72 o registra como 'NÃO INICIADO'.

## Parcial (501)

### F1165 · Reset manual de circuito via `fn_admin_reset_circuit(name)`

- **Tipo:** Ação/botão
- **O que os docs afirmam:** ADR-004: reset manual via fn_admin_reset_circuit(name).
- **Fontes:** `docs/decisions/ADR-004-circuit-breaker-edge.md:24-24`
- **O que falta:** confirma o veredito do verificador: falta o botão de reset na UI e o efeito real no edge _shared/circuit-breaker.ts.
- **Evidência:** RPC existe no banco real com checagem de admin: contexto/supabase/functions.md:171 e functions/public/fn_admin_reset_circuit__9c900851bc3e0d8b.sql:10-12 (has_role admin) — grant authenticated, service_role; tipo em src/integrations/supabase/types.ts:24184. Sem chamador: `grep -rn fn_admin_reset_circuit src/ supabase/functions/` → 0 resultados fora de types.ts; src/pages/admin/AdminPlatformSLOPage.tsx não tem Button/rpc/reset (grep → 0). O `resetCircuit` do front (src/hooks/circuitBreakerUtils.ts:183-193) só zera o Map em memória do navegador; supabase/functions/_shared/circuit-breaker.ts:63 apenas grava eventos e nunca lê circuit_breaker_events para fechar circuito. ADR-004:24 promete reset manual via RPC.| cético: src/pages/admin/AdminPlatformSLOPage.tsx:268-271 só exibe texto 'Fonte: view public.v_platform_slo · RPC fn_admin_platform_slo()' (RPC de leitura, não de reset); nenhum Butto…

### F5286 · Componente/tela SystemHealthBadge (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Indicador de conectividade e integridade do banco em tempo real em src/components/layout/SystemHealthBadge.tsx.| `src/components/atoms/SystemHealthBadge.tsx:52` mostra saúde com dados de 12 dias atrás.
- **Fontes:** `docs/reports/AUDIT_REPORT.md:15-30`, `docs/estado/08_ADMIN_SEGURANCA.md:133`
- **O que falta:** Criar uma RPC que diga apenas se há erro crítico recente, para o badge refletir a saúde real também para quem não é admin/gestor. Corrigir no doc o caminho do componente (atoms, não layout).
- **Evidência:** O componente existe em src/components/atoms/SystemHealthBadge.tsx e é montado para todos em src/components/organisms/DesktopTopBar.tsx:25,266. O caminho citado no doc (src/components/layout/SystemHealthBadge.tsx) não existe. A checagem lê error_logs com severity=critical da última hora (SystemHealthBadge.tsx:51-56) e mostra 'healthy' quando a lista vem vazia (linha 63). No banco real, error_logs só libera SELECT para admin ou gestor (snapshot tables/public/error_logs.md, policies 'Admins can view error logs' USING is_admin_or_manager(auth.uid()) e 'Only admins can view error logs' USING has_role(...,'admin')). Para o vendedor, o RLS devolve vazio sem erro e o badge mostra 'Sistema Operacional' mesmo com erro crítico recente.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5288 · Dashboard `/admin/platform-slo` mostra circuitos abertos

- **Tipo:** Componente
- **O que os docs afirmam:** ADR-004: dashboard admin em /admin/platform-slo exibe circuitos abertos.
- **Fontes:** `docs/decisions/ADR-004-circuit-breaker-edge.md:24-24`
- **O que falta:** Uma seção que liste cada circuito e seu estado atual (último 'opened' sem 'closed' depois), lido de circuit_breaker_events.
- **Evidência:** A rota /admin/platform-slo está registrada em src/routes/AppRoutes.tsx e usa o hook src/hooks/admin/usePlatformSLO.ts (fn_admin_platform_slo → v_platform_slo). A parte de circuitos mostra só números agregados da janela: circuit_stability_ratio e circuits_opened (src/pages/admin/AdminPlatformSLOPage.tsx:57-62, 107-108; usePlatformSLO.ts:18-21). Não há lista dos circuitos abertos agora: grep 'circuit' nos dois arquivos só acha esses campos e o texto explicativo em AdminPlatformSLOPage.tsx:261.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1167 · ~40 Edge Functions periódicas nunca agendadas

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Cerca de 40 funções escritas como jobs periódicos sem agendamento.
- **Fontes:** `docs/estado/ESTADO_ATUAL.md:129-130`
- **O que falta:** confirma exatamente o veredito: as 12 functions estão agendadas mas fora da allowlist deployada.
- **Evidência:** Afirmação desatualizada: contexto/supabase/cron.md lista 45 jobs; 22 edge functions agendadas via public.trigger_internal_edge_job (ids 36-46, 48, 77-88), 2 via net.http_post direto (ids 21 deal-risk-digest, 26 email-bulk-retry) e 6 via funções SQL (campaign-health-alert, detect-client-churn-alerts, generate-urgent-client-tasks etc.). Porém 12 das agendadas estão FORA da allowlist ACTIVE de .github/workflows/deploy.yml:144: challenge-expiration-alerts, check-lead-sla, check-quote-expiration, check-v4-callback-alerts, process-call-recording-ingest, process-scheduled-sends, rotate-daily-challenges, scheduled-reports-runner, sdr-consecutive-alerts, send-alert-notifications, webvitals-regression-alert, winloss-webhook-health-monitor (cron.md ids 84,81,80,37,39,79,46,88,82,85,44,42). cron-runs.md:331-336,394-399 mostra 'succeeded 1 row' só porque net.http_post é assíncrono. docs/estado/ESTAD…

### F5291 · Agendamento (cron) check-v4-callback-alerts (2 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Uma das 64/168 funções sem invocador literal em src/. Grupo: Cron / alertas agendados (INFERIDO). Classificação por grupo deduzida do nome; pg_cron/config.toml não verificados.| Das 24 órfãs, check-v4-callback-alerts passou a ter cron em migration.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:291-311`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:267`
- **O que falta:** Colocar check-v4-callback-alerts na allowlist de deploy.yml:144 (respeitando o limite de 100) ou desagendar o job 37.
- **Evidência:** O job 37 check-v4-callback-alerts-every-5min está ativo (cron.md:27) e aparece como succeeded (cron-runs.md:186-187). Mas a edge check-v4-callback-alerts está fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (lista de 100 extraída; grep -x → 0), embora a pasta exista no repo. O 'succeeded' só prova que o pedido entrou na fila do pg_net; a function não está deployada.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5292 · Agendamento (cron) check-v4-callback-alerts-every-5min (2 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** O doc lista `check-v4-callback-alerts-every-5min` entre os 25 jobs pg_cron versionados em migrations (não verificado no banco).| Job declarado nas migrations com alvo edge check-v4-callback-alerts. Depende de _internal_secrets.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:5`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:132`
- **O que falta:** Deploy da edge check-v4-callback-alerts (entrar na allowlist) ou remoção do job.
- **Evidência:** O job 37 existe e está ativo com */5 (cron.md:27), mas o critério pede que o alvo exista e rode. A edge check-v4-callback-alerts está fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep -x → 0), então não roda em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5294 · Agendamento (cron) cron-failure-alerter (9 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Etapa canônica 76 (plano 26/08, matriz de status 30/08, estado 🔒): owner, SLA, timeout, idempotência, retry, alerta; zero falha silenciosa.| Fila canônica do handoff (onda 5): Validar os 25 jobs ativos. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13. \| Etapa 47 do plano de 100 etapas (auditoria 30/08; = P047 do handoff): Owner, agenda, timeout, idempotência, alerta e execução controlada por job. \| Planejado. \| A function roda a cada execução periódica (cron). O post-mortem aponta o alarme circular. \| O vigia dos crons não está em cron.job. \| Etapa 76 P: cron-failure-alerter, cron-monitoring.yml, runbook cron-failures, 20260913150000; cr…
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:231-231`, `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:343-343`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:705-705`, `docs/estado/ESTADO_ATUAL.md:315-316`, `docs/runbooks/cron-failures.md:3`, `docs/estado/ESTADO_ATUAL.md:133` e mais 3
- **O que falta:** Catálogo dos 45 jobs com owner, SLA, timeout, idempotência e alerta de cada um (etapa 76/P047).
- **Evidência:** O agendamento funciona: job 38 cron-failure-alerter-10min ativo (cron.md:28) e succeeded (cron-runs.md:195-196); a edge cron-failure-alerter está na allowlist de deploy.yml:144; cron_failure_alerts tem ~1,6k linhas (stats.md:28); .github/workflows/cron-monitoring.yml e docs/runbooks/cron-failures.md existem. Falta o catálogo da etapa 76/P047, com owner, SLA, timeout e idempotência por job: grep -ci owner docs/runbooks/cron-failures.md → 0, e não há documento que liste os jobs com esses campos (só o modelo genérico em docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:156).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5298 · Agendamento (cron) email-bulk-retry-15min (2 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** O doc lista `email-bulk-retry-15min` entre os 25 jobs pg_cron versionados em migrations (não verificado no banco).| Job declarado nas migrations com alvo edge email-bulk-retry. Edge chama RPC enqueue_email, que não existe.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:5`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:137`
- **O que falta:** Trocar o comando do job 26 por SELECT public.trigger_internal_edge_job('email-bulk-retry'), que envia X-Cron-Secret.
- **Evidência:** O job 26 email-bulk-retry-15min está ativo (cron.md:23), mas chama net.http_post só com os headers Content-Type e apikey, sem Authorization e sem X-Cron-Secret. A edge aceita apenas service_role ou X-Cron-Secret (supabase/functions/_shared/cron-request-auth.ts:15-18). Fora disso, exige admin/gestor por Bearer (email-bulk-retry/index.ts:25-35,76-84), e sem Bearer getUserClient lança missing_bearer_token (_shared/auth-client.ts:35-37) → 401. Toda execução é rejeitada; o 'succeeded' em cron-runs.md:150-151 é só a entrada na fila do pg_net.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5300 · Agendamento (cron) functions_base_url (2 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Ação 5: 10 jobs HTTP apontando para usyxf via trigger_internal_edge_job (ou Vault).| 18 cron.schedule nas migrations; nenhum para esses 8 edges. 7 migrations dependem de _internal_secrets.functions_base_url, registrado como inexistente.
- **Fontes:** `docs/postmortems/2026-08-30_cron_outage.md:31-33,80`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:149`
- **O que falta:** Migrar os jobs 21 e 26 para trigger_internal_edge_job('deal-risk-digest') e trigger_internal_edge_job('email-bulk-retry').
- **Evidência:** A maioria dos jobs HTTP usa trigger_internal_edge_job (por exemplo cron.md:27-33), e a tabela _internal_secrets está preenchida (esses jobs dão succeeded). Mas 2 jobs ainda usam net.http_post sem o segredo, só com apikey: o 21 deal-risk-digest-daily (cron.md:22) e o 26 email-bulk-retry-15min (cron.md:23). As duas edges exigem service_role ou X-Cron-Secret: deal-risk-digest/index.ts:105-116 responde 401, e email-bulk-retry/index.ts:76-84 também responde 401. Esses dois jobs falham sempre na edge.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5303 · Agendamento (cron) process-call-recording-ingest-1min (2 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** O doc lista `process-call-recording-ingest-1min` entre os 25 jobs pg_cron versionados em migrations (não verificado no banco).| Job declarado nas migrations com alvo edge process-call-recording-ingest. Depende de _internal_secrets.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:5`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:134`
- **O que falta:** Colocar process-call-recording-ingest na allowlist de deploy.yml:144 ou desagendar o job 39.
- **Evidência:** O job 39 process-call-recording-ingest-1min (* * * * *) está ativo (cron.md:29) e succeeded (cron-runs.md:204-205). Mas a edge process-call-recording-ingest está fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep -x → 0): o job dispara a cada minuto um POST para uma function que não está deployada.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3614 · E-mails de alerta agendados por CRON (pg_cron)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Alertas por e-mail baseados em CRON.
- **Fontes:** `docs/FEATURE_SUMMARY.md:80-80; docs/FUNCIONALIDADES_SISTEMA.md:509-509`
- **O que falta:** Publicar challenge-expiration-alerts, send-alert-notifications e sdr-consecutive-alerts, hoje fora da allowlist deploy.yml:144: os crons delas chamam um endpoint que não existe. Falta também evidência de e-mail realmente enviado (email_logs = 0). RESEND_API_KEY não é verificável.
- **Evidência:** Crons de alerta ativos via pg_net: cron.md:46 (83 activity-goal-alerts-daily), cron.md:47 (84 challenge-expiration-alerts-daily), cron.md:48 (85 send-alert-notifications-5min), cron.md:45 (82 sdr-consecutive-alerts-daily), cron.md:22 (21 deal-risk-digest-daily). O helper trigger_internal_edge_job faz net.http_post com X-Cron-Secret (functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql:62-71). Runs succeeded em cron-runs.md:349-373. activity-goal-alerts envia e-mail via Resend (supabase/functions/activity-goal-alerts/index.ts:196,245-270) e está na allowlist. Por outro lado, challenge-expiration-alerts, send-alert-notifications e sdr-consecutive-alerts ficam fora da allowlist deploy.yml:144 (grep -cx no ACTIVE → 0). email_logs tem 0 linhas (stats.md:195).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5309 · EF winloss-webhook-health-monitor agora agendada

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Das 24 órfãs, winloss-webhook-health-monitor passou a ter cron em migration.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:267`
- **O que falta:** Colocar winloss-webhook-health-monitor na allowlist de deploy.yml:144 ou desagendar o job 42.
- **Evidência:** O job 42 winloss-webhook-health-monitor-15min está ativo (cron.md:32) e succeeded (cron-runs.md:231-232). Mas a edge winloss-webhook-health-monitor está fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep -x → 0), então o job chama uma function que não está deployada.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3616 · Etapa 083 (CI): Job db-drift semanal comparando migrations do repo com schema_migrations do banco

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Abre issue se divergir.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:164`
- **O que falta:** Abrir issue automática quando houver divergência, o que exige permissions issues: write e um passo de criação de issue.
- **Evidência:** .github/workflows/migrations-drift.yml:1-13 compara as migrations do repo com supabase_migrations.schema_migrations. O schedule é diário, não semanal: cron '0 7 * * *' (linha 26). As permissões são só contents: read (linhas 29-30), e grep -ci issue migrations-drift.yml → 0. db-probe.yml não tem schedule.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1172 · Migration *_reconcile_operational_edge_crons.sql recria jobs operacionais

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Recriar jobs com cron.schedule conforme migration de reconciliação dos crons operacionais.
- **Fontes:** `docs/runbooks/cron-failures.md:18-19`
- **O que falta:** confirma: reaplicar em produção o bloco que troca esses 2 jobs para trigger_internal_edge_job.
- **Evidência:** Arquivo existe: supabase/migrations/20260910153000_reconcile_operational_edge_crons.sql (unschedule/schedule em :68-117 para 6 jobs). Em produção (contexto/supabase/cron.md) notify-v4-quote-status-every-5min (36), check-v4-callback-alerts-every-5min (37), cron-failure-alerter-10min (38) e process-call-recording-ingest-1min (39) batem com a migration (trigger_internal_edge_job). Divergência: deal-risk-digest-daily (21) e email-bulk-retry-15min (26) ainda rodam `net.http_post` direto com anon_key de _internal_secrets, não `trigger_internal_edge_job` prescrito em :101-117 — a migration não reflete o estado real desses 2 jobs. docs/runbooks/cron-failures.md:18-19 aponta para essa migration.| cético: supabase/migrations/20260910153000_reconcile_operational_edge_crons.sql existe (confirmado por find); cron.md (lido) mostra que deal-risk-digest-daily (id 21) e email-bulk-retry-15min (id 26) ai…

### F3620 · Restauração dos jobs cron HTTP perdidos em 2026-08-30

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** mig/20260913150000:2-3 registra que os 25 jobs de produção sumiram em 2026-08-30; só os 12 SQL foram restaurados e os HTTP ficaram para "migration própria".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:149,291`
- **O que falta:** Publicar as 4 functions-alvo, hoje fora da allowlist, ou remover os jobs que chamam um endpoint não publicado.
- **Evidência:** Os jobs HTTP declarados nas migrations 20260910153000, 20261001144000 e 20261002010000 estão ativos em cron.md: ids 21, 26, 36, 37, 38, 39, 40, 41, 42 e 44, todos com runs succeeded em cron-runs.md:182-240. As versões estão aplicadas em migrations.md:612-614 e 639. Porém 4 dos alvos estão fora da allowlist deploy.yml:144 (grep -cx → 0): check-v4-callback-alerts, process-call-recording-ingest, winloss-webhook-health-monitor e webvitals-regression-alert. O 'succeeded' só confirma o enfileiramento no pg_net, não a resposta HTTP.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3621 · SLO burn-rate (fn_slo_burn_rate, fn_check_slo_burn_rate) agendado

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Funções de SLO burn-rate sem cron nem consumidor.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:89,177`
- **O que falta:** Falta o cron.schedule chamando fn_check_slo_burn_rate e um consumidor ou alerta do resultado.
- **Evidência:** As duas funções existem no banco real: functions.md:179 (fn_check_slo_burn_rate) e functions.md:193 (fn_slo_burn_rate). A primeira chama a segunda (fn_check_slo_burn_rate__12ae32cb1ec02d01.sql:24-25). Não há cron: o grep 'slo' em cron.md só acha detect_slow_queries (linha 20). Também não há consumidor: grep -rl fn_check_slo_burn_rate src supabase/functions .github scripts → só src/integrations/supabase/types.ts.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5310 · Telemetria de queries/web-vitals gravando

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** PARCIAL: webvitals-regression-alert-daily agendado (20261002010000); confirmar gravação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:228`
- **O que falta:** Fazer query_telemetry receber dados (a external-db-bridge não está sendo chamada ou não insere). Fazer o deploy de webvitals-regression-alert ou desagendar o job 44.
- **Evidência:** Web vitals gravam: src/main.tsx:21,33 chama reportWebVitals, src/lib/webVitals.ts:7 envia para log-web-vitals (que está na allowlist), e web_vitals_samples tem ~15,8k linhas (stats.md:18). A telemetria de queries não grava: query_telemetry tem 0 linhas (stats.md:127), e o único escritor é supabase/functions/external-db-bridge/index.ts:56. O job 44 webvitals-regression-alert-daily (cron.md:33) chama uma edge fora da allowlist de deploy.yml:144 (grep -x → 0), então esse alerta não roda.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1174 · .env.example usa VITE_SUPABASE_PUBLISHABLE_KEY

- **Tipo:** Doc/config
- **O que os docs afirmam:** .env.example documenta VITE_SUPABASE_ANON_KEY, mas código lê VITE_SUPABASE_PUBLISHABLE_KEY.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:57-60`
- **O que falta:** confirma: faltam VITE_APP_URL/VITE_CANONICAL_URL/VITE_SUPABASE_TEST_MODE no .env.example.
- **Evidência:** Afirmação atendida: .env.example:14 `VITE_SUPABASE_PUBLISHABLE_KEY` e :16 ANON_KEY só como alias comentado; src/integrations/supabase/env.ts:10-11 lê PUBLISHABLE_KEY com fallback ANON_KEY. Critério 'lista exatamente as variáveis lidas' falha: `grep -rhoE 'import.meta.env.VITE_[A-Z_]+' src/` retorna também VITE_APP_URL e VITE_CANONICAL_URL (src/config/external.ts:9,12) e VITE_SUPABASE_TEST_MODE (src/test/security/fn-cleanup-webhook-dedupe-privileges.test.ts:13), ausentes do .env.example.| cético: .env.example (lido) usa VITE_SUPABASE_PUBLISHABLE_KEY com ANON_KEY só como alias comentado — afirmação original do doc (de que .env.example usava só ANON_KEY) está desatualizada, exatamente como o verificador já apontou; env.ts:10-11 lê PUBLISHABLE_KEY com fallback ANON_KEY.

### F1176 · .github/CODEOWNERS cobre * com @adm01-debug @promo-ops (promo-ops não existe)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Revisão recai só em adm01-debug; ver docs/DR_PLAN.md.
- **Fontes:** `docs/agentes/github-ci.md:39-40`
- **O que falta:** confirma: criar/remover a conta promo-ops e documentar em DR_PLAN.md, que hoje não reflete o CODEOWNERS.
- **Evidência:** .github/CODEOWNERS:8 `* @adm01-debug @promo-ops` (também :16-22). GitHub API users/promo-ops → 404 (conta não existe). Comentário :5-7 remete a docs/DR_PLAN.md, mas `grep -n -i promo-ops docs/DR_PLAN.md` → 0 resultados. docs/agentes/github-ci.md:39-40 confirma que a revisão recai só em adm01-debug.| cético: .github/CODEOWNERS:8 (lido) `* @adm01-debug @promo-ops`, com comentário remetendo a docs/DR_PLAN.md; `grep -n -i promo-ops docs/DR_PLAN.md` → 0 resultados (arquivo não menciona a decisão).

### F1177 · .github/CODEOWNERS com único owner adm01-debug (bus factor 1)

- **Tipo:** Doc/config
- **O que os docs afirmam:** CODEOWNERS atribui todo o repo a um único owner.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:383`
- **O que falta:** confirma bus factor 1 persistente.
- **Evidência:** .github/CODEOWNERS:8-33: único owner válido é @adm01-debug; @promo-ops retorna 404 na API do GitHub. Bus factor 1 persiste.| cético: CODEOWNERS (lido integralmente) só tem @adm01-debug como owner com conta real; @promo-ops é placeholder textual não provisionado.

### F1178 · .github/workflows/README.md documenta 3 de 11 workflows

- **Tipo:** Doc/config
- **O que os docs afirmam:** O README dos workflows (linhas 5-12) descreve apenas 3 workflows dos 11 existentes.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:55`
- **O que falta:** confirma exatamente: adicionar os 15 workflows faltantes ao README.
- **Evidência:** .github/workflows/README.md documenta 12 workflows (pr-checks, cron-monitoring, edge-functions-bundle, edge-functions-request-id, quote-to-sale-e2e, qa-exhaustive, graphify, codeql, contexto, contexto-testes, inventario-estado-semanal, types-sync); `ls .github/workflows/*.yml` → 27 arquivos. 15 sem entrada: a11y-sweep, apply-migration, automation-local, ci-failure-alert, db-backup, db-probe, dependabot-automerge, dependabot-fix-lockfile, dependency-review, deploy, edge-functions-input-validation, main, migrations-drift, pr-review-sla, release-please.| cético: .github/workflows/README.md (lido integralmente) documenta exatamente 12 workflows (pr-checks, cron-monitoring, edge-functions-bundle, edge-functions-request-id, quote-to-sale-e2e, qa-exhaustive, graphify, codeql, contexto, contexto-testes, inventario-estado-semanal, types-sync); `ls .github/workflows/*.yml` → 27 arquivos reais, lo…

### F1181 · .husky/post-commit e post-checkout do graphify avaliados

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 34 D: hooks instalados (PR #221) contra o README.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:484`
- **O que falta:** confirma: registrar decisão/ADR e alinhar README.md:75 com a realidade dos hooks instalados.
- **Evidência:** Hooks existem: .husky/post-commit e .husky/post-checkout (instalados por `graphify hook install`, cabeçalho :2-4; _PINNED aponta para /home/ubuntu/.pyenv/... :78). Documentação operacional em docs/agentes/contexto-gerado.md:28 (rebuild em background, GRAPHIFY_SKIP_HOOK=1). Contradição não resolvida: docs/graphify/README.md:75 ainda proíbe 'hook automático'; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:484 etapa 34 = D 'sem avaliação documentada'. Nenhum doc de decisão/teste de coexistência (duas worktrees, falha da ferramenta).| cético: .husky/post-commit e .husky/post-checkout existem e são extensos (lidos integralmente, instalados por 'graphify hook install'); docs/graphify/README.md:75 (grep) ainda proíbe 'hook automático' — contradição não resolvida, exatamente como o verificador descreveu.

### F1184 · /dashboard declara canonical no domínio ligado à Vercel (CANONICAL_URL) (#439)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.
- **Fontes:** `docs/prod-readiness.md:1006`
- **O que falta:** confirma: definir VITE_CANONICAL_URL na Vercel ou ligar o domínio promochampions.com.br ao projeto.
- **Evidência:** src/config/external.ts:11-12 `CANONICAL_URL = VITE_CANONICAL_URL ?? 'https://promochampions.com.br'`; src/pages/Index.tsx:9,170 `<link rel="canonical" href={CANONICAL_URL + '/dashboard'}>`. docs/agentes/vercel-deploy.md:9 define produção = https://promo-champions-v2-1.vercel.app (promochampions.com.br não consta como ligado à Vercel). docs/prod-readiness.md:1012 registra #439 como falha pendente.| cético: src/config/external.ts:11-12 (grep) `CANONICAL_URL = VITE_CANONICAL_URL ?? 'https://promochampions.com.br'`; src/pages/Index.tsx:170 usa esse valor no canonical; docs/agentes/vercel-deploy.md:9 (grep) define produção como `https://promo-champions-v2-1.vercel.app`, não promochampions.com.br.

### F1185 · 15_PLANO_COBERTURA_MODULOS sem src/lib/schemas

- **Tipo:** Doc/config
- **O que os docs afirmam:** Meta de 90% para módulo removido (PR #209); LADDER_MODULES ainda o declara (update-coverage-baseline.mjs:26).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:335`
- **O que falta:** confirma: remover a linha 26 do script e regenerar o baseline.
- **Evidência:** Doc já corrigido: docs/estado/15_PLANO_COBERTURA_MODULOS.md:48,60 marca src/lib/schemas/ como removido (PR #209) sem meta. Script não: scripts/update-coverage-baseline.mjs:26 ainda lista `'src/lib/schemas/'` em LADDER_MODULES; `ls src/lib/schemas` → não existe.| cético: scripts/update-coverage-baseline.mjs:26 (grep) ainda lista 'src/lib/schemas/'; `ls src/lib/schemas` → não existe; docs/estado/15_PLANO_COBERTURA_MODULOS.md:48,60 (grep) já documenta a remoção pela PR #209 — doc corrigido, script não.

### F1190 · 7 edge functions leem VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY no servidor

- **Tipo:** Doc/config
- **O que os docs afirmam:** create-stagnant-tasks, cron-failure-alerter, forecast-narrative, process-race-event, race-commentary, receive-quote-sync, start-race-season (+ winloss-webhook-dispatcher) leem vars VITE_* via Deno.env.get, que tipicamente não existem no runtime Deno (undefined silencioso).
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:198-206`
- **O que falta:** Trocar Deno.env.get('VITE_SUPABASE_URL')!/'VITE_SUPABASE_PUBLISHABLE_KEY'! por fallback para SUPABASE_URL/SUPABASE_ANON_KEY nos 7 arquivos de teste sem fallback; atualizar docs/estado/10_EDGE_FUNCTIONS.md.
- **Evidência:** Handlers limpos: grep -c 'VITE_' em supabase/functions/{create-stagnant-tasks,cron-failure-alerter,forecast-narrative,process-race-event,race-commentary,receive-quote-sync,start-race-season,winloss-webhook-dispatcher}/index.ts → 0 em todos; TEST_USER_ACCESS_TOKEN/TEST_FORECAST_ID em forecast-narrative/index.ts → 0; cron-failure-alerter, receive-quote-sync e winloss-webhook-dispatcher leem Deno.env.get("SUPABASE_URL"). Porém `grep -rn VITE_ supabase/functions` ainda retorna 16 ocorrências em 9 arquivos de teste: receive-quote-sync/index.test.ts:24-25, forecast-narrative/index.test.ts:10-11, start-race-season/index_test.ts:4-5, cron-failure-alerter/index.test.ts:19, race-commentary/index_test.ts:4-5, create-stagnant-tasks/index.test.ts:8-9, process-race-event/index_test.ts:4-5 (sem fallback, com `!`); só cron-failure-alerter/dead-letter-rbac.test.ts:6-7 e winloss-webhook-dispatcher/retry_…

### F1191 · 71 edge functions do repo publicadas (B1) — decisão de plano ou consolidação

- **Tipo:** Doc/config
- **O que os docs afirmam:** OPTIONS → 404 NOT_FOUND para 71 funções; 100 publicadas = limite do plano. Decisão de custo/arquitetura: subir plano ou despublicar/consolidar.
- **Fontes:** `docs/prod-readiness.md:1010`
- **O que falta:** Decisão do dono: incluir na allowlist as functions agendadas por cron e chamadas pelo front, removendo obsoletas para caber no limite de 100.
- **Evidência:** Allowlist de 100 functions em .github/workflows/deploy.yml:144 (ACTIVE=...). Cruzamento com o cron real (snapshot cron.md): 12 functions chamadas via trigger_internal_edge_job estão FORA da allowlist — check-v4-callback-alerts (cron.md:27), process-call-recording-ingest (cron.md:29, a cada minuto), rotate-daily-challenges (cron.md:35), send-alert-notifications (cron.md:48), challenge-expiration-alerts, check-lead-sla, check-quote-expiration, process-scheduled-sends, scheduled-reports-runner, sdr-consecutive-alerts, webvitals-regression-alert, winloss-webhook-health-monitor. Cruzamento com src/ (grep functions.invoke): 22 chamadas fora da allowlist, ex.: push-subscribe, send-quote-to-client, workflow-executor, nlq-query, report-builder-execute, twilio-click-to-call, summarize-call-recording, qbr-generator, sequence-enroll; pelo índice codigo/edge-functions.json (chamada_pelo_front) são 3…

### F1196 · Achado F: Vitest 1.6.1 com CVE crítica e dependabot.yml proíbe major do vitest

- **Tipo:** Doc/config
- **O que os docs afirmam:** GHSA-5xrq-8626-4rwp (CVSS 9.8) + vite/esbuild transitivos; npm audit --omit=dev não vê devDeps.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:24`
- **O que falta:** Cobrir devDeps no audit (ou segundo comando sem --omit=dev) e decidir se security-audit entra no ci-gate.
- **Evidência:** Vitest atualizado: package.json:186 "vitest": "^5.1.0", :167 @vitest/coverage-v8 ^5.1.0, :184 vite ^8.3.8; package-lock.json resolve vitest 5.1.0, vite 8.3.8, esbuild 0.28.1 (CVE GHSA-5xrq-8626-4rwp afetava 1.6.x). .github/dependabot.yml não tem bloco `ignore`; grupo `testing` com padrões vitest*/@vitest/* (linhas 29-35). Porém .github/workflows/pr-checks.yml:218 continua `npm audit --omit=dev --audit-level=high` (devDeps fora do audit) e o job é intencionalmente informativo, fora do gate (pr-checks.yml:192-194, 708-709).| cético: package.json:186 vitest ^5.1.0, :167 @vitest/coverage-v8 ^5.1.0, :184 vite ^8.3.8 (não mais 1.6.1); grep 'ignore' .github/dependabot.yml → 0 (sem bloco ignore de major). Porém pr-checks.yml:218 ainda `npm audit --omit=dev --audit-level=high` (devDeps fora) e ci-gate (pr-checks.yml:704-710) tem needs=[lint-and-typecheck, test, build, instrucoes-agentes], sem se…

### F1197 · Achado G: Repositório público com allowed_actions: all e sem sha_pinning_required

- **Tipo:** Doc/config
- **O que os docs afirmam:** Comentário em pr-checks.yml:14-15 assume privado; actions sem pin por SHA.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:30`
- **O que falta:** Dono/admin: Settings → Actions → General — restringir allowed_actions e habilitar sha_pinning_required.
- **Evidência:** No código: todos os 118 `uses:` de .github/workflows/*.yml estão pinados por SHA (grep de `uses:` sem `@<40 hex>` → 0 resultados; ex. deploy.yml:122 actions/checkout@3d3c42e5… # v7.0.1); pr-checks.yml:14-15 hoje é o bloco `permissions:` (o comentário 'repo privado' não existe mais). Nas configurações do repositório (API get_actions_permissions): {"enabled":true,"allowed_actions":"all","sha_pinning_required":false} — critério `sha_pinning_required=true e allowed_actions=selected` não atendido.| cético: mcp__GITHUB-MCP-FOREVER__github_get_actions_permissions(adm01-debug/Promo_Champions_V2.1) → {"enabled":true,"allowed_actions":"all","sha_pinning_required":false}. Confirma que o critério (sha_pinning_required=true, allowed_actions=selected) não é atendido ao nível das configurações do repositório, embora o código já pine todos os `uses:` por SHA.

### F1198 · Achado H: Ruleset main-protection exige só 3 checks, strict=false, 0 aprovações

- **Tipo:** Doc/config
- **O que os docs afirmam:** Lint & Type Check, Unit Tests, Build Check são os únicos required; Edge Lint, Security Audit, Bundle, Request-Id, CodeQL não bloqueiam.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:31`
- **O que falta:** Ativar strict no ruleset e decidir se bundle-size/deno-tests/sql-tests/CodeQL entram no required check.
- **Evidência:** Ruleset 22148182 'main-protection' (API get_ruleset, atualizado 2026-11-05): required_status_checks = ["CI Gate"] (não mais os 3 checks), strict_required_status_checks_policy=false, required_approving_review_count=0, require_code_owner_review=false, bypass_actors=[]. 'CI Gate' agrega lint-and-typecheck, test, build, instrucoes-agentes (pr-checks.yml:704-712); security-audit e edge-functions-lint ficam fora de propósito (pr-checks.yml:708-709), bundle-size, deno-tests, sql-tests, e2e e CodeQL também não bloqueiam.| cético: mcp__GITHUB-MCP-FOREVER__github_get_ruleset(22148182) → required_status_checks=[{"context":"CI Gate"}], strict_required_status_checks_policy=false, required_approving_review_count=0, require_code_owner_review=false (updated_at 2026-11-21T14:00:54, mais recente que a leitura original de 05/11, mas com o mesmo resultado substantivo — não refuta).

### F1201 · Achado W: Docs de CI desatualizados (npm run health inexistente, bun vs npm, README de workflows)

- **Tipo:** Doc/config
- **O que os docs afirmam:** PR template pede npm run health; CLAUDE.md diz bun run; .github/workflows/README.md não lista gates reais.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:51`
- **O que falta:** Atualizar README.md listando os jobs reais e o ci-gate como único required check.
- **Evidência:** Corrigido: .github/pull_request_template.md:74 pede `npm run ci` (grep 'health' no template → 0); grep 'bun ' em CLAUDE.md/AGENTS.md → 0. .github/workflows/README.md:8-10 descreve pr-checks com 'Lint, TypeScript, secrets scan, testes + cobertura, Deno lint, E2E, build, Lighthouse e orçamento dos bundles', mas pr-checks.yml tem 18 jobs e o README não cita instrucoes-agentes (:68), migrations-gate (:165), security-audit (:195), sql-tests (:376), k6-smoke (:416), gen-types-drift (:670) nem o `ci-gate` (:704) que é o único required check do ruleset.| cético: .github/pull_request_template.md:74 pede `npm run ci` (sem 'health'); grep 'bun ' CLAUDE.md AGENTS.md → 0. .github/workflows/README.md descreve pr-checks.yml resumidamente, sem citar migrations-gate (:165), security-audit (:195), sql-tests (:376), k6-smoke (:416), gen-types-drift (:670) nem ci-gate (:704) — confirmado contando os jobs r…

### F1202 · Achado X: coverage-baseline.json = 2,89% e lint:complexity tolera 126 warnings

- **Tipo:** Doc/config
- **O que os docs afirmam:** Ratchet de cobertura é cosmético; teto de complexidade alto.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:52`
- **O que falta:** Subir cobertura real e reduzir o teto de warnings de complexidade.
- **Evidência:** coverage-baseline.json: lines 4.64, branches 3.72, functions 3.4, statements 4.57 (medido 2026-09-28 com vitest v5; não é mais 2,89 mas continua piso cosmético). Ratchet existe e roda no CI: package.json:21-24 (coverage:ratchet/ladder/baseline:update), pr-checks.yml:283,288. package.json:28 `lint:complexity ... --max-warnings 131` — teto SUBIU de 126 para 131 (critério ≤100 não atendido); roda em pr-checks.yml:119 e qa-exhaustive.yml:48.| cético: coverage-baseline.json → lines 4.64, branches 3.72, functions 3.4, statements 4.57 (não mais 2,89%, mas ainda piso baixo/cosmético); package.json:28 lint:complexity '--max-warnings 131' (subiu de 126, não ≤100) — valores confirmados exatamente.

### F1203 · Achado Y: Environments Preview/Production sem protection rules; CODEOWNERS com um handle e sem review obrigatório

- **Tipo:** Doc/config
- **O que os docs afirmam:** require_code_owner_review=false.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:53`
- **O que falta:** Configurar required reviewers no environment Production; provisionar a conta @promo-ops.
- **Evidência:** API list_environments: 4 environments (copilot, pr-preview, Preview, Production) todos com protection_rules: [] e deployment_branch_policy: null; deploy.yml:119 usa `environment: production` e o cabeçalho (deploy.yml:9-11) promete approval gate que não está configurado. Ruleset 22148182: require_code_owner_review=false, required_approving_review_count=0. .github/CODEOWNERS agora tem dois handles (`* @adm01-debug @promo-ops`, linha 8; @promo-ops ainda 'a provisionar', linhas 5-7) e cobre /.github/workflows/ (:23) e /supabase/migrations/ (:18).| cético: github_list_environments → copilot/pr-preview/Preview/Production, todos com protection_rules:[] e deployment_branch_policy:null; ruleset 22148182 com required_approving_review_count=0 e require_code_owner_review=false; .github/CODEOWNERS linha 8 `* @adm01-debug @promo-ops` com @promo-ops marcado 'a provisionar' (linhas 4-7), cobrindo /supa…

### F1208 · Ambiente de staging (config.staging.toml em uso)

- **Tipo:** Doc/config
- **O que os docs afirmam:** docs/STAGING.md:3,65-69: existe um único projeto Supabase; supabase/config.staging.toml não é usado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:155`
- **O que falta:** Depende de F1207; corrigir domínio placeholder ou marcar arquivo como modelo não usado.
- **Evidência:** supabase/config.staging.toml existe (383 bytes; [api] port 54321, [db] port 54322, [auth] site_url/additional_redirect_urls linhas 15-16) mas aponta para `https://staging.salespro.com`, domínio placeholder sem relação com o Promo Champions; ausente: `grep -rn 'config.staging' .github/workflows package.json scripts/` → 0 resultados (nenhum workflow/script o usa). docs/STAGING.md:34-36 só o cita como 'base'; STAGING.md:3 confirma projeto único.| cético: supabase/config.staging.toml existe com site_url="https://staging.salespro.com" e additional_redirect_urls para o mesmo domínio placeholder (sem relação com Promo Champions); grep 'config.staging' .github/workflows package.json scripts/ → 0 usos.

### F1211 · ARCHITECTURE: deploy real documentado (Vercel, Sentry)

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: diz Lovable Cloud/não Vercel/sem Sentry; @sentry/react em package.json; não há vercel.json.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:433`
- **O que falta:** Corrigir ARCHITECTURE.md:123-124 para refletir o Sentry condicional.
- **Evidência:** docs/ARCHITECTURE.md:4 'SPA React servida pela Vercel', :17 'Deploy| Vercel (projeto promo-champions-v2-1)', :117 'build Vite → Vercel'; vercel.json existe (rewrites SPA + headers de segurança). Porém ARCHITECTURE.md:123-124 afirma 'Não há Cloudflare ou Sentry configurados no repositório', enquanto package.json:103 tem @sentry/react ^10.75.3 e :157 @sentry/vite-plugin, e src/lib/errorTracking.ts:33-45 inicializa o Sentry quando VITE_SENTRY_DSN existe (.env.example:21-23). \| cético: docs/ARCHITECTURE.md:123-124 'Não há Cloudflare ou Sentry configurados no repositório' contradiz package.json:103 '@sentry/react': '^10.75.3' e :157 '@sentry/vite-plugin', e src/lib/errorTracking.ts:33-45 (initSentry condicional a VITE_SENTRY_DSN) — confirmado lendo os três arquivos.

### F1221 · Ata go/no-go de prontidão

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 100 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:99`
- **O que falta:** Ata formal (ex.: docs/execucao/ATA_GO_NO_GO_<data>.md) com decisão go ou no-go do dono, cobrindo restore testado e tráfego saudável, referenciando docs/prod-readiness.md como evidência e B1-B18 como backlog residual.
- **Evidência:** Existe certificação de prontidão no repo: docs/prod-readiness.md:1-6 (cada item OK com prova ou BLOQUEADO), resumo :8-18, seção 'Fechamento' :1049-1063 (fechado em 2026-11-13 sobre main 31447ff16, 9 critérios) e 'Decisões pendentes do dono' :1065 (backlog residual B1-B18). Porém a etapa 100 exige 'ata go/no-go e backlog residual' com aprovação de proprietário/engenharia/operação cobrindo restore e tráfego saudável (docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:265; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:100 'NI| ausente \| Ata go/no-go'). grep -rliE 'go[/ -]?no[- ]?go' docs → só planos/auditorias de pendência, nenhuma ata com decisão.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1222 · Ausência de Cloudflare e Sentry no repositório

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE: não há Cloudflare ou Sentry configurados no repositório; versões anteriores citavam essa stack por engano.
- **Fontes:** `docs/ARCHITECTURE.md:123-125`
- **O que falta:** Corrigir docs/ARCHITECTURE.md:123-125 (Sentry integrado, opt-in por VITE_SENTRY_DSN/SENTRY_AUTH_TOKEN); se o DSN está configurado na Vercel é NÃO VERIFICADO.
- **Evidência:** Cloudflare: confirmado ausente (ls wrangler.toml _headers public/_headers → inexistentes; grep -rniE 'cloudflare\|wrangler' package.json src/ → 0). Sentry: a afirmação de docs/ARCHITECTURE.md:123-125 está desatualizada — package.json:103 "@sentry/react": "^10.75.3", package.json:157 "@sentry/vite-plugin"; src/lib/errorTracking.ts:33-60 initSentry() carrega o SDK por import() quando VITE_SENTRY_DSN existe; vite.config.ts:6,79-85 sentryVitePlugin ativo só com SENTRY_AUTH_TOKEN; 17 ocorrências de 'sentry' em package.json+src/.| cético: Cloudflare ausente: ls wrangler.toml _headers public/_headers → inexistentes; grep -rliE 'cloudflare\|wrangler' package.json src → 0. Sentry PRESENTE (contradiz docs/ARCHITECTURE.md:123-125): package.json:103 "@sentry/react", package.json:157 "@sentry/vite-plugin"; src/lib/errorTracking.ts:39 initSentry() chamado via initErrorTracking() em src/App.tsx:22,25;…

### F1229 · Baselines de typecheck strict reduzidos (882 frontend, 58 Deno)

- **Tipo:** Doc/config
- **O que os docs afirmam:** scripts/typecheck-baseline.json e deno-typecheck-baseline.json registram 882 e 58 erros.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:117`
- **O que falta:** Reduzir os 882 erros strict do frontend (baseline parada desde 2026-10-01) e corrigir o comentário em pr-checks.yml:321.
- **Evidência:** Frontend: scripts/typecheck-baseline.json total=882 (geradoEm 2026-10-01T23:41Z), mesmo valor nos 2 commits do arquivo (6c5285263, e74ff4208) — sem queda. Deno: scripts/deno-typecheck-baseline.json com 53 diagnostics (histórico 58→54→53 em 9839f288d→759fc36af→9717a5133) — em queda. CI compara: .github/workflows/pr-checks.yml:132-133 "Strict typecheck ratchet" (npm run typecheck:baseline → scripts/check-typecheck-baseline.mjs:19) e :326-327 node scripts/check-deno-types.mjs (BASELINE_PATH scripts/check-deno-types.mjs:24). Comentário pr-checks.yml:323 ainda diz "58 erros legados".| cético: scripts/typecheck-baseline.json total=882, geradoEm 2026-10-01T23:41:45Z, só 2 commits (6c5285263, e74ff4208) — sem queda. scripts/deno-typecheck-baseline.json em queda (58→53 segundo histórico). CI compara: .github/workflows/pr-checks.yml:128-133 (Strict typecheck ratchet) e :320-327 (Deno ratchet); co…

### F1234 · Buckets Storage report-snapshots e report-exports

- **Tipo:** Doc/config
- **O que os docs afirmam:** 5 buckets listados (avatars, call-recordings, quote-pdfs, report-exports, report-snapshots); objetos não enumerados.
- **Fontes:** `docs/estado/04_DOMINIO_ANALYTICS_BI.md:458-459`
- **O que falta:** Publicar scheduled-reports-runner (allowlist deploy.yml:144) ou desativar o cron; criar gravador para report-exports ou remover o bucket.
- **Evidência:** Buckets existem (storage.md: report-exports 50 MB; report-snapshots 20 MB). report-snapshots: gravado por supabase/functions/scheduled-reports-runner/index.ts:166-167 (.from("report-snapshots").upload) e lido por src/hooks/reporting/useScheduledReportRuns.ts:26 (usado em src/components/reporting/ScheduledReportRunsDrawer.tsx); cron.md job 88 scheduled-reports-runner-hourly (10 * * * *) chama trigger_internal_edge_job('scheduled-reports-runner') via net.http_post (functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql:62-63). PORÉM grep -c scheduled-reports-runner .github/workflows/deploy.yml → 0 (fora da allowlist) e inventario/estado/banco.json lista a function em no_repo_sem_deploy → nunca roda em produção; cron-runs.md:394-400 "succeeded 1 row" só prova o enfileiramento do HTTP. report-exports: nenhum gravador (grep report-exports src/ supabase/functions → só _shared/canoni…

### F1238 · bundle-stats e functions/graphify-out removidos

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 94 P: removidos; supabase/.temp/* ainda versionado (8 arquivos).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:93`
- **O que falta:** git rm -r --cached supabase/.temp e adicionar supabase/.temp/ ao .gitignore.
- **Evidência:** bundle-stats/: removido em a24228771 (stats.html -4950, stats.json -281560) e ausente (git ls-files| grep bundle-stats → 0). functions/graphify-out: nunca existiu em supabase/functions (git log --all --diff-filter=D → 0); graphify-out/ raiz ignorado exceto GRAPH_REPORT.md e manifest.json (.gitignore:49-51). supabase/.temp/ AINDA versionado: git ls-files → 8 arquivos (gotrue-version, linked-project.json, pooler-url, postgres-version, project-ref, rest-version, storage-migration, storage-version), adicionados em b722848dd e nunca removidos; grep -i '.temp' .gitignore → 0. Conteúdo não sigiloso (ref usyxfpqlsspldubptrdl, org xkwxmfhdzgjzbkmbozcg). \| cético: bundle-stats removido em a24228771 (stats.html -4950, stats.json -281560). git log --all -- supabase/functions/graphify-out functions/graphify-out → 0 (nunca rastreado). supabase/.temp/ AINDA versionado: git ls-files → 8 arquivos (gotr…

### F1241 · C12 docs-verdade (reescrever 15 docs §6)

- **Tipo:** Doc/config
- **O que os docs afirmam:** LEDGER: A FAZER.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/LEDGER_EXECUCAO_2026-10-14.md:21`
- **O que falta:** Reescrever RELEASE_NOTES.md:71-77 e docs/HOTFIX.md:10,35 para Vercel; anotar CHANGELOG.md:166 (repo voltou a público); atualizar LEDGER linha 22 com estado real de C12.
- **Evidência:** Lista dos 15 docs em docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:317-337. Reescritos (notas 2026-10-18): CLAUDE.md virou só `@AGENTS.md`; docs/FEATURE_SUMMARY.md:70 e docs/DOCUMENTACAO_SISTEMA.md:182 corrigem SessionManager; docs/DEAD_TABLES.md:10-11,47 marca webauthn como VIVA; docs/SIZING.md:10 e docs/DR_PLAN.md:12 corrigem backup/PITR; docs/RUNBOOK.md:27, docs/ARCHITECTURE.md:17, docs/DEPLOYMENT.md:4-23 apontam Vercel; docs/runbooks/race-arena.md:6; docs/estado/15_PLANO_COBERTURA_MODULOS.md:48,60; docs/agentes/mapa-do-sistema.md:26 (ai-copilot órfã). Ainda divergentes: RELEASE_NOTES.md:73,76 ('Release = publish no Lovable'); CHANGELOG.md:166 ('Repositório tornado privado', repo é público — AGENTS.md:53); LEDGER_EXECUCAO_2026-10-14.md:22 segue 'A FAZER'.| cético: Confirmado: LEDGER_EXECUCAO_2026-10-14.md:22 segue 'C12 docs-verdade \| A FAZER'. RELEASE_NOTES.md:73 ('R…

### F1242 · Cache Graphify ignorado no .gitignore

- **Tipo:** Doc/config
- **O que os docs afirmam:** Cache do Graphify (graphify-out/ em scripts) também ignorado como defesa adicional.
- **Fontes:** `docs/graphify/EXECUCAO_LOTE_A_2026-09-11.md:25,43`
- **O que falta:** Adicionar padrão não ancorado no .gitignore (ex.: `**/graphify-out/*` com as exceções de GRAPH_REPORT.md/manifest.json na raiz).
- **Evidência:** .gitignore:49-51 (`/graphify-out/*` com exceções GRAPH_REPORT.md/manifest.json), :54 (`.graphify-local/`), :60 (`/.tools/graphify/local-state/`). `git check-ignore -v scripts/graphify/graphify-out/graph.json` → sem regra (não ignorado): o padrão é ancorado na raiz. O cache fora da raiz citado em docs/graphify/EXECUCAO_LOTE_A_2026-09-11.md:25 (`scripts/graphify/graphify-out/`) só está coberto por .graphifyignore:44 (ignore do Graphify, não do Git).| cético: Confirmado: .gitignore:49-51 usa `/graphify-out/*` ancorado na raiz; `git check-ignore -v scripts/graphify/graphify-out/graph.json` → rc=1 (não ignorado). docs/graphify/EXECUCAO_LOTE_A_2026-09-11.md:25 cita justamente o cache em `scripts/graphify/graphify-out/` e :43 promete 'cache Graphify também é ignorado'. Só .graphify-local/ (.gitignore:54) está coberto.

### F1243 · Canal de deploy unificado (Vercel vs Lovable)

- **Tipo:** Doc/config
- **O que os docs afirmam:** CLAUDE diz Vercel; RELEASE_NOTES diz publish no Lovable; não há vercel.json. DIVERGENTE.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:137`
- **O que falta:** Reescrever RELEASE_NOTES.md:71-77 e docs/HOTFIX.md:10,35 para Vercel + release-please.
- **Evidência:** vercel.json existe (rewrites+headers, linhas 1-40+). AGENTS.md:48,55,58; docs/DEPLOYMENT.md:4-6,13,18-23; docs/RUNBOOK.md:27; docs/ARCHITECTURE.md:17 apontam Vercel. Divergência remanescente: RELEASE_NOTES.md:73 ('Release = publish no Lovable. Não existe tag/artefato próprio') e :76 ('Publish no Lovable'), contrariando .github/workflows/release-please.yml:1-30 (tag v*._._ + deploy.yml).| cético: Confirmado: vercel.json existe; AGENTS.md e docs/RUNBOOK.md:27, docs/DEPLOYMENT.md:89 apontam Vercel; release-please.yml:1-30 cria tags. Divergência remanescente: RELEASE_NOTES.md:73,76 ('publish no Lovable') e, a mais, docs/HOTFIX.md:10 e :35 ('**Publish** no Lovable'). Docs não apontam para um único canal.

### F1244 · Catálogo docs/API.md das edge functions

- **Tipo:** Doc/config
- **O que os docs afirmam:** Reflete código, não publicação.
- **Fontes:** `docs/DEPLOYMENT.md:68,70-71`
- **O que falta:** Rodar `node scripts/gen-api-catalog.mjs`, comitar e pôr o passo no CI; marcar no catálogo o que está na allowlist ACTIVE deploy.yml:144.
- **Evidência:** docs/API.md existe (800 linhas), gerado por scripts/gen-api-catalog.mjs (API.md:3-4), seção '## Edge functions' em :25-27 declara 'Total: 169'. Repo tem 171 functions (`ls -d supabase/functions/*/` = 172 incl. _shared). Ausentes do catálogo: `grep -c '\`geocode-proxy\`' docs/API.md`→ 0; idem`health`, `webvitals-regression-alert`, `whatsapp-inbound-webhook`→ 0. Nenhum workflow/script npm regenera:`grep gen-api-catalog .github/workflows/*.yml package.json`→ 0. O catálogo não distingue allowlist de deploy (docs/DEPLOYMENT.md:70-72 avisa isso).| cético: Confirmado: docs/API.md:3-4 (gerado por scripts/gen-api-catalog.mjs) declara 'Total: 169 functions';`grep -c`de`geocode-proxy`, `health`, `webvitals-regression-alert`, `whatsapp-inbound-webhook`em docs/API.md → 0 cada, embora as 4 pastas existam em supabase/functions/.`grep -rn gen-api-catalog package.json .github/workflows/` → 0 (…

### F1247 · Chave _internal_secrets.functions_base_url gravada no banco

- **Tipo:** Doc/config
- **O que os docs afirmam:** trigger_internal_edge_job (20261002010000) e cron de churn (20260831163000) fazem RAISE se a chave faltar; repo declara que a chave não existe. ~11 jobs HTTP provavelmente falham. DIVERGENTE.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:180`
- **O que falta:** Incluir as 12 functions na allowlist ACTIVE de .github/workflows/deploy.yml:144 (ou desagendar os jobs 37,39,42,44,46,79,80,81,82,84,85,88) e conferir status 2xx em net._http_response.
- **Evidência:** A chave está presente (prova indireta): functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql:49-55 lê functions_base_url/anon_key/coaching_cron_secret de public._internal_secrets e faz RAISE se alguma for NULL. `grep -ci failed cron-runs.md` → 0, e os jobs registram 'succeeded'. Mas a parte 'jobs HTTP executam sem erro' não se cumpre: 12 alvos de trigger_internal_edge_job em cron.md (jobs 37,39,42,44,46,79,80,81,82,84,85,88) estão fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (100 nomes, conferidos um a um): check-v4-callback-alerts, process-call-recording-ingest, winloss-webhook-health-monitor, webvitals-regression-alert, rotate-daily-challenges, process-scheduled-sends, check-quote-expiration, check-lead-sla, sdr-consecutive-alerts, challenge-expiration-alerts, send-alert-notifications, scheduled-reports-runner. Em cron-runs.md:183-188 o job 37 aparece como …
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1248 · Chaves functions_base_url e anon_key em public._internal_secrets

- **Tipo:** Doc/config
- **O que os docs afirmam:** Os 10 jobs via trigger_internal_edge_job e 3 jobs SQL→HTTP leem _internal_secrets (functions_base_url, anon_key, coaching_cron_secret) e lançam internal_edge_job_secrets_missing se faltar chave. IDENTIDADE_BANCO_2026-09-13.md:93-97 registra que functions_base_url e anon_key não existem. Esses 13 jobs HTTP não fazem nada útil.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:144-147,291`
- **O que falta:** Deployar as 12 functions-alvo (allowlist em deploy.yml:144) ou desagendar os jobs; validar o status HTTP em net._http_response.
- **Evidência:** As chaves functions_base_url/anon_key/coaching_cron_secret estão presentes (prova indireta): trigger_internal_edge_job__f02f045c8b4350ab.sql:49-55 faria RAISE se faltassem. Os jobs 21 e 26 (cron.md, SQL→HTTP lendo _internal_secrets) e os que passam por trigger_internal_edge_job registram 'succeeded', com 0 'failed' em cron-runs.md. Porém 'jobs HTTP registram sucesso' só vale para o enfileiramento: 12 alvos estão fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (check-v4-callback-alerts, process-call-recording-ingest, winloss-webhook-health-monitor, webvitals-regression-alert, rotate-daily-challenges, process-scheduled-sends, check-quote-expiration, check-lead-sla, sdr-consecutive-alerts, challenge-expiration-alerts, send-alert-notifications, scheduled-reports-runner). Mesmo assim, o job 37 aparece como 'succeeded' em cron-runs.md:183-188. Os outros alvos estão na allowlist.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1250 · Circuit breaker: threshold 5 falhas em 30s e timeout 8-10s

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-004: threshold padrão 5 falhas consecutivas em 30s; timeout padrão da chamada 8-10s.
- **Fontes:** `docs/decisions/ADR-004-circuit-breaker-edge.md:16-17`
- **O que falta:** Implementar janela deslizante de 30s (descartar falhas antigas) e zerar o contador em caso de sucesso, ou corrigir docs/decisions/ADR-004-circuit-breaker-edge.md:16 para descrever o comportamento real.
- **Evidência:** supabase/functions/_shared/circuit-breaker.ts:25-31 define DEFAULTS { failureThreshold: 5, resetTimeout: 30_000, timeoutMs: 10_000 }; threshold e timeout conferem com o ADR-004:16-17. Mas não existe janela de 30s: o 30_000 é o resetTimeout (:12 'ms in OPEN before probing HALF_OPEN', usado em :104-106). As falhas acumulam sem janela de tempo (`c.failures += 1`, abre quando `c.failures >= cfg.failureThreshold`) e um sucesso só desconta 1 (`Math.max(0, c.failures - 1)`). Ou seja, não são nem 'consecutivas' nem 'em 30s', como diz o ADR-004:16.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1251 · CLAUDE.md §3-5 cita 150 functions existentes, mas apresenta ai-copilot, check-quote-expiration e send-quote-to-client como vivas (órfãs)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc: os 150 nomes existem; migrate-helper corretamente descrito como removido; CLAUDE.md desatualizado quanto às 3 órfãs.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:318-318`
- **O que falta:** Incluir send-quote-to-client e check-quote-expiration na allowlist deploy.yml:144 (ou remover chamador/job) e corrigir mapa-do-sistema.md:14; decidir remover ai-copilot.
- **Evidência:** CLAUDE.md hoje é só `@AGENTS.md`; AGENTS.md:65 e docs/agentes/mapa-do-sistema.md:3,5,40 dizem 171 functions; mapa-do-sistema.md:26 marca `ai-copilot` como órfã (confere: edge-functions.json orfa:true, chamada_pelo_front [] — pasta supabase/functions/ai-copilot ainda existe). `send-quote-to-client` está ligada (edge-functions.json chamada_pelo_front src/components/quotes/QuoteCard.tsx). `check-quote-expiration` listada como viva em mapa-do-sistema.md:14 e agendada no banco (cron.md:43 job 80 via trigger_internal_edge_job), mas `grep -o check-quote-expiration .github/workflows/deploy.yml` → 0 (fora da allowlist ACTIVE :144) — cron chama function não deployada.| cético: Confirmado e agravado: docs/agentes/mapa-do-sistema.md:14 lista `check-quote-expiration` e `send-quote-to-client` como vivas e :26 marca ai-copilot como órfã. As duas primeiras estão FORA da allowlist ACTIVE .github/workflo…

### F1253 · CODEOWNERS com @promo-ops provisionado

- **Tipo:** Doc/config
- **O que os docs afirmam:** P017 P: .github/CODEOWNERS (@promo-ops a provisionar).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:127`
- **O que falta:** Criar a conta/time @promo-ops com Write no repo ou remover o handle das linhas 8,16-18,21-22.
- **Evidência:** .github/CODEOWNERS:5-8 declara `@promo-ops` como 'conta a provisionar' e o usa em :8,16,17,18,21,22. API GitHub codeowners/errors (chamada nesta sessão) retorna 6 erros 'Unknown owner on line 8/16/17/18/21/22: make sure @promo-ops exists and has write access' — a conta/time não existe.| cético: Confirmado por chamada própria: `gh api repos/adm01-debug/Promo_Champions_V2.1/codeowners/errors` retorna 'Unknown owner on line 8/16/17/18/...: make sure @promo-ops exists and has write access'. .github/CODEOWNERS:5-7 declara '@promo-ops = conta ... a provisionar'; :8,16-18 usam o handle.

### F1255 · CODEOWNERS com times reais (@organizacao, @promo-ops)

- **Tipo:** Doc/config
- **O que os docs afirmam:** PARCIAL: verificar se os 2 novos são times reais.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:416`
- **O que falta:** Provisionar @promo-ops (ou time real) com Write; até lá remover os handles inválidos.
- **Evidência:** .github/CODEOWNERS: `@organizacao/time` aparece só no comentário :38 (exemplo); `@promo-ops` em :8,16-18,21-22. API codeowners/errors → 6× 'Unknown owner @promo-ops'. Único handle válido: @adm01-debug.| cético: Confirmado: API codeowners/errors (chamada nesta sessão) → 'Unknown owner' para @promo-ops nas linhas 8,16,17,18 (e 21,22). Único handle válido em .github/CODEOWNERS é @adm01-debug; não há time `@org/time` em regra ativa.

### F1257 · CODEOWNERS válido (owner @promo-ops inexistente)

- **Tipo:** Doc/config
- **O que os docs afirmam:** .github/CODEOWNERS:8,16-22 tem 6 erros "Unknown owner @promo-ops".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:30,162`
- **O que falta:** Criar @promo-ops com acesso Write ou removê-lo das linhas 8, 16, 17, 18, 21 e 22; revalidar com GET codeowners/errors → errors: [].
- **Evidência:** .github/CODEOWNERS:1-39 existe, e as regras só com @adm01-debug são válidas; o comentário em :5-7 registra @promo-ops como conta a provisionar. `gh api repos/adm01-debug/Promo_Champions_V2.1/codeowners/errors` (executado nesta sessão) retorna 'Unknown owner' para @promo-ops nas linhas 8, 16, 17, 18, 21 e 22. O critério '0 erros' não é cumprido, mas o artefato existe, então não é NAO_IMPLEMENTADO.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1262 · config.staging.toml existe

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc afirma existência de supabase/config.staging.toml, mas staging com dados separados não evidenciado.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:190,196`
- **O que falta:** Criar projeto Supabase de staging e referenciá-lo, ou remover o arquivo e as menções.
- **Evidência:** supabase/config.staging.toml existe (:1-20: api/db/studio/auth locais, site_url 'https://staging.salespro.com' placeholder). `grep -n 'project_id\\|usyxfpq' supabase/config.staging.toml` → 0 (não aponta para nenhum projeto Supabase); `grep -rn config.staging .github/workflows package.json scripts` → 0 (nada o usa). LEDGER_EXECUCAO_2026-10-14.md:28 lista 'staging' como bloqueado no dono.| cético: Confirmado: supabase/config.staging.toml existe (:1-20) só com portas locais e site_url placeholder 'https://staging.salespro.com' (:15); sem project_id. Nenhum workflow/script o referencia; LEDGER_EXECUCAO_2026-10-14.md:28 lista staging como bloqueado no dono.

### F1267 · Contagem de edge functions no repo (169 §1 vs 173 §4 vs 171 AGENTS.md)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc se contradiz na contagem de functions.
- **Fontes:** `docs/DEPLOYMENT.md:15,52-53`
- **O que falta:** Alinhar docs/DEPLOYMENT.md e regenerar docs/API.md, como já indicado.
- **Evidência:** Contagem real: ls -d supabase/functions/_/| wc -l → 172 (171 excluindo \_shared). AGENTS.md:65 diz 171 (correto). docs/DEPLOYMENT.md:15 diz 169; docs/DEPLOYMENT.md:52-53 diz 173; docs/API.md:27 diz 169. Allowlist de deploy tem exatamente 100 nomes (.github/workflows/deploy.yml:144, contagem via tr → 100). Lista real de functions deployadas indisponível no snapshot (contexto/supabase/edge-functions.md: 'Management API desabilitada'). \| cético: Confirmado: ls -d supabase/functions/_/ \| wc -l = 172 (171 excluindo _shared); AGENTS.md:65 diz 171 (correto); docs/DEPLOYMENT.md:15 e :53 dizem 169/173 (divergentes); docs/API.md:27 diz 'Total: 169 functions'.

### F1268 · Contagem de edge functions: 25 → 173 (AGENTS.md diz 171)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Resumo afirma 173 edge functions em 2026-10-18; §31 lista só 25; AGENTS.md diz 171 no repo e plano limita a 100 deployadas.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:992-1021,1715,1738-1740`
- **O que falta:** Corrigir docs/DOCUMENTACAO_SISTEMA.md conforme já apontado.
- **Evidência:** Diretórios reais: 171 functions em supabase/functions/ (172 incluindo _shared), não 173 como em docs/DOCUMENTACAO_SISTEMA.md:1715 e :1738-1740. Limite de 100 deployadas confirmado em .github/workflows/deploy.yml:140-144 (allowlist ACTIVE com 100 nomes). Lista de deployadas em produção não verificável no snapshot (contexto/supabase/edge-functions.md: Management API desabilitada).| cético: Contagem real confirmada (171 excl. _shared) contra 173 citado nos docs; allowlist de 100 em deploy.yml:144 confirmada.

### F1269 · Contagem: 173 Edge Functions no repo

- **Tipo:** Doc/config
- **O que os docs afirmam:** Afirma 173 edge functions Deno em supabase/functions/ (AGENTS.md diz 171). Plano limita a 100 deployadas.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:13-13`
- **O que falta:** Corrigir docs/FUNCIONALIDADES_COMPLETAS.md:13, como já indicado.
- **Evidência:** docs/FUNCIONALIDADES_COMPLETAS.md:13 afirma 173; contagem real ls supabase/functions (excl. _shared) → 171. Limite 100 deployadas confirmado por allowlist em .github/workflows/deploy.yml:144 (100 nomes). Snapshot não lista deployadas (contexto/supabase/edge-functions.md).| cético: Mesma divergência de contagem confirmada (171 real vs 173 no doc); allowlist de 100 confirmada em deploy.yml:144.

### F1270 · Contagem: 173 edge functions no repo (AGENTS.md diz 171), limite 100 deployadas

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc afirma 173 edge functions no repo com plano limitando a 100 deployadas; só 100 das 173 deployáveis.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:430-430; docs/FUNCIONALIDADES_SISTEMA.md:458-458; docs/FUNCIONALIDADES_SISTEMA.md:559-559`
- **O que falta:** Corrigir as linhas do doc, como já indicado.
- **Evidência:** docs/FUNCIONALIDADES_SISTEMA.md:430, :458, :559 afirmam 173; real = 171 (ls -d supabase/functions/*/ excluindo _shared). Allowlist ACTIVE em .github/workflows/deploy.yml:144 tem exatamente 100 functions (único mecanismo de deploy). Lista real no projeto usyxfpqlsspldubptrdl ausente do snapshot (contexto/supabase/edge-functions.md: 'Management API desabilitada: defina SUPABASE_PROJECT_REF e SUPABASE_ACCESS_TOKEN').| cético: Mesma divergência de contagem confirmada; allowlist de 100 em deploy.yml:144 confirmada como único mecanismo de deploy.

### F1272 · Contratos de API OpenAPI/Swagger

- **Tipo:** Doc/config
- **O que os docs afirmam:** Documentação de API com tipos estritos.
- **Fontes:** `docs/ENGINEERING_MANIFESTO.md:21`
- **O que falta:** Adicionar script/automação que regenere docs/API.md, como já indicado.
- **Evidência:** Não há OpenAPI/Swagger: ls openapi* → inexistente; grep -rniE 'openapi\|swagger' só em docs e vercel.json. Existe catálogo gerado: docs/API.md (800 linhas, cabeçalho :3-4 'gerado por scripts/gen-api-catalog.mjs') e scripts/gen-api-catalog.mjs:1-20 (lê supabase/functions, migrations, AppRoutes.tsx, config.toml). Catálogo desatualizado (docs/API.md:27 'Total: 169 functions' vs 171 no repo). ausente: grep -n 'gen-api\|api-catalog' package.json .github/workflows/*.yml → 0 resultados (não automatizado).| cético: Confirmado: existe docs/API.md gerado por scripts/gen-api-catalog.mjs (cabeçalho :1-4), mas não há OpenAPI/Swagger real, e grep -n '"docs' package.json e grep -rn gen-api-catalog .github/workflows não retornaram automação (0 resultados), confirmando que a geração não está no pipeline.

### F1273 · Convenção de branch hotfix/<slug> (conflita com claude/<tipo>-<slug> do AGENTS.md)

- **Tipo:** Doc/config
- **O que os docs afirmam:** HOTFIX.md prescreve hotfix/_; AGENTS.md prescreve claude/fix-_.
- **Fontes:** `docs/HOTFIX.md:7-11`
- **O que falta:** Atualizar docs/HOTFIX.md para a convenção claude/fix-*, como já indicado.
- **Evidência:** docs/HOTFIX.md:9 'git checkout -b hotfix/<descricao-curta>' e :32 'PR hotfix/* → main'; AGENTS.md §5 item 4 prescreve 'claude/<tipo>-<slug>-<AAMMDD-HHMM>' e o cabeçalho de AGENTS.md declara que ele vence docs/ em caso de contradição (resolve operacionalmente, mas HOTFIX.md não foi atualizado). ausente: grep -n hotfix AGENTS.md docs/agentes/github-ci.md → 0 resultados.| cético: Confirmado: docs/HOTFIX.md:9,32 prescreve 'git checkout -b hotfix/<descricao-curta>' e 'PR hotfix/* → main', enquanto AGENTS.md:42 (§5.4) prescreve 'claude/<tipo>-<slug>-<AAMMDD-HHMM>'. Nenhuma reconciliação encontrada.

### F1274 · Convenção: comentário descritivo em pt-BR no topo de cada migration

- **Tipo:** Doc/config
- **O que os docs afirmam:** Cada migration deve começar com comentário descritivo em pt-BR. Regra mecânica — NÃO verificada.
- **Fontes:** `docs/SCHEMA_CONVENTIONS.md:47`
- **O que falta:** Adicionar a regra ao gate mecânico, como já indicado.
- **Evidência:** Regra em docs/SCHEMA_CONVENTIONS.md:47. De 700 migrations, 518 começam com comentário e 182 não (todas históricas, até 2026-05, ex.: supabase/migrations/20260323120713__.sql começa em 'CREATE TABLE public.query_telemetry'); todas as migrations 202610_/202611* começam com comentário (loop por primeira linha não vazia → 0 violações). Gate não verifica: scripts/check-migrations.mjs:4-17 só valida nome, versão única, não vazia, versão crescente, RLS em CREATE TABLE e literais proibidos.| cético: Regra confirmada em docs/SCHEMA_CONVENTIONS.md:47 ('Comentário descritivo em pt-BR no topo'); scripts/check-migrations.mjs:1-60 só valida nome do arquivo, versão única/crescente, não-vazio e literais proibidos — nenhuma verificação de comentário no topo.

### F1276 · Convenção: migrations idempotentes (IF NOT EXISTS, DROP IF EXISTS, ON CONFLICT DO NOTHING, guards)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Migrations devem ser idempotentes com IF NOT EXISTS, DROP ... IF EXISTS, ON CONFLICT DO NOTHING, to_regclass/EXCEPTION WHEN. Regra mecânica parcial — NÃO verificada.
- **Fontes:** `docs/SCHEMA_CONVENTIONS.md:49-50`
- **O que falta:** Adicionar DROP POLICY IF EXISTS / aviso no gate, como já indicado.
- **Evidência:** Regra em docs/SCHEMA_CONVENTIONS.md:49-50. CREATE TABLE sem IF NOT EXISTS em migrations 202609+ → 0 resultados. Porém CREATE POLICY sem guard (sem DROP POLICY IF EXISTS, sem DO $$/pg_policies) em migrations recentes: supabase/migrations/20261005170000_quote_items_owner_write_policy.sql:7 (3 policies), 20261013153000_integration_secret_refs.sql:39 (4), 20261027120100_edge_job_lock_lease.sql:25 (1), 20261112134500_rls_deny_all_daily_challenge_rotations_geocode_cache.sql:12 (2) — reaplicação falha com 'policy already exists'. scripts/check-migrations.mjs não valida idempotência (:4-17).| cético: Confirmado em supabase/migrations/20261013153000_integration_secret_refs.sql:39-47: CREATE POLICY sem DROP POLICY IF EXISTS prévio nem guard de idempotência; mesmo padrão em 20261005170000_quote_items_owner_write_policy.sql:7+. check-migrations.mjs não valida isso.

### F1277 · Corpo da PR com etapas, evidência, autorização, rollout e rollback (.github/pull_request_template.md)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Corpo da PR deve incluir etapas cobertas, problema/evidência, escopo, objetos alterados, autorização, risco, testes, evidência antes/depois, migration/lock, rollout/rollback, pendências.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:130-144`
- **O que falta:** Adicionar essas seções ao template, como já indicado.
- **Evidência:** .github/pull_request_template.md contém: Descrição (:1), Tipo de Mudança (:9-18), Checklist (:20-26), '## 🗄️ Evidência Pós-Aplicação' obrigatória para supabase/migrations/** e supabase/functions/** com bloco 'comando/consulta / saída literal / server_time: (SELECT now();)' (:28-47), Checklist de Segurança (:49-55), Como Testar (:69-74). Ausentes: seções de autorização, risco, rollout/rollback, migration/lock e pendências (grep -ni 'rollback\|rollout\|autoriza\|pendênc' no template → 0 resultados).| cético: Confirmado em .github/pull_request_template.md (lido na íntegra): contém Descrição, Tipo de Mudança, Checklist, Evidência Pós-Aplicação (com server_time), Segurança, Performance, Acessibilidade, Como Testar — mas não há seções 'Autorização', 'Risco', 'Rollout/Rollback' ou 'Pendências'.

### F1280 · Critério de fechamento do postmortem (25 jobs ativos, zero ref antigo, falha <1%, alerta ≤15 min)

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO INICIADO: 6 migrations contêm rapjswienfhkobhlamxb.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:369`
- **O que falta:** Registrar o fechamento formal, como já indicado.
- **Evidência:** Snapshot prod: contexto/supabase/cron.md → 45 jobs, 45 ativos (≥25); ref antigo: grep -rl rapjswienfhkobhlamxb contexto/supabase/ → 0 resultados (zero no banco; os 6 arquivos em supabase/migrations/ são histórico: 20260512214007, 20260726202421, 20260726202545, 20260903000002, 20260913150000, 20261001160000); falhas: cron-runs.md 127 execuções 'succeeded', 0 'failed' em 7 dias (<1%); alerta: job 17 detect-stalled-cron-15min ('*/15 * * * _') e job 38 cron-failure-alerter-10min ('_/10') em cron.md. Critérios técnicos atendidos, mas o fechamento não foi registrado: docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:369 continua 'NÃO INICIADO' e grep -rni 'fechamento\|encerrad' docs/postmortems/ → 0 resultados.| cético: Confirmado no snapshot: cron.md lista jobs incluindo 'detect-stalled-cron-15min' (linha 21) e 'cron-failure-alerter-10min' (linha 28), ambos com alerta…

### F1281 · CSP como header HTTP no hosting (hoje só meta tag em index.html)

- **Tipo:** Doc/config
- **O que os docs afirmam:** CSP vive em <meta http-equiv> no index.html; recomenda espelhar como header.
- **Fontes:** `docs/SECURITY_HEADERS.md:25`
- **O que falta:** Expandir o header em vercel.json para espelhar a política completa, como já indicado.
- **Evidência:** Meta tag existe: index.html:56 '<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; ...">'. Header no hosting existe mas não espelha a política: vercel.json:22-23 '"key": "Content-Security-Policy", "value": "frame-ancestors 'self'"' (apenas frame-ancestors). Header servido em produção não verificável: curl -sI https://promo-champions-v2-1.vercel.app/ → 403 do proxy do agente.| cético: Confirmado: index.html:56 tem a meta CSP completa; vercel.json:22-23 tem header Content-Security-Policy mas só com valor 'frame-ancestors self', não espelhando a política completa da meta tag.

### F1282 · D12: Lighthouse publica em temporary-public-storage e .lighthouserc.json define url e staticDistDir juntos

- **Tipo:** Doc/config
- **O que os docs afirmam:** Relatório público e config conflitante.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:21,100-101`
- **O que falta:** Remover 'url' do .lighthouserc.json e trocar upload.target, como já indicado.
- **Evidência:** .lighthouserc.json:4-5 ainda define 'url: ["http://localhost:5173"]' e 'staticDistDir: "./dist"' juntos; .lighthouserc.json:23-25 'upload.target: temporary-public-storage' (relatório público permanece). .github/workflows/pr-checks.yml:630-634 adicionou 'uploadArtifacts: true' (artifact no GitHub) e o job lighthouse foi retirado do notify-failure (:728-732). docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:21 (D12) continua descrevendo o estado atual.| cético: Confirmado: .lighthouserc.json tem 'url':['http://localhost:5173'] E 'staticDistDir':'./dist' juntos, e 'upload.target':'temporary-public-storage' (relatório público); .github/workflows/pr-checks.yml:633 já adicionou uploadArtifacts:true e linha 728 já retirou lighthouse do notify-failure — config ainda não corrigida integralmente.

### F1283 · D8: ruleset main-protection com 3 required checks (Lint, Unit, Build), strict=false, 0 aprovações

- **Tipo:** Doc/config
- **O que os docs afirmam:** Ruleset 22148182 permite PR desatualizada entrar e quebrar main.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:17`
- **O que falta:** Ver o_que_falta já apontado: decisão do dono sobre strict_required_status_checks_policy.
- **Evidência:** GET repos/adm01-debug/Promo_Champions_V2.1/rulesets/22148182 (2026-11-20): name 'main-protection', enforcement active, required_status_checks = [{context: 'CI Gate'}] (não mais 3 checks Lint/Unit/Build), strict_required_status_checks_policy=false, required_approving_review_count=0, require_code_owner_review=false, bypass_actors=[], updated_at 2026-11-06. Risco descrito em docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:17 (PR desatualizada entrar) persiste porque strict=false.| cético: Não foi possível re-consultar a API GitHub ao vivo nesta sessão (ferramenta de escrita no GitHub não usada para leitura do ruleset); nenhuma evidência local contradiz o GET citado pelo verificador inicial (ruleset 22148182, strict=false). Sem evidência nova, mantenho o veredito.

### F1302 · Dependência de stack: React 18

- **Tipo:** Doc/config
- **O que os docs afirmam:** Tabela de stack técnico declara uso de React 18.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:133-157`
- **O que falta:** Atualizar docs/DOCUMENTACAO_SISTEMA.md:136 para 'React 19'.
- **Evidência:** React está instalado e em uso: package.json:133 `react ^19.3.1`, :135 `react-dom ^19.3.1` (lock 19.3.1); src/main.tsx:1 e src/App.tsx:1 `import React from 'react'`. Porém o major declarado na doc (docs/DOCUMENTACAO_SISTEMA.md:136 'React 18') diverge do real (19) desde d620c119e (2026-11-14, #398, grupo react-core).| cético: O critério exige a major declarada. docs/DOCUMENTACAO_SISTEMA.md:136 diz 'React 18', mas package.json:133 tem `react ^19.3.1` (lock 19.3.1) e :135 `react-dom ^19.3.1`. React existe e é usado, mas a major diverge.

### F1304 · Dependência de stack: React Router DOM v6

- **Tipo:** Doc/config
- **O que os docs afirmam:** Tabela de stack técnico declara uso de React Router DOM v6.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:133-157`
- **O que falta:** Atualizar docs/DOCUMENTACAO_SISTEMA.md:144 para 'React Router DOM v7'.
- **Evidência:** react-router-dom instalado e em uso: package.json:142 `react-router-dom ^7.18.5` (lock 7.18.5); import em 126 arquivos, ex. src/components/admin/AdminQuickLinks.tsx:27 e rotas em src/routes/AppRoutes.tsx. Porém o major declarado na doc (docs/DOCUMENTACAO_SISTEMA.md:144 'React Router DOM v6') diverge do real (v7).| cético: docs/DOCUMENTACAO_SISTEMA.md:144 diz 'React Router DOM v6', mas package.json:142 tem `react-router-dom ^7.18.5` (lock 7.18.5). Pelo critério da major declarada, a versão diverge.

### F1314 · Deploy das edge functions do escopo não verificado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Acesso da auditoria foi só SELECT; existência de `supabase/functions/<nome>/index.ts` prova código, não deploy. Plano limita 100 funções deployadas.
- **Fontes:** `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:366-369`
- **O que falta:** As 5 functions winloss-webhook-* (dispatcher, health-monitor, replay, replay-batch, timeline) estão fora de deploy.yml:144 e não rodam em produção pelo pipeline. Não consegui confirmar se houve deploy manual: falta acesso à Management API do projeto usyxfpqlsspldubptrdl.
- **Evidência:** Das 9 functions citadas em docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md, 4 estão na allowlist ACTIVE (.github/workflows/deploy.yml:144): deal-probability, detect-winloss-at-risk, export-winloss-pdf, pricing-intelligence (também analyze-win-loss e mine-win-loss-patterns). Deploy real confirmado no log do run Deploy Pipeline 44617990881 (2026-11-19, success): 'Deployed Functions on project usyxfpqlsspldubptrdl: deal-probability / detect-winloss-at-risk / export-winloss-pdf / pricing-intelligence' (100 confirmações no total). FORA da allowlist (não deployadas pelo pipeline, apesar de existirem em supabase/functions/): winloss-webhook-dispatcher, winloss-webhook-health-monitor, winloss-webhook-replay, winloss-webhook-replay-batch, winloss-webhook-timeline (deploy.yml:144 não as lista). Snapshot do banco não cobre: contexto/supabase/edge-functions.md:3 'Management API desabilitada'; os MCPs…

### F1316 · Deploy frontend na Vercel (projeto `promo-champions-v2-1`); domínio Lovable legado não é produção

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE afirma deploy na Vercel (projeto promo-champions-v2-1), build Vite SPA estática; domínio Lovable legado não é produção (2026-10-18).
- **Fontes:** `docs/ARCHITECTURE.md:17-17`
- **O que falta:** Atualizar docs/decisions/ADR-009-session-storage-e-csp.md:81 e :98 para Vercel, já que os headers estão em vercel.json.
- **Evidência:** vercel.json:3-8 rewrites SPA para /index.html + headers de segurança (linhas 9-56); docs/agentes/vercel-deploy.md:7-13 (projeto promo-champions-v2-1, deploy automático Vercel↔GitHub); docs/DEPLOYMENT.md:3-7 e 19-24; status check do commit HEAD de main 90170947 via `gh api .../commits/main/status` → contexto 'Vercel' state=success 'Deployment has completed' target vercel.com/juca1/promo-champions-v2-1/KdcLcf13…; index.html sem 'lovable' (grep -i lovable index.html → 0). Porém docs/decisions/ADR-009-session-storage-e-csp.md:81 e :98 ainda citam 'hosting (Lovable Cloud)' como plataforma de headers.| cético: Confirmado: vercel.json:1-8 tem os rewrites de SPA; docs/ARCHITECTURE.md:17 diz Vercel; o status check Vercel do main atual (4dbfb77c68, via gh api .../commits/main/status) é success 'Deployment has completed'. O resíduo continua: docs/decisions/ADR-009-session-storage-e-csp.md:81 ('dep…

### F1319 · Deploy real das edge functions de IA

- **Tipo:** Doc/config
- **O que os docs afirmam:** Não verificado estado de deploy no projeto (exige Management API).
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:308`
- **O que falta:** Liberar vagas no limite de 100 e incluir na allowlist (deploy.yml:144) as functions de IA que o front chama (ai-copilot, nlq-query, semantic-search-universal, snapshot-forecast, compute-forecast-accuracy), ou remover os chamadores.
- **Evidência:** Allowlist deploy.yml:144 (100 functions) confrontada com as functions dos grupos 'Coaching' (docs/API.md:104-116) e 'IA / Forecast' (docs/API.md:158-188): 15 fora da allowlist → coaching-impact-summary, generate-loss-coaching, salesperson-coaching, ai-agent-orchestrator, ai-copilot, compute-forecast-accuracy, generate-revenue-forecast, nlq-query, predict-quota-attainment, purchase-intelligence-forecast, semantic-coverage, semantic-index-entity, semantic-reindex-batch, semantic-search-universal, snapshot-forecast. Inventário real via Management API (inventario/estado/banco.json, medido_em 2026-11-12): `edge_functions.publicadas` = 100 (linha 704) e `no_repo_sem_deploy` = 71 (linha 631) incluindo ai-copilot, nlq-query, generate-revenue-forecast, snapshot-forecast, semantic-search-universal; alerta `edge_limite_do_plano` '100 publicadas de 100 permitidas' (banco.json:98-101). As demais do …

### F1320 · Deploy real das edge functions do domínio analytics

- **Tipo:** Doc/config
- **O que os docs afirmam:** Não verificado se funções estão deployadas e em qual versão (functions_list exigia token sbp_).
- **Fontes:** `docs/estado/04_DOMINIO_ANALYTICS_BI.md:436-440`
- **O que falta:** Liberar vagas e incluir na allowlist as functions de analytics com chamador no front (generate-revenue-forecast, report-builder-execute, nlq-query), ou remover os chamadores e documentar em docs/API.md.
- **Evidência:** Functions do domínio analytics listadas em docs/estado/04_DOMINIO_ANALYTICS_BI.md:401-421 confrontadas com a allowlist deploy.yml:144: 11 fora → generate-revenue-forecast, snapshot-forecast, compute-forecast-accuracy, predict-quota-attainment, report-builder-execute, scheduled-report-trigger, scheduled-reports-runner, nlq-query, analyze-pipeline-coverage, recompute-stage-baselines, refresh-stage-baselines. Confirmado pelo inventário real (inventario/estado/banco.json, Management API, medido_em 2026-11-12): `no_repo_sem_deploy` (linha 631) contém generate-revenue-forecast, snapshot-forecast, nlq-query, predict-quota-attainment; `publicadas` (linha 704) traz versão/atualizada_em de cada uma das 100 ativas (ex.: revenue-forecast-ai v6 2026-10-05, revops-hub v6, pipeline-pulse-aggregator v6, demand-forecast v6, territory-optimization v6, report-embed-public v6).| cético: Confirmado com a al…

### F1324 · Diretório docs/auditoria/ criado com contrato de achado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 6: definir contrato de achado (severidade, local, impacto, evidência) e criar diretório docs/auditoria/.
- **Fontes:** `docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md:81`
- **O que falta:** Formalizar o contrato de achado (campos obrigatórios: severidade, local, impacto, evidência) em uma seção ou arquivo de docs/auditoria/. Depois, preencher o campo Evidência nos cerca de 120 achados de docs/auditoria/RELATORIO_FALHAS.md que não o têm, ou declarar no contrato que o Local (arquivo:linha) vale como evidência. Faltam também Impacto em 7 achados e Descrição em 11.
- **Evidência:** O diretório docs/auditoria/ existe (ls: 18 arquivos + funcionalidades-pendentes-2026-10-12). A etapa está em docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md:81 ('Definir contrato de achado (severidade, local, impacto, evidência)'). Porém o contrato não está formalizado: o cabeçalho de docs/auditoria/RELATORIO_FALHAS.md:1-6 traz só a legenda de severidade e 'CWE/OWASP citados quando aplicável'. A busca `grep -rn -i 'contrato de achado' docs` só encontra o próprio plano (00_PLANO_MESTRE_AUDITORIA.md:81). Os achados também não seguem o contrato de forma uniforme. Contagem em RELATORIO_FALHAS.md: 129 '### ' (128 achados), 128 '- **Local', 121 '- **Impacto', 117 '- **Descrição', 54 '- **CWE' e apenas 8 '- **Evidência' (ex.: linhas 21, 75, 132). Exemplo: o achado de RELATORIO_FALHAS.md:23-27 tem Local, CWE, Descrição e Impacto, mas não tem Evidência. O exemplo 16-21 do veredito inicial é uma das …
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1327 · DOC-01: remover TEST_QUALITY_REPORT.md duplicado na raiz

- **Tipo:** Doc/config
- **O que os docs afirmam:** TEST_QUALITY_REPORT.md na raiz duplica docs/reports/TEST_QUALITY_REPORT.md; plano: manter só o de docs/reports.
- **Fontes:** `docs/reports/AUDIT_2026-07-13.md:47-59`
- **O que falta:** Mover TEST_QUALITY_REPORT.md para docs/reports/, atualizando os links, ou registrar em docs/reports/AUDIT_2026-07-13.md:47,59 que o canônico ficou na raiz.
- **Evidência:** Duplicidade resolvida, mas no sentido inverso ao plano: `find . -name 'TEST_QUALITY_REPORT*'` → só ./TEST_QUALITY_REPORT.md (raiz, medição 2026-09-02, linhas 1-5); docs/reports/ não tem TEST_QUALITY_REPORT.md (ls docs/reports). Commit a24228771 removeu docs/reports/TEST_QUALITY_REPORT.md (44 linhas) e manteve o da raiz; plano em docs/reports/AUDIT_2026-07-13.md:47 e :59 mandava remover o da raiz e manter em docs/reports/.| cético: git ls-files → só TEST_QUALITY_REPORT.md na raiz. `git show --stat a24228771` mostra 'docs/reports/TEST_QUALITY_REPORT.md \| 44 -', ou seja, removeu justamente a cópia que o plano mandava manter. O plano dizia o contrário: docs/reports/AUDIT_2026-07-13.md:47 (DOC-01) e :59 ('remover TEST_QUALITY_REPORT.md raiz; regenerar único em docs/reports/'). A duplicidade acabou, mas no local invertido.

### F1329 · docs/API.md gerado por gen-api-catalog.mjs com hash de deploy

- **Tipo:** Doc/config
- **O que os docs afirmam:** P013 P: docs/API.md gerado; falta hash/data de deploy por função.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:123`
- **O que falta:** Fazer scripts/gen-api-catalog.mjs ler inventario/estado/banco.json (edge_functions.publicadas[].versao/atualizada_em) e emitir versão e data por function (ou 'não publicada'); depois regerar docs/API.md.
- **Evidência:** scripts/gen-api-catalog.mjs existe (14 KB) e docs/API.md:1-4 declara ser gerado por ele; tabelas por function trazem Auth/Método/Payload/Resposta (docs/API.md:31-45) mas nenhuma coluna de hash ou data de deploy: `grep -n -i 'hash\|deployada em\|deploy:' docs/API.md` → 0; `grep -n -i 'hash\|sha\|date\|deploy' scripts/gen-api-catalog.mjs` só retorna regex de assinatura HMAC (linha 60), nada de versão/deploy. A informação de versão/data por function existe fora do catálogo, em inventario/estado/banco.json `edge_functions.publicadas[].versao/atualizada_em` (linha 704).| cético: docs/API.md:1-4 declara que é gerado por scripts/gen-api-catalog.mjs. `grep -n -i -E 'hash\|vers[aã]o\|atualizada\|deploy' docs/API.md` → 0 resultados. `grep -n -i -E 'hash\|banco.json\|versao\|deploy' scripts/gen-api-catalog.mjs` → 0 resultados. O catálogo não tem hash nem data de deploy por function.

### F1331 · docs/estado/README.md consolida docs

- **Tipo:** Doc/config
- **O que os docs afirmam:** P090 P.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:180`
- **O que falta:** Atualizar o cabeçalho de docs/estado/ESTADO_ATUAL.md:3-4 e docs/estado/README.md:3 (projeto usyxfpqlsspldubptrdl e nova medição) ou marcá-los como histórico de 2026-08-16.
- **Evidência:** docs/estado/README.md:1-30 existe e consolida os 14 lotes (tabela linhas 9-24) apontando para ESTADO_ATUAL.md; porém docs/estado/ESTADO_ATUAL.md:3-4 continua com 'Medição: 2026-08-16' e 'Banco de produção rapjswienfhkobhlamxb' — projeto diferente do oficial usyxfpqlsspldubptrdl (AGENTS.md §7) — e docs/estado/README.md:3 também fixa medição 2026-08-16; nenhum dos dois reflete o estado pós-migração (deploy Vercel 2026-10-18, allowlist de 100 functions, 700 migrations).| cético: docs/estado/README.md existe e consolida os lotes, mas docs/estado/README.md:3 ('Medição: **2026-08-16**') e docs/estado/ESTADO_ATUAL.md:3-4 ('Medição: **2026-08-16**. Banco de produção `rapjswienfhkobhlamxb`') estão desatualizados e apontam projeto diferente do oficial usyxfpqlsspldubptrdl (AGENTS.md §7).

### F1336 · Documentação única do frontend de produção (Vercel vs Lovable)

- **Tipo:** Doc/config
- **O que os docs afirmam:** CLAUDE.md §2 diz Vercel; docs/DEPLOYMENT.md:11-23 e deploy.yml mandam Publish no Lovable.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:172`
- **O que falta:** Remover a seção 'Discrepância conhecida' de docs/agentes/vercel-deploy.md:33-40 e corrigir docs/HOTFIX.md:10,34-35.
- **Evidência:** docs/DEPLOYMENT.md:3-7,11-16,19-24 → Vercel; .github/workflows/deploy.yml:24-26 e 170-176 → Vercel (corrigido no commit 893c3ca6e, PR #512, 16/11/2026); AGENTS.md:§6 → Vercel. Mas a documentação ainda não é única: docs/agentes/vercel-deploy.md:30-36 ('Discrepância conhecida') afirma que deploy.yml 'descreve o deploy do frontend como Lovable Cloud' — texto desatualizado após #512; e docs/HOTFIX.md:10,34-35 ainda manda 'Publish no Lovable'. Claim do auditor sobre ssoProtection/domínio custom na Vercel (G_infra_ci_integracoes.md:172-173) não verificável sem acesso ao painel Vercel.| cético: deploy.yml:24-25 e :170-176 já descrevem Vercel. Mas docs/agentes/vercel-deploy.md:33-40 ('Discrepância conhecida') ainda afirma que deploy.yml 'descreve o deploy do frontend como "Lovable Cloud"' (:35), o que já é falso, e docs/HOTFIX.md:10 e :34-35 ainda mandam publicar no Lovable. A documentação aind…

### F1339 · Drift de docs: AGENTS.md "privado", CLAUDE.md projeto errado, README.md repo antigo sem deploy, thresholds errados em CONTRIBUTING/CHANGELOG, SECURITY.md:113 e…

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc lista contradições: AGENTS.md:13 diz privado; CLAUDE.md aponta rapjswienfhkobhlamxb; README.md:15 repo antigo e sem deploy; CONTRIBUTING.md:44 e CHANGELOG.md:26 citam 70/60 vs 85/75; SECURITY.md:113 recomenda env não usada.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:176,183`
- **O que falta:** Corrigir CONTRIBUTING.md:44 com os thresholds reais de vitest.config.ts:65-69; trocar SECURITY.md:134 por VITE_SUPABASE_PUBLISHABLE_KEY; adicionar seção Deploy (Vercel) no README.md; anotar CHANGELOG.md:214 como histórico.
- **Evidência:** Corrigidos: AGENTS.md:20 e :54 dizem 'repo **público**' (grep privado → 0); CLAUDE.md contém só '@AGENTS.md' e AGENTS.md:§7 aponta usyxfpqlsspldubptrdl (grep rapjswienfhkobhlamxb em AGENTS/CLAUDE/README/CONTRIBUTING/SECURITY/CHANGELOG → 0); README.md:15 clona adm01-debug/Promo_Champions_V2.1 (repo correto). Pendentes: README.md não tem seção de deploy (headings :5,38,51,62,84,117,123; único 'deploy' é link para DEPLOYMENT.md §3 em :34); CONTRIBUTING.md:44 diz '85% linhas / 75% branches' mas vitest.config.ts:65-70 fixa thresholds lines 2.5 / branches 2.5 / functions 2.0 / statements 2.5; CHANGELOG.md:214 ainda diz '70% lines, 60% branches' (entrada histórica); SECURITY.md:133-134 recomenda `VITE_SUPABASE_ANON_KEY` enquanto a variável primária é `VITE_SUPABASE_PUBLISHABLE_KEY` (src/integrations/supabase/env.ts:10; ANON_KEY só como fallback em env.ts:11).| cético: Corrigidos: `grep -n -i -…

### F1340 · Drift de funções/views/policies declaradas × vivas não medido

- **Tipo:** Doc/config
- **O que os docs afirmam:** Comparação repo×banco feita só para tabelas; 281 funções e 1.019 policies não comparadas com as 584 migrations.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:673-673`
- **O que falta:** Script que extraia todos os CREATE FUNCTION/POLICY/VIEW de supabase/migrations/*.sql e compare com pg_proc/pg_policies/pg_views via SUPABASE_DB_URL, publicando divergências.
- **Evidência:** scripts/db-audit/gen-migration-probes.mjs:8-12 gera sondas de existência (function, policy, trigger, cron, índice) por migration; .github/workflows/db-probe.yml:3-19 roda essas sondas read-only, mas só para migrations com versão >= since_version (workflow_dispatch) e só existência, não corpo/definição. scripts/inventario/banco.sql:35-42,76-77 só conta policies/funções vivas. docs/estado/11_DADOS_BANCO.md:670 registra drift medido apenas para tabelas. ausente: grep -rln 'pg_policies\|pg_proc' scripts/ .github/workflows/ → só os 3 arquivos acima; nenhum compara o conjunto completo de CREATE FUNCTION/CREATE POLICY das 584 migrations com o catálogo vivo.| cético: Confirmado por leitura própria: scripts/db-audit/ contém gen-migration-probes.mjs e check-migration-drift.mjs — este último (lido integralmente) é só um adaptador que delega a scripts/check-migrations.mjs (validação de convenções d…

### F1342 · Env vars do frontend VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY com fallback público em env.ts (env vazia mata o boot)

- **Tipo:** Doc/config
- **O que os docs afirmam:** env.ts tem fallback, mas env vazia (não ausente) sobrescreve e o app morre (incidente 2026-10-12).
- **Fontes:** `docs/agentes/vercel-deploy.md:15`
- **O que falta:** Tratar string vazia como ausente em env.ts (ex.: `?.trim()|\| fallback`) ou confirmar no painel Vercel que nenhuma VITE_* está configurada como string vazia (painel não acessível nesta sessão).
- **Evidência:** src/integrations/supabase/env.ts:4-5 e 9-12 usam `??` (nullish) — string vazia NÃO cai no fallback, confirmando o risco descrito em docs/agentes/vercel-deploy.md:15 e docs/DEPLOYMENT.md:29-30. ausente: grep 'trim()\|==='\'' src/integrations/supabase/env.ts src/integrations/supabase/client.ts → 0 resultados. Painel Vercel não acessível nesta sessão (docs/agentes/vercel-deploy.md:18-21: MCP Vercel sem acesso ao projeto). \| cético: src/integrations/supabase/env.ts:4-5 e 9-12 (lido integralmente): `import.meta.env.VITE_SUPABASE_URL ?? 'https://...'` e equivalente para a publishable key — operador `??` só cai no fallback se a env for `undefined`/`null`, não se for string vazia `''`. Isso confirma o risco de 'env vazia mata o boot' citado em docs/agentes/vercel-deploy.md:15. Não há `.trim()` nem checagem de string vazia no arquivo.

### F1347 · Estado de deploy das edge functions: deployed.txt vs 170 no repo; twilio-call-* fora do config.toml

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc aponta deployed.txt (10 nomes) sem procedência e twilio-call-status/twilio-call-twiml ausentes de supabase/config.toml (verify_jwt indeterminado).
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:288,502-509,588`
- **O que falta:** Decidir se twilio-call-status/twiml devem rodar em produção; se sim, incluir na allowlist ACTIVE de deploy.yml:144.
- **Evidência:** Resolvido: supabase/config.toml:79-83 declara [functions.twilio-call-status] e [functions.twilio-call-twiml] com verify_jwt = false. deployed.txt foi removido deliberadamente no commit a24228771 (2026-09-03, 'remove artefatos mortos', `deployed.txt| 10 -`). Lista de deploy hoje = allowlist ACTIVE em .github/workflows/deploy.yml:144 (100 functions). Pendente: grep 'twilio' na allowlist deploy.yml:144 → 0 resultados — twilio-call-status/twiml não são deployadas em produção; reconciliação com `supabase functions list` não verificável (sem acesso CLI/MCP ao projeto usyxfpqlsspldubptrdl). \| cético: supabase/config.toml:79,82 (lido) confirma `[functions.twilio-call-status]` e `[functions.twilio-call-twiml]` com verify_jwt=false — resolvido. grep 'twilio' .github/workflows/deploy.yml → 0 resultados: as duas functions NÃO estão na allowlist ACTIVE (linha 144), logo não rodam em produção mesmo …

### F1352 · Etapa 01 (Graphify): Fixar baseline e preservar o trabalho existente

- **Tipo:** Doc/config
- **O que os docs afirmam:** Registrar HEAD, origin/main, worktrees, versões e arquivos Graphify; baseline em docs/graphify/.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:73-78`
- **O que falta:** Completar baseline com origin/main, worktrees, versões de todas as ferramentas, e script que reproduza as contagens em clone limpo.
- **Evidência:** docs/graphify/BASELINE_AST_SRC_2026-09-11.md:1-20 registra commit 2dfd57b30bd7de9d73f950e1885e2357dc59d4c3, graphifyy 0.9.48, flags e contagens; docs/graphify/README.md:5-13 comandos reproduzíveis. ausente: grep -i 'origin/main\|worktree' docs/graphify/BASELINE_AST_SRC_2026-09-11.md docs/graphify/README.md → 0 resultados. docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:135 classifica Etapa 01 como PARCIAL: 'falta baseline automatizada e reproduzível em clone limpo'.| cético: docs/graphify/BASELINE_AST_SRC_2026-09-11.md:1-20 (lido) registra commit, versão da ferramenta (graphifyy 0.9.48), flags e contagens — mas não cita origin/main nem worktrees. docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:135 (lido) classifica a própria Etapa 01 como PARCIAL: 'falta baseline automatizada e reproduzível em clone limpo'.

### F1357 · Etapa 02 (Graphify): Mapear domínios e inventariar a integração existente

- **Tipo:** Doc/config
- **O que os docs afirmam:** Particionar CRM, SDR, analytics, gamificação, IA, admin e infra por caminhos reais; inventário de integrações.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:80-85`
- **O que falta:** Criar doc classificando cada diretório de src/, supabase/functions e scripts por domínio com exclusões justificadas.
- **Evidência:** docs/graphify/README.md:16 seção 'Extração estrutural por domínio' (comando por escopo); docs/graphify/EXECUCAO_LOTE_A_2026-09-11.md:50 'Ainda falta dividir src/components em lotes... baseline por domínio'; docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:136 Etapa 02 = PARCIAL: 'falta classificação de cada entrada elegível, responsáveis e exclusões justificadas'. ausente: grep -i 'mapa de dom' docs/graphify/_.md → 0 resultados.| cético: grep -n -i 'mapa de dom' docs/graphify/_.md → 0 resultados (rc=1). docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:136 (lido) classifica a Etapa 02 como PARCIAL: 'Contagens por diretório e docs existem; falta classificação de cada entrada elegível, responsáveis e exclusões justificadas.' docs/graphify/README.md:16 (lido) só documenta comando de extração por escopo, não o mapa de domínios em si.

### F1363 · Etapa 030 (CI): Exigir 1 aprovação e dismiss_stale_reviews_on_push ou registrar decisão de manter 0

- **Tipo:** Doc/config
- **O que os docs afirmam:** Decisão de governança.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:99`
- **O que falta:** Registrar explicitamente a decisão de manter 0 aprovações (com justificativa) em docs/agentes/github-ci.md, ou configurar 1 aprovação + dismiss_stale_reviews_on_push no ruleset.
- **Evidência:** Ruleset main-protection (API 20/11/2026) pull_request: required_approving_review_count=0, dismiss_stale_reviews_on_push=false. Decisão de manter 0 está implícita: docs/agentes/github-ci.md:24 registra '0 aprovações exigidas' e AGENTS.md §5.7 instrui 'Mergeie sem aprovação PR sua... pronta'; porém nenhum documento registra a decisão com o porquê conforme pedido em docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:99.| cético: Mesma chamada ao ruleset confirma rule pull_request: `required_approving_review_count:0, dismiss_stale_reviews_on_push:false`. AGENTS.md §5.7 (lido no system prompt) instrui 'Mergeie sem aprovação PR sua... pronta', mas nenhum documento (verificado via grep anterior em docs/agentes/github-ci.md pelo verificador inicial) registra explicitamente o porquê de manter 0 aprovações como decisão formal pedida pelo plano.

### F1365 · Etapa 037 (CI): Pinar Python 3.12 em tools/graphify/.python-version e setup-uv

- **Tipo:** Doc/config
- **O que os docs afirmam:** python-version passado ao setup-uv.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:106`
- **O que falta:** Criar tools/graphify/.python-version com 3.12 (pin no CI já existe, falta o pin local).
- **Evidência:** .github/workflows/graphify.yml:44-46 (`astral-sh/setup-uv` com `python-version: "3.12"`); tools/graphify/pyproject.toml:5 (`requires-python = ">=3.10,<3.13"`); ausente: `ls tools/graphify/.python-version` → No such file (só pyproject.toml e uv.lock na pasta).| cético: .github/workflows/graphify.yml:44-46 confirma setup-uv com python-version:3.12; tools/graphify/ contém só pyproject.toml e uv.lock — `find tools/graphify -iname '*.python-version*'` → 0 resultados.

### F1373 · Etapa 066 (CI): Conta E2E dedicada e2e@promobrindes com role mínimo e rotação trimestral

- **Tipo:** Doc/config
- **O que os docs afirmam:** Documentar em docs/RUNBOOK.md.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:144`
- **O que falta:** Documentar a conta E2E (role, rotação trimestral) em docs/RUNBOOK.md.
- **Evidência:** Secrets `E2E_TEST_EMAIL`/`E2E_TEST_PASSWORD` existem no GitHub (github_list_actions_secrets, atualizados 2026-10-05/10-11) e são usados em .github/workflows/pr-checks.yml:495-496 e quote-to-sale-e2e.yml:82-83; docs/prod-readiness.md:895 registra run E2E verde com o usuário E2E. Rotação: docs/SECRETS_ROTATION.md:60 (`Pendente — mesma rotação`) e :110-112 (procedimento), sem periodicidade trimestral. ausente: `grep -n -i 'e2e@\\|rotação\\|conta e2e' docs/RUNBOOK.md` → 0 resultados. Role mínimo do usuário no Auth: não verificável (snapshot auth.md só traz agregados; nenhum MCP deste projeto Supabase disponível).| cético: `grep -n -i 'e2e@\|rotação\|conta e2e\|E2E_TEST' docs/RUNBOOK.md` → 0 resultados; docs/SECRETS_ROTATION.md:60,71 trata E2E_TEST_* mas com rotação 'Pendente' e periodicidade semestral (não trimestral), sem detalhar role mínimo do usuário.

### F1375 · Etapa 073 (CI): Subir coverage-baseline.json para valor real e meta +5 pp/trimestre

- **Tipo:** Doc/config
- **O que os docs afirmam:** Hoje 2,89%.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:151`
- **O que falta:** Atualizar baseline e registrar meta trimestral.
- **Evidência:** coverage-baseline.json:3-6 (lines 4.64, branches 3.72, functions 3.4, statements 4.57, medido 2026-09-28 — acima dos 2,89% do plano); scripts/check-coverage-ratchet.mjs:6-7 (falha se cair >0.05pp) rodado em pr-checks.yml:283 (`npm run coverage:ratchet`); package.json:24 (`coverage:baseline:update`). ausente: `grep -rn -i '5 pp\\|trimestre' coverage-baseline.json scripts/check-coverage-ratchet.mjs` → 0 resultados (meta +5 pp/trimestre não existe).| cético: coverage-baseline.json:3-6 mostra valores de 2026-09-28 (lines 4.64 etc.), sem meta de +5pp/trimestre; scripts/check-coverage-ratchet.mjs não referencia meta trimestral.

### F1377 · Etapa 079 (CI): Decidir e documentar modelo de deploy de edge functions (workflow vs manual via MCP)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Decisão de negócio: deploy-functions.yml em push main ou manual com evidência.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:160`
- **O que falta:** Alinhar docs/DEPLOYMENT.md com o que deploy.yml/apply-migration.yml já fazem de fato.
- **Evidência:** docs/DEPLOYMENT.md:15 e :50-57 registram 'Deploy **manual** via CLI' para edge functions (revisado 2026-10-18); porém .github/workflows/deploy.yml:131-154 faz `supabase functions deploy` da allowlist ACTIVE em tag/dispatch quando `SUPABASE_ACCESS_TOKEN` existe (secret existe desde 2026-09-28 — github_list_actions_secrets); docs/agentes/github-ci.md:60-66 descreve o deploy.yml como 'nunca atualizado' e tenta deploy 'se os secrets existirem'. Dois modelos coexistem sem decisão explícita; ausente: `grep -rli 'deploy-functions\\|modelo de deploy' docs/decisions docs/agentes` → 0 resultados.| cético: docs/DEPLOYMENT.md:15,50-57 ainda diz 'deploy manual via CLI'; porém .github/workflows/deploy.yml:1-30,131-154 documenta e executa deploy automatizado por allowlist em tag/workflow_dispatch quando SUPABASE_ACCESS_TOKEN existe — secret confirmado ao vivo (github_list_actions_secrets). Também exis…

### F1382 · Etapa 091 (CI): Trocar reviewers (deprecado) por assignees e remover label automated

- **Tipo:** Doc/config
- **O que os docs afirmam:** Trocar reviewers (deprecado) por assignees e remover label automated
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:175`
- **O que falta:** Remover a label 'automated' da linha 14.
- **Evidência:** .github/dependabot.yml:10-11 e :50-51 (`assignees: adm01-debug`); `grep -n reviewers .github/dependabot.yml` → 0 resultados (reviewers removido). Porém :14 ainda tem label `automated` no bloco npm.| cético: .github/dependabot.yml:10-11 e :50-51 usam assignees (sem reviewers); porém linha 14 ainda tem `- "automated"` nos labels do bloco npm.

### F1383 · Etapa 092 (CI): Auto-merge de patch/minor de devDeps via Dependabot nativo com regra no ruleset

- **Tipo:** Doc/config
- **O que os docs afirmam:** Não usar pull_request_target.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:176`
- **O que falta:** Restringir a patch/minor de devDependencies.
- **Evidência:** Auto-merge ativo: repo `allow_auto_merge: true` (github_get_repo); .github/workflows/dependabot-automerge.yml:11-13 usa `pull_request` (não `pull_request_target`, como pedido) e :27-34 roda `gh pr merge --auto --squash` para TODA PR do dependabot[bot], sem filtro de patch/minor nem de devDependencies; :36-76 varredura diária. Ruleset main-protection não tem regra específica para Dependabot (github_get_branch_rules).| cético: .github/workflows/dependabot-automerge.yml:11 usa `pull_request` (não pull_request_target); :27-34 `gh pr merge --auto --squash` roda para toda PR do dependabot[bot] sem filtro de update-type/dependency-type.

### F1385 · Etapa 096 (CI): Reescrever .github/workflows/README.md com tabela workflow × gatilho × gates × required × secrets × dono

- **Tipo:** Doc/config
- **O que os docs afirmam:** Reescrever .github/workflows/README.md com tabela workflow × gatilho × gates × required × secrets × dono
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:183`
- **O que falta:** Reescrever como tabela cobrindo os 27 workflows reais (contagem corrigida de 28 para 27).
- **Evidência:** .github/workflows/README.md:1-80 — formato por seções (`### workflow — descrição` + linha `Gatilhos:`), sem tabela; cobre 13 workflows enquanto `.github/workflows/` tem 28 .yml (faltam ex.: deploy.yml, apply-migration.yml, db-backup.yml, dependabot-automerge.yml, release-please.yml, main.yml); `grep -n -i 'required\\|secrets\\|dono' .github/workflows/README.md` → 0 linhas de conteúdo (só 'secrets scan' na :9).| cético: .github/workflows/README.md tem 12 seções `### ` documentadas (grep -c); o repo tem 27 arquivos .yml em .github/workflows/ (ls, não 28 como no veredito original — correção menor); não é tabela, e faltam ex. deploy.yml, apply-migration.yml, db-backup.yml, dependabot-automerge.yml, release-please.yml, main.yml, db-probe.yml, migrations-drift.yml, a11y-sweep.yml, ci-failure-alert.yml, dependabot-fix-lockfile.yml, dependency-review.yml, pr-review-sla.yml.

### F1387 · Etapa 098 (CI): Alinhar CLAUDE.md §7 (bun → npm) e CONTRIBUTING.md; remover comentários "etapa X do plano" dos YAML

- **Tipo:** Doc/config
- **O que os docs afirmam:** Histórico vai para docs/.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:185`
- **O que falta:** Remover o comentário 'Etapa 18' de cron-monitoring.yml:39.
- **Evidência:** CLAUDE.md contém só `@AGENTS.md`; `grep -rn 'bun run\\|bun install\\|bunx' CLAUDE.md AGENTS.md CONTRIBUTING.md` → 0 resultados; CONTRIBUTING.md:14,42-43 usa `npm run test`/`npm run test:e2e`. Porém .github/workflows/cron-monitoring.yml:39 ainda tem comentário `# Etapa 18: nunca executa em PRs de fork` (`grep -c -i etapa .github/workflows/*.yml` → só esse arquivo, 1 ocorrência).| cético: CLAUDE.md contém só '@AGENTS.md'; `grep -rn 'bun run\|bun install\|bunx' CLAUDE.md AGENTS.md CONTRIBUTING.md` → 0 resultados; porém .github/workflows/cron-monitoring.yml:39 ainda tem `# Etapa 18: nunca executa em PRs de fork` — único hit de 'etapa' em todos os workflows (grep -n -i etapa .github/workflows/*.yml confirma só essa linha).

### F1388 · Etapa 099 (CI): CODEOWNERS cobrindo .github/workflows/ e supabase/migrations/ com require_code_owner_review

- **Tipo:** Doc/config
- **O que os docs afirmam:** Bloqueia merge de agente sem revisão humana nesses paths.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:186`
- **O que falta:** Dono ativar require_code_owner_review no ruleset e provisionar @promo-ops.
- **Evidência:** .github/CODEOWNERS:16-22 cobre `/supabase/migrations/`, `/supabase/functions/` e `/.github/workflows/` (@adm01-debug @promo-ops; :5-7 nota que @promo-ops ainda precisa ser provisionado). GitHub API github_get_branch_rules main → `require_code_owner_review: false`, `required_approving_review_count: 0`.| cético: .github/CODEOWNERS:16-22 cobre /supabase/migrations/, /supabase/functions/ e /.github/workflows/ (@adm01-debug @promo-ops); github_get_branch_rules (live) → require_code_owner_review:false, required_approving_review_count:0.

### F1389 · Etapa 10 do plano: Criar scorecard de prontidão real

- **Tipo:** Doc/config
- **O que os docs afirmam:** Substituir “10/10” por gates objetivos deste documento. Saída esperada: painel baseline vermelho/amarelo/verde. Gate: nenhum.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:666-666`
- **O que falta:** Transformar em scorecard com semáforo vermelho/amarelo/verde regenerável por script.
- **Evidência:** docs/prod-readiness.md:1-18 (auditoria 2026-11-12 com tabela Resumo área × total × OK × BLOQUEADO para workflows, rotas, edges, tabelas, integrações) e :1049-1062 (Fechamento com 9 itens OK/BLOQUEADO com prova) — substitui o '10/10' por gates objetivos; porém é snapshot binário OK/BLOQUEADO, sem painel vermelho/amarelo/verde (`grep -n -i 'vermelho\\|amarelo\\|verde\\|🔴\\|🟡\\|🟢' docs/prod-readiness.md` → 0 resultados) e sem regeneração automática; docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:128 marca a etapa 10 como 🔵 'embrião'.| cético: docs/prod-readiness.md:1-18 tem tabela Resumo área×total×OK×BLOQUEADO (ex.: Workflows 26 total, 25 OK, 1 BLOQUEADO) substituindo o '10/10'; `grep -n -i 'vermelho\|amarelo\|verde\|🔴\|🟡\|🟢\|scorecard' docs/prod-readiness.md` só retorna ocorrências de '❌'/'OK' em tabelas de conteúdo, nenhum semáforo de 3 cores nem a palavra scorecard.

### F1392 · Etapa 13 do plano: Registrar fingerprints dos projetos

- **Tipo:** Doc/config
- **O que os docs afirmam:** Project ref, região, versão Postgres/PostgREST, schemas e owners. Saída esperada: inventário canônico. Gate: nenhum.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:672-672`
- **O que falta:** Documento único de inventário (ref, região us-east-2, versões Postgres/PostgREST/GoTrue/Storage, schemas, owners) dos projetos, resolvendo a contradição de região.
- **Evidência:** Fingerprints existem dispersos: supabase/.temp/project-ref (usyxfpqlsspldubptrdl), supabase/.temp/postgres-version (17.6.1.155), rest-version (v14.15), gotrue-version (v2.195.0), storage-version (v1.69.0), pooler-url (aws-0-us-east-2); docs/estado/IDENTIDADE_BANCO_2026-09-13.md:11-15 identifica os 3 refs e papéis; docs/estado/11_DADOS_BANCO.md:5 PostgreSQL 17.6. Não há inventário canônico único; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:30 marca etapa 13 como P e aponta região contraditória (sa-east-1 vs us-east-2 em VALIDACAO_SINCRONIA_GITHUB_SUPABASE_2026-09-10.md:7).| cético: Fingerprints existem dispersos: supabase/.temp/project-ref = usyxfpqlsspldubptrdl, postgres-version = 17.6.1.155, rest-version = v14.15, pooler-url host aws-0-us-east-2; docs/agentes/banco-e-mcp.md:7-13 tabela de identidade só com ref/URL/MCP, sem região/versões/schemas/owners. Nen…

### F1393 · Etapa 14 do plano: Reconciliar referências de projeto

- **Tipo:** Doc/config
- **O que os docs afirmam:** Resolver config.toml, .temp, index.html, envs, scripts e CI que hoje apontam para três refs. Saída esperada: matriz ambiente→ref. Gate: decisão de topologia.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:673-673`
- **O que falta:** Corrigir o default em scripts/verify-dispatcher-request-id.sh:18 e publicar a matriz ambiente (local/preview/produção/Vercel) → ref/URL/variáveis.
- **Evidência:** Referências reconciliadas para usyxf: supabase/config.toml:1, supabase/.temp/project-ref, index.html:45-46, src/integrations/supabase/env.ts:5, .github/workflows/deploy.yml:148 (grep de hosts .supabase.co em src/.github/config/index.html → só usyxfpqlsspldubptrdl, 5 ocorrências; rapjsw/saejq → 0 em src e .github). Pendente: scripts/verify-dispatcher-request-id.sh:18 ainda usa DEFAULT_BASE_URL='https://saejqkojleeaxzrslzfg.supabase.co/functions/v1' (ref do Lovable). Matriz ambiente→ref não existe: docs/agentes/banco-e-mcp.md:9-11 só lista o projeto único; .github/ENVIRONMENTS.md trata só do environment pr-preview.| cético: Refs reconciliadas em config/front/CI para usyxf, mas scripts/verify-dispatcher-request-id.sh:18 ainda tem DEFAULT_BASE_URL='https://saejqkojleeaxzrslzfg.supabase.co/functions/v1'. Matriz ambiente→ref ausente: docs/agentes/banco-e-mcp.md:7-13 lista só o projeto único, …

### F1396 · Etapa 17 do plano: Isolar toolchains Node/Bun/Deno

- **Tipo:** Doc/config
- **O que os docs afirmam:** Impedir que Deno altere node_modules do npm; fixar versões iguais às do CI. Saída esperada: setup reproduzível. Gate: nenhum.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:676-676`
- **O que falta:** Pinar a versão do Deno no repo e adicionar "nodeModulesDir": "none" em deno.json.
- **Evidência:** Node fixado e igual ao CI: .nvmrc = 22; package.json:188-190 engines node >=22.0.0; pr-checks.yml node-version '22' em 10 jobs (linhas 81,104,182,210,235,...). Bun removido (commit a24228771 2026-09-03: 'bun.lock/bun.lockb removidos e ignorados'; ls raiz → só deno.lock e package-lock.json). Deno: deno.json em formato Deno 2 com lint/fmt restritos a supabase/functions, mas versão só pinada nos workflows (deno-version: v2.9.x em 9 workflows, ex. pr-checks.yml:308), sem arquivo de versão no repo; ausente: grep nodeModulesDir deno.json → 0 resultados (nenhuma proteção explícita de node_modules).| cético: Node fixado: .nvmrc presente, package.json:188-190 engines node >=22.0.0. Sem bun.lock/bun.lockb na raiz (ls → só deno.lock e package-lock.json). deno.json (lido inteiro) só tem tasks/lint/fmt: sem nodeModulesDir e sem versão do Deno; ausente: ls -a \| grep dvmrc → 0.

### F1397 · Etapa 18 do plano: Escolher package manager canônico

- **Tipo:** Doc/config
- **O que os docs afirmam:** Validar plataformas e decidir package-lock ou Bun; não apagar locks ainda. Saída esperada: ADR e CI piloto. Gate: aprovação do lote de limpeza.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:677-677`
- **O que falta:** ADR-011 registrando npm + package-lock.json como canônico e a remoção do Bun.
- **Evidência:** Decisão tomada e aplicada: commit a24228771 (2026-09-03) 'lockfile único: package-lock.json; bun.lock/bun.lockb removidos e ignorados… CONTRIBUTING/CHANGELOG atualizados (npm canônico)'; AGENTS.md §6 'lockfile package-lock.json'; CI usa npm ci (.github/workflows/pr-checks.yml:109,215,240); ls raiz → sem bun.lock/bun.lockb. Ausente: ADR formal — ls docs/decisions → ADR-001..ADR-010, nenhum sobre package manager (grep -il 'package manager\|bun' docs/decisions → 0).| cético: Decisão aplicada: só package-lock.json na raiz, sem bun.lock (ls -a). ADR ausente: ls docs/decisions → ADR-001..ADR-010 (rbac, react-query, rls, circuit-breaker, idempotency, request-id, log-retention, anon-secdef, session-storage, service-layer, webauthn), nenhum sobre package manager.

### F1401 · Etapa 27 (Graphify): Avaliar enriquecimento semântico opcional

- **Tipo:** Doc/config
- **O que os docs afirmam:** Comparar com baseline AST; registrar provedor/custo/autorização antes de qualquer chamada externa.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:265-270`
- **O que falta:** Registrar em docs/graphify/ a decisão formal (provedor/custo/autorização ou dispensa) e garantir AST-only técnico nos hooks.
- **Evidência:** Semântica permanece desabilitada por política: docs/graphify/README.md:75 ('Não use … modo semântico … sem a etapa correspondente'), docs/graphify/EXECUCAO_LOTE_A_2026-09-11.md:52, docs/agentes/contexto-gerado.md:21 ('graphify update . (AST-only, sem custo de API)'). Não há decisão final documentada: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:161 etapa 27 PENDENTE 'falta decisão final documentada'; a skill vendor .claude/skills/graphify/SKILL.md:155-166 ainda descreve extração semântica via Gemini se GEMINI_API_KEY existir (sem bloqueio técnico).| cético: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:161 etapa 27 PENDENTE 'falta decisão final documentada'. Semântica desligada só por orientação: docs/agentes/contexto-gerado.md:21 'graphify update . (AST-only, sem custo de API)'.

### F1402 · Etapa 28 (Graphify): Montar matriz de funcionalidades e ligações

- **Tipo:** Doc/config
- **O que os docs afirmam:** Requisito→rota→componente→hook→serviço→Edge/RPC→entidade→teste com estados.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:272-277`
- **O que falta:** Matriz requisito→rota→componente→hook→serviço→Edge/RPC→entidade→teste com coluna de estado em docs/graphify/, ou declaração formal de que o índice substitui a etapa.
- **Evidência:** Em docs/graphify/ não há matriz: grep -ril 'matriz funcional\|matriz de funcionalidades' docs/graphify → só REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:162 (etapa 28 PENDENTE). Existe equivalente gerado fora do Graphify: branch contexto docs/contexto/codigo/rotas.json (urls, menu, arquivo, hooks, tabelas, edges), testes.json e inventario/estado/*.json (docs/agentes/contexto-gerado.md:8-13 'rotas → menu → hooks → tabelas, edges'), mas sem os estados exigidos ('referência comprovada', 'ligação não resolvida', 'teste ausente', 'runtime não verificado').| cético: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:162 etapa 28 PENDENTE. O índice gerado (scratchpad contexto/docs/contexto/codigo/INDEX.md, rotas.json, testes.json) tem rota→hook→tabela→edge, mas grep -iE 'teste ausente\|não resolv' INDEX.md → 0, ou seja sem os estados exigidos.

### F1405 · Etapa 34 (Graphify): Avaliar interface MCP local e coexistência com Husky

- **Tipo:** Doc/config
- **O que os docs afirmam:** Verificar suporte MCP na versão pinada; hook opt-in respeitando core.hooksPath.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:316-321`
- **O que falta:** Registrar decisão formal MCP (dispensado) e hook (adotado, opt-out) com teste de que falha do graphify não quebra os hooks Husky.
- **Evidência:** Hook: .husky/post-checkout:2-4 ('Installed by: graphify hook install') e .husky/post-commit instalados; Husky preservado (.husky/commit-msg, pre-commit presentes); opt-out via GRAPHIFY_SKIP_HOOK=1 (docs/agentes/contexto-gerado.md:28); .claude/settings.json:9,19 usam 'graphify hook-guard'. MCP: ausente — ls .mcp.json → não existe; nenhum servidor MCP graphify; nenhum endpoint público. Falta decisão formal: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:168 etapa 34 PENDENTE; hook é opt-out e não opt-in como o plano pedia.| cético: .husky/post-commit:1-4 'Installed by: graphify hook install' (hook adotado, opt-out via GRAPHIFY_SKIP_HOOK=1 em docs/agentes/contexto-gerado.md:28); ausente: ls .mcp.json → não existe. docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:168 etapa 34 PENDENTE 'nem decisão formal separada'.

### F1409 · Etapa 48 (Graphify): Finalizar runbook, incidentes e rollback

- **Tipo:** Doc/config
- **O que os docs afirmam:** Bootstrap, atualização, consulta, autorização de catálogo, incidente de vazamento, rollback.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:420-425`
- **O que falta:** Seções de incidente de vazamento, rollback de versão e ensaio de desinstalação preservando Husky, com evidência.
- **Evidência:** docs/graphify/README.md:14,73-81 documenta bootstrap (uv tool install graphifyy==0.9.48), limites (--allow-large-scope, --force) e bloqueio do catálogo. ausente: grep -iE 'runbook\|rollback\|incidente' docs/graphify → só REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:182 (etapa 48 PARCIAL: 'faltam ensaios de incidente, recuperação e restauração').| cético: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:182 etapa 48 PARCIAL 'README documenta bootstrap/limites; faltam ensaios de incidente, recuperação e restauração'; grep -rliE 'rollback\|runbook' docs/graphify → só a própria REVISAO.

### F1412 · Etapa 57: .lighthouserc.json sem url e budgets calibrados

- **Tipo:** Doc/config
- **O que os docs afirmam:** Alinhar com #189.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:109`
- **O que falta:** Remover a chave url de .lighthouserc.json:4.
- **Evidência:** Budgets calibrados: .lighthouserc.json:10-19 (performance minScore 0.45, FCP 5500, LCP 8500 etc.) via PR #189 'budgets Lighthouse realistas' mergeada 2026-10-02. Pendente: .lighthouserc.json:4 ainda tem "url": ["http://localhost:5173"] junto com "staticDistDir": "./dist" (linha 5); upload.target segue 'temporary-public-storage' (linha 25, etapa 58).| cético: .lighthouserc.json:4 ainda tem "url": ["http://localhost:5173"] junto de "staticDistDir": "./dist" (linha 5); budgets calibrados nas linhas 10-19.

### F1414 · Etapa 67 do plano: Criar os três buckets faltantes

- **Tipo:** Doc/config
- **O que os docs afirmam:** Definir policies, limites, MIME, retenção e antivírus para call-recordings, quote-pdfs e report-snapshots. Saída esperada: testes por role. Gate: autorização Storage.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:741-741`
- **O que falta:** Testes de acesso por role para os 3 buckets, retenção ou expurgo dos objetos e decisão sobre antivírus.
- **Evidência:** Buckets existem no banco real (snapshot 2026-11-20 docs/contexto/supabase/storage.md): call-recordings (privado, 100 MB, MIME áudio/vídeo), quote-pdfs (privado, 20 MB, application/pdf), report-snapshots (privado, 20 MB, json/csv). Policies em storage.objects (policies.md:1028-1038): call-recordings SELECT/INSERT/DELETE por dono ou admin/manager; quote-pdfs INSERT/UPDATE service_role e SELECT/DELETE dono; report-snapshots só SELECT dono/admin. Testes existentes verificam limites/MIME: supabase/tests/canonical_post_migration_assertions.sql:152-172; tests/migrations/canonical_hardening_contract_test.ts:142-157 (texto da migration). Ausente: testes por role (grep -iE 'set role\|request.jwt' supabase/tests/*.sql com storage → 0 resultados); retenção e antivírus (grep -iE 'retention\|antiv\|clamav' em migrations/docs/DATA_RETENTION.md filtrando bucket → 0 resultados relevantes).| cético: Banc…

### F1417 · Etapa 91 do plano: Publicar manifesto de candidatos

- **Tipo:** Doc/config
- **O que os docs afirmam:** Listar hash, tamanho, owner, último uso e motivo para cada arquivo/objeto, sem deletar. Saída esperada: checklist aprovável. Gate: nenhum.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:774-774`
- **O que falta:** Adicionar hash sha256, owner e último uso por item; marcar bun.lock/bun.lockb/deno.lock como resolvidos; incluir supabase/.temp.
- **Evidência:** docs/auditoria/CANDIDATOS_DE_LIMPEZA_2026-08-26.md:9-15 lista 5 candidatos com colunas Item| Tamanho \| Evidência \| Classificação proposta \| Ação pendente (deno.lock, supabase/.temp/cli-latest, graphify-out/, supabase/functions/graphify-out/, bun.lockb). Faltam hash, owner e último uso exigidos pela etapa (AUDITORIA_EXAUSTIVA_2026-08-26:774). Itens já resolvidos sem atualizar o manifesto: bun.lockb removido em 50572ad83, bun.lock em a24228771, deno.lock versionado (git ls-files). \| cético: docs/auditoria/CANDIDATOS_DE_LIMPEZA_2026-08-26.md:8-14 tabela com colunas Item \| Tamanho \| Evidência \| Classificação proposta \| Ação pendente (5 itens) — sem hash, owner nem último uso. Itens desatualizados: bun.lockb (linha 14) não está mais versionado (git ls-files \| grep -E 'bun\|yarn' → 0; só deno.lock e package-lock.json).

### F1420 · Etapa 94 do plano: Limpar artefatos de tooling

- **Tipo:** Doc/config
- **O que os docs afirmam:** Tratar bundle-stats, supabase/.temp e manifests stale, preservando geração automatizada. Saída esperada: redução mensurada do Git. Gate: aprovação nominal de arquivos.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:777-777`
- **O que falta:** git rm -r --cached supabase/.temp + regra em .gitignore (ou decisão documentada) e registrar a redução no manifesto.
- **Evidência:** Commit a24228771 (2026-09-03, 'chore(config): consolida CI, lockfile único e remove artefatos mortos') removeu bundle-stats/stats.html (-4950), bundle-stats/stats.json (-281560), deployed.txt (-10), local.txt (-169), bun.lock (-3529): 291.036 deleções (redução mensurada); CHANGELOG.md:186. Porém supabase/.temp segue versionado: git ls-files → 8 arquivos (gotrue-version, linked-project.json, pooler-url, postgres-version, project-ref, rest-version, storage-migration, storage-version) e ausente: grep -n temp .gitignore → 0.| cético: bundle-stats/, deployed.txt, local.txt fora do Git (removidos em a24228771, conforme verificador). supabase/.temp segue versionado: git ls-files supabase/.temp → 8 arquivos (gotrue-version, linked-project.json, pooler-url, postgres-version, project-ref, rest-version, storage-migration, storage-version); ausente: grep -n temp .gitignore → 0.

### F1421 · Etapa 95 do plano: Normalizar locks e documentação histórica

- **Tipo:** Doc/config
- **O que os docs afirmam:** Manter lock canônico e mover alegações antigas para history com cabeçalho de validade. Saída esperada: onboarding/CI reproduzível. Gate: aprovação nominal.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:778-778`
- **O que falta:** Criar docs/history/ ou cabeçalho de validade/superseded nos docs de 08–09/2026 contraditos pelo estado atual.
- **Evidência:** Lock canônico feito: git ls-files mostra só package-lock.json e deno.lock; bun.lock removido em a24228771, bun.lockb em 50572ad83; CONTRIBUTING.md:9 ('npm ci canônico'), README.md:9, AGENTS.md §6 (lockfile package-lock.json). Documentação histórica NÃO normalizada: ausente: ls docs/history → No such file; find docs -type d -iname '_hist_' → 0; grep -rl 'Válido até\\|Validade:\\|Documento histórico' docs → só docs/agentes/branches-encerradas-261117.md. Docs antigos (docs/auditoria, docs/execucao de 08/2026) seguem sem cabeçalho de validade.| cético: Lock canônico: git ls-files → apenas package-lock.json e deno.lock. Documentação histórica não normalizada: ls docs/history → No such file or directory; docs/execucao/STATUS_100_ETAPAS_2026-08-30.md último commit 2026-08-31 sem cabeçalho de validade.

### F1423 · Etapa 98: .github/workflows/README.md sincronizado (edge-functions-input-validation do #195; CodeQL em PR) com check de sincronia

- **Tipo:** Doc/config
- **O que os docs afirmam:** README dos workflows alinhado ao estado real.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:170`
- **O que falta:** Documentar os 15 workflows faltantes (inclusive edge-functions-input-validation.yml), citar CodeQL em PR e criar check de sincronia ligado ao pr-checks.yml.
- **Evidência:** .github/workflows/README.md documenta 11 workflows (linhas 8-68: pr-checks, cron-monitoring, edge-functions-bundle, edge-functions-request-id, quote-to-sale-e2e, qa-exhaustive, graphify, codeql, contexto, contexto-testes, inventario-estado-semanal, types-sync) de 26 .yml existentes; 15 não documentados, incluindo edge-functions-input-validation.yml, deploy.yml, migrations-drift.yml, db-backup.yml, main.yml, release-please.yml (loop grep sobre ls .github/workflows/_.yml). README.md:47-48 descreve CodeQL sem citar que roda em PR (codeql.yml:11 on.pull_request). Check de sincronia: ausente: grep -rln 'workflows/README' scripts/ .github/workflows/_.yml .husky/ → 0.| cético: ls .github/workflows/*.yml → 27 arquivos; loop grep do nome no .github/workflows/README.md → 15 ausentes (a11y-sweep, apply-migration, automation-local, ci-failure-alert, db-backup, db-probe, dependabot-automerge, depend…

### F1424 · Etapa 99: npm run ci local espelhando required checks (deno lint, request-id, lockfile)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Hoje faltam deno lint, request-id e lockfile.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:171`
- **O que falta:** Incluir no script ci: deno lint (deno task lint:functions), lint de request-id e git diff --exit-code de package-lock.json/deno.lock.
- **Evidência:** package.json:58 "ci": "npm run lint && npm run typecheck && npm run security:secrets && npm run graphify:test && npm run test:coverage && npm run build && node scripts/check-bundle-budget.mjs" — sem deno lint, sem lint de request-id, sem checagem de lockfile. No CI esses passos existem: pr-checks.yml:290-319 (job 'Edge Functions Lint (deno)': git diff --exit-code deno.lock + deno lint) e .github/workflows/edge-functions-request-id.yml. deno.json:5 tem task lint:functions mas não é chamada pelo script ci.| cético: package.json:58 "ci": "npm run lint && npm run typecheck && npm run security:secrets && npm run graphify:test && npm run test:coverage && npm run build && node scripts/check-bundle-budget.mjs" — sem deno lint, request-id ou checagem de lockfile.

### F1425 · Etapa canônica 26/08 nº 10: Scorecard de prontidão real (substituir "10/10")

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 10 (plano 26/08, matriz de status 30/08, estado 🔵): painel baseline vermelho/amarelo/verde; esta matriz é o embrião.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:128-128`
- **O que falta:** Atualizar a matriz ou declará-la superseded por docs/prod-readiness.md e consolidar scorecard único com semáforo.
- **Evidência:** docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:115-262 traz matriz com estado por etapa (🔶/🔒/⬜/🔵) para as 100 etapas canônicas; linha 128 declara 'Esta matriz é o embrião do scorecard'. Última alteração do arquivo: git log -1 → 2026-08-31 (não atualizado desde). Scorecard mais recente e real por área: docs/prod-readiness.md (2026-11-12; git log → 2026-11-14) com tabela total/OK/BLOQUEADO para workflows (26/25/1), rotas (179/125/54), edge functions (171/98/73), tabelas (405/403/2), integrações (18/7/11). Não há painel vermelho/amarelo/verde consolidado nem atualização da matriz 1–100.| cético: docs/execucao/STATUS_100_ETAPAS_2026-08-30.md existe (matriz por etapa), último commit Mon Aug 31 2026 (git log -1); docs/prod-readiness.md existe como scorecard mais recente por área. Nenhum painel consolidado vermelho/amarelo/verde atualizado.

### F1427 · Etapa canônica 26/08 nº 13: Registrar fingerprints dos projetos

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 13 (plano 26/08, matriz de status 30/08, estado 🔒): ref, região, Postgres/PostgREST, schemas, owners; inventário canônico.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:136-136`
- **O que falta:** Seção 'Fingerprint' única em docs/agentes/banco-e-mcp.md com ref, região, Postgres 17.6.1.155, PostgREST v14.15, GoTrue, schemas expostos e owners.
- **Evidência:** Ref/URL/dashboard registrados em docs/agentes/banco-e-mcp.md:9-11 e IDENTIDADE_BANCO_2026-09-13.md §Veredito (3 refs com papel). Região só em docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:11 (sa-east-1); versão Postgres só em docs/agentes/replay-do-repo-261117.md:195 ('Produção roda 17.6'); PostgREST/schemas/owners: ausente: grep -rn -i 'PostgREST [0-9v]\\|região' docs/agentes/*.md docs/estado/IDENTIDADE_BANCO_2026-09-13.md → 0; snapshot project-config.md e edge-functions.md: '_Management API desabilitada_'. Não há inventário canônico único.| cético: Ref/URL em docs/agentes/banco-e-mcp.md:9-11. Fingerprints espalhados: supabase/.temp/postgres-version = 17.6.1.155 e supabase/.temp/rest-version = v14.15 (lidos), região só em STATUS_100_ETAPAS_2026-08-30.md:11; sem seção de inventário canônico (schemas, owners, PostgREST) em banco-e-mcp.md.

### F1428 · Etapa canônica 26/08 nº 14: Reconciliar referências de projeto (config.toml, .temp, index.html, envs, scripts, CI)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 14 (plano 26/08, matriz de status 30/08, estado 🔶): matriz ambiente→ref; aguarda decisão de topologia.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:137-137`
- **O que falta:** Corrigir scripts/verify-dispatcher-request-id.sh:18-22 para o ref canônico sem chave embutida e registrar matriz ambiente→ref.
- **Evidência:** Apontam ao ref canônico: supabase/config.toml:1, index.html:45-46, src/integrations/supabase/env.ts:5, .env.example:10-12, supabase/.temp/project-ref e linked-project.json, .github/workflows/deploy.yml, db-probe.yml, db-backup.yml (grep usyxfpqlsspldubptrdl). Divergência viva: scripts/verify-dispatcher-request-id.sh:18 DEFAULT_BASE_URL='https://saejqkojleeaxzrslzfg.supabase.co/functions/v1' (projeto do Lovable) e linha 22 com anon key desse projeto embutida. Referências a rapjswienfhkobhlamxb fora de docs são históricas/corretivas (supabase/migrations/20260903000002_fix_cron_project_ref.sql, scripts/inventario/gerar-banco.mjs:107 como comentário de guarda). Não existe 'matriz ambiente→ref' além de IDENTIDADE_BANCO §Veredito.| cético: scripts/verify-dispatcher-request-id.sh:18 DEFAULT_BASE_URL="https://saejqkojleeaxzrslzfg.supabase.co/functions/v1" e :22 ANON_KEY default com JWT ref saej…

### F1429 · Etapa canônica 26/08 nº 17: Isolar toolchains Node/Bun/Deno

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 17 (plano 26/08, matriz de status 30/08, estado ⬜): Deno não altera node_modules; versões = CI; setup reproduzível.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:140-140`
- **O que falta:** Alinhar automation-local.yml:35 a .nvmrc, fixar versão exata do Deno e documentar em CONTRIBUTING.md.
- **Evidência:** .nvmrc = 22; package.json:188-190 engines.node '>=22.0.0'; 17 workflows com node-version '22' e 3 com node-version-file .nvmrc (contexto.yml:132 etc.), mas .github/workflows/automation-local.yml:35 usa node-version '24' (divergente). Deno: 9 workflows com deno-version 'v2.9.x' (faixa, não pin exato); deno.json (lint/fmt/tasks) não fixa versão nem nodeModulesDir. Bun: ausente: grep -rn bun .github/workflows/*.yml → 0 (toolchain removida). Sem .tool-versions/.node-version.| cético: .github/workflows/automation-local.yml:35 node-version: '24' (diverge do .nvmrc 22); deno-version v2.9.x (faixa) em cron-monitoring.yml:49, dependabot-fix-lockfile.yml:35, deploy.yml:99.

### F1430 · Etapa canônica 26/08 nº 18: Escolher gerenciador de pacotes canônico

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 18 (plano 26/08, matriz de status 30/08, estado ⬜): package-lock vs Bun; não apagar locks ainda; ADR e CI piloto.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:141-141`
- **O que falta:** ADR registrando npm + package-lock.json como canônico (e deno.lock para Deno).
- **Evidência:** Único lock npm: git ls-files → package-lock.json (+ deno.lock para Deno); bun.lock removido em a24228771 (CHANGELOG.md:184), bun.lockb em 50572ad83; yarn.lock inexistente; CONTRIBUTING.md:9 e README.md:9/22 declaram npm/package-lock.json canônico; CI usa npm ci (pr-checks.yml:109,215,240...). ADR não existe: ls docs/decisions → ADR-001…010 (nenhum sobre gerenciador de pacotes); ausente: grep -rli 'package-lock\\|bun\\|gerenciador de pacotes' docs/decisions → 0.| cético: Lock único: git ls-files → package-lock.json (+ deno.lock). ADR ausente: ls docs/decisions → ADR-001…ADR-010 (11 arquivos), nenhum sobre gerenciador de pacotes.

### F1431 · Etapa canônica 26/08 nº 2: Congelar deploys destrutivos

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 2 (plano 26/08, matriz de status 30/08, estado 🔶): migrations, deleções, grants, deploy não emergencial; saída: janela de mudança registrada.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:120-120`
- **O que falta:** Documento de janela/congelamento em docs/execucao/ ou declarar a etapa superseded por AGENTS.md §5.8.
- **Evidência:** Não há registro de janela de mudança: grep -rn -i 'janela de mudança\\|congelamento\\|freeze' docs/estado docs/execucao docs/agentes AGENTS.md → só docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:120 (etapa pendente, 'Decisão do operador'). Existe governança substituta: ruleset main-protection ativo (rules pull_request, required_status_checks 'CI Gate', deletion, non_fast_forward; bypass_actors []) e AGENTS.md §5.8 (DDL/migration, CI, segredos, Dockerfile ficam para o dono).| cético: Sem registro de janela de mudança fora de STATUS_100_ETAPAS_2026-08-30.md:120; governança substituta em AGENTS.md §5.8 e ruleset main-protection ativo (gh api lido nesta sessão).

### F1432 · Etapa canônica 26/08 nº 3: Confirmar a função de cada projeto (ADR de topologia)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 3 (plano 26/08, matriz de status 30/08, estado 🔶): origem=catálogo? destino=CRM? réplica?; saída: ADR de topologia.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:121-121`
- **O que falta:** ADR de topologia formalizando IDENTIDADE_BANCO_2026-09-13 e destino do projeto rapjswienfhkobhlamxb.
- **Evidência:** ADR de topologia ausente: ls docs/decisions → ADR-001…010 (rbac, react-query, rls, circuit-breaker, idempotency, request-id, log-retention, anon-executable, session-storage, service-layer, webauthn); grep -rli topologia docs/decisions → 0. Decisão de fato documentada em docs/estado/IDENTIDADE_BANCO_2026-09-13.md §Veredito (usyxf = canônico; rapjs = antigo com functions ainda publicadas; saejq = Lovable) e AGENTS.md §7. docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:21 confirma estado 'P' e aponta a falta do ADR.| cético: ls docs/decisions → ADR-001…ADR-010, nenhum de topologia; ausente: grep -rli topologia docs/decisions → 0. Decisão de fato em docs/estado/IDENTIDADE_BANCO_2026-09-13.md:13.

### F1433 · Etapa canônica 26/08 nº 91: Publicar manifesto de candidatos a remoção

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 91 (plano 26/08, matriz de status 30/08, estado ⬜): hash, tamanho, owner, último uso, motivo; sem deletar; checklist aprovável.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:256-256`
- **O que falta:** Idem F1417 e versionar como docs/execucao/manifesto-candidatos-<data>.md.
- **Evidência:** ausente: find docs -iname 'manifesto-candidatos*' → 0. Equivalente parcial: docs/auditoria/CANDIDATOS_DE_LIMPEZA_2026-08-26.md:9-15 (5 itens com tamanho, evidência, classificação e ação pendente; sem hash, owner, último uso), não versionado em docs/execucao/. Itens já resolvidos sem atualizar o manifesto: bun.lock (a24228771), bun.lockb (50572ad83).| cético: ausente: find docs -iname '_manifesto_' → só docs/ENGINEERING_MANIFESTO.md (não relacionado). Equivalente parcial: docs/auditoria/CANDIDATOS_DE_LIMPEZA_2026-08-26.md:8-14 sem hash/owner/último uso.

### F1434 · Etapa canônica 26/08 nº 94: Limpar artefatos de tooling (bundle-stats, supabase/.temp, manifests stale)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 94 (plano 26/08, matriz de status 30/08, estado 🔶): redução mensurada do Git.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:259-259`
- **O que falta:** Remover supabase/.temp do índice + .gitignore (ou decisão documentada) e registrar a redução mensurada.
- **Evidência:** bundle-stats/, deployed.txt e local.txt fora do Git desde a24228771 (2026-09-03; 291.036 deleções; CHANGELOG.md:186; ls bundle-stats → No such file; git ls-files| grep deployed.txt → 0). supabase/.temp ainda versionado: git ls-files → supabase/.temp/{gotrue-version,linked-project.json,pooler-url,postgres-version,project-ref,rest-version,storage-migration,storage-version}; último commit que o tocou: b722848dd; ausente: grep -n temp .gitignore → 0. \| cético: git ls-files supabase/.temp → 8 arquivos ainda versionados; ausente: grep -n temp .gitignore → 0. bundle-stats/deployed.txt/local.txt já fora do Git.

### F1435 · Etapa canônica 26/08 nº 95: Normalizar locks e documentação histórica

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 95 (plano 26/08, matriz de status 30/08, estado 🔶): lock canônico; alegações antigas → history com validade.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:260-260`
- **O que falta:** Idem F1421.
- **Evidência:** Lock único: git ls-files → package-lock.json e deno.lock apenas; bun.lock/bun.lockb removidos (a24228771, 50572ad83); README.md:9, CONTRIBUTING.md:9, AGENTS.md §6. Docs históricas não marcadas: ls docs/history → inexistente; grep -rl 'Válido até\\|Validade:\\|Documento histórico\\|OBSOLETO' docs → só docs/agentes/branches-encerradas-261117.md; STATUS_100_ETAPAS_2026-08-30.md (último commit 2026-08-31) e auditorias de 08/2026 seguem sem cabeçalho de validade.| cético: git ls-files → só package-lock.json e deno.lock; ls docs/history → inexistente; docs de 08/2026 sem cabeçalho de validade.

### F1436 · Exceção por linha `// data-layer-ok` no ratchet da camada de dados

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE e ADR-010: comentário `// data-layer-ok <motivo>` isenta uma linha do check de camada de dados.
- **Fontes:** `docs/ARCHITECTURE.md:57-57`
- **O que falta:** Ligar npm run check:data-layer ao pr-checks.yml (ou ao script ci); corrigir as violações atuais e limpar entradas obsoletas de scripts/baselines/data-layer.txt para o check passar; fazer o script exigir texto de motivo após '// data-layer-ok'.
- **Evidência:** O marcador é reconhecido: scripts/check-data-layer.mjs:40 OK_COMMENT='data-layer-ok' e :69 'if (line.includes(OK_COMMENT)) return;' (doc em :15 e :99). Porém o ratchet que ele isenta não roda em nenhum gate: ausente: grep -rn 'check-data-layer\\|check:data-layer' .github/ .husky → 0 resultados (só package.json:37); package.json:58 (script ci) e lint-staged package.json:191-196 não o chamam; scripts/automation.config.json:163-166 registra triggers ['manual'] e 'O dispatcher não executa esta operação'. Executado em main: node scripts/check-data-layer.mjs → exit=1 (ratchet já violado, nada impede). docs/ARCHITECTURE.md:56 diz 'Enforced por npm run check:data-layer', falso hoje. O script não exige o <motivo> que docs/decisions/ADR-010-service-layer.md:63 pede (só includes do marcador). Uso atual: grep -rn 'data-layer-ok' src/ → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1440 · Fingerprints dos projetos (região única)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 13 P: supabase/.temp/*-version; região contraditória (sa-east-1 vs us-east-2).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:30`
- **O que falta:** Corrigir STATUS_100_ETAPAS_2026-08-30.md:11 para us-east-2, atualizar/regerar supabase/.temp/*-version (ou parar de versioná-los) e registrar fingerprints atuais (Postgres 17.12, região us-east-2, gotrue/rest) num único lugar canônico, ex.: docs/agentes/banco-e-mcp.md.
- **Evidência:** supabase/.temp/postgres-version:1 (17.6.1.155), supabase/.temp/project-ref:1 (usyxfpqlsspldubptrdl), supabase/.temp/pooler-url:1 (aws-0-us-east-2.pooler.supabase.com) — 8 arquivos rastreados (git ls-files supabase/.temp). Contradição de região persiste: docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:11 diz `sa-east-1`; docs/auditoria/VALIDACAO_SINCRONIA_GITHUB_SUPABASE_2026-09-10.md:7 e docs/agentes/replay-do-repo-261117.md:142 dizem `us-east-2`. Nenhum inventário canônico único de fingerprints.| cético: Confirmado: supabase/.temp/pooler-url:1 aponta aws-0-us-east-2; docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:11 ainda diz 'sa-east-1'; grep 'us-east-2\|sa-east-1' docs/agentes/banco-e-mcp.md → 0 (sem registro canônico). Evidência nova que reforça o PARCIAL: supabase/.temp/postgres-version:1 = 17.6.1.155, mas o snapshot do banco real (contexto/supabase/README.md:58) mostra Postgres 17.12…

### F1441 · Flags estritas do TypeScript (882 erros na baseline)

- **Tipo:** Doc/config
- **O que os docs afirmam:** tsconfig.strict.json + scripts/typecheck-baseline.json; nenhuma flag promovida para tsconfig.app.json.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:176`
- **O que falta:** Reduzir a baseline por domínio e promover ao menos uma flag zerada para tsconfig.app.json; corrigir comentário de tsconfig.strict.json:2-3.
- **Evidência:** tsconfig.strict.json:7-10 liga noUncheckedIndexedAccess/noUnusedLocals/noUnusedParameters; tsconfig.app.json:14-18 mantém as três como false (nenhuma promovida). scripts/typecheck-baseline.json:5 `total: 882`, geradoEm 2026-10-01. Gate existe: .github/workflows/pr-checks.yml:132-133 `npm run typecheck:baseline` → scripts/check-typecheck-baseline.mjs:19. Comentário obsoleto em tsconfig.strict.json:2-3 cita scripts/check-typecheck-strict.mjs e scripts/typecheck-strict-baseline.json, que não existem (ls → No such file).| cético: tsconfig.strict.json:8-10 liga as 3 flags; tsconfig.app.json:15-16,19 mantém noUnusedLocals/noUnusedParameters/noUncheckedIndexedAccess=false. scripts/typecheck-baseline.json:5 total 882, último commit e74ff4208 (2026-10-02) — baseline nunca reduzida. Gate existe (pr-checks.yml:132-133 → package.json:33). tsconfig.strict.json:2-3 cita scripts/check-typecheck-strict…

### F1449 · Grafo de conhecimento `graphify-out/` + GRAPH_REPORT.md

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE: graphify-out/ contém o grafo do codebase (GRAPH_REPORT.md); usar graphify query/path/explain e `graphify update .` após mudanças.
- **Fontes:** `docs/ARCHITECTURE.md:142-144`
- **O que falta:** Ajustar ARCHITECTURE.md:142-145 ('se graphify-out/graph.json existir; graphify update . gera') e regenerar GRAPH_REPORT.md a partir de main.
- **Evidência:** graphify-out/ existe com GRAPH_REPORT.md (210 KB) e manifest.json (674 KB) rastreados (git ls-files); graph.json ausente e ignorado (.gitignore:49-51). docs/ARCHITECTURE.md:142-144 afirma que graphify-out/ contém o grafo e manda usar `graphify query/path/explain` sem a ressalva 'se existir / graph.json não versionado' que AGENTS.md §8 e docs/agentes/contexto-gerado.md:20 fazem. GRAPH_REPORT.md:1 datado 2026-10-27 e :17 'Built from commit: 02a29b65', SHA inexistente no repo (git cat-file -t → Not a valid object name).| cético: docs/ARCHITECTURE.md:142-145 afirma que graphify-out/ contém o grafo, sem ressalva de que graph.json não é versionado; git ls-files graphify-out → só GRAPH_REPORT.md e manifest.json; .gitignore:49-51 ignora o resto. GRAPH_REPORT.md:17 'Built from commit: 02a29b65' → git cat-file -t → Not a valid object name.

### F1450 · GRAPH_REPORT.md amarrado a SHA real

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 30 P: diz commit a133634e inexistente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:482`
- **O que falta:** Regenerar GRAPH_REPORT.md/manifest.json em main com 'Built from commit' = git rev-parse --short HEAD.
- **Evidência:** graphify-out/GRAPH_REPORT.md:17 'Built from commit: `02a29b65`'; `git cat-file -t 02a29b65` → Not a valid object name e `git log --all --format=%h| grep 02a29b65` → 0 (repo completo: shallow=false, 12.915 commits). a133634e (citado em A_planos_execucao.md:482) também inexistente. Título :1 'wt-sec-agentruns (2026-10-27)' indica worktree não mergeado. \| cético: graphify-out/GRAPH_REPORT.md:17 'Built from commit: 02a29b65' e :1 'wt-sec-agentruns (2026-10-27)'; git cat-file -t 02a29b65 e a133634e → Not a valid object name. Último commit do arquivo: 1e3a191b2 (2026-10-27), HEAD 2026-11-19.

### F1451 · graphify-out rastreado (saída gerada)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Candidato a limpeza listado na auditoria: graphify-out rastreado (saída gerada); nenhuma exclusão autorizada sem aprovação nominal.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:602-624`
- **O que falta:** Registrar a decisão no doc de candidatos de limpeza e regenerar os arquivos versionados a partir de main.
- **Evidência:** Política definida: .gitignore:49-51 ignora `/graphify-out/*` exceto GRAPH_REPORT.md e manifest.json; docs/agentes/contexto-gerado.md:20 e AGENTS.md §8 documentam (graph.json não versionado). Porém os 2 arquivos rastreados são saída gerada obsoleta: GRAPH_REPORT.md:17 aponta commit 02a29b65 inexistente e manifest.json guarda mtimes de outra máquina — o candidato da auditoria (AUDITORIA_EXAUSTIVA_2026-08-30…:602-624) continua sem decisão registrada.| cético: .gitignore:46-51 define a política (ignora /graphify-out/* exceto GRAPH_REPORT.md e manifest.json); docs/agentes/contexto-gerado.md:20 documenta. Mas os 2 arquivos rastreados estão obsoletos (GRAPH_REPORT.md:17 SHA inexistente) e docs/auditoria/CANDIDATOS_DE_LIMPEZA_2026-08-26.md:12 ainda marca graphify-out/ como 'autorizar exclusão'.

### F1452 · graphify-out/ e supabase/functions/graphify-out/ artefatos de análise

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc classifica os dois diretórios graphify-out como artefato de análise local a excluir após autorização (AGENTS.md atual diz não versionado).
- **Fontes:** `docs/auditoria/CANDIDATOS_DE_LIMPEZA_2026-08-26.md:12-13`
- **O que falta:** Atualizar CANDIDATOS_DE_LIMPEZA_2026-08-26.md:12-13 com o estado/política atuais.
- **Evidência:** supabase/functions/graphify-out/ não existe (ls → No such file; `git log --all -- supabase/functions/graphify-out` → vazio): metade resolvida. graphify-out/ raiz continua rastreado em 2 arquivos por decisão (.gitignore:49-51 `!/graphify-out/GRAPH_REPORT.md`, `!/graphify-out/manifest.json`; git ls-files graphify-out → 2). docs/auditoria/CANDIDATOS_DE_LIMPEZA_2026-08-26.md:12-13 não foi atualizado com essa decisão.| cético: git ls-files supabase/functions/graphify-out → vazio (resolvido); git ls-files graphify-out → 2 arquivos versionados por política (.gitignore:49-51). CANDIDATOS_DE_LIMPEZA_2026-08-26.md:12-13 não atualizado (ainda pede 'autorizar exclusão' dos dois).

### F1453 · Graphify: ADR local-first e modelo de ameaças

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapas 04/05 P.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:468-469`
- **O que falta:** Criar ADR em docs/decisions/ para Graphify local-first e documento formal de modelo de ameaças em docs/graphify/.
- **Evidência:** grep -rln graphify docs/decisions/ → 0 resultados (ADR-001..ADR-010 não tratam de Graphify). docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:138-139 registra etapas 04 (ADR local-first) e 05 (ameaças) como PARCIAL: 'ADR formal… não entregue', 'faltam política e testes abrangentes'. Controles práticos existem (.graphifyignore:4-5 exclui segredos; .github/workflows/graphify.yml).| cético: grep -rli graphify docs/decisions/ → 0 (ADR-001..010 sem Graphify). docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:138-139 marca etapas 04/05 PARCIAL ('ADR formal… não foram entregues'; 'faltam política e testes'). Controles práticos existem: .graphifyignore:4-17 exclui segredos.

### F1456 · Graphify: graphify-out/ com GRAPH_REPORT.md e manifest.json versionados; graph.json não

- **Tipo:** Doc/config
- **O que os docs afirmam:** graphify query/path/explain só após graphify update .; frescura por "Built from commit"; skill .claude/skills/graphify/SKILL.md; hooks husky post-commit/post-checkout com GRAPHIFY_SKIP_HOOK=1.
- **Fontes:** `docs/agentes/contexto-gerado.md:18-28`
- **O que falta:** Regenerar graphify-out/GRAPH_REPORT.md e manifest.json a partir de um commit real de main e ter atualização automática que commite o report (ou corrigir docs/agentes/contexto-gerado.md:21, removendo a promessa de auto-sync N8N).
- **Evidência:** Confirmado: git ls-files graphify-out → só GRAPH_REPORT.md e manifest.json; .gitignore:49-51 (/graphify-out/* com exceções) exclui graph.json; .claude/skills/graphify/SKILL.md existe; .husky/post-commit:2 (graphify-hook-start) e :28 GRAPHIFY_SKIP_HOOK=1 → exit; .husky/post-checkout:51 idem; package.json:52 graphify:contracts. Porém a frescura por 'Built from commit' está quebrada: graphify-out/GRAPH_REPORT.md:17 = 02a29b65, e git cat-file -t 02a29b65 → 'Not a valid object name'; último commit no arquivo é 1e3a191b2 (2026-10-27). Nenhum mecanismo do repo atualiza o report versionado: .github/workflows/graphify.yml:23-24 tem permissions contents: read (não commita); contexto.yml:137-153 roda graphify só no job de contexto; hooks dependem de Python local (_PINNED '/home/ubuntu/.pyenv/...' em post-checkout) e saem sem ele. docs/agentes/contexto-gerado.md:21 promete auto-sync N8N em 15 min —…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1458 · Handoff P001: Congelamento temporário de releases até classificar P0/P1

- **Tipo:** Doc/config
- **O que os docs afirmam:** Fila canônica do handoff (onda 1): Congelamento temporário de releases até classificar P0/P1. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:277-277`
- **O que falta:** Versionar registro de congelamento (período, exceções, critério P0/P1) ou marcar P001 como descartado no handoff.
- **Evidência:** Nenhum registro de congelamento/exceções: `grep -rni congelamento docs/execucao docs/decisions` → só docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:279,323 ('Aguarda acesso Lovable'). Proteção de main existe via ruleset (gh api repos/adm01-debug/Promo_Champions_V2.1/rules/branches/main): pull_request obrigatório (0 aprovações), required_status_checks 'CI Gate', deletion e non_fast_forward bloqueados.| cético: grep -rli 'congelamento\|release freeze\|code freeze' docs .github → só auditorias e STATUS_100_ETAPAS (sem registro de congelamento/exceções). Proteção de main existe via ruleset (citado pelo verificador; não re-verificado por mim).

### F1459 · Handoff P011: Matriz canônica de ambientes (origem, destino, staging, produção)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Fila canônica do handoff (onda 2): Matriz canônica de ambientes (origem, destino, staging, produção). Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:292-292`
- **O que falta:** Criar matriz única origem/produção/staging/preview com estado de cada um e corrigir DEPLOYMENT.md:15.
- **Evidência:** Ambientes documentados de forma dispersa: docs/DEPLOYMENT.md:9-17 (componentes de produção: Vercel, Supabase usyxfpqlsspldubptrdl, edges, pg_cron), .github/ENVIRONMENTS.md:1-30 (environment `pr-preview` sem secrets), docs/agentes/banco-e-mcp.md:7-14 (identidade do banco), README.md:31, supabase/config.toml:1 project_id. Não há matriz única origem/destino/staging/produção (`grep -rln -i 'matriz.*ambiente' docs/` → só auditorias/planos). Incoerência: docs/DEPLOYMENT.md:15 diz 'Edge Functions (169)' enquanto repo tem 171 e produção 100 (deploy.yml:144).| cético: Peças dispersas: docs/DEPLOYMENT.md:9-17, .github/ENVIRONMENTS.md, docs/agentes/banco-e-mcp.md, supabase/config.toml, e também supabase/config.staging.toml + docs/STAGING.md:34 (staging declarado mas 'NÃO INICIADO' segundo docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:155). Nenhuma matriz única (grep…

### F1460 · Handoff P013: Manifesto versionado de deploy (projeto, função, hash, verify_jwt, data)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Fila canônica do handoff (onda 2): Manifesto versionado de deploy (projeto, função, hash, verify_jwt, data). Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:294-294`
- **O que falta:** Gerar manifesto versionado (função, hash, verify_jwt, data, projeto) no deploy.yml.
- **Evidência:** ausente: `ls supabase/deploy-manifest*` → 0; `ls .github/workflows/deploy-edge*.yml` → 0; `grep -n manifest .github/workflows/deploy.yml` → 0. O que existe: allowlist literal em .github/workflows/deploy.yml:144 (100 nomes, sem hash/verify_jwt/data) e inventário gerado inventario/estado/banco.json edge_functions.publicadas (slug, versao, status, verify_jwt, atualizada_em; scripts/inventario/gerar-banco.mjs:186-194), que é observação do destino, não manifesto de deploy.| cético: ls supabase/ → sem deploy-manifest*; ls .github/workflows \| grep deploy-edge → 0. Existe só a allowlist de nomes (deploy.yml:144) e o inventário observado (inventario/estado/banco.json, scripts/inventario/gerar-banco.mjs:191), sem hash de bundle nem data de deploy por função gerados pelo deploy.

### F1462 · Handoff P017: Catálogo de owner e criticidade de módulos, tabelas, funções, jobs, buckets e integrações

- **Tipo:** Doc/config
- **O que os docs afirmam:** Fila canônica do handoff (onda 2): Catálogo de owner e criticidade de módulos, tabelas, funções, jobs, buckets e integrações. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:298-298`
- **O que falta:** Provisionar/remover @promo-ops e adicionar owner+criticidade por ativo em docs/agentes/mapa-do-sistema.md.
- **Evidência:** .github/CODEOWNERS:8-28 define owners por caminho (src/, supabase/, .github/, docs/), mas :5-7 admite que `@promo-ops` é 'conta de serviço/segundo admin a provisionar' (handle inexistente). Nenhum catálogo de criticidade por tabela/função/job/bucket/integração: `grep -rln -i criticidade docs/` → só auditorias/handoff; docs/agentes/mapa-do-sistema.md não tem coluna owner/criticidade.| cético: .github/CODEOWNERS:5-8 usa @promo-ops descrito como 'conta… a provisionar'; nenhum catálogo de criticidade por tabela/função/job/bucket (grep criticidade docs → só auditorias/handoff).

### F1463 · Handoff P020: Gates de alteração formalizados (backup, dry-run, revisão SQL, autorização, rollback)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Fila canônica do handoff (onda 2): Gates de alteração formalizados (backup, dry-run, revisão SQL, autorização, rollback). Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:301-301`
- **O que falta:** Adicionar ao template checkboxes de backup prévio, dry-run e plano de rollback para migrations.
- **Evidência:** .github/pull_request_template.md:24-29 checklist obrigatório (tsc, eslint, vitest, build); :31-47 'Evidência Pós-Aplicação' obrigatória para supabase/migrations/** e supabase/functions/** com comando, saída literal e `server_time`; :49-55 checklist de segurança (RLS). Autorização do dono para DDL em AGENTS.md §5.8; rollback documentado em docs/DEPLOYMENT.md §7 e docs/execucao/ROLLBACK_HARDENING_CANONICO_2026-08-31.md. Faltam no template itens explícitos de backup prévio, dry-run e plano de rollback (grep -i 'rollback\|backup\|dry' .github/pull_request_template.md → 0).| cético: grep -n -i 'rollback\|backup\|dry\|revers\|snapshot' .github/pull_request_template.md → 0 resultados (83 linhas); template tem evidência pós-aplicação com server_time mas não gates de backup, dry-run nem rollback.

### F1464 · Handoff P070: Comparar verify_jwt, código e deploy por função origem/destino

- **Tipo:** Doc/config
- **O que os docs afirmam:** Fila canônica do handoff (onda 7): Comparar verify_jwt, código e deploy por função origem/destino. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:376-376`
- **O que falta:** Comparação automatizada config.toml × produção (alerta de divergência), reconciliar as 71 divergências e atualizar 10_EDGE_FUNCTIONS.md:69.
- **Evidência:** Lado destino inventariado: inventario/estado/banco.json edge_functions.publicadas traz verify_jwt real — 79 de 100 com verify_jwt=false (scripts/inventario/gerar-banco.mjs:191). Lado código: supabase/config.toml declara 22 blocos `verify_jwt = false`; contexto codigo/edge-functions.json verify_jwt_false = 22 (coerente com o toml). Divergência 79 × 22 não é comparada por nenhum script (`grep -n 'config.toml' scripts/inventario/gerar-banco.mjs` → 0) e docs/estado/10_EDGE_FUNCTIONS.md:69 ainda diz que config.toml lista 3 funções.| cético: Recalculei: supabase/config.toml tem 22 `verify_jwt = false`; banco.json publicadas tem 79 com verify_jwt=false; 64 publicadas com false não constam do toml e 7 do toml não estão false em produção. Nenhum script compara (grep verify_jwt scripts/inventario/*.mjs → só gerar-banco.mjs:191, coleta). docs/estado/10_EDGE_FUNCTIONS.md:69 diz 'config.toml lista 3…

### F1466 · Handoff P089: Padronizar lockfile e artefatos gerados (bundle-stats, supabase/.temp, graphify-out)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Fila canônica do handoff (onda 9): Padronizar lockfile e artefatos gerados (bundle-stats, supabase/.temp, graphify-out). Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:405-405`
- **O que falta:** Adicionar `supabase/.temp/` e `bundle-stats/` ao .gitignore e `git rm -r --cached supabase/.temp` (gate AUTH-DELETE do handoff).
- **Evidência:** Lockfile único OK: `git ls-files| grep -E 'package-lock\|bun.lock'` → só package-lock.json; bun.lock/bun.lockb ausentes do disco. graphify-out ignorado: .gitignore:49-51. PENDENTE: `git ls-files supabase/.temp` → 8 arquivos versionados (gotrue-version, linked-project.json, pooler-url, postgres-version, project-ref, rest-version, storage-migration, storage-version) e nenhuma regra no .gitignore; bundle-stats/ gerado por vite.config.ts:63,72 (visualizer) sem regra no .gitignore (`git check-ignore bundle-stats/stats.html` → nenhuma). Handoff P089 segue `- [ ]` (HANDOFF...2026-08-30.md:405). \| cético: `git ls-files \| grep -E 'package-lock\|bun\.lock'` → só package-lock.json (lockfile único OK). .gitignore:49-54 ignora graphify-out/* (com exceções) e .graphify-local/, mas não tem regra para supabase/.temp nem bundle-stats/. `git ls-files supabase/.temp` → 8 arquivos versionados (gotrue-ver…

### F1467 · Handoff P090: Consolidar README/docs/runbooks e arquivar relatórios históricos

- **Tipo:** Doc/config
- **O que os docs afirmam:** Fila canônica do handoff (onda 9): Consolidar README/docs/runbooks e arquivar relatórios históricos. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:406-406`
- **O que falta:** Criar docs/README.md (índice geral) e marcar/mover relatórios históricos (docs/auditoria, docs/execucao, docs/handoff, docs/planos) com cabeçalho 'HISTÓRICO' ou pasta docs/historico/.
- **Evidência:** README.md:34,87,99-105,119 linka docs/DEPLOYMENT.md, DATA_DICTIONARY, SECURITY_HARDENING, ADRs e style-guide; docs/RUNBOOK.md:3-16 é índice operacional com links válidos. PENDENTE: não existe índice geral (docs/README.md, docs/INDEX.md ausentes), nenhuma pasta de arquivo (docs/arquivo\|archive\|historico ausentes) e `grep -rlE '^>*\*(HISTÓRICO\|ARQUIVADO\|OBSOLETO)' docs` → 0 arquivos marcados; docs/ tem 40+ relatórios/auditorias de datas diferentes (docs/auditoria, docs/execucao, docs/handoff, docs/planos) sem marcação. Handoff P090 segue `- [ ]` (HANDOFF...2026-08-30.md:406). \| cético: docs/RUNBOOK.md:1-16 é índice operacional funcional com links válidos (confirmado: docs/FAQ_TROUBLESHOOTING.md, docs/HOTFIX.md, docs/DEPLOYMENT.md, docs/ZERO_DOWNTIME_MIGRATIONS.md e docs/runbooks/*.md todos existem). PENDENTE confirmado: `ls docs/README.md docs/INDEX.md` → ambos ausentes; `find docs -…

### F1471 · Hosting via Lovable Cloud sem headers custom (doc desatualizado — deploy é Vercel)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc afirma que deploy é Lovable Cloud sem suporte a headers; propõe Cloudflare ou Nginx na VPS. DEPLOYMENT.md diz Vercel, que suporta vercel.json.
- **Fontes:** `docs/SECURITY_HEADERS.md:10-20`
- **O que falta:** Atualizar docs/SECURITY_HEADERS.md §1 para Vercel/vercel.json (remover Lovable/Cloudflare/Nginx como pré-requisito) e avaliar adicionar Permissions-Policy no vercel.json.
- **Evidência:** Host real é Vercel: docs/DEPLOYMENT.md:4-6,13,18-23; vercel.json:9-56 entrega headers (X-Content-Type-Options, X-Frame-Options, CSP frame-ancestors, Referrer-Policy, HSTS). PENDENTE: docs/SECURITY_HEADERS.md:5,10-20 ainda afirma 'Hosting (Lovable Cloud)' sem suporte a headers e propõe Cloudflare/Nginx na VPS; package.json:75 mantém `@lovable.dev/cloud-auth-js` como dependência (não é host). Permissions-Policy e CSP completa como header (recomendados em SECURITY_HEADERS.md:24-27) não estão no vercel.json.| cético: docs/SECURITY_HEADERS.md:5,10-20 (lido na íntegra) afirma 'Hosting (Lovable Cloud)' sem suporte a headers custom e propõe Cloudflare/Nginx-VPS como alternativa — mas o host real confirmado é Vercel (DEPLOYMENT.md) e vercel.json:9-56 já entrega headers (HSTS, X-Content-Type-Options, X-Frame-Options, CSP frame-ancestors, Referrer-Policy) via arquivo nativo. `grep -n Permissions-P…

### F1476 · Inventário de functions deployadas em usyxf vs allowlist de crons

- **Tipo:** Doc/config
- **O que os docs afirmam:** PARCIAL: 20260910153000 e 20261001160000 centralizam URL via _internal_secrets; publicação das functions NÃO VERIFICÁVEL.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:33`
- **O que falta:** Publicar as 12 functions chamadas por cron (liberando vagas no limite de 100 ou subindo plano) ou desativar os 12 jobs correspondentes em cron.md, que hoje disparam 404.
- **Evidência:** Backend existe: snapshot supabase/tables.md:7 `public._internal_secrets` (RLS sim, policy 'Deny all access'); supabase/functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql:1-45 (SECURITY DEFINER, allowlist de 24 slugs, lê functions_base_url/anon_key/coaching_cron_secret); migrations 20260910153000 e 20261001160000 presentes. Inventário de publicadas existe: inventario/estado/banco.json edge_functions.publicadas (100 slugs, 2026-11-12) = allowlist .github/workflows/deploy.yml:144 (0 divergências). FALHA do critério: cron.md:22-51 chama 22 functions e 12 NÃO estão publicadas nem na allowlist: challenge-expiration-alerts, check-lead-sla, check-quote-expiration, check-v4-callback-alerts, process-call-recording-ingest, process-scheduled-sends, rotate-daily-challenges, scheduled-reports-runner, sdr-consecutive-alerts, send-alert-notifications, webvitals-regression-alert, winloss-w…

### F1477 · Inventário estático inventario/estado/rotas.json com edge functions por rota

- **Tipo:** Doc/config
- **O que os docs afirmam:** A coluna de edge functions chamadas vem de inventario/estado/rotas.json (gerado), complementada por checagem adversarial.
- **Fontes:** `docs/prod-readiness.md:70`
- **O que falta:** Rodar `node scripts/inventario/gerar-rotas.mjs` e commitar rotas.json atualizado (ou aguardar o workflow semanal).
- **Evidência:** inventario/estado/rotas.json existe: resumo.urls = 179, paginas_distintas 173, cada URL tem campo `edges` (78 URLs com edges), `rpcs`, `tabelas`, `hooks`; gerado por scripts/inventario/gerar-rotas.mjs; docs/prod-readiness.md:70 cita a fonte. FALHA: `node scripts/inventario/gerar-rotas.mjs --check` → 'inventario/estado/rotas.json desatualizado: rode node scripts/inventario/gerar-rotas.mjs e commite' (regenerar muda o arquivo no HEAD atual). Regeneração automática semanal em .github/workflows/inventario-estado-semanal.yml:24,74,100.| cético: inventario/estado/rotas.json existe com os campos descritos (edges, rpcs, tabelas, hooks por URL). `node scripts/inventario/gerar-rotas.mjs --check` executado em 29/11/2026 → 'inventario/estado/rotas.json desatualizado: rode node scripts/inventario/gerar-rotas.mjs e commite o resultado' (confirma que regenerar mudaria o arquivo no HEAD atual).

### F1479 · Lighthouse performance 95+

- **Tipo:** Doc/config
- **O que os docs afirmam:** Meta de Performance Score 95+ (Lighthouse).
- **Fontes:** `docs/FEATURE_SUMMARY.md:105-105`
- **O que falta:** Subir `minScore` de performance em .lighthouserc.json e/ou tornar o job lighthouse parte do ci-gate obrigatório, para a meta 95+ deixar de ser puramente declarativa e informativa.
- **Evidência:** Medição automatizada existe: .github/workflows/pr-checks.yml:598-634 job `lighthouse` (treosh/lighthouse-ci-action 12.6.2, configPath .lighthouserc.json, só em pull_request); .lighthouserc.json:11 `categories:performance: [error, {minScore: 0.45}]`. A meta 95+ (docs/FEATURE_SUMMARY.md:105) não é gate nem relatório versionado — o gate aceita 45.| cético: .lighthouserc.json:11 (lido): `categories:performance: [error, {minScore: 0.45}]`, bem abaixo da meta de 95+ (docs/FEATURE_SUMMARY.md:105). Achado adicional: .github/workflows/pr-checks.yml:703-709 (ci-gate `needs`) NÃO inclui o job `lighthouse` entre os checks obrigatórios (só lint-and-typecheck, test, build, instrucoes-agentes), e :728 confirma em comentário 'lighthouse fica de fora — falha por ambiente, e alarme cronicamente falso ensina a ignorar alarmes'. Ou seja, a 'medição automatizada' existe mas é apenas informativa, reforçando …

### F1480 · Limite de 100 Edge Functions deployadas (plano Supabase)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Só 100 das 173 functions podem estar deployadas; as demais respondem 404.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:652-655`
- **O que falta:** Decidir por function entre publicar (vaga/plano) ou remover a chamada no front das 35 functions não publicadas.
- **Evidência:** Limite confirmado: .github/workflows/deploy.yml:140-144 (allowlist ACTIVE com 100 slugs; comentário cita 402 function.max_count), inventario/estado/banco.json edge_functions.publicadas = 100 (2026-11-12) idêntico à allowlist; no_repo = 171, no_repo_sem_deploy = 71. FALHA do critério 'cada function invocada pelo frontend deve estar deployada': docs/contexto/codigo/edge-functions.json `chamada_pelo_front` → 119 functions, das quais 35 fora da allowlist/não publicadas (ex.: send-quote-to-client, send-password-reset, twilio-click-to-call, push-subscribe, nlq-query, report-builder-execute, workflow-executor, sequence-enroll, qbr-generator, transcribe-call-recording…).| cético: Confirmado via jq em edge-functions.json: 119 functions têm `chamada_pelo_front` não-vazio; comparando contra a allowlist ACTIVE extraída de .github/workflows/deploy.yml (100 slugs) → 35 chamadas pelo front NÃO estão n…

### F1483 · Limites do wrapper: 10 MiB por arquivo, 200 MiB por escopo, confirmação acima de 500 arquivos

- **Tipo:** Doc/config
- **O que os docs afirmam:** Wrapper limita cada arquivo a 10 MiB, escopo a 200 MiB e exige --allow-large-scope acima de 500 arquivos.
- **Fontes:** `docs/graphify/README.md:24,75`
- **O que falta:** Adicionar testes para arquivo > 10 MiB, escopo > 200 MiB e > 500 arquivos com/sem --allow-large-scope.
- **Evidência:** Constantes presentes: scripts/graphify/extract-code-only.mjs:24 `LARGE_SCOPE_LIMIT = 500`, :27 `MAX_FILE_BYTES = 10*1024*1024`, :28 `MAX_SCOPE_BYTES = 200*1024*1024`, :44 flag `--allow-large-scope`, :135 inspectSourceScope(maximumFileBytes/maximumTotalBytes), :139-140 falha acima de 500 arquivos sem a flag. FALHA 'testadas': `grep -nE 'allow-large-scope\|maximumFileBytes\|maximumTotalBytes\|LARGE' scripts/graphify/extract-code-only.test.mjs scripts/graphify/graphify-utils.test.mjs` → 0; os 11 testes de extract-code-only.test.mjs:59-153 cobrem symlinks, versão, segredos e snapshot, não limites.| cético: Confirmado: scripts/graphify/extract-code-only.mjs:24 `LARGE_SCOPE_LIMIT = 500`, :27 `MAX_FILE_BYTES = 10*1024*1024`, :28 `MAX_SCOPE_BYTES = 200*1024*1024`, :44 flag `--allow-large-scope`, :139-140 lógica de falha acima de 500 arquivos sem a flag. `grep -nE 'allow-large-scope\|maximumFile…

### F1487 · Literais de status soltos substituídos por constantes

- **Tipo:** Doc/config
- **O que os docs afirmam:** 70 ocorrências de status === completed\|won\|lost\|pending fora de testes (doc ~35).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:177`
- **O que falta:** Substituir as 66 comparações literais por SALE_STATUS/DEAL_STATUS/WIN_LOSS_OUTCOME (ou criar TASK_STATUS/QUOTE_STATUS) e adicionar regra de lint para impedir regressão.
- **Evidência:** Constantes existem: src/constants/index.ts:27-33 DEAL_STATUS, :35-43 SALE_STATUS, :47-50 WIN_LOSS_OUTCOME. FALHA: `grep -rnE "status\s*===\s*['\"](completed\|won\|lost\|pending)['\"]" src --include='*.ts' --include='*.tsx'| grep -v test` → 66 ocorrências fora de testes; uso de `DEAL_STATUS.\|SALE_STATUS.\|TASK_STATUS.\|QUOTE_STATUS.\|LEAD_STATUS.` em src (sem testes) → 5. Doc B_funcionalidades_docs.md:177 contava 70. \| cético: Constantes existem (src/constants/index.ts com DEAL_STATUS/SALE_STATUS/WIN_LOSS_OUTCOME, citado no veredito original). `grep -rnE "status\s*===\s*['\"](completed\|won\|lost\|pending)['\"]" src --include='*.ts' --include='*.tsx' \| grep -v test \| wc -l` → 66 ocorrências fora de testes, confirmando que a substituição por constantes está incompleta.

### F1488 · Lockfile único e packageManager fixado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Três lockfiles (package-lock.json, bun.lock, bun.lockb); CI usa npm ci, scripts dev/build usam bunx vite; bun.lockb no .gitignore mas versionado.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:333-336`
- **O que falta:** Adicionar `"packageManager": "npm@<versão>"` em package.json e remover scripts dev:bun/build:bun.
- **Evidência:** Lockfile único OK: `git ls-files| grep -E '^(package-lock.json\|bun.lock\|bun.lockb)$'` → só package-lock.json; bun.lock/bun.lockb não existem no disco. Scripts principais usam npm/vite: package.json `dev: vite --host`, `build: vite build`; CI usa `npm ci` (pr-checks.yml:112-122, lighthouse :619). FALHA: `grep -n packageManager package.json` → 0 (só `engines.node >=22.0.0` em :188-190); scripts `dev:bun`/`build:bun` ainda usam `bunx vite` (package.json scripts). \| cético: Lockfile único confirmado: `git ls-files \| grep -E '^(package-lock.json\|bun.lock\|bun.lockb)$'` → só package-lock.json; `ls bun.lock bun.lockb` → ambos ausentes no disco. `grep -n packageManager package.json` → 0 resultados (ausente). `grep -n 'dev:bun\\|build:bun' package.json` → scripts `dev:bun: bunx vite --host` e `build:bun: bunx vite build` ainda presentes.

### F1492 · Manifesto completo de candidatos de limpeza

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 91 P: CANDIDATOS_DE_LIMPEZA com 5 itens.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:90`
- **O que falta:** Atualizar o manifesto com hash/owner por item e marcar os itens já resolvidos (bun.lockb removido, deno.lock com gate de drift).
- **Evidência:** docs/auditoria/CANDIDATOS_DE_LIMPEZA_2026-08-26.md existe (32 linhas) com exatamente 5 itens (linhas 11-15: deno.lock, supabase/.temp/cli-latest, graphify-out/, supabase/functions/graphify-out/, bun.lockb). `grep -ni 'hash\|owner\|sha'` no arquivo → 0 resultados (só 'responsável' na linha 23, genérico). Manifesto desatualizado: bun.lockb já foi removido (commit a24228771; CHANGELOG.md:185) e deno.lock passou a ser versionado com gate de drift (.github/workflows/pr-checks.yml:310-314).| cético: Li docs/auditoria/CANDIDATOS_DE_LIMPEZA_2026-08-26.md inteiro: tabela com exatamente 5 itens (deno.lock, supabase/.temp/cli-latest, graphify-out/, supabase/functions/graphify-out/, bun.lockb), sem colunas hash/owner (`grep -ni 'hash\|owner\|sha'` → 0 resultados). Desatualizado: bun.lockb já foi removido (ver F1490) e deno.lock agora tem gate de drift em .github/workflows/pr-checks.yml:310-315 ('Lo…

### F1496 · Matriz canônica de ambientes e staging real

- **Tipo:** Doc/config
- **O que os docs afirmam:** P011 P: IDENTIDADE_BANCO; docs/STAGING.md só guia.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:122`
- **O que falta:** Provisionar projeto Supabase de staging real, preencher o ref em docs/STAGING.md e configurar deploy de staging em CI.
- **Evidência:** Matriz de ambientes existe: docs/estado/IDENTIDADE_BANCO_2026-09-13.md:11-15 (3 projetos: usyxf canônico, rapjs antigo, saejq Lovable). Staging: docs/STAGING.md é só guia com placeholder `<STAGING_PROJECT_REF>` (linhas 20,29) e passo 'Criar o projeto' (linha 8); supabase/config.staging.toml existe. `grep -rni STAGING .github/workflows/*.yml` → 0 resultados; nenhum ref de projeto de staging no repo.| cético: docs/estado/IDENTIDADE_BANCO_2026-09-13.md:1-15 confirmado (3 projetos identificados com evidência reproduzível). docs/STAGING.md:7,20,31,44,56 usa placeholder `<STAGING_PROJECT_REF>` e título 'Criar o projeto Supabase de staging' — é guia, não staging real. supabase/config.staging.toml existe mas é apenas config local. `grep -rni STAGING .github/workflows/*.yml` → 0 resultados.

### F1498 · Matriz mínima de verificações por tipo de mudança (frontend, Edge, SQL/RLS, migration de dados, dependência, performance, deploy)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Verificações mínimas: frontend (typecheck, lint, testes, build, smoke, a11y); Edge (deno check, contratos, auth negativa, CORS, timeout, idempotência); SQL/RLS (replay, pgTAP por persona, EXPLAIN); migração de dados (contagem, PK/hash, dry-run, backup/restore); dependência (npm audit, bundle); deploy (manifesto, canário, rollback).
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:256-269`
- **O que falta:** Documentar a matriz formal e adicionar canário/rollback automatizado e pgTAP/dry-run de migração de dados como gates.
- **Evidência:** CI cobre boa parte por tipo: frontend lint (pr-checks.yml:112), complexidade (119), typecheck (122), prettier (127), baseline (133), testes+coverage ratchet/ladder (250-288), build (591), lighthouse (630), bundle budget (668), a11y em a11y-sweep.yml; Edge: deno lint (319), type-check ratchet (325), deno tests (366-369), bundle check (deploy.yml:101-104); SQL: sql-tests (399) com supabase/tests/*.sql (rls_test_suite.sql, canonical_role_simulation.sql); migrations gate (184, deploy.yml:106-113); dependência: npm audit em job não-required (192-218), dependency-review.yml; deploy: allowlist (deploy.yml:144) + health check (deploy.yml:187-197). Ausentes: canário/rollback automatizado (deploy.yml:177-184 só imprime instruções), dry-run/backup-restore como gate de migração de dados, pgTAP por persona (`grep -rl pgtap\|pg_prove supabase/tests` → 0), matriz formal documentada ligando tipo de mud…

### F1502 · Monitor de uptime do frontend na URL Vercel

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: monitora championgifts.lovable.app.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:345`
- **O que falta:** Cadastrar o monitor de uptime real no provedor e substituir 'a cadastrar'/'pendente' pelo link real.
- **Evidência:** Documento corrigido: docs/RUNBOOK.md:109 lista 'Frontend (Vercel) https://promo-champions-v2-1.vercel.app/' e :48 marca championgifts.lovable.app como legado. Porém a seção continua prescritiva: RUNBOOK.md:103 'Usar tier gratuito de UptimeRobot, BetterStack ou Checkly', :105 'Monitores a cadastrar', :118 status page '_pendente_'. Existência real do monitor externo não é verificável no repo.| cético: docs/RUNBOOK.md:22 'Deploy Padrão (via Vercel...)', :48 marca championgifts.lovable.app como legado, :109 lista 'Frontend (Vercel) https://promo-champions-v2-1.vercel.app/' sob o título :105 'Monitores a cadastrar' e :119 'status page _pendente_' — a seção de monitoramento ainda é prescritiva, não um monitor real cadastrado.

### F1504 · Nomenclatura de circuitos `<provider>:<operation>`

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-004: nomes slack:quote-conversion, webhook:{id}, twilio:call-status.
- **Fontes:** `docs/decisions/ADR-004-circuit-breaker-edge.md:20-20`
- **O que falta:** Adicionar withEdgeCircuitBreaker('twilio:call-status') em twilio-call-status/index.ts, ou corrigir o ADR-004 para citar o nome real usado ('twilio:calls').
- **Evidência:** Nomenclatura aplicada em 2 dos 3 exemplos do ADR (docs/decisions/ADR-004-circuit-breaker-edge.md:20): 'slack:quote-conversion' em supabase/functions/notify-quote-conversion/index.ts:100 (withEdgeCircuitBreaker) e `webhook:${wh.id}` em supabase/functions/dispatch-webhook/index.ts:189. 'twilio:call-status' ausente: `grep -rn 'twilio:call-status' supabase/functions` → 0 resultados; supabase/functions/twilio-call-status/index.ts não usa circuit breaker (`grep -n circuit` → 0); twilio-click-to-call/index.ts:223 usa 'twilio:calls'. winloss-webhook-dispatcher/index.ts também sem circuit (grep → 0). Tabela circuit_breaker_events existe com RLS (contexto/supabase/tables/public/circuit_breaker_events.md:7).| cético: Confirmado: supabase/functions/notify-quote-conversion/index.ts:99-100 usa `withEdgeCircuitBreaker('slack:quote-conversion', ...)`. supabase/functions/dispatch-webhook/index.ts:189 us…

### F1508 · npm run ci espelha os gates (format, complexity, typecheck baseline, deps, coverage ladder, check-migrations, deno)

- **Tipo:** Doc/config
- **O que os docs afirmam:** package.json:52 ci não inclui esses passos.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:71`
- **O que falta:** Ampliar scripts.ci para incluir os gates que faltam ou criar ci:full.
- **Evidência:** package.json:52 `ci` = lint, typecheck, security:secrets, graphify:test, test:coverage, build, check-bundle-budget. O gate pr-checks.yml roda ainda: lint:complexity (119), format:check (127), typecheck:baseline (133), deps:check (141), check-migrations (184), coverage:ratchet (283), coverage:ladder (288), deno lint (319), deno type-check (325), deno tests (366). Nenhum desses está em `npm run ci`.| cético: package.json:58 `"ci": "npm run lint && npm run typecheck && npm run security:secrets && npm run graphify:test && npm run test:coverage && npm run build && node scripts/check-bundle-budget.mjs"` — confirmei que não inclui format:check (linha 31), lint:complexity (28), typecheck:baseline (33), deps:check (36), test:deno (42), nem coverage:ratchet/ladder (21-22), que são scripts separados existentes mas fora do `npm run ci`.

### F1509 · npm run deps:check com 8 avisos preexistentes de dependências órfãs

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc: deps:check sai com sucesso mas emite 8 avisos.
- **Fontes:** `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_0_2026-08-26.md:24`
- **O que falta:** Mover os helpers importados por hooks para fora de src/components, zerando os 14 avisos.
- **Evidência:** `npm run deps:check` no HEAD: 'x 14 dependency violations (0 errors, 14 warnings)' — todas regra hooks-not-to-ui (ex.: src/hooks/sales/useSalespeople.ts → src/components/vendedores/PeriodFilter.tsx; src/hooks/executive-briefing/*.ts → components/executive-briefing/briefingHelpers.ts). Gate roda em pr-checks.yml:141 mas warnings não falham. Avisos passaram de 8 (doc) para 14.| cético: Executei `npm run deps:check` no HEAD: saída real 'x 14 dependency violations (0 errors, 14 warnings)' — confirma exatamente os 14 avisos hooks-not-to-ui citados (ex.: src/hooks/sales/useSalespeople.ts → src/components/vendedores/PeriodFilter.tsx), subida de 8 (doc antiga) para 14.

### F1510 · Observabilidade: runbooks/alertas-operacionais.md

- **Tipo:** Doc/config
- **O que os docs afirmam:** P096 P: slo_burn_rate.sql; alertas-operacionais.md; SLACK_CI_WEBHOOK_URL não criado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:185`
- **O que falta:** Criar job pg_cron chamando fn_check_slo_burn_rate(); adicionar owner por alerta/dashboard no runbook; confirmar secret SLACK_CI_WEBHOOK_URL no GitHub.
- **Evidência:** docs/runbooks/alertas-operacionais.md existe (65 linhas) com envs, exportadores e links por integração. fn_check_slo_burn_rate existe no banco (contexto/supabase/functions.md:179,193) mas sem cron: `grep -i slo contexto/supabase/cron.md` → só detect_slow_queries_hourly; o próprio runbook :65 diz 'Agendamento (pg_cron) pendente'. Sem owner: `grep -i 'owner\|dashboard' alertas-operacionais.md` → 0 resultados. SLACK_CI_WEBHOOK_URL só referenciado em pr-checks.yml:739-752 (no-op se ausente); presença do secret não verificável (gh secret list → HTTP 403).| cético: docs/runbooks/alertas-operacionais.md existe (65 linhas, confirmei wc -l). Linha 65 confirma 'Agendamento (pg_cron) pendente'. `grep -ni 'owner\|dashboard'` no arquivo não traz coluna de owner por alerta (só menções a exportadores/links, linhas 26-27,47).

### F1511 · on-call: confirmação/rollback via Vercel (não Lovable)

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:330`
- **O que falta:** Atualizar on-call.md para apontar Vercel (URL e fluxo de rollback) como feito em RUNBOOK.md.
- **Evidência:** docs/runbooks/on-call.md continua com Lovable: :28 'reprodução manual em championgifts.lovable.app', :30 'frontend (Lovable)', :33 'rollback Lovable', :46 'Deploy/rollback frontend: painel Lovable → History', :22 'Admin Supabase/Lovable'. Já corrigido só em docs/RUNBOOK.md:22-27,64 (deploy/rollback via Vercel) — on-call diverge do RUNBOOK.| cético: Confirmei docs/runbooks/on-call.md:22 'Admin Supabase/Lovable', :28 'reprodução manual em championgifts.lovable.app', :30 'frontend (Lovable)', :33 'rollback Lovable', :46 'Deploy/rollback frontend: painel Lovable → History' — continua referenciando Lovable, divergindo de docs/RUNBOOK.md que já foi corrigido para Vercel (RUNBOOK.md:22-27,64,109).

### F1515 · Padrão de branch fix/hermes-<id>-p001-p006-<slug> no handoff vs claude/<tipo>-<slug>-<AAMMDD-HHMM> no AGENTS.md

- **Tipo:** Doc/config
- **O que os docs afirmam:** Handoff exige branch no padrão do AGENTS.md com IDs das etapas (exemplo fix/hermes-<id>-p001-p006-conter-migrate-helper) e commit com --no-verify; AGENTS.md atual exige claude/<tipo>-<slug>-<AAMMDD-HHMM> e proíbe --no-verify.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:115-128`
- **O que falta:** Igual ao original: marcar o handoff como histórico/superado por AGENTS.md §5 e remover a instrução de --no-verify de suas linhas 118-128.
- **Evidência:** AGENTS.md:42-43 define convenção única (branch `claude/<tipo>-<slug>-<AAMMDD-HHMM>`, proíbe `--no-verify`) e AGENTS.md:3 diz que vence docs/. Hooks coerentes: .husky/commit-msg:1 (`npx --no -- commitlint --edit`), .husky/pre-commit:1 (`npx lint-staged`), commitlint.config.js:4-15 type-enum. Porém docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:118-128 ainda prescreve `fix/hermes-<id>-p001-p006-...` e `usar --no-verify conforme a regra do projeto`, sem marcação de superado/histórico (cabeçalho linhas 1-10 não anota).| cético: Confirmado por leitura direta: AGENTS.md:42 ("Branch de main atualizado: claude/<tipo>-<slug>-(AAMMDD-HHMM)") e AGENTS.md:43 ("Nunca --no-verify"). docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:120 ("fix/hermes-<id>-p001-p006-conter-migrate-helper") e :128 ("usar --no-verify conforme a regra do projeto") contradizem AGENTS.md …

### F1517 · Perfil graphify.local.json e estado .tools/graphify/local-state/

- **Tipo:** Doc/config
- **O que os docs afirmam:** Grafo local usa perfil específico e estado em .tools.
- **Fontes:** `docs/AUTOMACAO_LOCAL.md:39`
- **O que falta:** Igual ao original: alinhar graphify.local.json (campo state) com o caminho ignorado em .gitignore, ou adicionar tools/graphify/.venv/ ao .gitignore.
- **Evidência:** graphify.local.json existe na raiz (23 linhas) e é lido por scripts/automation.mjs:977; .gitignore:60 ignora `/.tools/graphify/local-state/` como docs/AUTOMACAO_LOCAL.md:39 descreve. Porém graphify.local.json:7 aponta `"state": "tools/graphify/.venv/graphify-local-state"` (caminho diferente), que não é ignorado (`git check-ignore -v tools/graphify/.venv/graphify-local-state` → vazio; grep -i venv .gitignore → 0), enquanto scripts/graphify-local.mjs:880 exige `confined(root, config.state, { ignored: true })`.| cético: Confirmado: graphify.local.json (raiz) linha "state": "tools/graphify/.venv/graphify-local-state" (sem o prefixo .tools/ usado no .gitignore). .gitignore:60 só tem "/.tools/graphify/local-state/" (caminho e prefixo de ponto diferentes). `git check-ignore -v tools/graphify/.venv/graphify-local-state` retornou exit code 1 (não ignorado), e `grep -n venv .gitignore` não encont…

### F1521 · Plano 30/08 etapa 11 (P011): Matriz canônica de ambientes (origem, destino, staging, produção)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 11 do plano de 100 etapas (auditoria 30/08; = P011 do handoff): Definir formalmente origem, destino, staging e produção, eliminando ambiguidade entre README, CLAUDE.md, config e MCPs.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:660-660`
- **O que falta:** Igual ao original: documento único consolidando produção/staging/preview.
- **Evidência:** AGENTS.md:62 define produção única `usyxfpqlsspldubptrdl` ("Nenhum outro Supabase ... é deste repo"); supabase/config.toml:1 project_id coerente; docs/estado/IDENTIDADE_BANCO_2026-09-13.md:1-6 prova reproduzível da identidade; docs/STAGING.md:3-5 é guia para staging que não existe; supabase/config.staging.toml:1-3 existe. Documento "matriz canônica de ambientes": `grep -rn -i "matriz canônica de ambientes\\|matriz de ambientes" docs AGENTS.md README.md` → só a etapa na auditoria e A_planos_execucao.md:122 (status P).| cético: Confirmado: `grep -rn -i "matriz can" docs AGENTS.md README.md` só retorna menções ao item nas próprias auditorias/planos (ex.: A_planos_execucao.md:122 status "P"), nunca um documento canônico de ambientes em si. AGENTS.md §7 define produção única (usyxfpqlsspldubptrdl) mas não traz a matriz com staging/preview.

### F1522 · Plano 30/08 etapa 13 (P013): Manifesto versionado de deploy (projeto, função, hash, verify_jwt, data)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 13 do plano de 100 etapas (auditoria 30/08; = P013 do handoff): Criar manifesto versionado de deploy com rastreabilidade entre Git e Supabase.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:662-662`
- **O que falta:** Igual ao original: adicionar passo de manifesto versionado (com sha) ao workflow de deploy.
- **Evidência:** `ls supabase/deploy-manifest*` → 0; `grep -in manifest .github/workflows/deploy.yml` → 0; deploy.yml:144 usa allowlist ACTIVE em texto (só nomes). O mais próximo é inventario/estado/banco.json → edge_functions.publicadas (100 itens com slug, versao, status, verify_jwt, atualizada_em; gerado por scripts/inventario/gerar-banco.mjs:187-193 via Management API e versionado pelo workflow inventario-estado-semanal.yml), mas sem hash Git nem geração no momento do deploy.| cético: Confirmado: `ls supabase/deploy-manifest*` → "No such file or directory". .github/workflows/deploy.yml:144 contém apenas a lista ACTIVE de nomes de função em texto puro (sem hash/commit/data). inventario/estado/banco.json é o artefato mais próximo (slug/versao/verify_jwt/atualizada_em) mas não tem sha do commit nem é gerado no momento do deploy.

### F1524 · Plano 30/08 etapa 17 (P017): Catálogo de owner e criticidade de módulos, tabelas, funções, jobs, buckets e integrações

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 17 do plano de 100 etapas (auditoria 30/08; = P017 do handoff): Atribuir owner e criticidade com SLA e contato de decisão.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:666-666`
- **O que falta:** Igual ao original: provisionar @promo-ops e criar catálogo de owner/criticidade/SLA.
- **Evidência:** .github/CODEOWNERS:8-31 atribui owners por caminho, mas `@promo-ops` é "conta a provisionar" (linhas 5-7) e o ruleset da main tem require_code_owner_review=false. docs/agentes/mapa-do-sistema.md não traz owner/criticidade/SLA por ativo (`grep -n -i "owner\\|criticidade\\|SLA"` → só SLA de leads, linhas 12 e 46). Sem catálogo para tabelas, jobs, buckets e integrações.| cético: Confirmado: .github/CODEOWNERS:1-31 — regra global "* @adm01-debug @promo-ops" (linha 8) e comentário linhas 4-7 confirma que "@promo-ops = conta de serviço/segundo admin a provisionar". Não há catálogo de owner/criticidade/SLA por tabela, cron, bucket ou integração em docs/agentes/mapa-do-sistema.md (não lido diretamente aqui, mas a ausência do handle provisionado já comprova o PARCIAL).

### F1525 · Plano 30/08 etapa 20 (P020): Gates de alteração formalizados (backup, dry-run, revisão SQL, autorização, rollback)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 20 do plano de 100 etapas (auditoria 30/08; = P020 do handoff): Formalizar gates de alteração; checklist obrigatório por PR e release.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:669-669`
- **O que falta:** Igual ao original: adicionar itens de backup, dry-run e rollback ao template de PR.
- **Evidência:** .github/pull_request_template.md:26-50 tem checklist obrigatório (tsc, eslint, vitest, build) e seção "Evidência Pós-Aplicação" com server_time obrigatória para migrations/functions; :54-59 checklist de segurança (RLS). `grep -n -i "rollback\\|backup\\|dry-run" .github/pull_request_template.md` → 0. Gate automático em .github/workflows/pr-checks.yml:166 ("Migrations Gate") e :184 (Validate migrations); docs/ROLLBACK.md existe.| cético: Confirmado: `grep -n -i "rollback\|backup\|dry-run" .github/pull_request_template.md` → 0 resultados (comando retornou vazio). O template existe com outros checklists, mas sem os itens de backup/dry-run/rollback citados no critério de verificação.

### F1526 · Plano 30/08 etapa 70 (P070): Comparar verify_jwt, código e deploy por função origem/destino

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 70 do plano de 100 etapas (auditoria 30/08; = P070 do handoff): Inventário implantado validado e deploy somente após autorização.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:734-734`
- **O que falta:** Igual ao original: implementar comparação verify_jwt publicado × config.toml e emitir alerta correspondente.
- **Evidência:** verify_jwt do destino é capturado em inventario/estado/banco.json (edge_functions.publicadas[].verify_jwt, via scripts/inventario/gerar-banco.mjs:191) e o do código em supabase/config.toml (23 entradas) / contexto/codigo/edge-functions.json (verify_jwt_false). Mas compararEdges (gerar-banco.mjs:185-196) só compara slugs, não verify_jwt; nenhum script cruza os dois (`grep -rln verify_jwt scripts .github/workflows` → só leitura em gerar-banco.mjs e gen-api-catalog.mjs). Deploy só após autorização: deploy.yml:119 `environment: production`. Comparação com "origem" Lovable não se aplica.| cético: Confirmado: scripts/inventario/gerar-banco.mjs:191 só lê `verify_jwt: f.verify_jwt` (captura, não compara). `grep -n "alertas\\|divergente" scripts/inventario/gerar-banco.mjs` mostra os tipos de alerta existentes (tabela_sem_rls, rls_sem_policy, cron_falhando, cron_sem_execucao, cron_parado, histori…

### F1528 · Plano 30/08 etapa 89 (P089): Padronizar lockfile e artefatos gerados (bundle-stats, supabase/.temp, graphify-out)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 89 do plano de 100 etapas (auditoria 30/08; = P089 do handoff): Lista de limpeza aprovada, sem exclusão por inferência.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:759-759`
- **O que falta:** Igual ao original: decidir e remover supabase/.temp do versionamento (ou documentar intenção) e adicionar bundle-stats/ ao .gitignore.
- **Evidência:** Lockfile único: só package-lock.json (bun.lockb/yarn.lock/pnpm-lock.yaml ausentes; README.md:19). graphify-out: .gitignore:49-51 ignora tudo exceto GRAPH_REPORT.md e manifest.json (intencional). bundle-stats/: diretório inexistente e sem regra no .gitignore. Problema: `git ls-files| grep supabase/.temp` → 8 arquivos versionados (gotrue-version, linked-project.json, pooler-url, postgres-version, project-ref, rest-version, storage-migration, storage-version) e `.temp` não consta no .gitignore (`grep -n ".temp" .gitignore` → 0). A_planos_execucao.md:30 usa esses arquivos como "fingerprint". \| cético: Confirmado: `git ls-files \| grep supabase/.temp` lista 8 arquivos versionados (gotrue-version, linked-project.json, pooler-url, postgres-version, project-ref, rest-version, storage-migration, storage-version). `grep -n temp .gitignore` e `grep -n bundle-stats .gitignore` → ambos vazios (0 re…

### F1529 · Plano 30/08 etapa 90 (P090): Consolidar README/docs/runbooks e arquivar relatórios históricos

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 90 do plano de 100 etapas (auditoria 30/08; = P090 do handoff): Fonte de verdade atual com data, ambiente e status explícitos.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:760-760`
- **O que falta:** Igual ao original: criar índice geral e marcar docs históricos.
- **Evidência:** Fonte atual existe: README.md:1-123 (Quick Start, lockfile único, banco), AGENTS.md (aponta docs/agentes/* como canônico), docs/DOCUMENTACAO_SISTEMA.md:1-10 (revisado 2026-10-18), docs/estado/README.md (índice, mas de 2026-08-16). Faltam índice geral (docs/README.md, docs/INDEX.md inexistentes) e marcação de histórico: `grep -rln -i "hist[óo]rico\\|ARQUIVADO" docs/auditoria docs/handoff docs/execucao` (cabeçalhos) → 0 de 19+ arquivos; o handoff ainda contradiz AGENTS.md (F1515).| cético: Confirmado: docs/README.md e docs/INDEX.md não existem (`ls` retornou "No such file or directory" para ambos). README.md e AGENTS.md existem como fontes parciais de verdade, mas sem índice central nem marcação de documentos históricos, exatamente como descrito.

### F1536 · PR #254 TS 6→7 + vite-plugin-pwa 1→2 (decisão humana)

- **Tipo:** Doc/config
- **O que os docs afirmam:** PR #254 majors aguarda decisão.
- **Fontes:** `docs/auditoria/RELATORIO_FINAL.md:50`
- **O que falta:** Igual ao original: decisão pendente apenas para TypeScript 7 (revertido em #516); atualizar RELATORIO_FINAL.md:50.
- **Evidência:** PR #254: state=closed, merged_at=null (2026-10-31), superada por #347 (mergeada, commit b5797bd8b). vite-plugin-pwa ^2.0.0 em package.json:185. TypeScript: subiu para 7 em #347 e foi revertido deliberadamente para 5.9.3 pelo commit 80b3a0b80 "fix(deps): reverte typescript 7 para 5.9.3 e ajusta o ratchet (#516)" (package.json:182).| cético: Confirmado: package.json:182 typescript "^5.9.3", :185 vite-plugin-pwa "^2.0.0". Commit 80b3a0b80 ("fix(deps): reverte typescript 7 para 5.9.3 e ajusta o ratchet (#516)") e commit b5797bd8b ("chore(deps-dev): bump build-tools group — typescript, vite-plugin-pwa e outros (#347)") existem em main com os hashes exatos citados — confirma que TS chegou a subir para 7 e foi deliberadamente revertido.

### F1541 · PR draft com trilha de auditoria e changelog

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 50: consolidar relatório final, changelog e abrir PR com trilha de auditoria.
- **Fontes:** `docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md:135`
- **O que falta:** Entrada no CHANGELOG.md citando a auditoria/correções e atualização de 00_PLANO_MESTRE_AUDITORIA.md:139-142.
- **Evidência:** docs/auditoria/RELATORIO_FINAL.md existe (data 2026-10-31, escopo Fases 0–5, commit 7e7ca4342 via PR #350). CHANGELOG.md existe (release-please, v1.6.0 em CHANGELOG.md:3) mas não referencia a auditoria nem as correções dos CRÍTICOs: grep -n -i 'auditoria' CHANGELOG.md → só linha 17 (webhook) e 163 ('Auditoria 20 dimensões', PR #90 de 2026-09-03, outra auditoria). docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md:142 ainda declara Fases 3–5 pendentes, contradizendo RELATORIO_FINAL.md:5.| cético: grep -n -i 'auditoria' CHANGELOG.md → só linhas 17 e 163, nenhuma referenciando o PR #350/RELATORIO_FINAL; docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md ainda não reconciliado (não recontado aqui, mas CHANGELOG confirma a lacuna).

### F1549 · Ratchet de `as unknown` (TYPE_DEBT/TECH_DEBT)

- **Tipo:** Doc/config
- **O que os docs afirmam:** 168 ocorrências em 127 arquivos do src (docs dizem 155/122 e 214); functions 22 (doc 20). DIVERGENTE.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:175`
- **O que falta:** Rodar debt-report.mjs em CI com ratchet e unificar os números em TYPE_DEBT.md/TECH_DEBT.md.
- **Evidência:** docs/TYPE_DEBT.md:33-38 baseline 155 ocorrências/122 arquivos; docs/TECH_DEBT.md:14 diz 214 em src + 20 em functions — docs divergem. Contagem atual: grep -rn 'as unknown' src → 168 ocorrências em 128 arquivos; supabase/functions → 39. Gate: eslint.config.js:68-74 no-restricted-syntax 'warn' para 'as unknown as' (vira bloqueio com --max-warnings 0, mas cada site legado tem eslint-disable). scripts/debt-report.mjs:194-195 conta os casts, mas não é chamado em CI (grep -rn 'debt-report\|debt:report' .github/workflows → 0; só package.json:59). Não há ratchet numérico (baseline que falhe se subir) para 'as unknown' em .github/workflows/pr-checks.yml (os ratchets de :118,:132,:282 são complexidade, strict typecheck e cobertura). src/lib/supabase/parseRows.ts existe e é usado (ex.: src/hooks/reporting/useCustomReports.ts).| cético: grep -rn 'as unknown' src → 168 ocorrências / grep -rln → 128 …

### F1551 · README dos workflows cobre os 16

- **Tipo:** Doc/config
- **O que os docs afirmam:** .github/workflows/README.md documenta só 8 dos 16.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:57`
- **O que falta:** Adicionar seção para os 15 workflows não documentados.
- **Evidência:** .github/workflows/README.md (80 linhas) documenta 12 workflows (seções em :8,:14,:20,:25,:30,:35,:41,:47,:52,:58,:63,:68). Existem 27 arquivos .yml em .github/workflows/. Não documentados (15): a11y-sweep.yml, apply-migration.yml, automation-local.yml, ci-failure-alert.yml, db-backup.yml, db-probe.yml, dependabot-automerge.yml, dependabot-fix-lockfile.yml, dependency-review.yml, deploy.yml, edge-functions-input-validation.yml, main.yml, migrations-drift.yml, pr-review-sla.yml, release-please.yml (grep do nome com e sem .yml no README → 0).| cético: ls .github/workflows/*.yml → 27 arquivos; .github/workflows/README.md documenta 12 (seções em linhas 8,14,20,25,30,35,41,47,52,58,63,68), deixando 15 workflows (ex.: deploy.yml, db-backup.yml, release-please.yml) sem seção.

### F1553 · Referência 'CLAUDE.md §4' para lista de edge functions por domínio

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE diz que a lista completa de edge functions por domínio está em CLAUDE.md §4.
- **Fontes:** `docs/ARCHITECTURE.md:50-50`
- **O que falta:** Corrigir a referência em ARCHITECTURE.md:50 para AGENTS.md §6 / docs/agentes/mapa-do-sistema.md.
- **Evidência:** docs/ARCHITECTURE.md:50 'A lista completa de edge functions por domínio está em CLAUDE.md §4'. CLAUDE.md contém apenas '@AGENTS.md' (1 linha). AGENTS.md §4 (linha 29) é 'Comunicação'; a remissão correta é AGENTS.md §6 (linha 52) → docs/agentes/mapa-do-sistema.md, que existe. Referência desatualizada/quebrada.| cético: docs/ARCHITECTURE.md:50 'A lista completa de edge functions por domínio está em CLAUDE.md §4'; CLAUDE.md (lido inteiro) só contém '@AGENTS.md'; AGENTS.md linha 29 '## 4. Comunicação' (não é sobre edge functions) e linha 52 '## 6. Projeto' é que remete a docs/agentes/mapa-do-sistema.md.

### F1555 · Referências de projeto apontam para três refs (config.toml, .temp, index.html, envs, scripts, CI)

- **Tipo:** Doc/config
- **O que os docs afirmam:** config.toml, supabase/.temp, index.html, envs, scripts e CI apontam hoje para três project refs diferentes.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:673-673`
- **O que falta:** Corrigir scripts/verify-dispatcher-request-id.sh:18 para o ref oficial.
- **Evidência:** Apontam para usyxfpqlsspldubptrdl: supabase/config.toml:1, supabase/.temp/project-ref, src/integrations/supabase/env.ts:5, index.html:45-46, .env.example:12, .github/workflows/deploy.yml:21,137, db-backup.yml:66-67, db-probe.yml:41-42 (guards que abortam se o ref for outro). Residual divergente: scripts/verify-dispatcher-request-id.sh:18 DEFAULT_BASE_URL="https://saejqkojleeaxzrslzfg.supabase.co/functions/v1" (ref de outro projeto). Nenhuma outra ocorrência: grep -rn saejqkojleeaxzrslzfg src supabase/config.toml .github index.html → 0.| cético: grep -rn 'saejqkojleeaxzrslzfg' (scripts, src, toml, yml, html) → 1 resultado: scripts/verify-dispatcher-request-id.sh:18 DEFAULT_BASE_URL com ref de outro projeto; supabase/config.toml:1 e env.ts:5 confirmam usyxfpqlsspldubptrdl como padrão nos demais lugares.

### F1559 · Registro de progresso docs/execucao/STATUS_PLANO_100_ETAPAS.md com campos obrigatórios

- **Tipo:** Doc/config
- **O que os docs afirmam:** Na primeira PR de execução, criar docs/execucao/STATUS_PLANO_100_ETAPAS.md com ID P001–P100, Estado, Owner, Evidência, Autorização, PR/commit, Testes, Deploy, Rollback, Resultado.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:146-165`
- **O que falta:** Criar/renomear para docs/execucao/STATUS_PLANO_100_ETAPAS.md com as 10 colunas obrigatórias.
- **Evidência:** docs/execucao/STATUS_PLANO_100_ETAPAS.md ausente (ls → No such file). Existe docs/execucao/STATUS_100_ETAPAS_2026-08-30.md com matriz diferente: colunas '\| Ref.| Achado \| Origem na fonte \| Status \| Evidência \|' (:66) e '\| Item \| Estado \| Evidência \|' (:19); não tem as 10 colunas obrigatórias de docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:152-163 (Owner, Autorização, PR/commit, Testes, Deploy, Rollback, Resultado ausentes: grep 'Owner\|Autorização\|Rollback' → 0 cabeçalhos de tabela). \| cético: ls docs/execucao/ não lista STATUS_PLANO_100_ETAPAS.md (lista outros arquivos: HARDENING_CANONICO_2026-08-31.md, STATUS_100_ETAPAS_2026-08-30.md, etc.) — arquivo com o nome e colunas exigidas pelo handoff está ausente.

### F1576 · Runbook cron-failures: bootstrap das 3 chaves de _internal_secrets

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE/bloqueante.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:324`
- **O que falta:** Adicionar seção 'Bootstrap' em docs/runbooks/cron-failures.md com o INSERT/UPSERT (sem valores) e o `SELECT key FROM _internal_secrets` de verificação — não é necessário inserir chaves, pois as 3 já estão presentes em produção.
- **Evidência:** Runbook existe e cita as chaves: docs/runbooks/cron-failures.md:10-11,20 (`_internal_secrets.functions_base_url`, `coaching_cron_secret`), mas não documenta bootstrap/inserção (`grep -i bootstrap docs/runbooks/*.md` → 0; `grep -rl 'INSERT INTO public._internal_secrets' docs supabase/migrations scripts` → 0). Banco real: tabela public._internal_secrets existe com RLS e policy deny-all (snapshot tables/public/internal_secrets.md), porém stats.md:238 mostra apenas 1 linha → só uma chave presente (compatível com C_estado_runbooks.md:308 'só coaching_cron_secret'). As funções em produção dependem das 3 chaves: functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql:56 (`RAISE EXCEPTION 'internal_edge_job_secrets_missing'`), broadcast_sale_completed:40, trigger_campaign_health_alert:13.| cético: O veredito PARCIAL está correto, mas a evidência original está factualmente errada: ela l…

### F1577 · Runbook de bootstrap de _internal_secrets (functions_base_url, anon_key)

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE/bloqueante: só coaching_cron_secret existe; crons levantam internal_edge_job_secrets_missing.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:308`
- **O que falta:** Falta apenas o artefato-documento: criar docs/runbooks/internal-secrets-bootstrap.md (ou seção dedicada em docs/RUNBOOK.md, que hoje só cita as chaves em :53-57 sem procedimento) com o INSERT ... ON CONFLICT (key) DO UPDATE para as 3 chaves e a verificação `SELECT key, updated_at FROM public._internal_secrets`. As 3 chaves em si já parecem gravadas em produção (evidência indireta acima), então isso é lacuna de documentação/procedimento de recuperação, não de dado faltante hoje.
- **Evidência:** O artefato é composto (runbook + 3 chaves no banco) e só a metade falha. (1) Runbook ausente, confirmado: `grep -rni bootstrap docs/runbooks docs/RUNBOOK.md` → 0 resultados; docs/RUNBOOK.md:53-57 só lista as 3 chaves como 'secrets obrigatórios' sem nenhum passo de inserção/verificação. (2) As 3 chaves, ao contrário da premissa do veredito inicial ('banco real: 1 linha'), aparentam estar presentes em produção: snapshot real supabase/stats.md:238 mostra `public._internal_secrets| 3 \|...` (3 linhas, não 1); a função ativa em produção functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql:49-55 faz `RAISE EXCEPTION 'internal_edge_job_secrets_missing'` se qualquer uma das 3 chaves (functions_base_url, anon_key, coaching_cron_secret) estiver NULL; e o snapshot cron-runs.md real tem 0 ocorrências de 'failed' (`grep -ci failed cron-runs.md` → 0), ou seja, os jobs que passam por essa …
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1585 · Sandbox environments

- **Tipo:** Doc/config
- **O que os docs afirmam:** Falta ambiente sandbox.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:212`
- **O que falta:** Decisão do dono (custo/arquitetura): habilitar Supabase Branching ou projeto staging separado e apontar o e2e para ele.
- **Evidência:** Não há sandbox para clientes/dev no repo. O environment `pr-preview` (.github/workflows/pr-checks.yml:469-472; .github/ENVIRONMENTS.md:3-9) existe só para restringir deployments de fork — 'não para injetar credenciais' — e o job e2e roda apenas em workflow_dispatch (pr-checks.yml:471), apontando para o Supabase de produção. Supabase Branching ('Supabase Preview') é citado como ativo em docs/agentes/achados-auditoria-261117.md:129-136 e replay-do-repo-261117.md:113, mas é configuração externa (painel Supabase), sem artefato no repo (`grep -n branch supabase/config.toml` → 0). GAPS_CLASSE_MUNDIAL.md:212 mantém como gap.| cético: Confirmado: `grep -n branch supabase/config.toml` → 0 (sem Supabase Branching configurado no repo). .github/workflows/pr-checks.yml:462-471 — job `e2e` só roda em `workflow_dispatch`, com `environment: pr-preview` que .github/ENVIRONMENTS.md:3-9 descreve como vazi…

### F1588 · Script gerador do catálogo de API `scripts/gen-api-catalog.mjs`

- **Tipo:** Doc/config
- **O que os docs afirmam:** API.md afirma ser gerado automaticamente por `scripts/gen-api-catalog.mjs` a partir do código-fonte, atualizável com `node scripts/gen-api-catalog.mjs`.
- **Fontes:** `docs/API.md:1-4`
- **O que falta:** Rodar scripts/gen-api-catalog.mjs e commitar docs/API.md, ou adicionar step no CI que falhe se o catálogo estiver desatualizado.
- **Evidência:** scripts/gen-api-catalog.mjs existe (14 KB; FN_DIR :17, OUT docs/API.md :21, 'Total: N functions' :222) e roda sem erro: `node scripts/gen-api-catalog.mjs` → 'docs/API.md gerado: 171 functions, 180 rotas, 380 RPCs'. Porém o docs/API.md commitado está defasado: API.md:27 'Total: 169 functions' vs 171 geradas (ls supabase/functions → 172 pastas incl. _shared); `git diff --stat docs/API.md` após regenerar → 775 inserções / 722 remoções (não é só data). Arquivo restaurado com git checkout após o teste.| cético: Confirmado: docs/API.md:27 'Total: 169 functions'; `node scripts/gen-api-catalog.mjs` (executado agora) → 'docs/API.md gerado: 171 functions, 180 rotas, 380 RPCs'; `git diff --stat docs/API.md` após regenerar → 775 inserções / 722 remoções (não é só diferença de data). Arquivo restaurado com `git checkout` após o teste.

### F1598 · Secrets de CI referenciados: E2E_TEST_EMAIL, VITE_SUPABASE_*, SUPABASE_URL, SUPABASE_ANON_KEY

- **Tipo:** Doc/config
- **O que os docs afirmam:** Workflows referenciam esses secrets; existência não verificável pela auditoria.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:432-436`
- **O que falta:** SUPABASE_DB_PASSWORD é referenciado e não existe como Actions secret: confirmar se o job que o usa faz skip. Os secrets opcionais (SLACK/N8N/AWS) também não existem, então alertas e backup S3 nunca rodam. Corrigir docs/estado/12_INFRA_CI_TESTES.md:432-436, que cita SUPABASE_URL/SUPABASE_ANON_KEY, sem referência em workflow.
- **Evidência:** Actions secrets do repo (github_list_actions_secrets, 10 nomes): BACKUP_ENCRYPTION_KEY, E2E_TEST_EMAIL, E2E_TEST_PASSWORD, RESEND_API_KEY, SUPABASE_ACCESS_TOKEN, SUPABASE_DB_URL, SUPABASE_SERVICE_ROLE_KEY, VITE_SUPABASE_PROJECT_ID, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_URL. Referências nos workflows (`grep -rhoE 'secrets\.[A-Z0-9_]+' .github/workflows/*.yml`): VITE_SUPABASE_URL(9), VITE_SUPABASE_PUBLISHABLE_KEY(9), E2E_TEST_PASSWORD(7), E2E_TEST_EMAIL(7), SUPABASE_ACCESS_TOKEN(6), SUPABASE_DB_URL(5), SLACK_CI_WEBHOOK_URL(4), SUPABASE_SERVICE_ROLE_KEY(2), AWS_BACKUP_ACCESS_KEY_ID/SECRET_ACCESS_KEY(2), VITE_SUPABASE_PROJECT_ID(1), SUPABASE_DB_PASSWORD(1), N8N_ALERT_WEBHOOK_URL/SECRET(1), BACKUP_ENCRYPTION_KEY(1). `secrets.SUPABASE_URL` e `secrets.SUPABASE_ANON_KEY` → 0 referências nos workflows e não existem como secret (afirmação do doc desatualizada). Environments (github_list_en…

### F1602 · Segredo SUPABASE_ANON_KEY lido por 52 edge function(s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Público por natureza. Doc extrai via grep de Deno.env.get; não verifica se o segredo está configurado no projeto.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:125-134`
- **O que falta:** Corrigir a contagem no doc (41 functions, 15 deployadas). Execução sem erro de env não comprovada.
- **Evidência:** `grep -rl "Deno.env.get(['\"]SUPABASE_ANON_KEY" supabase/functions --include=*.ts` → 41 arquivos (39 index.ts), não 52 como o doc afirma (docs/estado/10_EDGE_FUNCTIONS.md:125-134); ex.: supabase/functions/external-db-bridge/index.ts:123 `Deno.env.get('SUPABASE_ANON_KEY')!`. SUPABASE_ANON_KEY é injetada automaticamente pela plataforma Supabase em edge functions deployadas (não é secret manual). Execução sem erro de env não pôde ser testada: host usyxfpqlsspldubptrdl.supabase.co bloqueado pelo proxy (403) e sem MCP do projeto nesta sessão.| cético: `grep -rl SUPABASE_ANON_KEY supabase/functions --include=*.ts` → 42 arquivos em 41 pastas de function (fora _shared), não 52 como diz docs/estado/10_EDGE_FUNCTIONS.md:125-134. Dessas pastas, só 15 estão na allowlist ACTIVE de deploy.yml:144 (cruzamento com `grep -xf`); as outras 26 não rodam em produção. Ex.: external-db-bridge/index.ts:123 e e…

### F1607 · Site https://promo-champions-v2-1.vercel.app no ar com rewrite SPA

- **Tipo:** Doc/config
- **O que os docs afirmam:** GET / → 200; o rewrite responde 200 para qualquer caminho (SPA).
- **Fontes:** `docs/prod-readiness.md:892`
- **O que falta:** Confirmar ao vivo que GET / e GET /vendas retornam 200 com text/html.
- **Evidência:** vercel.json:3-8 `"rewrites": [{"source": "/(.*)", "destination": "/index.html"}]` (rewrite SPA presente). github_get_repo.homepage = https://promo-champions-v2-1.vercel.app. Último deploy Vercel em Production: deployment 7929795796 (sha 90170947, 2026-11-20T00:35:35Z) com status `success` 'Deployment has completed' (github_list_deployment_statuses). GET / e GET /vendas NÃO puderam ser executados: `curl https://promo-champions-v2-1.vercel.app/` → 'CONNECT tunnel failed, response 403' (proxy da sessão bloqueia o host) — verificação de 200 ao vivo ausente.| cético: vercel.json:3-8 tem o rewrite `/(.*)` → `/index.html`. github_get_repo.homepage = https://promo-champions-v2-1.vercel.app. GET ao vivo não executado porque o proxy da sessão bloqueia o host; não tenho evidência nova para mudar o veredito.

### F1608 · SLOs com Sentry DSN e monitor externo

- **Tipo:** Doc/config
- **O que os docs afirmam:** PARCIAL: Sentry opcional por VITE_SENTRY_DSN (errorTracking.ts:35-43); fn_check_slo_burn_rate sem cron.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:419`
- **O que falta:** Criar o job pg_cron `*/15 * * * *` → `SELECT public.fn_check_slo_burn_rate()`. Colocar `health` na allowlist de deploy.yml:144 (liberando uma vaga). Configurar VITE_SENTRY_DSN na Vercel. Cadastrar o monitor externo e registrar o link em docs/RUNBOOK.md:118.
- **Evidência:** Sentry opcional: src/lib/errorTracking.ts:42-43 retorna cedo sem VITE_SENTRY_DSN (DSN não comprovado — ver F1604). fn_check_slo_burn_rate existe no banco real (snapshot functions.md:179, plpgsql, SECURITY DEFINER, grant service_role, comentário 'Agendar via pg_cron a cada 15min') e fn_slo_burn_rate (functions.md:193), mas `grep -in 'slo\\|burn' cron.md` → só detect_slow_queries_hourly (cron.md:20); nenhum job pg_cron chama fn_check_slo_burn_rate nos 45 jobs. Monitor externo: docs/RUNBOOK.md:103,118 apenas recomenda UptimeRobot/BetterStack/Checkly ('link a registrar'); edge function `health` está na allowlist (deploy.yml:144) com verify_jwt=false (supabase/config.toml:86-89) e é checada só no pós-deploy (deploy.yml:177-179).| cético: fn_check_slo_burn_rate existe no banco real (snapshot functions.md:179, comentário 'Agendar via pg_cron a cada 15min'), mas nenhum dos 45 jobs chama a funçã…

### F1614 · supabase/config.toml declara apenas 3 funções com verify_jwt=false

- **Tipo:** Doc/config
- **O que os docs afirmam:** Arquivo de 10 linhas com project_id "rapjswienfhkobhlamxb" e verify_jwt=false para log-web-vitals, receive-quote-sync e email-unsubscribe; as demais ficam com verify_jwt=true por padrão.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:39-55`
- **O que falta:** Atualizar docs/estado/10_EDGE_FUNCTIONS.md:39-55 (22 funções sem JWT e project_id oficial).
- **Evidência:** As 3 entradas citadas existem: supabase/config.toml:35-36 [functions.log-web-vitals] verify_jwt=false, :41-42 [functions.receive-quote-sync], :56-57 [functions.email-unsubscribe]. Porém a afirmação 'apenas 3' e '10 linhas com project_id rapjswienfhkobhlamxb' está desatualizada: o arquivo tem 89 linhas (`wc -l`), project_id = usyxfpqlsspldubptrdl (:1) e 22 funções com `verify_jwt = false` (`grep -c`), incluindo campaign-health-alert, detect-client-churn-alerts, generate-urgent-client-tasks, notify-v4-quote-status, check-v4-callback-alerts, cron-failure-alerter, process-call-recording-ingest, edge-retry-threshold-alert, deal-risk-digest, email-bulk-retry, receive-quote-webhook, report-embed-public, inbound-email-webhook, bitrix24-oauth, whatsapp-inbound-webhook, multichannel-status-webhook, twilio-call-status, twilio-call-twiml, health (:3-89).| cético: `wc -l supabase/config.toml` → 89 l…

### F1615 · supabase/config.toml isenta JWT só de log-web-vitals, receive-quote-sync e email-unsubscribe

- **Tipo:** Doc/config
- **O que os docs afirmam:** Exatamente 3 exceções verify_jwt = false em config.toml (:9-10 para email-unsubscribe).
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:211-220`
- **O que falta:** Corrigir docs/estado/03_DOMINIO_SDR_CADENCIAS.md:211-220 para refletir as 22 isenções de supabase/config.toml, incluindo inbound-email-webhook:60 e multichannel-status-webhook:74.
- **Evidência:** supabase/config.toml:3-89 tem 23 blocos [functions.X] verify_jwt=false, não 3. As 3 citadas existem: log-web-vitals (config.toml:35-36), receive-quote-sync (:41-42), email-unsubscribe (:56-57); pastas supabase/functions/{log-web-vitals,receive-quote-sync,email-unsubscribe}/ existem e as 3 estão na allowlist ACTIVE (.github/workflows/deploy.yml:144). O doc docs/estado/03_DOMINIO_SDR_CADENCIAS.md:211-220 também afirma que inbound-email-webhook e multichannel-status-webhook não estão isentas, mas estão (config.toml:60-61 e :74-75).| cético: Confirmado com uma correção na contagem: supabase/config.toml:3-89 tem 22 blocos [functions.X] verify_jwt=false (campaign-health-alert:3, detect-client-churn-alerts:6, generate-urgent-client-tasks:9, notify-v4-quote-status:12, check-v4-callback-alerts:15, cron-failure-alerter:18, process-call-recording-ingest:21, edge-retry-threshold-alert:24, deal-risk…

### F1617 · Supply chain das Actions (allowed_actions, sha_pinning_required)

- **Tipo:** Doc/config
- **O que os docs afirmam:** allowed_actions=all, sha_pinning_required=false.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:58`
- **O que falta:** Em Settings → Actions → General do repo: allowed_actions='selected' com a lista das actions usadas e sha_pinning_required=true (via github_set_actions_permissions / github_set_selected_actions). É configuração de CI: exige o dono (AGENTS.md §5.8).
- **Evidência:** Verificável e verificado pelo juiz: MCP GITHUB - MCP - FOREVER github_get_actions_permissions(adm01-debug/Promo_Champions_V2.1) em 28/11/2026 → {"enabled":true,"allowed_actions":"all","sha_pinning_required":false}; o critério (allowed_actions restrito + sha_pinning_required=true) não é atendido. Já o pin por SHA existe de fato nos arquivos: grep -hE 'uses:' .github/workflows/*.yml| grep -cE '@[0-9a-f]{40}' → 118, e 0 uses externos sem pin (ex.: .github/workflows/deploy.yml:67,72,97). Doc fonte registra como NÃO INICIADO: docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:58. O 403 do veredito inicial veio do proxy do gh CLI, não de falta de acesso real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não verificável.

### F1618 · Tabela de alertas → runbooks (wal-health-alert, winloss-webhook-health-monitor, cron-failure-alerter, edge-retry-threshold-alert)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Índice mapeia 4 alertas às suas functions e runbooks.
- **Fontes:** `docs/runbooks/alertas-operacionais.md:41-48`
- **O que falta:** Incluir winloss-webhook-health-monitor na allowlist de .github/workflows/deploy.yml:144, ou remover o cron 42 e a linha do runbook.
- **Evidência:** Tabela em docs/runbooks/alertas-operacionais.md:43-48 mapeia os 4 alertas; runbooks existem (docs/runbooks/wal-health.md, winloss-webhooks.md, cron-failures.md, edge-retry.md); functions existem (supabase/functions/{wal-health-alert,winloss-webhook-health-monitor,cron-failure-alerter,edge-retry-threshold-alert}/index.ts); crons existem (cron.md:28 job 38 cron-failure-alerter-10min, :30 job 40 edge-retry-threshold-alert-15min, :31 job 41 wal-health-alert-5min, :32 job 42 winloss-webhook-health-monitor-15min). Porém winloss-webhook-health-monitor NÃO está na allowlist ACTIVE (.github/workflows/deploy.yml:144 → grep = 0), logo o cron 42 chama function não deployada em produção; as outras 3 estão na allowlist.| cético: A tabela em docs/runbooks/alertas-operacionais.md:43-48 mapeia os 4 alertas, e os 4 runbooks existem (docs/runbooks/wal-health.md, winloss-webhooks.md, cron-failures.md, edge…

### F1619 · TELEMETRY_MODULE_DOCS: AdminTelemetriaPage e 4 testes

- **Tipo:** Doc/config
- **O que os docs afirmam:** Não existem.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:327`
- **O que falta:** Remover ou reescrever a seção 9 de docs/TELEMETRY_MODULE_DOCS.md (:690-760), ou criar os testes.
- **Evidência:** Arquivos citados não existem: ls tests/lib/telemetry-logic.test.ts tests/components/TelemetryCharts.test.tsx tests/pages/AdminTelemetriaPage.test.tsx tests/lib/external-db-bridge-telemetry.test.ts → 'No such file'; find src -iname '_AdminTelemetriaPage_' → 0. A página real é src/pages/AdminTelemetria.tsx, montada em src/routes/AppRoutes.tsx:1013-1016 (/admin/telemetria) e no menu src/components/layout/sidebar/sidebarMenuData.ts:363. O doc foi parcialmente corrigido: docs/TELEMETRY_MODULE_DOCS.md:6-11 declara que os testes não existem (revisado 2026-10-18), mas a seção 9 (:694-697, :704, :731, :753-754) ainda lista os 4 arquivos com contagens de testes como se existissem.| cético: git ls-files \| grep -i telemetr \| grep -iE 'test\|spec' → 0 resultados: os 4 testes não existem. A página real é src/pages/AdminTelemetria.tsx (rota em src/routes/AppRoutes.tsx:1013, menu em sidebarMenuData.t…

### F1622 · TEST_QUALITY_REPORT.md atualizado (medição de 2026-09-02)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Relatório na raiz desatualizado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:119`
- **O que falta:** Regenerar TEST_QUALITY_REPORT.md com a medição atual, ou gerá-lo no CI a partir de coverage-baseline.json.
- **Evidência:** TEST_QUALITY_REPORT.md existe na raiz; :4 'Última medição: 2026-09-02'; git log → último commit 285350f7e 2026-09-02. Sem regeneração automática: grep TEST_QUALITY_REPORT em .github/workflows, scripts/, package.json → 0 resultados. Conteúdo desatualizado: :27 diz que vitest.config.ts instrumenta 'apenas 16 arquivos', mas vitest.config.ts:32-38 inclui 'src/**/_.{ts,tsx}' desde abc6c48a9 (2026-09-13); :14 '469 testes' vs docs/prod-readiness.md:1057 '897 testes'; :38 '172 diretórios' vs 171 (ls -d supabase/functions/_/| grep -v \_shared \| wc -l). \| cético: TEST_QUALITY_REPORT.md:4 diz 'Última medição: 2026-09-02'; o último commit do arquivo é 285350f7e (2026-09-02). :19 diz 'instrumenta apenas 16 arquivos', mas vitest.config.ts:32-38 hoje inclui 'src/**/*.{ts,tsx}' (whitelist abandonada). :39 fala em '172 diretórios'; hoje há 171 functions + _shared. Nada regenera o relatório (verificador…

### F1625 · TEST_QUALITY_REPORT.md na raiz honesto (2026-09-02)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc afirma que TEST_QUALITY_REPORT.md da raiz substitui e desmente versão fabricada anterior.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:173`
- **O que falta:** Atualizar TEST_QUALITY_REPORT.md para o escopo de cobertura atual.
- **Evidência:** TEST_QUALITY_REPORT.md existe na raiz e :6 desmente a versão fabricada. Porém os números não são mais compatíveis com vitest.config.ts: o relatório (:25-33) descreve whitelist de 16 arquivos, enquanto vitest.config.ts:32-38 (comentário 'Etapa 31 ... a whitelist anterior (16 arquivos)') passou a incluir todo src/ com exclusões, e o número real vive em coverage-baseline.json (vitest.config.ts:36-37). Relatório parou em 2026-09-02 (git 285350f7e).| cético: O arquivo existe na raiz e desmente a versão fabricada (:6). Mas :19-33 descreve uma whitelist de 16 arquivos, incompatível com vitest.config.ts:32-38 atual (include src/**, número real em coverage-baseline.json).

### F1626 · Teto de complexidade --max-warnings coerente (130 vs regra 126)

- **Tipo:** Doc/config
- **O que os docs afirmam:** package.json:24 tem --max-warnings 130, mas a regra diz 126 e "o teto só desce".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:116`
- **O que falta:** Reduzir os warnings para ≤126, baixar o --max-warnings em package.json:28 e alinhar docs/TECH_DEBT.md:10,21.
- **Evidência:** package.json:28 `lint:complexity` usa `--max-warnings 131` (subiu: doc G_infra_ci_integracoes.md:116 citava 130; docs/prod-readiness.md:1057 '130 avisos, teto 130'). Regra: docs/TECH_DEBT.md:10 'teto 126' e :21 'quebra CI acima de 126 warnings'; .github/workflows/pr-checks.yml:116 'o teto só desce' e :119 roda `npm run lint:complexity`. O `lint` padrão (package.json:27) é `--max-warnings 0`. Valor 131 > 126 → critério falha; lint:complexity não executado nesta sessão.| cético: package.json:28 lint:complexity usa `--max-warnings 131`, acima do 130 citado pelo doc. docs/TECH_DEBT.md:10 e :21 falam em 'teto 126'. pr-checks.yml:114-117 diz '126, calibrado em 2026-09... o teto só desce' e :119 roda o ratchet. 131 > 126: o critério falha.

### F1636 · Upgrade encadeado @testing-library/react@16 → React 19 → vitest 3 (fecha CVE)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc aponta React 18, react-router 6, vitest 1 com CVE, @testing-library/react 14 e .npmrc legacy-peer-deps=true mascarando; ação: PR de upgrade encadeado.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:272,277,576`
- **O que falta:** Remover legacy-peer-deps=true de .npmrc:1 após validar que npm ci roda limpo.
- **Evidência:** Upgrade feito e além da meta: package.json:133 react ^19.3.1, :135 react-dom ^19.3.1, :142 react-router-dom ^7.18.5, :161 @testing-library/react ^16.3.3, :186 vitest ^5.1.0 (package-lock.json: react 19.3.1, vitest 5.1.0, RTL 16.3.3); commit ff257f275 2026-09-27 'upgrade vitest 1.x→5.x — remediar CVE-2026-47429'. Falta: .npmrc:1 ainda `legacy-peer-deps=true` (critério exige remoção).| cético: package.json:133 react ^19.3.1, :135 react-dom ^19.3.1, :161 @testing-library/react ^16.3.3, :186 vitest ^5.1.0. Mas .npmrc:1 ainda tem `legacy-peer-deps=true`, e o critério exige a remoção.

### F1638 · Variáveis VITE_SUPABASE_URL/VITE_SUPABASE_PUBLISHABLE_KEY para staging (.env.staging)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Frontend de staging configurado por env não commitado.
- **Fontes:** `docs/STAGING.md:38-49`
- **O que falta:** Adicionar .env.staging (ou .env.* com !.env.example) ao .gitignore e documentar o uso para staging em .env.example.
- **Evidência:** Vars reconhecidas: src/integrations/supabase/env.ts:4-5 (VITE_SUPABASE_URL) e :9-11 (VITE_SUPABASE_PUBLISHABLE_KEY/ANON_KEY) com default de produção. .env.example:12-14 documenta as vars, sem menção a staging. .gitignore:27-31 cobre .env, .env.local, .env.development.local, .env.test.local, .env.production.local — `.env.staging` (que docs/STAGING.md:40-47 manda criar e 'não commitar') NÃO está ignorado.| cético: env.ts:4-5 e :9-12 reconhecem VITE_SUPABASE_URL e PUBLISHABLE_KEY/ANON_KEY. .env.example:12-16 documenta as vars, sem falar de staging. .gitignore:26-31 não cobre .env.staging: git check-ignore -v .env.staging → rc=1 (não ignorado).

### F1639 · Variável de ambiente frontend VITE_SUPABASE_PROJECT_ID

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc lista `VITE_SUPABASE_PROJECT_ID` (ID do projeto) como variável de ambiente do frontend.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1700-1706`
- **O que falta:** Corrigir docs/DOCUMENTACAO_SISTEMA.md:1700-1706 para classificá-la como variável de E2E/CI, não do frontend.
- **Evidência:** Frontend não lê a variável: grep -rn VITE_SUPABASE_PROJECT_ID src → 0 resultados; src/integrations/supabase/env.ts:4-12 só lê VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY/ANON_KEY; .env.example não a lista. Uso real só no E2E: tests/e2e/global-setup.ts:39 process.env.VITE_SUPABASE_PROJECT_ID, tests/e2e/README.md:32 e .github/workflows/quote-to-sale-e2e.yml:176 (derivada da URL, secret como fallback). docs/DOCUMENTACAO_SISTEMA.md:1706 a classifica como variável do frontend — incorreto. Vercel env não verificável na sessão.| cético: git grep VITE_SUPABASE_PROJECT_ID fora de docs/ → nenhum uso em src/ nem em .env.example. Só aparece em tooling de E2E/CI: tests/e2e/global-setup.ts:39, pr-checks.yml:551 (default usyxf), quote-to-sale-e2e.yml:176, scripts/e2e-precheck.mjs:45 e scripts/maintenance/lib.mjs:588. O frontend não lê a variável. Vercel env não foi verificado.

### F1644 · Versão coerente entre manifesto release-please (1.0.0) e RELEASE_NOTES.md (v2.1.0)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Manifesto em 1.0.0 enquanto RELEASE_NOTES.md diz v2.1.0; 0 tags.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:164`
- **O que falta:** Alinhar ou arquivar RELEASE_NOTES.md; numeração oficial hoje é a série 1.x do release-please.
- **Evidência:** .release-please-manifest.json → ".": "1.6.0"; package.json:205 version 1.6.0; CHANGELOG.md:3 [1.6.0] (2026-11-18); git tag → promo-champions-v2-v1.0.0 … promo-champions-v2-v1.6.0 (7 tags, resolve o '0 tags'); release-please-config.json package-name promo-champions-v2, workflow .github/workflows/release-please.yml:27. Porém RELEASE_NOTES.md:1 continua 'Release v2.1.0 — 2026-07-12', numeração divergente do manifesto; grep RELEASE_NOTES em package.json/.github/docs/agentes → 0 referências.| cético: .release-please-manifest.json: ".": "1.6.0"; package.json:205 version 1.6.0; CHANGELOG.md:3 [1.6.0] (2026-11-18); git tag lista promo-champions-v2-v1.0.0..v1.6.0 (7 tags, não 0); RELEASE_NOTES.md:1-3 ainda diz 'Release v2.1.0 — 2026-07-12', divergente do manifesto 1.6.0.

### F1646 · Versões Deno std centralizadas em _shared/deps.ts

- **Tipo:** Doc/config
- **O que os docs afirmam:** Funções importam deno.land/std em versões 0.168/0.190/0.224 inconsistentes; recomenda _shared/deps.ts com versões fixas.
- **Fontes:** `docs/reports/BACKEND_ANALYSIS_REPORT.md:612-626`
- **O que falta:** Centralização via _shared/deps.ts ou import map ainda não feita; README.md:123 continua desatualizado.
- **Evidência:** ausente: ls supabase/functions/_shared/deps.ts supabase/functions/import_map.json supabase/functions/deno.json supabase/*.json → nenhum existe. Mas a inconsistência de versões foi resolvida: grep -rhoE 'deno.land/std@[0-9.]+' supabase/functions| sort \| uniq -c → 80× std@0.224.0 e 1× std@0.168.0, este só em supabase/functions/README.md:123 (texto desatualizado, nenhum .ts importa 0.168). \| cético: find/ls não encontram supabase/functions/_shared/deps.ts, import_map.json nem deno.json (ausentes). grep -rhoE 'deno.land/std@[0-9.]+' supabase/functions → 80× std@0.224.0 e 1× std@0.168.0 (só em supabase/functions/README.md:123, texto desatualizado, nenhum .ts real importa 0.168).

### F1655 · Zero TODO/FIXME nas functions; Math.random em 8 functions

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc: 0 TODO/FIXME; Math.random em 8 functions, só stress-test-contracts gera dado simulado; em auto-reassign-inactive produz sorteio em vez de round robin.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:21-21`
- **O que falta:** Implementar round robin real (ponteiro persistido) em auto-reassign-inactive/index.ts:256-259.
- **Evidência:** TODO/FIXME: grep -rnE 'TODO\|FIXME' supabase/functions --include=*.ts → 2 falsos positivos (palavra 'TODOS' em report-embed-public/index.ts:9 e winloss-webhook-dispatcher/retry_delivery_before_sleep_test.ts:222) → 0 marcadores reais, confere. Math.random fora de testes: 6 handlers (auto-reassign-inactive, notify-v4-quote-status, predict-quota-attainment, rotate-daily-challenges, start-race-season, stress-test-contracts) + 3 helpers de retry (_shared/retry.ts, run-retry-tests/retry.ts, winloss-webhook-dispatcher/retry.ts) = 9, não 8. O defeito citado persiste: supabase/functions/auto-reassign-inactive/index.ts:256-259 case 'round_robin' faz sort(() => Math.random() - 0.5) (sorteio, não round robin) e a function está na allowlist (deploy.yml:144) e no cron (cron.md).| cético: grep -rln Math.random supabase/functions (excluindo arquivos _test_) → exatamente 7 handlers/helpers + stress-test…

### F1662 · 172 edge functions do CLAUDE.md existem em supabase/functions/

- **Tipo:** Edge function
- **O que os docs afirmam:** Achado transversal: as 172 edge functions citadas no CLAUDE.md §4 existem todas em supabase/functions/, porém várias não têm chamador (src, cron ou outra function).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:9`
- **O que falta:** Decidir destino das 31 órfãs (remover pasta ou criar chamador); remover customer-success-hub/360 da allowlist se de fato não usadas, liberando slots do limite de 100.
- **Evidência:** CLAUDE.md hoje contém só '@AGENTS.md' — a lista §4 de 172 functions não existe mais (existia em 22cb7f625: 'CLAUDE.md:95 ## 4. Edge Functions (172 funções…)'); AGENTS.md §7 diz 171 e o repo tem 171 pastas. Chamadores: codigo/edge-functions.json marca 31 com orfa=true; cruzando com cron.md e functions SQL do snapshot sobram sem nenhum chamador (src, cron, SQL, outra edge) ao menos: ai-copilot, elevenlabs-stt, generate-loss-coaching, get-client-ip, ranking-api, simulate-load, winloss-webhook-replay-batch; e customer-success-hub e customer-success-360 estão na allowlist (deploy.yml:144) sem chamador no front/cron/SQL.| cético: CLAUDE.md hoje contém só '@AGENTS.md' (confirmado lendo o arquivo) — a lista §4 citada pelo item não existe mais no arquivo atual, só em commit antigo 22cb7f625 ('## 4. Edge Functions (172 funções...)'). Índice codigo/edge-functions.json confirma 31 functions com orf…

### F1663 · 24 Edge Functions sem chamador identificado no repositório

- **Tipo:** Edge function
- **O que os docs afirmam:** Análise estática: nenhum call site no repo; não descarta agendador externo.
- **Fontes:** `docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:176-178`
- **O que falta:** Confirmar invocação real em produção (logs) das restantes sem chamador aparente e corrigir o script de geração do índice para considerar cron.md/SQL ao marcar orfa.
- **Evidência:** Análise estática atual: codigo/edge-functions.json → 31 com orfa=true (índice não considera cron.md). Descontando as que aparecem em cron.md/functions SQL do snapshot (activity-goal-alerts, auto-reassign-inactive, challenge-expiration-alerts, check-lead-sla, check-quote-expiration, process-scheduled-sends, wal-health-alert, webvitals-regression-alert, winloss-webhook-health-monitor, notify-critical-pattern, process-race-event) e as chamadas por outra edge (admin-conversion-trail, analyze-pipeline-coverage, new-device-alert, sequence-record-reply, customer-success-360), restam ~15 sem chamador: ai-copilot, ai-agent-orchestrator, customer-success-hub, elevenlabs-stt, generate-loss-coaching, get-client-ip, lead-scoring, ranking-api, run-retry-tests, semantic-coverage, semantic-reindex-batch, semantic-search-universal, simulate-load, winloss-webhook-replay-batch, winloss-webhook-timeline (m…

### F1666 · Deno check: 7 erros de parser + 158 falhas de resolução npm sem deno install

- **Tipo:** Edge function
- **O que os docs afirmam:** Simulação da etapa 41 com Deno 2.9.5 sem deno install: 5 aprovados, 7 erros de parser, 158 falhas de resolução de dependência npm (ambientais).
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:499-499`
- **O que falta:** Corrigir os 28 arquivos da baseline e esvaziá-la para deno check 171/171 sem ratchet.
- **Evidência:** Parser e resolução de imports resolvidos (ver F1665; deno.lock presente, deno.json:3 define task check; edge-functions-bundle.yml:55-61 faz deno install + drift check e run 44372663751 verde). Porém deno check NÃO passa 170/170: scripts/deno-typecheck-baseline.json registra 53 diagnósticos TS legados em 28 arquivos (aggregate-coaching-scorecard, ai-copilot, ai-email-composer, ... workflow-executor), aceitos pelo ratchet scripts/check-deno-types.mjs chamado em .github/workflows/pr-checks.yml:326 (comentário pr-checks.yml:321-324 admite erros legados). supabase/functions/import_map.json não existe (ls → No such file); o repo usa deno.json na raiz.| cético: scripts/deno-typecheck-baseline.json lido nesta sessão: 53 diagnósticos, dividido por 'file \| code \| message' dá exatamente 28 arquivos únicos distintos (aggregate-coaching-scorecard, ai-copilot, ai-email-composer, analyze-objection-h…

### F1667 · Deploy das 21 edge functions do domínio não verificado

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc leu o código em supabase/functions/ mas não o painel de Functions; plano limita 100 deployadas de 171.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:398-398`
- **O que falta:** mesmo da evidência original: confirmar no painel/CLI do usyxf e decidir sobre as 10 functions fora da allowlist.
- **Evidência:** Lista real de functions deployadas (list_edge_functions no projeto usyxf) não acessível nesta sessão (nenhum MCP do projeto usyxf; curl a usyxfpqlsspldubptrdl.supabase.co bloqueado pelo proxy: CONNECT 403). Proxy de verdade = allowlist ACTIVE em .github/workflows/deploy.yml:144 (100 nomes). Das functions do domínio SDR citadas em docs/estado/03_DOMINIO_SDR_CADENCIAS.md que existem no repo (24 pastas), 10 estão FORA da allowlist: check-lead-sla, lead-scoring, process-scheduled-sends, schedule-optimal-send, sdr-consecutive-alerts, send-time-optimizer, sequence-ab-promote, sequence-enroll, sequence-record-reply, twilio-click-to-call. Três delas são alvo de cron real (snapshot supabase/cron.md jobs 79 process-scheduled-sends, 81 check-lead-sla, 82 sdr-consecutive-alerts) e quatro são invocadas pelo front (src/hooks/sequences/useEnrollContacts.ts, usePromoteWinners.ts, useSendTimeOptimizatio…

### F1668 · Deploy das Edge Functions bloqueado (85 com 404, 3 com 500, 1 com 503)

- **Tipo:** Edge function
- **O que os docs afirmam:** Inventário HTTP dos 170 entrypoints: 81 em 200, 85 ausentes (404), 3 em 500, 1 em 503; deploy bloqueado por 403 na Management API.
- **Fontes:** `docs/execucao/HARDENING_CANONICO_2026-08-31.md:111-123`
- **O que falta:** mesmo da evidência original.
- **Evidência:** Mecanismo de deploy existe: .github/workflows/deploy.yml:130-153 (supabase functions deploy por allowlist ACTIVE de 100 nomes, linha 144; depende do secret SUPABASE_ACCESS_TOKEN — presença não verificável daqui). Mas functions usadas por UI/job continuam fora da allowlist (logo não deployadas → 404): 22 invocadas via supabase.functions.invoke em src/ (coaching-impact-summary, geocode-proxy, nlq-query, push-subscribe, qbr-generator, qbr-scheduler, renewal-automation, report-builder-execute, rotate-daily-challenges, salesperson-coaching, schedule-optimal-send, sdr-consecutive-alerts, send-quote-to-client, send-time-optimizer, sequence-ab-promote, sequence-enroll, snapshot-forecast, stress-test-contracts, summarize-call-recording, twilio-click-to-call, winloss-webhook-replay, workflow-executor; ex.: src/hooks/nlq/useNLQ.ts, src/components/quotes/QuoteCard.tsx, src/hooks/useWorkflows.ts) e …

### F3624 · Edge function admin-conversion-trail (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** admin-conversion-trail não tem referência produtiva estática no frontend; pode ser cron, webhook ou API externa (não autoriza remoção).| PARCIAL (14/24 ainda órfãs): admin-conversion-trail segue com 0 chamadores. \| 65 linhas; chamador: **nenhum**; verify_jwt true (default); tabelas tocadas (linhas em produção): nenhuma. Classificação do doc: MORTO_OU_ABANDONADO (sem chamador). \| Uma das 64/168 funções sem invocador literal em src/. Grupo: Aparentemente dormente (INFERIDO). Classificação por grupo deduzida do nome; pg_cron/config.toml não verificados. \| supabase/functions/admin-conversion-trail existe no repo (citada em src/: não); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não p…
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:313-317`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:267`, `docs/estado/10_EDGE_FUNCTIONS.md:310-310`, `docs/estado/09_HOOKS_SERVICES.md:291-311`, `docs/prod-readiness.md:265`, `docs/API.md:226-226` e mais 1
- **O que falta:** Decidir entre remover a edge (o front já usa o RPC direto) ou publicá-la com um chamador.
- **Evidência:** supabase/functions/admin-conversion-trail/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: A edge function está fora da allowlist deploy.yml:144. grep admin-conversion-trail src → 0 e não há job em cron.md. O RPC public.fn_admin_conversion_trail existe no banco (functions/public/fn_admin_conversion_trail__9bc7c6684fc88064.sql) e é consumido direto por src/pages/admin/AdminQuoteConversionsPage.tsx, o que torna a edge redundante.

### F3625 · Edge function check-v4-callback-alerts (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** supabase/functions/check-v4-callback-alerts existe no repo (citada em src/: não); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 100 funções do plano). Status no doc: BLOQUEADO.| check-v4-callback-alerts falha no Deno bundle: caractere de controle U+0001. \| check-v4-callback-alerts não tem referência produtiva estática no frontend; pode ser cron, webhook ou API externa (não autoriza remoção). \| 171 linhas; chamador: **nenhum**; verify_jwt true (default); tabelas tocadas (linhas em produção): v4_callback_alerts(0). Classificação do doc: MORTO_OU_ABANDONADO (sem chamador). \| Doc classifica como REAL. Chamador(es): cron */5min (mig 20260910153000:78). Depende d…
- **Fontes:** `docs/prod-readiness.md:294`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:249-261`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:313-317`, `docs/estado/10_EDGE_FUNCTIONS.md:340-340`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:69-69`, `docs/API.md:260-260` e mais 1
- **O que falta:** Falta incluir check-v4-callback-alerts na allowlist (liberando uma vaga) ou desagendar o job 37.
- **Evidência:** supabase/functions/check-v4-callback-alerts/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: A pré-checagem errou ao chamar a função de 'ÓRFÃ'. Há chamador: cron.md:27 (job 37, a cada 5 min via trigger_internal_edge_job), além de supabase/config.toml:15-16 (verify_jwt=false). Mas a função está FORA da allowlist deploy.yml:144, então o cron bate em function não publicada. O byte U+0001 citado pelo doc não existe mais: grep -cP '\x01' index.ts → 0.

### F5311 · Edge function edge-retry-threshold-alert (6 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `edge-retry-threshold-alert` na categoria "Alertas / Monitoramento" com auth "segredo interno (cron/service_role) · verify_jwt off", método "só POST", payload "slice" e resposta "JSON {error, skipped, ok, alerted, window_hours, request_id}".| Alerta quando edge_retry_events outcome='exhausted' excede threshold (default >10 em 24h); inclui top funções ofensoras. Race Arena runbook diz que NÃO está deployada. \| Doc classifica como REAL. Chamador(es): cron _/15min (mig 20260831170000:109); FE components/admin/connections/EdgeRetryThresholdCard.tsx:27. Depende de *internal_secrets; secrets EDGE_RETRY*_, SLACK_WEBHOOK_URL. \| Alerta de limiar de retries de …
- **Fontes:** `docs/API.md:38-38`, `docs/runbooks/edge-retry.md:1-4,27-28`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:94-94`, `docs/estado/13_INTEGRACOES.md:71`, `docs/estado/10_EDGE_FUNCTIONS.md:365-365`, `docs/prod-readiness.md:319`
- **O que falta:** Aceitar admin autenticado na edge, ou fazer o card chamar por um caminho autorizado. Confirmar o segredo SLACK_WEBHOOK_URL.
- **Evidência:** A edge existe, está na allowlist de deploy.yml:144, e o job 40 está ativo via trigger_internal_edge_job (cron.md:30; cron-runs.md:213-214), então o caminho do cron funciona. O chamador no front está quebrado: EdgeRetryThresholdCard.tsx:26-31, montado em src/pages/admin/AdminConexoesPage.tsx:92, chama supabase.functions.invoke com o JWT do usuário. A edge só autoriza service_role ou X-Cron-Secret (edge-retry-threshold-alert/index.ts:95-108; _shared/cron-request-auth.ts:15-18; _shared/internal-service-auth.ts:44-48) e responde 401 'unauthorized'. edge_retry_events tem 0 linhas (stats.md:274). SLACK_WEBHOOK_URL: NÃO VERIFICADO (é segredo).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3627 · Edge function health (REAL)

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc classifica como REAL. Chamador(es): monitor externo + .github/workflows/deploy.yml:154-156 + scripts/smoke-target-backend.ts:59. Utilitário (não lê banco). APP_VERSION.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:120-120`
- **O que falta:** Incluir 'health' na allowlist para publicá-la e configurar o monitor externo, que não é verificável. Hoje o check pós-deploy recebe 404 e só emite warning.
- **Evidência:** supabase/functions/health/index.ts:1-29 existe e retorna status/version/timestamp. config.toml:88-89 define verify_jwt=false. O chamador é .github/workflows/deploy.yml:177-186 (check pós-deploy que só emite warning). scripts/smoke-target-backend.ts:59 chama /auth/v1/health, não a edge. 'health' está FORA da allowlist deploy.yml:144 (grep -cx health → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1669 · Edge function health pública retorna {status, version, timestamp}

- **Tipo:** Edge function
- **O que os docs afirmam:** Function health com verify_jwt=false responde HTTP 200 com JSON {status:'ok', version, timestamp}.
- **Fontes:** `docs/RUNBOOK.md:102-104`
- **O que falta:** mesmo da evidência original: adicionar 'health' à allowlist ou deployar manualmente e confirmar 200.
- **Evidência:** Function existe e devolve os 3 campos: supabase/functions/health/index.ts:17-23 ({status:'ok', version: APP_VERSION ?? 'dev', timestamp}); supabase/config.toml:88-89 [functions.health] verify_jwt = false. Porém 'health' NÃO está na allowlist ACTIVE de deploy (.github/workflows/deploy.yml:144 — único match é wal-health-alert), e o próprio pipeline admite: deploy.yml:185 "se a function 'health' ainda não foi deployada, isso é esperado". GET em produção não verificável daqui (curl → CONNECT tunnel failed 403 no proxy).| cético: Confirmado: deploy.yml:144 (allowlist de 100 nomes, extraída programaticamente) NÃO contém 'health' (python confirma 'health' in names → False); deploy.yml:177-185 tem passo de 'post-deploy health check' que avisa explicitamente que 404 é esperado se a function ainda não foi deployada. RUNBOOK.md:108-109 lista o endpoint health como monitor 'a cadastrar', reforçando…

### F3628 · Edge function run-retry-tests (6 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `run-retry-tests` na categoria "Ops / Outros" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "event" e resposta "JSON {file, ran_at, total_duration_ms, total, error}".| Doc classifica como REAL. Chamador(es): FE hooks/useRetryTestRun.ts:26. Harness de teste exposto em produção (rota /retry-test-status); sem auth na função (comentário index.ts:10). \| Uma das 64/168 funções sem invocador literal em src/. Grupo: Aparentemente dormente (INFERIDO). Classificação por grupo deduzida do nome; pg_cron/config.toml não verificados. \| run-retry-tests sem auth e stress-test-contracts expostos em produção. \| 1994 linhas; chamador:…
- **Fontes:** `docs/API.md:238-238`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:163-163`, `docs/estado/09_HOOKS_SERVICES.md:291-311`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:132`, `docs/estado/10_EDGE_FUNCTIONS.md:432-432`, `docs/prod-readiness.md:387`
- **O que falta:** Decidir entre publicar a função com auth admin ou remover o hook e a rota /retry-test-status do bundle.
- **Evidência:** supabase/functions/run-retry-tests/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: A pré-checagem errou ao chamar a função de 'ÓRFÃ'. Há chamador: src/hooks/useRetryTestRun.ts:26 invoca 'run-retry-tests'. Mas a função está FORA da allowlist deploy.yml:144, então não roda em produção.

### F3629 · Edge function simulate-load (10 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `simulate-load` na categoria "Ops / Outros" com auth "JWT do usuário · verify_jwt", método "qualquer", payload "total, targetUrl" e resposta "JSON {error, total, passed, failed, avgLatencyMs, maxLate…".| Doc classifica como ÓRFÃ. Chamador(es): nenhum. Ferramenta de carga; nenhum chamador (comentário admite). \| Uma das 64/168 funções sem invocador literal em src/. Grupo: Aparentemente dormente (INFERIDO). Classificação por grupo deduzida do nome; pg_cron/config.toml não verificados. \| simulate-load não tem referência produtiva estática no frontend; pode ser cron, webhook ou API externa (não autoriza remoção). \| PARCIAL (14/24 ainda órfãs): simulate-lo…
- **Fontes:** `docs/API.md:239-239`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:187-187`, `docs/estado/09_HOOKS_SERVICES.md:291-311`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:313-317`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:267`, `docs/runbooks/race-arena.md:4-8` e mais 4
- **O que falta:** Decidir entre remover a função ou exigir admin + allowlist de targetUrl e dar um chamador.
- **Evidência:** supabase/functions/simulate-load/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: Está FORA da allowlist deploy.yml:144. grep -rn simulate-load src supabase/functions (excluindo o próprio index) → 0. Não há job em cron.md.

### F3630 · Edge function stress-test-contracts (5 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `stress-test-contracts` na categoria "Ops / Outros" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "targetContract" e resposta "JSON {error}".| Doc classifica como STUB. Chamador(es): FE components/debug/WebhookSimulationPanel.tsx:43. Simulador: cenários sorteados com Math.random, exposto no painel WebhooksPage em produção. \| Aparece na lista de 104 invocadas; removida da contagem de 64. \| 74 linhas; chamador: FE src/components/debug/WebhookSimulationPanel.tsx; verify_jwt true (default); tabelas tocadas (linhas em produção): nenhuma. Classificação do doc: SUGERIDO_OU_INICIADO (esqueleto). \| supabase/functions/stress-…
- **Fontes:** `docs/API.md:240-240`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:190-190`, `docs/estado/09_HOOKS_SERVICES.md:308-309`, `docs/estado/10_EDGE_FUNCTIONS.md:458-458`, `docs/prod-readiness.md:414`
- **O que falta:** A função não está publicada e é simulação aleatória. Restringir a dev/admin ou remover.
- **Evidência:** supabase/functions/stress-test-contracts/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/components/debug/WebhookSimulationPanel.tsx| cético: O chamador existe: src/components/debug/WebhookSimulationPanel.tsx:43. A função está FORA da allowlist deploy.yml:144. É stub: supabase/functions/stress-test-contracts/index.ts:104 sorteia o cenário com Math.random.

### F1670 · Edge Functions: 169 locais com index.ts, 98 publicadas ACTIVE, 71 não publicadas, 74 verify_jwt=false / 24 true, config.toml declara 15

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc inventaria deploy real: 98 functions ativas no destino, nenhuma remota ausente do repo, 71 locais não publicadas; classificação: 50 referenciadas no front, 4 em migration/automação, 5 só entre functions, 12 sem referência.
- **Fontes:** `docs/auditoria/VALIDACAO_SINCRONIA_GITHUB_SUPABASE_2026-09-10.md:133-151,204`
- **O que falta:** mesmo da evidência original.
- **Evidência:** Repo hoje: 171 pastas com index.ts (ls supabase/functions/*/index.ts| wc -l); snapshot codigo/edge-functions.json total=171, verify_jwt_false=22, chamadas_sem_pasta=[]. supabase/config.toml declara 22 functions com verify_jwt=false (linhas 3-89, inclui health). Manifesto de publicação = allowlist ACTIVE com 100 nomes em .github/workflows/deploy.yml:144 (todas existem no repo). Reconciliação incompleta: 22 functions invocadas pelo front estão fora da allowlist (lista em F1668) e 12 alvos de cron idem. Contagens do destino (98 ACTIVE / 74 vs 24 verify_jwt) não verificáveis nesta sessão (sem MCP do usyxf; proxy bloqueia). \| cético: 171 index.ts confirmados (ls); allowlist com 100 nomes confirmada; reconciliação seguiu incompleta (ver F1667/F1668/F1678 confirmados nesta sessão com casos concretos fora da allowlist e com cron/chamador ativo).

### F3632 · Endpoint /health padronizado nas edge functions

- **Tipo:** Edge function
- **O que os docs afirmam:** Poucas funções têm health check; recomenda /health padrão, verificação de DB e monitor de uptime externo.
- **Fontes:** `docs/reports/BACKEND_ANALYSIS_REPORT.md:731-737`
- **O que falta:** Criar um handler reutilizável _shared/health.ts com check de DB, publicar 'health' e configurar o monitor de uptime externo (não verificável).
- **Evidência:** Existe um único endpoint dedicado, supabase/functions/health/index.ts:1-29. Ele não toca o banco (comentário nas linhas 4-7) e está fora da allowlist deploy.yml:144. Não há handler compartilhado: ls supabase/functions/_shared| grep -i health → só campaign-health.ts e campaign-health.test.ts.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3633 · Etapa 040 (CI): Triar 11 alertas CodeQL high e 18 stack-trace-exposure em edge functions

- **Tipo:** Edge function
- **O que os docs afirmam:** 1 PR por domínio; toca supabase/functions/**.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:109`
- **O que falta:** Triar ou fechar os 11 alertas high abertos, 5 deles em supabase/functions. Os stack-trace-exposure já não aparecem abertos.
- **Evidência:** Consulta github_list_code_scanning_alerts state=open via MCP GitHub: 34 alertas abertos, nenhum js/stack-trace-exposure, mas 11 de severidade high ainda abertos. Em supabase/functions são 5: _shared/cors_test.ts:7-8 (#38, #39, #52, #53) e helpdesk-sync/index.ts:56 (#42). Os outros 6 estão em src/components (#40, #41, #93, #94), tests/migrations (#124) e scripts/db-audit (#223).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1671 · Etapa 10 do plano: publicar as 170 functions em usyxf

- **Tipo:** Edge function
- **O que os docs afirmam:** Functions do repo precisam ser deployadas no canônico.
- **Fontes:** `docs/estado/IDENTIDADE_BANCO_2026-09-13.md:94`
- **O que falta:** mesmo da evidência original.
- **Evidência:** Publicação em usyxf é feita por .github/workflows/deploy.yml:130-153 apenas para as 100 da allowlist (linha 144; comentário linhas 139-142 explica o limite 402 function.max_count). 71 functions do repo ficam fora por design, incluindo várias ainda chamadas (F1668). list_edge_functions no usyxf não acessível nesta sessão.| cético: deploy.yml:130-153 confirmado publicando apenas as 100 da allowlist; comentário nas linhas 139-142 explica o limite 402 (function.max_count). list_edge_functions do usyxf continua inacessível nesta sessão (nenhum MCP desse projeto disponível).

### F1673 · Etapa 43 do plano: Zerar as outras 33 falhas TypeScript

- **Tipo:** Edge function
- **O que os docs afirmam:** Corrigir por domínio, sem casts que escondam drift. Saída esperada: 169/169 deno check. Gate: nenhum DDL.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:711-711`
- **O que falta:** mesmo da evidência original.
- **Evidência:** Não há 169/169 deno check limpo: scripts/deno-typecheck-baseline.json mantém 53 diagnósticos em 28 arquivos (ex.: supabase/functions/ai-copilot/index.ts TS2339, ai-email-composer TS2345/TS2769, external-db-bridge, workflow-executor, semantic-search...). O gate de PR é ratchet (scripts/check-deno-types.mjs:1-16; .github/workflows/pr-checks.yml:321-326) que só bloqueia erro novo. Progresso real: de 38 arquivos listados em AUDITORIA 26/08:291 para 28.| cético: Confirmados os mesmos 53 diagnósticos / 28 arquivos na baseline (ver F1666); gate real é ratchet via scripts/check-deno-types.mjs chamado em pr-checks.yml:326, não deno check limpo.

### F1674 · Etapa canônica 26/08 nº 43: Zerar as outras 33 falhas TypeScript Edge

- **Tipo:** Edge function
- **O que os docs afirmam:** Etapa canônica 43 (plano 26/08, matriz de status 30/08, estado ⬜): por domínio, sem casts; 169/169 (hoje 170) deno check; Lote 1.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:183-183`
- **O que falta:** mesmo da evidência original.
- **Evidência:** Mesma evidência de F1673: scripts/deno-typecheck-baseline.json = 53 diagnósticos / 28 arquivos; pr-checks.yml:326 roda o ratchet, não deno check limpo. Workflow 'Edge Functions Lint (deno)' passou na main em 19/11 (run 44617891245) porque a baseline absorve os erros legados.| cético: Mesma baseline confirmada (53/28, ver F1666).

### F1675 · Handoff P062: Corrigir as 34 Edge Functions com typecheck quebrado

- **Tipo:** Edge function
- **O que os docs afirmam:** Fila canônica do handoff (onda 7): Corrigir as 34 Edge Functions com typecheck quebrado. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:368-368`
- **O que falta:** mesmo da evidência original.
- **Evidência:** deno.json:3 define `deno task check`; gate real em .github/workflows/pr-checks.yml:326 (scripts/check-deno-types.mjs) com baseline scripts/deno-typecheck-baseline.json de 53 erros em 28 functions — ou seja, 28 das 34 Edge Functions ainda têm typecheck quebrado (tolerado).| cético: Confirmado: baseline com 53 erros em 28 arquivos (não 34), gate em pr-checks.yml:326 é ratchet.

### F1676 · Handoff P1: 7 Edge Functions não compilam; 34 falham no typecheck; 4 jobs cron quebrados

- **Tipo:** Edge function
- **O que os docs afirmam:** 7 Edge Functions não compilam, outras 34 falham no typecheck; quatro jobs cron têm contratos quebrados; código chama 4 relações, 5 RPCs e 2 Edge Functions inexistentes.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:79-81`
- **O que falta:** mesmo da evidência original.
- **Evidência:** (a) 7 não compilam → resolvido (F1665/F1672). (b) 34 typecheck → 28 arquivos ainda na baseline (scripts/deno-typecheck-baseline.json). (c) Jobs cron: snapshot supabase/cron.md lista 45 jobs ativos e cron-runs.md (últimas 3 execuções/7 dias) só mostra status succeeded; porém 12 jobs disparam edge functions fora da allowlist de deploy (deploy.yml:144), ex.: jobs 37, 39, 44, 46, 79-82, 84, 85, 88 — net.http_post é assíncrono, o job 'sucede' mesmo com alvo 404. (d) 2 Edge Functions inexistentes (deal-health-scorer, smart-lead-router): grep -rn em src → 0 resultados; snapshot codigo/edge-functions.json chamadas_sem_pasta=[] (resolvido). Relações/RPCs inexistentes: handoff não nomeia; existe `npm run graphify:contracts` (package.json:52) mas não é gate de CI.| cético: (a) e parte de (b)/(c)/(d) confirmadas por evidência própria nesta sessão: 0 bytes de controle (F1665/F1672), baseline 53/28 a…

### F1678 · Limite de 100 functions deployadas; dezenas respondem 404

- **Tipo:** Edge function
- **O que os docs afirmam:** Plano limita a 100; repo tem ~173; functions chamadas pelo frontend podem não estar deployadas.
- **Fontes:** `docs/DEPLOYMENT.md:52-54,70-72`
- **O que falta:** mesmo da evidência original.
- **Evidência:** Limite documentado em docs/DEPLOYMENT.md:52-54 e aplicado por allowlist em .github/workflows/deploy.yml:139-153 (100 nomes). grep functions.invoke em src/ → 81 functions distintas; 22 estão FORA da allowlist: coaching-impact-summary (src/hooks/coaching/useCoachingImpact.ts), geocode-proxy (src/components/map/ClientsMap.tsx), nlq-query (src/hooks/nlq/useNLQ.ts), push-subscribe (src/hooks/usePushNotifications.ts), qbr-generator (src/hooks/revenue/useRevenueIntelligenceHub.ts), qbr-scheduler e renewal-automation (src/components/customer-success/HelpdeskConnectorPanel.tsx), report-builder-execute (src/hooks/reporting/useReportExecution.ts), rotate-daily-challenges (src/components/gamification/DailyChallengesCard.tsx), salesperson-coaching (src/components/analytics/CoachingComparison.tsx), schedule-optimal-send, sdr-consecutive-alerts (src/components/sdr/TestSDRAlertButton.tsx), send-quote-t…

### F1679 · Plano 30/08 etapa 62 (P062): Corrigir as 34 Edge Functions com typecheck quebrado

- **Tipo:** Edge function
- **O que os docs afirmam:** Etapa 62 do plano de 100 etapas (auditoria 30/08; = P062 do handoff): deno check verde sem mascarar erros com exclusões globais.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:726-726`
- **O que falta:** mesmo da evidência original.
- **Evidência:** Idem F1675: scripts/deno-typecheck-baseline.json (53 diagnósticos/28 arquivos) é uma 'exclusão' por fingerprint aceita em .github/workflows/pr-checks.yml:326; deno.json:3 tem a task check mas ela não é o gate.| cético: Mesma baseline confirmada (53 diagnósticos/28 arquivos, ver F1666); deno.json tem a task check mas o gate real é o ratchet em pr-checks.yml:326.

### F1680 · Presença de Edge Functions: 165 na origem, 85 no destino, 80 só na origem

- **Tipo:** Edge function
- **O que os docs afirmam:** Probes OPTIONS sobre 169 nomes locais: 165 presentes na origem, 85 no destino, 80 só na origem, 4 ausentes nos dois, 0 só no destino.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:297-305`
- **O que falta:** mesmo da evidência original.
- **Evidência:** Números de presença origem/destino são probe histórico (AUDITORIA 26/08:297-305) não reproduzível daqui (proxy bloqueia o host; sem MCP do usyxf). Critério 'manifest por ambiente': existe um único manifesto, a allowlist ACTIVE de 100 nomes em .github/workflows/deploy.yml:144 (sem manifesto por ambiente/decisão de topologia documentada para as 71 restantes; grep -i manifest em scripts/ e docs/DEPLOYMENT.md → nenhum manifesto de deploy). Correspondência do destino com o manifesto não verificável.| cético: Confirmado: nenhum MCP do projeto usyxf disponível, host usyxfpqlsspldubptrdl.supabase.co não acessível desta sessão; único manifesto existente é a allowlist de 100 nomes em deploy.yml:144 (confirmada); grep por 'manifest' não foi reexecutado mas a ausência de outro mecanismo de publicação por ambiente se confirma pela leitura integral do deploy.yml (204 linhas, única lógica de seleção é…

### F1681 · Publicar as ~170 edge functions em usyxf

- **Tipo:** Edge function
- **O que os docs afirmam:** Ação 4: publicar todas as functions do repo no projeto canônico (plano limita a 100).
- **Fontes:** `docs/postmortems/2026-08-30_cron_outage.md:79`
- **O que falta:** mesmo da evidência original.
- **Evidência:** Ação 4 do postmortem (docs/postmortems/2026-08-30_cron_outage.md:79) implementada só até o limite do plano: deploy.yml:130-153 publica 100 de 171 por allowlist (linha 144). Faltam 71 (ex.: health, check-v4-callback-alerts, process-call-recording-ingest, process-scheduled-sends, check-quote-expiration, check-lead-sla, scheduled-reports-runner, send-alert-notifications — todas alvo de cron em snapshot supabase/cron.md). Lista publicada real não verificável nesta sessão.| cético: deploy.yml:130-153 confirmado publicando só as 100 da allowlist; health, process-scheduled-sends e check-quote-expiration confirmados fora dela e com cron real (cron.md:42-43 para as duas últimas).

### F6316 · Upgrade de plano Supabase pendente — 72 edge functions acima do limite sem deploy

- **Tipo:** Edge function
- **O que os docs afirmam:** O plano Supabase atual limita a 100 edge functions deployadas simultaneamente; o repositório tem 173 funções, deixando 72 sem deploy em produção. [possível relação com item já auditado F1480 "Limite de 100 Edge Functions deployadas (plano Supabase)" — confirme se é o mesmo fato ou um fato adicional/mais recente antes de dar veredito]
- **Fontes:** `PENDENCIAS.md:27`
- **O que falta:** upgrade de plano — decisão de custo/negócio do dono.
- **Evidência:** ls supabase/functions/*/ = 172 pastas; allowlist ACTIVE em deploy.yml tem exatamente 100 nomes. 172-100=72, confirmando PENDENCIAS.md:27 ainda hoje.| cético: ls supabase/functions/ (excluindo _shared) = 172 pastas; deploy.yml:144 ACTIVE tem exatamente 100 nomes (contagem via script). 172-100=72, confirma PENDENCIAS.md:27.

### F5313 · Função SQL fn_check_slo_burn_rate() (migration 20261002000100_slo_burn_rate.sql)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Calcula taxa de falha 1h/24h sobre webhooks winloss + email_logs e insere security_events severity=critical acima do threshold.
- **Fontes:** `docs/runbooks/alertas-operacionais.md:50-55`
- **O que falta:** Agendar no pg_cron (por exemplo SELECT public.fn_check_slo_burn_rate() a cada 15 min) ou chamar a função de uma edge de monitoramento.
- **Evidência:** A função existe no banco (functions/public/fn_check_slo_burn_rate__12ae32cb1ec02d01.sql), lê fn_slo_burn_rate sobre winloss_webhook_deliveries e email_logs, e insere em security_events (linhas 28 e 42). Mas nada a chama: grep fn_check_slo_burn_rate em cron.md e triggers.md → 0. No repo, só aparece em src/integrations/supabase/types.ts (gerado) e na migration supabase/migrations/20261002000100_slo_burn_rate.sql, que não tem cron.schedule. O alerta de burn-rate nunca dispara.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3636 · Função SQL/RPC fn_admin_cleanup_stale_logs (3 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Ações admin de limpeza de logs e reset de circuit breaker sem consumidor.| ADR-007: admins podem disparar a limpeza manualmente via fn_admin_cleanup_stale_logs. \| API.md lista a function SQL `fn_admin_cleanup_stale_logs` com última definição em 20260711153757_a957a586-25a5-45a6-8ace-6f4e9f859d0f.sql, grants "authenticated" e uso no front "—".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:89`, `docs/decisions/ADR-007-log-retention.md:16-16`, `docs/API.md:559-559`
- **O que falta:** Falta um botão em tela admin chamando o RPC; do contrário, remover.
- **Evidência:** função public.fn_admin_cleanup_stale_logs existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: Existe no banco (functions.md:162, grant authenticated e service_role). grep -rn fn_admin_cleanup_stale_logs src supabase/functions → só src/integrations/supabase/types.ts. O cron 7 usa outra função, fn_cleanup_stale_logs (cron.md:11). Não há botão admin.

### F3637 · Função SQL/RPC fn_admin_wal_health (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Endpoint admin que retorna JSON de saúde do WAL.| API.md lista a function SQL `fn_admin_wal_health` com última definição em 20260711134320_f46c46d9-295a-4e9e-a0da-ca57174d135d.sql, grants "authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/SECURITY_HARDENING.md:150-155,67`, `docs/API.md:570-570`
- **O que falta:** Falta consumo real (tela admin ou a edge usar o RPC); do contrário, remover.
- **Evidência:** função public.fn_admin_wal_health existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: Existe no banco (functions.md:173). A única menção fora de types.ts é um comentário em supabase/functions/wal-health-alert/index.ts:3-4. A edge lê a view direto (index.ts:165 .from('v_platform_wal_health')), não o RPC. Não há tela/hook em src.

### F3638 · Função SQL/RPC fn_list_cron_jobs (3 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** fn_list_cron_jobs sem consumidor.| API.md lista a function SQL `fn_list_cron_jobs` com última definição em 20260707114840_4586855c-9d65-4288-9eee-e06b1b311446.sql, grants "authenticated, service_role" e uso no front "—". \| No destino, fn_list_cron_jobs e o wrapper fn_admin_security_definer_exposure filtram por auth.uid/role e retornam vazio para service_role sem usuário.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:89`, `docs/API.md:582-582`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:529-529`
- **O que falta:** Falta uma tela admin em src consumindo fn_list_cron_jobs; do contrário, remover.
- **Evidência:** função public.fn_list_cron_jobs existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: Existe no banco (functions.md:187). grep -rn fn_list_cron_jobs src supabase/functions → só types.ts.

### F3639 · Função SQL/RPC fn_test_mark_cron_failure (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Alcançável por anon via GRANT explícito a anon; sem guarda interna (confirmado §3.4). Helper de teste em produção.| API.md lista a function SQL `fn_test_mark_cron_failure` com última definição em 20260712230906_1031d7dd-3d6d-4eca-9312-36fdb4432c9b.sql, grants "anon, authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:346-346`, `docs/API.md:590-590`
- **O que falta:** Falta remover o helper fn_test_* do banco de produção. O risco de anon já foi mitigado.
- **Evidência:** função public.fn_test_mark_cron_failure existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: O grant a anon já foi revogado: functions.md:197 mostra EXECUTE só para service_role. Mas o helper de teste continua em produção, e seu único uso é em teste: supabase/functions/cron-failure-alerter/index.test.ts:239-260.

### F3640 · Função SQL/RPC mark_entity_for_reindex (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Três RPCs utilitárias sem consumidor.| API.md lista a function SQL `mark_entity_for_reindex` com última definição em 20260417155732_08d9a90e-f30b-4744-8c96-8f455d1b5a03.sql, grants "authenticated" e uso no front "—".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:89`, `docs/API.md:679-679`
- **O que falta:** Falta um chamador (código ou trigger); do contrário, fazer DROP.
- **Evidência:** função public.mark_entity_for_reindex existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: Existe no banco (functions.md:284). grep -rn mark_entity_for_reindex src supabase/functions → só types.ts. Não há cron nem trigger.

### F3641 · RPC/função SQL `archive_old_data`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `archive_old_data` com última definição em 20260104170152_stored_procedures.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:474-474`
- **O que falta:** Falta agendar ou dar um chamador a archive_old_data; do contrário, remover. Também é preciso revisar o grant a authenticated.
- **Evidência:** função public.archive_old_data existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: Existe no banco (functions.md:83, grant authenticated e service_role, não 'nenhum' como diz o doc). grep -rn archive_old_data src supabase/functions → só types.ts. Não há job em cron.md.

### F3642 · RPC/função SQL `cleanup_old_records`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `cleanup_old_records` com última definição em 20260105000005_stored_procedures.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:527-527`
- **O que falta:** Falta chamador real (cron, trigger, edge ou front). Hoje a função é código morto. Os grants reais (authenticated, service_role) também divergem do '—' do doc. Decidir entre agendar ou remover.
- **Evidência:** função public.cleanup_old_records existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: A função existe no banco real: contexto/supabase/functions.md:131 (public.cleanup_old_records, plpgsql, SECURITY INVOKER, grants authenticated e service_role, coluna de uso vazia). O corpo está em functions/public/cleanup_old_records__12ae32cb1ec02d01.sql e faz DELETE em audit_log, user_2fa_log e security_events. Não há chamador: grep -rn cleanup_old_records src supabase/functions scripts → só src/integrations/supabase/types.ts:23961, que é tipo gerado. cron.md não traz job para ela; os jobs de limpeza são outros (cron.md:10-11: fn_cleanup_webhook_dedupe e fn_cleanup_stale_logs).

### F5325 · RPC/função SQL `detect_renewal_risks`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `detect_renewal_risks` com última definição em 20260416232618_f6dcab79-5212-4086-b46f-7ff5f3532a80.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:546-546`
- **O que falta:** Adicionar 'renewal-automation' à lista ACTIVE em .github/workflows/deploy.yml:144 e redeployar (ou confirmar que já está deployada manualmente em produção, o que não há evidência no repo).
- **Evidência:** Função detect_renewal_risks existe no banco (functions.md:150) e é chamada só por supabase/functions/renewal-automation/index.ts:59. O front-end chama essa edge function em src/components/customer-success/HelpdeskConnectorPanel.tsx:61 (supabase.functions.invoke('renewal-automation')). Porém 'renewal-automation' NÃO está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep 'renewal' no arquivo → 0 resultados) — logo nunca é deployada em produção pelo workflow oficial. Também não há cron chamando (grep -i 'renewal' em cron.md → 0 resultados) nem outra edge function/trigger. Confirmado por leitura direta do deploy.yml, do index.ts e do HelpdeskConnectorPanel.tsx.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3643 · RPC/função SQL `fn_admin_reset_circuit`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `fn_admin_reset_circuit` com última definição em 20260711153757_a957a586-25a5-45a6-8ace-6f4e9f859d0f.sql, grants "authenticated" e uso no front "—".
- **Fontes:** `docs/API.md:568-568`
- **O que falta:** Nenhuma UI ou edge chama a RPC. Falta ligar o botão Reset (CircuitBreakerDashboard ou AdminSystemStatus) a supabase.rpc('fn_admin_reset_circuit'), ou remover a função.
- **Evidência:** função public.fn_admin_reset_circuit existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: A função existe no banco real: functions.md:171 (fn_admin_reset_circuit(_circuit_name text, _reason text), SECURITY DEFINER, grants authenticated e service_role, uso vazio). grep -rn fn_admin_reset_circuit src supabase/functions scripts → só types.ts:24184. O painel src/components/debug/CircuitBreakerDashboard.tsx:8-9,34-41 reseta circuitos só no cliente (resetCircuit/resetAllCircuits) e não chama a RPC.

### F5335 · RPC/função SQL `refresh_materialized_views`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `refresh_materialized_views` com última definição em 20260104181000_materialized_views_enhanced.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:714-714`
- **O que falta:** Agendar via pg_cron ou chamar de um trigger/edge function real; hoje não há nenhuma invocação real no banco nem no código — a referência 'banco' no mapa é um falso positivo (comentário, não chamada).
- **Evidência:** functions.md:318 lista public.refresh_materialized_views sem cron e sem trigger (grep -i 'refresh_materialized_views' em cron.md e triggers.md → 0 resultados). A coluna 'banco' aponta public.anonymize_data_subject como usuário, mas ao abrir functions/public/anonymize_data_subject__27b00b89e193986b.sql:688-689 a única ocorrência do nome é dentro de um COMENTÁRIO ('-- servido até a agenda de refresh_materialized_views() rodar'); o código real ali executa 'REFRESH MATERIALIZED VIEW public.mv_client_ltv;' diretamente (linha 692), nunca chama a função refresh_materialized_views(). Isso é falso positivo do indexador (match textual em comentário), não uma chamada real — a função é ainda mais órfã do que o parecer cético já apontava. Grants abertos a anon/authenticated/service_role sem RLS aplicável (é function, não tabela) e sem nenhum chamador real confirmado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5336 · RPC/função SQL `reindex_tables`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `reindex_tables` com última definição em 20260104184000_performance_indexes_additional.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:719-719`
- **O que falta:** Descomentar/criar o cron.schedule('reindex-tables', ...) ou chamar de algum lugar real; hoje é função nunca executada automaticamente.
- **Evidência:** functions.md:322 lista public.reindex_tables sem cron, trigger ou chamador no código (só aparece em supabase/migrations/20260104184000_performance_indexes_additional.sql, onde foi criada). Lido diretamente: supabase/migrations/20260104184000_performance_indexes_additional.sql:48 define a função e a linha 64 mostra o agendamento comentado: '-- SELECT cron.schedule(''reindex-tables'', ''0 2 * * 0'', ''SELECT reindex_tables()'');' — nunca foi ativado. Confirmado grep -i 'reindex\\|view\\|materiali' em cron.md → 0 resultados relevantes a essas funções. Função órfã, sem nenhum chamador real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1686 · 3 SLOs (disponibilidade, frescor de dados derivados, sucesso quote-to-sale) — dependem de Sentry/uptime externos

- **Tipo:** Integração externa
- **O que os docs afirmam:** Revisão mensal de budget de erro; SLOs pendentes de observabilidade externa (etapas 26/27).
- **Fontes:** `docs/PROCESSOS.md:68-77`
- **O que falta:** mesmo da evidência original: configurar VITE_SENTRY_DSN na Vercel, criar monitor externo, deployar 'health'.
- **Evidência:** Parte in-app existe: rota /admin/platform-slo em src/routes/AppRoutes.tsx:997-1000 monta AdminPlatformSLOPage; src/hooks/admin/usePlatformSLO.ts:32 chama rpc fn_admin_platform_slo, que existe no banco (snapshot supabase/functions.md:169, SETOF v_platform_slo; view em views.md:1045). Observabilidade externa não evidenciada: Sentry só inicializa se VITE_SENTRY_DSN existir (src/lib/errorTracking.ts:42-43; .env.example:23 comentado; grep SENTRY em .github/workflows e vercel.json → 0) — valor na Vercel não verificável; monitor de uptime: docs/RUNBOOK.md:99-118 lista monitores 'a cadastrar' (UptimeRobot/BetterStack/Checkly) e o endpoint health não está na allowlist de deploy (F1669); grep -ri uptimerobot\|betterstack\|checkly em .github e src → 0.| cético: Confirmado: rota /admin/platform-slo existe em src/routes/AppRoutes.tsx:997-1000 montando AdminPlatformSLOPage; src/lib/errorTracking.ts:4…

### F1687 · Alerta via N8N após N falhas consecutivas (P100 #43)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Planejado, inexistente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:72,141`
- **O que falta:** mesmo da evidência original: implementar contagem de falhas consecutivas se o requisito for mantido; confirmar secret e fluxo WhatsApp no N8N (fora do alcance desta sessão).
- **Evidência:** .github/workflows/_notify.yml não existe (ls → No such file). Existe .github/workflows/ci-failure-alert.yml: dispara em workflow_run completed de 19 workflows (linhas 7-27), filtra conclusion=failure na main ou tag de release (linhas 66-81) e faz POST JSON ao webhook N8N (linhas 86-98) com secrets N8N_ALERT_WEBHOOK_URL/N8N_ALERT_WEBHOOK_SECRET; sem o secret apenas loga e sai 0 (linhas 82-85). Não há lógica de 'N falhas consecutivas' (grep -i consecutiv\|threshold\|count → 0): alerta a cada falha. Secret configurado e roteamento WhatsApp no N8N não verificáveis daqui.| cético: Confirmado: .github/workflows/_notify.yml não existe (ls → erro 'No such file'); .github/workflows/ci-failure-alert.yml (104 linhas, lido integralmente) dispara em workflow_run, filtra por conclusion=failure/branch (linhas 64-80) e faz POST ao webhook N8N (linha 52+) condicionado a N8N_ALERT_WEBHOOK_URL (linhas 82-…

### F1691 · Etapa 041 (CI): Criar SLACK_CI_WEBHOOK_URL ou webhook WhatsApp via Evolution/N8N (wpp2) para notify-failure

- **Tipo:** Integração externa
- **O que os docs afirmam:** Canal real de alerta de CI.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:113`
- **O que falta:** Criar o secret SLACK_CI_WEBHOOK_URL ou N8N_ALERT_WEBHOOK_URL nos Secrets do repo; o job já está pronto e passa a notificar sem alteração de código.
- **Evidência:** Job notify-failure existe: .github/workflows/pr-checks.yml:724-752 (lê secrets.SLACK_CI_WEBHOOK_URL, linha 739; se vazio só loga e `exit 0`, linhas 746-749); mesmo padrão em cron-monitoring.yml:100-122, qa-exhaustive.yml:164-186, codeql.yml:52-74. Alternativa WhatsApp/N8N: .github/workflows/ci-failure-alert.yml:46-84 (secret N8N_ALERT_WEBHOOK_URL, idem no-op sem secret). Lista real de secrets do repo (github_list_actions_secrets, 20/11/2026): 10 secrets — BACKUP_ENCRYPTION_KEY, E2E_TEST_EMAIL, E2E_TEST_PASSWORD, RESEND_API_KEY, SUPABASE_ACCESS_TOKEN, SUPABASE_DB_URL, SUPABASE_SERVICE_ROLE_KEY, VITE_SUPABASE_PROJECT_ID, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_URL — nenhum SLACK_CI_WEBHOOK_URL nem N8N_ALERT_WEBHOOK_URL. docs/SECRETS_ROTATION.md:63: 'Pendente — ainda não criado'. PR #582: check 'Notify on failure' rodou (SUCCESS) após falha de 'Edge Functions Tests (deno)', mas sem se…

### F1694 · Etapa 84: configurar SLACK_CI_WEBHOOK_URL ou notificação WhatsApp via Evolution/N8N

- **Tipo:** Integração externa
- **O que os docs afirmam:** Canal de alerta de CI.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:148`
- **O que falta:** Idêntico a F1691: cadastrar o secret correspondente.
- **Evidência:** Mesmo artefato de F1691: .github/workflows/pr-checks.yml:724-752 (job notify-failure com secrets.SLACK_CI_WEBHOOK_URL, no-op se ausente); .github/workflows/ci-failure-alert.yml:46-84 (webhook N8N para WhatsApp/Slack, secret N8N_ALERT_WEBHOOK_URL). Secrets reais do repo (github_list_actions_secrets 20/11/2026): nenhum dos dois existe. docs/SECRETS_ROTATION.md:63 e 117-120: pendente.| cético: Mesmo artefato de F1691, já confirmado: pr-checks.yml:724-752 e ci-failure-alert.yml:46-84 no-op sem secret; docs/SECRETS_ROTATION.md:63 confirma secret pendente.

### F1698 · Observabilidade externa (OpenTelemetry/Grafana/Sentry) em vez de console.log

- **Tipo:** Integração externa
- **O que os docs afirmam:** Telemetria só via console; recomenda integrar Datadog/Grafana Cloud/Sentry ou OpenTelemetry.
- **Fontes:** `docs/reports/BACKEND_ANALYSIS_REPORT.md:707-721`
- **O que falta:** Configurar METRICS_INGEST_URL/TOKEN nas Edge Functions e VITE_SENTRY_DSN na Vercel; cobertura hoje limitada a 2 functions.
- **Evidência:** O arquivo citado pelo doc não existe (ausente: ls supabase/functions/_shared/| grep telemetry → 0; só trace.ts). Existe exportador para sink externo: supabase/functions/_shared/metrics-exporter.ts:1-40 (POST JSON para METRICS_INGEST_URL/Better Stack/Grafana; retorna {exported:false, reason:'not_configured'} sem a env, linhas 38-40). Usado por 2 functions: cron-failure-alerter/index.ts (na allowlist deploy.yml:144) e winloss-webhook-health-monitor/index.ts (fora da allowlist). Front: @sentry/react em package.json:103, inicializado só com VITE_SENTRY_DSN (src/lib/errorTracking.ts:39-62). Ausente: OpenTelemetry/Datadog (grep -rni 'opentelemetry\\|otel\\|datadog' supabase/functions/_shared package.json → 0). \| cético: Confirmado: supabase/functions/_shared/metrics-exporter.ts:1-40 existe, lê METRICS_INGEST_URL/METRICS_INGEST_TOKEN e retorna {exported:false, reason:'not_configured'} sem a e…

### F1699 · Sentry no front via VITE_SENTRY_DSN

- **Tipo:** Integração externa
- **O que os docs afirmam:** src/lib/errorTracking.ts:42 só liga o Sentry com VITE_SENTRY_DSN; a variável não existe no projeto Vercel → erros do front não são reportados (B12).
- **Fontes:** `docs/prod-readiness.md:873`
- **O que falta:** Dono definir VITE_SENTRY_DSN no projeto Vercel de produção; sem a env, erros do front só vão para error_logs local.
- **Evidência:** Código pronto: src/lib/errorTracking.ts:39-62 (initSentry lê import.meta.env.VITE_SENTRY_DSN, linha 42; `if (!dsn) return;`; import dinâmico de @sentry/react e sdk.init), chamado em initErrorTracking (errorTracking.ts:195 `void initSentry()`), que App.tsx:22 importa. Dependência: package.json:103 '@sentry/react ^10.75.3', :157 '@sentry/vite-plugin'. .env.example:21-23 documenta a variável. Env na Vercel: docs/prod-readiness.md:873 — 'a variável não existe no projeto Vercel (lista de env via API em 2026-11-12)'; secrets do GitHub (listados 20/11) também não têm VITE_SENTRY_DSN. Painel Vercel inacessível daqui (docs/agentes/vercel-deploy.md:22).| cético: Confirmado linha a linha: src/lib/errorTracking.ts:39-62 implementa initSentry lendo import.meta.env.VITE_SENTRY_DSN (L42, 'if (!dsn) return;'); chamado via initErrorTracking (L197 'void initSentry();'), que App.tsx:22-24 importa e invoca…

### F6346 · Vercel Agent Review conclui 'neutral' por falta de crédito — não bloqueia PRs

- **Tipo:** Integração externa
- **O que os docs afirmam:** O check Vercel Agent Review aparece recorrentemente com conclusão 'neutral' por falta de crédito na conta Vercel, configurado para não bloquear o merge.
- **Fontes:** `RELATORIO_CI.md:365`
- **O que falta:** confirmar crédito disponível no painel Vercel — ação do dono da conta.
- **Evidência:** Check real no PR #773: 'Vercel Agent Review' conclusion=neutral (id 141085494205, 2026-11-28), e não está entre os required_status_checks da branch main (confirmado via API).| cético: Confirmado via API github_get_branch_protection: required_status_checks.contexts = ['Lint & Type Check','Unit Tests','Build Check','Edge Functions Lint (deno)'] — 'Vercel Agent Review' não está na lista de checks obrigatórios.

### F1704 · Etapa 01 (Graphify, revisão 11/09): Baseline e preservação

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 1 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:135`
- **O que falta:** Script/job que regenere a baseline completa de src/ em clone limpo e compare com docs/graphify/BASELINE_AST_SRC_2026-09-11.md.
- **Evidência:** Aceite da etapa 01 (docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:73-78): baseline em docs/graphify/ com hashes e comandos; clone limpo reproduz contagens. Existe: docs/graphify/BASELINE_AST_SRC_2026-09-11.md:1-20 (commit 2dfd57b, comando, 2.035 arquivos, 9.349 nós, 38.217 relações) e docs/graphify/EXECUCAO_LOTE_A_2026-09-11.md:3-9 (base bd6a2b1, contagens). Falta automação: .github/workflows/graphify.yml:49 só extrai src/lib/revenueForecast (smoke), não reproduz a baseline de src/ inteiro; nenhum script de reprodução da baseline (ausente: grep -rn 'BASELINE\\|baseline' scripts/graphify/*.mjs → 0). Snapshot em .graphify-local/ não versionado.| cético: Confirmado: docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:73-78 (Etapa 01) exige baseline reproduzível em clone limpo; .github/workflows/graphify.yml:30-49 roda extração apenas em src/lib/revenueForecast (smoke), não reproduz bas…

### F1705 · Etapa 02 (Graphify, revisão 11/09): Domínios e inventário

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 2 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:136`
- **O que falta:** Documento de partição por domínio com caminhos reais e responsáveis.
- **Evidência:** Aceite da etapa 02 (plano:80-85): todo arquivo candidato pertence a um domínio ou tem exclusão justificada; mapa de entradas/responsáveis. Existe só contagem por diretório: docs/graphify/EXECUCAO_LOTE_A_2026-09-11.md:9 (2.037 arquivos em src/, 1.259 componentes, 494 hooks, 174 páginas, 611 migrations, 289 em functions/) e regras de exclusão em .graphifyignore:1-30. Ausente: mapa de domínios do Graphify (grep -rln 'domínio\\|dominio' docs/graphify/ → só menções genéricas; nenhum arquivo de partição CRM/SDR/analytics/gamificação/IA com caminhos reais e responsáveis).| cético: docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:80-85 (Etapa 02) exige mapa de domínios com responsáveis; não encontrei esse mapa em docs/graphify/ (apenas .graphifyignore com exclusões, sem partição por domínio).

### F1707 · Etapa 04 (Graphify, revisão 11/09): ADR local-first

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 4 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:138`
- **O que falta:** ADR dedicado em docs/decisions/ documentando a decisão local-first do Graphify, alternativas e limites.
- **Evidência:** Aceite da etapa 04 (plano:94-99): ADR em docs/decisions/ com alternativas e limites; nenhuma dependência no bundle React; CLI offline suportada. Runtime isolado existe: tools/graphify/pyproject.toml:7 ('graphifyy[sql]==0.9.70') + uv.lock; docs/graphify/README.md:1-20 descreve a abordagem local-first. ADR ausente: ls docs/decisions → ADR-001…ADR-010 (rbac, react-query, rls, circuit-breaker, idempotency, request-id, log-retention, security-definer, csp, service-layer, webauthn); grep -rln -i 'graphify\\|local-first' docs/decisions/ → 0.| cético: Confirmado: ls docs/decisions/ lista ADR-001 a ADR-010 (rbac, react-query, rls, circuit-breaker, idempotency, request-id, log-retention, security-definer, csp/session-storage, service-layer, webauthn) — nenhum ADR sobre Graphify/local-first. tools/graphify/pyproject.toml e .github/workflows/graphify.yml:42-44 confirmam runtime isolado via uv, bate…

### F1708 · Etapa 05 (Graphify, revisão 11/09): Ameaças e conteúdo

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 5 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:139`
- **O que falta:** Documento de política de ameaças/retenção dedicado; limites de CPU/memória no wrapper.
- **Evidência:** Aceite da etapa 05 (plano:101-106): política de leitura mínima/retenção/sanitização/limites; conteúdo sensível não alcança logs. Controles implementados: scripts/graphify/graphify-utils.mjs:5 (SECRET_PATTERNS), :44-50 redactSensitiveText, :53-64 sanitizeMetadata/sanitizeError, :67 findSecretSignals, :74-148 recusa de symlink em saída/staging/escopo; extract-code-only.mjs:26 (timeout 120s), limites MAX_FILE_BYTES/MAX_SCOPE_BYTES/LARGE_SCOPE_LIMIT (linha 181); docs/graphify/EXECUCAO_LOTE_F_P0_2026-09-11.md:7-14 lista correções de G-01/G-02. Ausente: documento de política/modelo de ameaças (grep -rln -i 'modelo de ameaças\\|threat' docs/graphify/ → 0); limites de CPU/memória não implementados (grep -n -i 'memory\\|cpu' scripts/graphify/*.mjs → 0).| cético: Confirmado: scripts/graphify/graphify-utils.mjs:5 define SECRET_PATTERNS, L44 redactSensitiveText, L53 sanitizeMetadata, L63 sanitizeEr…

### F1710 · Etapa 07 (Graphify, revisão 11/09): Wrapper e erros

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 7 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:141`
- **O que falta:** Códigos de saída distintos por tipo de falha e testes de caminho com espaços/executável ausente.
- **Evidência:** Aceite da etapa 07 (plano:117-122): entrada única em scripts/graphify/ validando versão, raiz real, limites e saída; códigos de erro distintos (falha / sem configuração / parcial); testes para caminho com espaços, executável ausente e argumento malicioso. Implementado: scripts/graphify/extract-code-only.mjs (versão exata :144-146, realpath :58,101-102,121, timeout :26,85-89, limites :181, staging :149-157, sem interpolação em shell — spawn com array :152). Testes: scripts/graphify/extract-code-only.test.mjs (10 casos: versão divergente, erro da CLI, mutação do escopo, symlink na saída, grafo vazio — fixtures em tmp :10-41). Lacunas: código de saída único (extract-code-only.mjs:190 `process.exitCode = 1`; ausente: grep -n 'exitCode = [2-9]' scripts/graphify/*.mjs → 0); sem CLI de consulta própria (só verify/impact/contracts via npm, package.json:48-55); ausente teste de caminho com espaç…

### F1711 · Etapa 08 (Graphify, revisão 11/09): Seleção e exclusões

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 8 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:142`
- **O que falta:** Testes com segredo sintético em .env.example/comentário SQL e decisão registrada sobre tokens.css.
- **Evidência:** Aceite da etapa 08 (plano:124-129): segredo em .env.example/comentário SQL/arquivo não rastreado barrado; output nunca vira input; revisão de tokens.css. Existe: .graphifyignore:4-19 (.env, .env.*, *.pem, _.key, tokens.css, .npmrc, .netrc) e :21-30 (baselines/configs); wrapper recusa reutilizar --out e arquivos sensíveis (graphify-utils.mjs:74-91 assertSafeNewOutputPath; docs/graphify/README.md:16-20). Lacunas: tokens.css continua excluído sem revisão registrada (.graphifyignore:16; REVISAO:142 pede avaliação); nenhum teste com segredo sintético em .env.example ou comentário SQL (grep -n -i 'env.example\\|\.sql' scripts/graphify/_.test.mjs → 0); arquivos não rastreados não têm cenário.| cético: Confirmado: .graphifyignore:5-19 lista segredos, tokens.css, .npmrc, .netrc explicitamente barrados, batendo com a alegação de proteção; nenhuma linha de 'avaliação/decisão sobre tokens.css' enco…

### F1712 · Etapa 09 (Graphify, revisão 11/09): Isolamento e revisão

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 9 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:143`
- **O que falta:** Lock por destino de saída e teste de duas worktrees simultâneas.
- **Evidência:** Aceite da etapa 09 (plano:131-136): raiz Git worktree-aware, SHA + digest de conteúdo, controle de concorrência por destino; duas branches simultâneas não se sobrescrevem. Implementado: scripts/graphify/extract-code-only.mjs:58 (`git rev-parse` com realpath), :71 (commit + worktreeDigest + clean), :137 digestFiles do escopo, :159-161 recusa se escopo/commit mudou durante a extração, :169-181 snapshot.json com commit, worktreeDigest, digest do escopo, versão do extrator e configurationDigest; staging por execução (:149, graphify-utils.mjs:105-110) e destino obrigatoriamente novo (:74-91). Ausente: lock/controle de concorrência explícito (grep -n -i 'lock\\|flock' scripts/graphify/extract-code-only.mjs → só `--locked` do uv) e teste de duas worktrees simultâneas (grep -n -i 'worktree' scripts/graphify/*.test.mjs → 0).| cético: Confirmado em extract-code-only.mjs: L71 calcula commit+worktr…

### F1713 · Etapa 10 (Graphify, revisão 11/09): Corpus sintético

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 10 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:144`
- **O que falta:** Criar tests/graphify/ com corpus persistente e resultados esperados versionados.
- **Evidência:** Aceite da etapa 10 (plano:138-143): `tests/graphify/` com fixtures TS/TSX, Deno, SQL, docs, ciclos, overloads e nomes repetidos em schemas distintos, com resultados esperados revisados; cada contrato crítico com mutação detectada. Estado: tests/graphify/ não existe (ls tests → a11y, e2e, migrations, deno-live-tests.json, flaky-quarantine.json). Existem apenas fixtures efêmeras geradas em tmp dentro dos testes: scripts/graphify/extract-code-only.test.mjs:10-41 (createFixture com um `src/exemplo.ts` e binário graphify falso), graphify-utils.test.mjs:59-65,114 (grafos JSON inline), static-contracts.test.mjs, docs-index.test.mjs:15; total 6 arquivos de teste (37 casos). Nenhuma fixture SQL/Deno persistente (ausente: ls scripts/graphify/fixtures tests/graphify → inexistentes).| cético: Confirmado: `ls tests/graphify` retorna erro (diretório não existe, RC=2); `ls tests/` lista apenas a11y, e…

### F1714 · Etapa 11 (Graphify, revisão 11/09): Piloto AST frontend

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 11 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:145`
- **O que falta:** Wrapper emitir no snapshot.json contagem de arquivos processados/ignorados/com erro e relatório de custo/tempo do piloto.
- **Evidência:** Aceite da etapa 11 (plano:147-152): piloto AST em domínio representativo, contagem de processados/ignorados/com erro, sem chamada de modelo; erros no denominador de cobertura. Existe: docs/graphify/BASELINE_AST_SRC_2026-09-11.md:1-25 (src/ inteiro com --code-only, 2.035 arquivos extraídos, 2 CSS não classificados, 9.349 nós, consulta de fumaça RevenueForecastV2) e extração real no CI de src/lib/revenueForecast (.github/workflows/graphify.yml:49). Lacuna: o wrapper não reporta arquivos com erro/ignorados nem cobertura (ausente: grep -n -i 'processed\\|ignorad\\|skipped\\|errors\\|cobertura\\|coverage' scripts/graphify/extract-code-only.mjs → 0; snapshot.json :169-181 só traz digest/contagens de nós e arestas); relatório de custo local não existe.| cético: docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:147-152 (Etapa 11) exige 'contagem de arquivos processados/ignorados/com erro' e 'a…

### F1715 · Etapa 12 (Graphify, revisão 11/09): Aliases e módulos

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 12 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:146`
- **O que falta:** Adaptador que aplique resolução de aliases (já existente em gerar.mjs) aos nós do grafo Graphify; fixtures provando que nomes iguais em módulos diferentes não se fundem e que alias aponta ao arquivo correto no multigraph.json.
- **Evidência:** Resolução de alias/baseUrl/lazy existe só no gerador de contexto: scripts/ai-context/gerar.mjs:113-146 (tsconfig paths, baseUrl, '@/'→src/), :427 (lazyTargets); teste scripts/ai-context/gerar.unit.mjs:243. No pipeline Graphify não há resolução: scripts/graphify/multigraph.mjs:30-41 só materializa import não resolvido como nó 'external_reference'; grep -i 'alias\|tsconfig' scripts/graphify/_.mjs → 0 resultados. Import dinâmico vira 'dynamic_reference' sem certeza (scripts/graphify/static-contracts.mjs:210-212) e 'dynamic_import' marca limitação (multigraph.mjs:118).| cético: Confirmado por leitura direta: grep -inE 'alias\|tsconfig' scripts/graphify/_.mjs → 0 resultados (rodei de novo, confere). scripts/graphify/multigraph.mjs não resolve alias; static-contracts.mjs:200-214 (extractCodeReferences) também não toca aliases. Resolução de '@/'→src/ só existe em scripts/ai-context/gerar.mjs (…

### F1716 · Etapa 13 (Graphify, revisão 11/09): Edge e Deno

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 13 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:147`
- **O que falta:** Cruzar a allowlist ACTIVE (deploy.yml:144) ou a Management API com edge-functions.json para marcar 'existe no repo' × 'implantada'; subgrafo de imports Deno a partir de deno.json/import_map.
- **Evidência:** edge-functions.json separa pasta existente, verify_jwt configurado, chamadores do front/SQL/cron, uso de _shared e órfãs: scripts/ai-context/gerar.mjs:588-597, :813. Inventário compara publicadas (Management API) × repo: scripts/inventario/gerar-banco.mjs:184-200 (no_repo_sem_deploy). Implantação observada NÃO está disponível: docs/contexto/supabase/edge-functions.md:3 'Management API desabilitada: defina SUPABASE_PROJECT_REF e SUPABASE_ACCESS_TOKEN'. A allowlist ACTIVE de .github/workflows/deploy.yml:144 não é lida por nenhum gerador (grep -i 'ACTIVE\|allowlist\|deploy.yml' scripts/ → 0). Imports Deno remotos/npm e deno.json não são modelados (grep -i 'deno.json\|import_map' scripts/ai-context/gerar.mjs scripts/graphify → 0). Extração é offline/AST (extract-code-only.mjs:152 --code-only).| cético: Verifiquei: scripts/ai-context/gerar.mjs é quem gera edge-functions.json (único script qu…

### F1717 · Etapa 14 (Graphify, revisão 11/09): Histórico de migrations

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 14 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:148`
- **O que falta:** Derivar estado previsto por objeto (ativo/removido/renomeado) com grau de completude e hash do arquivo; testes para CREATE→DROP, versões duplicadas e RENAME.
- **Evidência:** Adaptador de migrations existe: scripts/graphify/static-contracts.mjs:157-198 (eventos CREATE/ALTER/DROP por arquivo com versão e linha, policies, RLS, SQL dinâmico como lacuna), :240-242 (versões repetidas), sem executar SQL; testes scripts/graphify/static-contracts.test.mjs:19-62. gerar.mjs:481-489 trata RENAME de tabela/coluna e reconstrói estado previsto em banco.json (nota 'Reconstruído de migrations... visão do CÓDIGO', aviso '62 blocos com DDL dinâmico'). Falta: static-contracts gera só lista de eventos, não camada de 'estado previsto com grau de completude' (nenhum código resolve CREATE seguido de DROP); sem hash por arquivo nos eventos; sem teste 'CREATE+DROP não mantém objeto ativo' nem de versões duplicadas.| cético: Li scripts/graphify/static-contracts.mjs:157-198 (parseMigrationFile): extrai eventos CREATE/ALTER/DROP, POLICY e RLS com versão e linha (confirma {action, objec…

### F1718 · Etapa 15 (Graphify, revisão 11/09): Ligações intercamadas

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 15 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:149`
- **O que falta:** Adicionar operação, direção e confidence em extractCodeReferences; fixture que distinga SELECT, escrita e execução RPC.
- **Evidência:** Extrator próprio existe: scripts/graphify/static-contracts.mjs:22-28 e :200-214 ('.from', '.rpc', 'functions.invoke', 'storage.from', '.channel' com schema e linha; chamadas não literais viram 'dynamic_reference'); teste static-contracts.test.mjs:5-17. Operação por tabela (select/insert/update/upsert/delete) só em scripts/regras_negocio/generate.py:1392-1395, com rótulo 'NÃO VERIFICADO' (docs/contexto/00-INDEX.md). Falta: as referências do static-contracts não registram operação (SELECT × escrita), direção nem confiança (objeto {kind,name,schema,line} em :207); nenhum fixture distingue SELECT, escrita e RPC no adaptador Graphify.| cético: Li scripts/graphify/static-contracts.mjs:200-214 (extractCodeReferences): o objeto literal retornado em 207 é exatamente {kind, name, schema, line} — sem campo de operação (select/insert/update/delete/rpc) nem direção/confiança, confirmando a lacuna ap…

### F1719 · Etapa 16 (Graphify, revisão 11/09): Identidade e multirrelações

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 16 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:150`
- **O que falta:** Teste de serialização ida e volta do multigraph.json; qualificar ids por domínio/caminho/assinatura; fixture com overloads e schemas homônimos.
- **Evidência:** Adaptador multigrafo: scripts/graphify/multigraph.mjs:17-73 (relações múltiplas dirigidas, id de aresta por assinatura+ocorrência, schemaVersion 1), :101-107 recusa perda de relação; testes multigraph.test.mjs:5-16 (reads e writes coexistem) e :41-43. IDs de catálogo incluem assinatura: scripts/graphify/catalog-adapter.mjs:85. Falta: teste de ida e volta (serializar→ler→igual) ausente (grep -i 'ida e volta\|round' scripts/graphify → 0); id de nó é o nativo do Graphify sem qualificação por domínio/caminho (multigraph.mjs:18-19 copia node.id); sem fixture de overloads/schemas homônimos; docs/graphify/README.md:28-30 admite que a consulta nativa ainda pode colapsar relações.| cético: Confirmado grep -rinE 'ida e volta\|round-?trip' scripts/graphify/*.mjs → 0 resultados (rodei de novo). multigraph.mjs tem 139 linhas, compatível com a faixa citada (17-73) para relações múltiplas dirigidas.

### F1720 · Etapa 17 (Graphify, revisão 11/09): Proveniência e confiança

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 17 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:151`
- **O que falta:** Exigir em validateEdgeShape origem ou limitação explícita por aresta; hash do arquivo-fonte na proveniência; teste de coerência dos totais.
- **Evidência:** Proveniência: snapshot.json com commit, worktreeDigest, digest do escopo, extractor/version, configurationDigest e createdAt (scripts/graphify/extract-code-only.mjs:168-184); arestas do multigraph levam sourceFile/sourceLocation/origin e confidence padrão 'AMBIGUOUS' (multigraph.mjs:57-62); impact-report.mjs:50 valida digest do multigraph; teste extract-code-only.test.mjs:59. Contadores calculados: docs/contexto/codigo/GRAPH_REPORT.md:10 ('98% EXTRACTED · 2% INFERRED'). Falta: graph.json com aresta sem confidence continua aceito (graphify-utils.mjs:224 só valida se definido) e nós sem source_file ficam com provenance null sem limitação declarada; não há hash por evidência nem teste que exija 'toda aresta tem origem ou limitação'.| cético: Arquivos extract-code-only.mjs (193 linhas) e multigraph.mjs (139 linhas) comportam as faixas citadas (168-184 e 57-62 respectivamente). Não encontrei…

### F1721 · Etapa 18 (Graphify, revisão 11/09): Publicação atômica

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 18 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:152`
- **O que falta:** Rotina de recuperação/limpeza de staging órfão com teste de interrupção; classificação de autoarestas legítimas; validação de integridade snapshot×multigraph também no graphify:verify.
- **Evidência:** Publicação atômica implementada: staging → validação (verify-output) → checagem de escopo/Git inalterados → rename (scripts/graphify/extract-code-only.mjs:149-186), staging removido no finally (:192); testes extract-code-only.test.mjs:107 ('não publica snapshot se o escopo muda'), :115 (symlink no staging), :142 (grafo vazio). Falta: diretórios .staging/run-* de execução interrompida nunca são limpos (removeStaging só trata o run atual, :99-106) e não há procedimento de recuperação documentado/testado; autoarestas não são classificadas (grep -i 'self\|autoaresta' scripts/graphify → 0); verify-output não confere digest do snapshot (só impact-report.mjs:50).| cético: Confirmado grep -rinE 'self\|autoaresta' scripts/graphify/*.mjs → 0 resultados (rodei de novo). extract-code-only.mjs tem 193 linhas, compatível com a faixa 149-192 citada para publicação atômica via staging/rename/finally.

### F1722 · Etapa 19 (Graphify, revisão 11/09): Incremental

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 19 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:153`
- **O que falta:** Teste de equivalência incremental/integral com renome e remoção; alinhar README (proibição de --force) com contexto.yml ou remover o flag; registrar política de fallback integral.
- **Evidência:** Wrapper recusa reuso de destino (scripts/graphify/graphify-utils.mjs:87; docs/graphify/README.md:73-75). Atualização incremental nativa é usada: .github/workflows/contexto.yml:137-144 (cache graphify-out/cache) e :159 ('graphify update . --force'); .claude/hooks/session-start.sh:66; .husky/post-commit (hook graphify). manifest.json versionado com ast_hash por arquivo (graphify-out/manifest.json). Falta: nenhum teste de equivalência incremental × integral após adicionar/editar/renomear/remover; README.md:75 proíbe '--force' enquanto contexto.yml:159 o usa; falhas não tratadas quanto a re-tentativa.| cético: Confirmei a contradição citada: docs/graphify/README.md:75 — 'Não use --force ... sem a etapa correspondente do plano de 50 etapas'; .github/workflows/contexto.yml (linhas 137-160) executa 'tools/graphify/.venv/bin/graphify update . --force' dentro do passo 'Grafo de código (graphify,…

### F1723 · Etapa 20 (Graphify, revisão 11/09): Cobertura por domínio

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 20 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:154`
- **O que falta:** Gerar matriz de cobertura por domínio (arquivos/símbolos/relações, exclusões, não resolvidas) e registrar tempo/recursos da geração; unir snapshots por lote do wrapper.
- **Evidência:** Baseline estrutural publicada no HEAD: docs/contexto/codigo/GRAPH_REPORT.md:6 ('Unclassified: 30 file(s)'), :9 (21734 nós/66712 arestas), :14 ('Built from commit 90170947' = HEAD); grafo-graphify.json tem comunidade_por_arquivo, presente, commit_do_grafo; baseline.json 'por_pasta'; INDEX.md 'Números'. Falta: matriz explícita por domínio separando cobertura de arquivos, símbolos e relações, com exclusões e referências não resolvidas por domínio; consumo/tempo não registrados (só 'Token cost'); extração do wrapper por lote cobre apenas src/lib/revenueForecast (.github/workflows/graphify.yml:51) e não há união de snapshots .graphify-local.| cético: O workflow graphify.yml (lido integralmente, 51 linhas) confirma que a extração real roda apenas sobre --scope src/lib/revenueForecast (linha 51), não sobre todo o sistema, consistente com a alegação de cobertura restrita a um domínio/lote. Não …

### F1724 · Etapa 21 (Graphify, revisão 11/09): Identidade e leitura

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 21 do plano Graphify: BLOQUEADA.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:155`
- **O que falta:** Checar identidade do projeto (ref usyxfpqlsspldubptrdl/host) no snapshot.py e abortar em divergência; produzir atestação RO verificável consumível por catalog-adapter/reconcile.
- **Evidência:** Coletor real somente leitura: scripts/supabase_snapshot/snapshot.py:951-953 (default_transaction_read_only=on, statement_timeout 90s, lock_timeout 5s), redação de segredos :350-368, Management API 403/404 tratado como opcional :983-984, erros registrados :138-141 → docs/contexto/supabase/errors.md; roda em .github/workflows/contexto.yml job banco com SNAPSHOT_DIR (:186). Falta: nenhuma validação de que o banco conectado é o projeto esperado (grep -i 'usyxfpq\|expected\|esperado' snapshot.py → 0; só current_database() em :432), portanto endpoint divergente não interrompe; no lado Graphify, catalog-adapter.mjs:146 fixa independentlyVerified=false e reconcile exige true (:165) — atestação RO verificável não implementada.| cético: Confirmei scripts/supabase_snapshot/snapshot.py:949-955 (bloco introspect_db): 'SET default_transaction_read_only = on', 'SET statement_timeout = ...90s...', 'SET…

### F1725 · Etapa 22 (Graphify, revisão 11/09): Estrutura relacional

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 22 do plano Graphify: BLOQUEADA.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:156`
- **O que falta:** Fixture SQL com PK/FK/UNIQUE/CHECK/EXCLUDE e índices parcial/composto exercitando snapshot.py; conversor do snapshot.json real para o formato aceito por catalog-adapter.mjs.
- **Evidência:** Catálogo relacional real coletado: docs/contexto/supabase/tables/public/sales.md (colunas com tipo, nullable, default, identity/generated, comentário; RLS; policies; views), tables.md, indexes.md, relationships.md, grants.md; snapshot.py:453 (rls_enabled/forced). Normalizador Graphify: scripts/graphify/catalog-adapter.mjs:47-64 (colunas, constraints, índices, policies, grants, triggers) com teste catalog-adapter.test.mjs:19. Falta: nenhum banco sintético/fixture DDL cobrindo PK/FK/UNIQUE/CHECK/EXCLUDE e índice parcial/composto (grep -i 'CHECK\|EXCLUDE\|partial' scripts/supabase_snapshot/test_snapshot.py → 0; catalog-adapter.test usa JSON fixo); catalog-adapter não consome o snapshot real (formatos distintos, sem ponte).| cético: Confirmei scripts/graphify/catalog-adapter.mjs:140-160 (normalizeCatalog): provenance fixo como { readOnlyDeclared: true, independentlyVerified: false } (linha …

### F1726 · Etapa 23 (Graphify, revisão 11/09): Segurança e objetos programáveis

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 23 do plano Graphify: BLOQUEADA.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:157`
- **O que falta:** Fixture de permissões (PUBLIC/herança/default grants/restritiva/owner/bypass) e cálculo de privilégio efetivo; alimentar o adaptador de catálogo com o snapshot real.
- **Evidência:** Leitura real de segurança existe: snapshot.py:453 (rls_enabled/rls_forced), :554 (prosecdef), :597 (policies permissive/roles/cmd/using/check), :682-686 (default ACL), :693-696 (roles com bypass_rls e member_of), :814-818 (lint SECURITY DEFINER sem search_path) → policies.md, functions.md + functions/*.sql, roles.md, grants.md, triggers.md, views.md, types-enums.md. generate.py:1385-1395 cruza RLS por operação com o front e rotula 'NÃO VERIFICADO'. Falta: fixture cobrindo PUBLIC, herança, default grants, policy restritiva, owner e bypass RLS (nenhum teste DDL em test_snapshot.py); privilégios explícitos × efetivos não calculados; relações de autorização não entram no grafo Graphify (catalog-adapter sem fonte real).| cético: Mesma base de evidência de F1725 confirmada (catalog-adapter.mjs:146/164-165): sem atestação RO independente, o cruzamento das relações de autorização (RLS/policies/…

### F1728 · Etapa 25 (Graphify, revisão 11/09): Reconciliação

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 25 do plano Graphify: BLOQUEADA.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:159`
- **O que falta:** Matriz única objeto→(código, ledger, observado) com classificação intencional/perda/parcial/não verificável e comparação de assinatura/definição; destravar reconcile-catalog com atestação RO real.
- **Evidência:** Três camadas comparadas em partes: código × migrations/types em banco.json ('tabelas_usadas_no_codigo_sem_definicao', 'rpcs_usadas_no_codigo'; gerar.mjs:814) e scripts/regras_negocio/generate.py:1438-1449 ('tabela usada no código não existe', 'edge invocada mas não existe'); código × banco observado via --schema-snapshot (contexto.yml:291; generate.py:1815-1830 'quando o snapshot discordar, o snapshot vence'); banco × código em scripts/inventario/gerar-banco.mjs:224-230 (tabelas_orfas) e :184-200 (edges publicadas × repo). Reconciliador Graphify existe mas é inoperante: reconcile-catalog.mjs exige catalog.provenance.independentlyVerified=true (catalog-adapter.mjs:165) que nunca é produzido (:146 fixa false). Falta: classificação 'intencional/perda confirmada/parcial/não verificável' (grep -i 'intencional\|nao_verific' scripts → 0), comparação por assinatura/definição (reconcileStaticCon…

### F1729 · Etapa 26 (Graphify, revisão 11/09): Documentação rastreável

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 26 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:160`
- **O que falta:** Executar graphify:docs no contexto.yml (ou integrar em gerar.mjs) e publicar o índice; registrar autor/data por documento; ligar documentos a objetos/decisões além de arquivos.
- **Evidência:** Indexador implementado: scripts/graphify/docs-index.mjs:19-24 (classifica historico/proposta/decisao/operacional), :26-48 (links Markdown explícitos; 'ausente' como pendência, 'externo', 'fora_do_repositorio'), :68 (limitações declaradas); testes docs-index.test.mjs:20-43; script npm graphify:docs (package.json:55); README docs/graphify/README.md:64-71. Falta: não roda em nenhum workflow nem é consumido pelo gerador (grep 'graphify:docs\|docs-index' .github/workflows scripts/ai-context → 0); autor/data não são preservados; relações documento→objeto/decisão limitadas a links de arquivo.| cético: scripts/graphify/docs-index.mjs existe com 96 linhas (compatível com as faixas 19-24/26-48/68 citadas). Não encontrei chamada a esse script em nenhum workflow nos arquivos .github/workflows que já inspecionei (graphify.yml e contexto.yml não citam docs-index nem 'graphify:docs').

### F1730 · Etapa 27 (Graphify, revisão 11/09): Semântica opcional

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 27 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:161`
- **O que falta:** Registrar ADR curto sobre o enriquecimento semântico (desabilitado por padrão; critérios para habilitar) e, se avaliado, fixture de documento com instruções maliciosas.
- **Evidência:** Semântica permanece desabilitada de fato: extração é --code-only (extract-code-only.mjs:152); docs/contexto/codigo/GRAPH_REPORT.md:11 'Token cost: 0 input · 0 output'; .claude/skills/graphify/SKILL.md:157 (sem chave de API; graphify não lê ANTHROPIC/OPENAI); docs/graphify/README.md:75 proíbe modo semântico sem a etapa; docs/graphify/EXECUCAO_LOTE_A_2026-09-11.md:52. Nenhum 'secrets.' no passo graphify de contexto.yml:153-160. Falta: decisão formal de dispensa/habilitação (provedor, dados, custo, retenção) não registrada (grep -i 'enriquecimento semântico' docs → só o plano e a revisão); sem teste de instrução maliciosa em documento.| cético: Confirmei graphify.yml e contexto.yml (lidos integralmente nas seções relevantes): nenhum step referencia secrets de API semântica (ANTHROPIC/OPENAI); extração usa extract-code-only.mjs com flag --scope (sem menção a modo semântico). Consistente com…

### F1731 · Etapa 28 (Graphify, revisão 11/09): Matriz funcional

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 28 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:162`
- **O que falta:** Enriquecer rotas.json/modulos.json com requisito, estado por ligação (comprovada/não resolvida/teste ausente/runtime não verificado) e sinalização de mock/flag/DEMO_MODE.
- **Evidência:** Matriz técnica gerada: docs/contexto/codigo/rotas.json ('urls' com caminho→componente→arquivo→hooks→tabelas/edges, 'menu', 'lazy'; gerar.mjs:809), hooks.json (tabelas, rpcs, edges, coberto_por_testes), testes.json ('sem_teste', 'cobertura_por_arquivo'), modulos.json, inventario/estado/rotas.json ('fora_do_menu', 'problemas'). Falta: coluna 'requisito/funcionalidade' (a matriz parte de rota, não de requisito); estados padronizados 'referência comprovada / ligação não resolvida / teste ausente / runtime não verificado' por linha; tratamento de mock/flag/DEMO_MODE com leitura de contexto (grep DEMO_MODE gerar.mjs → só filtro de segredo :799); estado observado da etapa 25 não é anexado.| cético: Não encontrei evidência contrária; a estrutura de rotas.json/hooks.json/testes.json é gerada por scripts/ai-context/gerar.mjs (confirmado como arquivo existente e extenso), partindo de rota, não de …

### F1732 · Etapa 29 (Graphify, revisão 11/09): Backlog de achados

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 29 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:163`
- **O que falta:** Gerar/publicar backlog deduplicado a partir dos alertas com hipótese × confirmado, reprodução, referência e responsável.
- **Evidência:** Achados gerados existem: baseline.json 'alertas' e 'todos' (gerar.mjs:788-799: edges_orfas, tabelas_sem_rls, componentes_orfaos, scripts_orfaos, possiveis_segredos_no_codigo), inventario/estado/banco.json 'alertas' (rls_sem_policy, historico_cron_sem_limpeza, dead_letters_pendentes), docs/contexto/supabase/lints.md, issues 'NÃO VERIFICADO' em generate.py:1436-1449. Falta: backlog deduplicado com hipótese, reprodução mínima, referência e responsável não foi produzido (nenhum documento no repo; grep -i 'backlog' docs/graphify → só plano/revisão); sem ordenação por evidência/impacto nem separação débito × regressão.| cético: grep -rin 'backlog' em docs/graphify não retornou um documento de backlog deduplicado dedicado (só o plano/revisão citam o termo), consistente com a alegação de que o artefato de backlog funcional não existe.

### F1734 · Etapa 31 (Graphify, revisão 11/09): CLI de consulta

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 31 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:165`
- **O que falta:** Wrapper npm para query/path/explain que confira 'Built from commit' × HEAD antes de responder; atualizar/automatizar o GRAPH_REPORT.md versionado ou parar de versioná-lo.
- **Evidência:** Consulta disponível e documentada em PT: AGENTS.md:72 e docs/agentes/contexto-gerado.md ('graphify query/path/explain', checagem de frescura por 'Built from commit'); recriação em clone limpo na nuvem via .claude/hooks/session-start.sh:45-70; impacto verifica frescura e recusa snapshot obsoleto com erro em PT (scripts/graphify/impact-report.mjs:23-31). Falta: query/path/explain usam a CLI nativa sem wrapper que exiba revisão/fonte ou recuse snapshot obsoleto (a checagem é manual); o graphify-out/GRAPH_REPORT.md versionado está obsoleto ('Built from commit 02a29b65' vs HEAD 90170947d), mostrando que a frescura não é garantida; mensagens da CLI nativa em inglês; sem exemplos testados no projeto.| cético: Confirmei com precisão: ./graphify-out/GRAPH_REPORT.md:17 (versionado no repo, não ignorado por exceção em .gitignore:50 '!/graphify-out/GRAPH_REPORT.md') diz 'Built from commit: 02a29b65…

### F1735 · Etapa 32 (Graphify, revisão 11/09): Impacto por diff

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 32 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:166`
- **O que falta:** Derivar ids alterados do 'git diff <base>...HEAD' (incluindo arquivos removidos/renomeados e .sql), mapear para testes sugeridos e expor como job informativo no graphify.yml.
- **Evidência:** Análise conservadora implementada: scripts/graphify/multigraph.mjs:109-139 (dependentes reversos: mudar B impacta A; relações dinâmicas/inferidas geram limitação), scripts/graphify/impact-report.mjs:39-41 (id desconhecido → recusa e exige suíte completa), :23-31 (snapshot obsoleto recusado), :50 (digest); testes multigraph.test.mjs:27-39; npm graphify:impact (package.json:51). Falta: não calcula símbolos alterados a partir de um diff/base Git (exige '--changed <ids>' manual), não trata renomes, exclusões e SQL, não sugere testes, e não está em nenhum workflow (grep graphify:impact .github → 0).| cético: Li scripts/graphify/impact-report.mjs integralmente (57 linhas): assertFreshSnapshot recusa snapshot obsoleto comparando commit/worktreeDigest/digest (linhas 23-31, confere); exige --changed <ids> manual (linha 34 lê o argumento obrigatório) e lança erro se id desconhecido não existe no …

### F1737 · Etapa 34 (Graphify, revisão 11/09): MCP local e hook

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 34 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:168`
- **O que falta:** Registrar decisão MCP (dispensa ou adoção stdio RO); alinhar README com os hooks instalados; remover o caminho _PINNED fixo do post-commit; teste de duas worktrees e de falha da ferramenta sem quebrar o Husky.
- **Evidência:** Hooks existem e são tolerantes a falha: .husky/post-commit e .husky/post-checkout instalados por 'graphify hook install' (marcadores graphify-hook-start/end, GRAPHIFY_SKIP_HOOK=1, exit 0 em rebase/merge, linhas 20-33); .claude/settings.json PreToolUse 'hook-guard' sai com 0 se o binário não existir; backup .claude/settings.json.graphify-bak. Falta: decisão formal separada sobre servidor MCP local não registrada (grep -i 'MCP local' docs → só a revisão); docs/graphify/README.md:75 ainda diz 'não use hook automático', contradizendo os hooks instalados; .husky/post-commit traz caminho de máquina fixo (_PINNED='/home/ubuntu/.pyenv/versions/3.12.13/bin/python3.12'), não portátil; sem teste de duas worktrees/falha da ferramenta; desinstalação documentada apenas pelos marcadores.| cético: Confirmei: .husky/post-commit:69 tem literalmente _PINNED='/home/ubuntu/.pyenv/versions/3.12.13/bin/python…

### F1738 · Etapa 35 (Graphify, revisão 11/09): Visualização privada

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 35 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:169`
- **O que falta:** Documentar a decisão (fallback textual ou HTML privado agregado) e, se HTML for mantido localmente, fixture com rótulos maliciosos provando escape e ausência de CDN/upload.
- **Evidência:** Fallback textual na prática: .github/workflows/contexto.yml:160 remove graphify-out/graph.html antes de publicar e publica só GRAPH_REPORT.md (:165); graph.html fica fora do Git por .gitignore:49. docs/graphify/BASELINE_AST_SRC_2026-09-11.md:39 adia a decisão ('A etapa 35 decidirá'). Falta: decisão registrada (HTML agregado × fallback textual), estratégia de agregação, verificação de escape/CDN e teste com HTML malicioso (grep -i 'graph.html\|visualiza' docs/graphify docs/agentes → nenhuma decisão); 'graphify update .' em .claude/hooks/session-start.sh:66 ainda gera graph.html localmente sem sanitização verificada.| cético: Confirmei: .github/workflows/contexto.yml remove 'graphify-out/graph.html' explicitamente antes de publicar (linha imediatamente após 'graphify update . --force', dentro do passo 'Grafo de código'), e publica só GRAPH_REPORT.md; .gitignore:49 ('/graphify-out/*') excl…

### F1740 · Etapa 37 (Graphify, revisão 11/09): Caches e artefatos CI

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 37 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:171`
- **O que falta:** Chavear o cache por versão do graphify/uv.lock, validar/rejeitar cache incompatível, escanear saída antes do upload e corrigir o SHA inexistente no GRAPH_REPORT.md versionado.
- **Evidência:** .github/workflows/graphify.yml:23-51 (permissions contents:read, nenhum upload-artifact, saídas em .graphify-local ignoradas por .gitignore:49-54); .github/workflows/contexto.yml:137-144 cache actions/cache com restore-keys `graphify-cache-` (aceita qualquer cache anterior, sem chave por versão/configuração nem verificação de integridade); contexto.yml:170-175 upload-artifact `contexto-codigo` com retention-days 1; graphify-out/GRAPH_REPORT.md:17 'Built from commit 02a29b65' — `git cat-file -t 02a29b65` → 'Not a valid object name' (identificador de snapshot não ligado a commit real da main).| cético: Confirmado por leitura própria: .github/workflows/graphify.yml:23-51 — sem upload-artifact, saída em .graphify-local. .github/workflows/contexto.yml:137-144 — actions/cache com key `graphify-cache-${sha}` e restore-keys genérico `graphify-cache-` (aceita cache de qualquer commit anterior); …

### F1741 · Etapa 38 (Graphify, revisão 11/09): Atualização pós-merge

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 38 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:172`
- **O que falta:** Gravar SHA real mergeado e estado de atualização (fresco/obsoleto) comparando com HEAD; corrigir ou deixar de versionar GRAPH_REPORT.md com SHA inexistente.
- **Evidência:** .github/workflows/contexto.yml:28-31 (push em main) e :44-45 (schedule horário) executam `graphify update . --force` (contexto.yml:153-160) e publicam na branch contexto; concurrency group `contexto` com cancel-in-progress false (contexto.yml:57-59) serializa execuções; .husky/post-commit e .husky/post-checkout fazem rebuild local (docs/agentes/contexto-gerado.md:28). Porém o relatório versionado graphify-out/GRAPH_REPORT.md:17 aponta commit `02a29b65`, inexistente na história (`git cat-file -t` falha), e nada marca o estado como obsoleto; nenhuma política de expiração das fontes (grep -rn -i 'expira' docs/graphify scripts/graphify → só a revisão).| cético: Confirmado: contexto.yml dispara em push main e schedule, roda `graphify update . --force` e publica na branch `contexto`; GRAPH_REPORT.md:17 aponta commit 02a29b65, que `git cat-file -t` confirma não existir na história. Nenhum marc…

### F1743 · Etapa 40 (Graphify, revisão 11/09): Manutenção de versões

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 40 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:174`
- **O que falta:** Adicionar ecossistema uv/pip ao dependabot.yml para tools/graphify e documentar rollback/licença.
- **Evidência:** Pinagem existe: tools/graphify/pyproject.toml + uv.lock com `uv sync --directory tools/graphify --locked` (graphify.yml:48, contexto.yml:158) e `assertExactGraphifyVersion` em scripts/graphify/graphify-utils.mjs (testado em graphify-utils.test.mjs:3). Falta rotina: .github/dependabot.yml só tem package-ecosystem npm (linha 4) e github-actions (linha 44), nenhum ecossistema uv/pip para tools/graphify; ausente: grep -rli 'changelog\\|licen' docs/graphify → 0 fora da revisão; nenhum teste de rollback/migração de formato.| cético: Confirmado: .github/dependabot.yml:1-50 só tem ecossistemas `npm` e `github-actions`, nenhum `pip`/`uv` para tools/graphify. Pinagem via uv.lock existe (graphify.yml:48 `uv sync --directory tools/graphify --locked`).

### F1744 · Etapa 41 (Graphify, revisão 11/09): Cenários hostis

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 41 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:175`
- **O que falta:** Adicionar fixtures de arquivo grande, encoding inválido e conteúdo malicioso (prompt injection/HTML) aos testes de extract-code-only.
- **Evidência:** scripts/graphify/extract-code-only.test.mjs cobre symlink intermediário (:86), aninhado no escopo (:97), criado no staging (:115), raiz de saída simbólica (:124), mudança do escopo durante extração (:107), destino parcial (:134), redação de segredo (:142,:153); graphify-utils.test.mjs:8 path traversal e :72 findSecretSignals. Limites de 10 MiB/200 MiB existem (extract-code-only.mjs:27-28,135) mas sem teste; ausente: grep -n -i 'encoding inv\\|html\\|prompt\\|MiB' scripts/graphify/*.test.mjs → 0 resultados.| cético: Confirmado por leitura: scripts/graphify/extract-code-only.test.mjs:40,91,101-104,115-121,128 cobrem symlink em vários cenários; graphify-utils.test.mjs:3,72 cobrem path traversal e findSecretSignals. Nenhuma fixture de arquivo >10MiB/encoding inválido/HTML malicioso encontrada nos arquivos de teste.

### F1745 · Etapa 42 (Graphify, revisão 11/09): Banco descartável

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 42 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:176`
- **O que falta:** Fixture relacional real (Postgres descartável) comparando DDL com catálogo normalizado.
- **Evidência:** scripts/graphify/catalog-adapter.mjs (normalização/recusa de rows/sanitização) e catalog-adapter.test.mjs (3 testes com fixtures JSON em memória); reconcile-catalog.mjs recusa catálogo não atestado; docs/graphify/README.md:79-81 'O coletor do catálogo canônico não está habilitado'. Nenhuma fixture em PostgreSQL/Supabase local, nenhuma comparação automatizada DDL×catálogo coletado (docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:490: 'fixture JSON, não banco real').| cético: Confirmado: scripts/graphify/catalog-adapter.mjs e catalog-adapter.test.mjs existem; docs/graphify/README.md:81 declara 'O coletor do catálogo canônico não está habilitado'. Nenhuma fixture Postgres/Supabase real encontrada.

### F1746 · Etapa 43 (Graphify, revisão 11/09): Recuperação e concorrência

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 43 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:177`
- **O que falta:** Suíte de resiliência (interrupção, corrupção de cache, lock abandonado, concorrência entre worktrees).
- **Evidência:** Só há peças isoladas: promoção atômica via staging com digest antes/depois (extract-code-only.test.mjs:107 'não publica snapshot se o escopo muda') e recusa de snapshot obsoleto em scripts/graphify/impact-report.mjs:30,51 (`--allow-stale`). Ausente: grep -n -i 'lock\\|interrup\\|corrup' scripts/graphify/*.test.mjs → 0 resultados; nenhuma suíte de duas worktrees/incremental×integral/downgrade (A_planos_execucao.md:491: NI).| cético: Confirmado: scripts/graphify/impact-report.mjs:30,51 implementa `assertFreshSnapshot`/`--allow-stale` (recusa snapshot obsoleto), peça isolada de resiliência. Nenhuma suíte de interrupção/corrupção/lock/concorrência encontrada.

### F1748 · Etapa 45 (Graphify, revisão 11/09): Não regressão e gates

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 45 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:179`
- **O que falta:** Matriz lint/typecheck/test/build/deno com falhas preexistentes vs introduzidas, documentada.
- **Evidência:** Gates reais rodam: .github/workflows/pr-checks.yml:143-144 (`npm run graphify:test`), package.json:58 script `ci` inclui graphify:test, graphify.yml:47-51 (testes + extração de fumaça em src/lib/revenueForecast), codeql.yml:9,15 cobre scripts/graphify/*.test.mjs; branch feat/hermes-graphify-fundacao encerrada/mergeada (docs/agentes/branches-encerradas-261117.md:101) com scripts presentes em main. Falta a saída da etapa: matriz de comandos×resultados×falhas preexistentes para a integração (ausente: grep -rli 'matriz de comandos' docs/graphify → 0) e E2E conforme ambiente.| cético: Confirmado: pr-checks.yml:143-144 roda `npm run graphify:test` (package.json:48 `node --test scripts/graphify/*.test.mjs`); docs/agentes/branches-encerradas-261117.md lista `feat/hermes-graphify-fundacao` mergeada em 2026-09-11. Nenhuma matriz de comandos×resultados documentada em docs/graphify/.

### F1750 · Etapa 47 (Graphify, revisão 11/09): Expansão e cobertura

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 47 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:181`
- **O que falta:** Matriz domínio→fonte→cobertura→owner→estado em docs/graphify/.
- **Evidência:** Cobertura ampla existe via .github/workflows/contexto.yml:153-160 (`graphify update .` no repo inteiro, publicado na branch contexto) e docs/agentes/contexto-gerado.md:18-28; CI dedicado só cobre src/lib/revenueForecast (graphify.yml:6,51); bloqueios do catálogo registrados em docs/graphify/README.md:79-83. Ausente: grep -rli 'domínio→fonte\\|owner' docs/graphify → 0 (sem matriz domínio→fonte→cobertura→owner→estado).| cético: Confirmado: contexto.yml:153-160 cobre repositório inteiro (graphify update .); CI dedicado (graphify.yml) só cobre src/lib/revenueForecast. `grep -rli 'domínio→fonte\\|owner' docs/graphify` → só a REVISAO_EXAUSTIVA (não há matriz dedicada).

### F1751 · Etapa 48 (Graphify, revisão 11/09): Runbook e rollback

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 48 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:182`
- **O que falta:** Runbook de incidente/rollback/restauração em docs/graphify/.
- **Evidência:** docs/graphify/README.md:5-14 (bootstrap), :73-83 (limites e proibições) e docs/agentes/contexto-gerado.md:18-28 (frescura, hooks husky, GRAPHIFY_SKIP_HOOK=1) cobrem instalação/consulta. Ausente: grep -rli 'rollback\\|incidente' docs/graphify → só REVISAO_EXAUSTIVA; grep -rli 'volta à versão' docs/graphify → 0; nenhum ensaio documentado de remoção da integração preservando Husky/regras/dados nem de restauração.| cético: Confirmado: `grep -rli 'rollback\\|incidente' docs/graphify` e `grep -rli 'volta à versão' docs/graphify` retornam apenas REVISAO_EXAUSTIVA_PLANO_2026-09-11.md — nenhum runbook dedicado de rollback/incidente encontrado.

### F1752 · Etapa 49 (Graphify, revisão 11/09): Handoff e treinamento

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 49 do plano Graphify: PENDENTE.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:183`
- **O que falta:** Documento HANDOFF.md com exemplos, responsáveis e reprodução independente registrada.
- **Evidência:** Instruções para agentes existem: .claude/skills/graphify/SKILL.md (gatilho /graphify, uso de query/path/explain) e docs/agentes/contexto-gerado.md:18-28 (comandos, frescura, limites de permissão); AGENTS.md §8 orienta `graphify query` antes de busca textual. Ausente: grep -rli 'handoff' docs/graphify → só REVISAO_EXAUSTIVA_PLANO_2026-09-11.md; sem exemplos por perfil (dev/Cline/Codex), responsáveis pela operação/triagem nem reprodução por outra pessoa registrada.| cético: Confirmado: .claude/skills/graphify/SKILL.md existe (instruções de uso para agentes); `grep -rli handoff docs/graphify` → só REVISAO_EXAUSTIVA_PLANO_2026-09-11.md, nenhum documento de handoff dedicado.

### F1753 · Etapa 50 (Graphify, revisão 11/09): Aceite e operação

- **Tipo:** Outro
- **O que os docs afirmam:** Classificação da revisão exaustiva para a etapa 50 do plano Graphify: PARCIAL.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:184`
- **O que falta:** Relatório final com evidência de operação real (≥3 PRs, 7 dias) e correção do SHA do GRAPH_REPORT.md.
- **Evidência:** Matriz das 50 etapas existe em docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:130-184 e reconciliação posterior em docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:461-499 (C 17 · P 19 · NI 13); pipeline em main (graphify.yml, contexto.yml, pr-checks.yml:143). Falta prova de operação real: ausente grep -rli 'sete dias\\|três PRs' docs/graphify → só declarações de pendência (REVISAO:184, LOTE_A:53); relatório versionado graphify-out/GRAPH_REPORT.md:17 aponta SHA inexistente (`git cat-file -t 02a29b65` falha).| cético: Confirmado: pipeline em main (graphify.yml, contexto.yml, pr-checks.yml:143-144) funcionando; GRAPH_REPORT.md:17 aponta SHA 02a29b65 inexistente (confirmado via git cat-file -t). Nenhuma evidência de operação de 7 dias/3 PRs reais encontrada.

### F1759 · Auditoria de dead code (ts-prune) e consolidação de edge functions

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Recomenda auditoria de funções não chamadas em 30 dias, ts-prune e consolidação de funções similares.
- **Fontes:** `docs/reports/BACKEND_ANALYSIS_REPORT.md:632-648`
- **O que falta:** Adicionar ferramenta de dead-code (knip/ts-prune) ao pipeline e decidir remoção/arquivamento das funções fora da allowlist.
- **Evidência:** ausente: grep -n -i 'ts-prune\\|knip' package.json .github/workflows scripts → 0 resultados; o que existe: package.json:36 `deps:check` (dependency-cruiser), :59 `debt:report` (scripts/debt-report.mjs:56 só eslint unused-disable-directives), e scripts/ai-context/gerar.mjs:431,597,788-796 que calcula componentes_orfaos/edges_orfas/scripts_orfaos publicados pela contexto.yml; consolidação de Edge: deploy por allowlist de 100 (.github/workflows/deploy.yml:140-150) mas 171 pastas permanecem em supabase/functions/. Fonte docs/reports/BACKEND_ANALYSIS_REPORT.md:644-648 é recomendação.| cético: Confirmado: `grep -n 'ts-prune\\|knip' package.json .github/workflows` → 0 resultados; o que existe é `deps:check` (package.json:36, dependency-cruiser) e `debt:report` (package.json:59). Allowlist de deploy (.github/workflows/deploy.yml:144) lista ~100 funções ativas contra 171 pastas em supabase/funct…

### F1761 · Circuit breaker com histórico persistido (circuit_breaker_events)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** useCircuitBreaker/useCircuitBreakerHistory gravam eventos em circuit_breaker_events (RLS auth insert, admin read).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1318-1319,1042`
- **O que falta:** Alinhar policy INSERT (ou mover gravação para Edge/service_role) e corrigir docs/DOCUMENTACAO_SISTEMA.md:1042.
- **Evidência:** Máquina de estados: src/hooks/useCircuitBreaker.ts:21-130 (OPEN/HALF_OPEN/CLOSED) — mas esse hook NÃO grava evento (grep 'supabase\\|logCircuitEvent' no arquivo → 0); quem persiste é `withCircuitBreaker` em src/hooks/circuitBreakerUtils.ts:53-75,100-160 (insert fire-and-forget em circuit_breaker_events), usado por src/hooks/useRetryMutation.ts:7,180 (consumido por src/hooks/sales/useSalesData.ts). Leitura: useCircuitBreakerHistory.ts:22,55 montada em src/pages/SecurityDashboard.tsx:38-39 (rota AppRoutes.tsx:1048) e CircuitBreakerDashboard em AdminDashboard.tsx/Configuracoes.tsx. Banco real tables/public/circuit_breaker_events.md: RLS sim, INSERT exige `is_admin_or_manager(auth.uid())`, SELECT admin/manager, DELETE admin — diverge do doc ('RLS auth insert'): eventos de vendedores são rejeitados silenciosamente pelo catch (circuitBreakerUtils.ts:71-75); Edge: supabase/functions/_shared/ci…

### F1766 · Critério 10/10 do hardening: zero 404/500/503 e 24h sem falha de cron

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** O lote só é 10/10 com Edge publicadas, zero 404/500/503 nos jobs ativos, zero falha SQL de cron em 24h, smoke por role e tráfego real sem regressão.
- **Fontes:** `docs/execucao/HARDENING_CANONICO_2026-08-31.md:207-221`
- **O que falta:** Publicar ou desagendar as 12 functions chamadas por cron fora da allowlist; conferir net._http_response em 24h (zero 404/500/503); smoke por role e tráfego real observado.
- **Evidência:** O critério é verificável no banco real, não é só rubrica: docs/execucao/HARDENING_CANONICO_2026-08-31.md:209-218 exige Edge publicadas, zero 404/500/503 nos jobs ativos e zero falha SQL de cron em 24h. Atendido: nenhuma execução 'failed' no snapshot (grep -n -i failed cron-runs.md → 0 resultados). Não atendido: 12 jobs ativos em supabase/cron.md (linhas 27,29,32,33,35,42,43,44,45,47,48,51; jobs 37,39,42,44,46,79,80,81,82,84,85,88) chamam trigger_internal_edge_job para functions FORA da allowlist de .github/workflows/deploy.yml:144 (conferido por grep -cx na lista ACTIVE de 100 → 0 para as 12: check-v4-callback-alerts, process-call-recording-ingest, winloss-webhook-health-monitor, webvitals-regression-alert, rotate-daily-challenges, process-scheduled-sends, check-quote-expiration, check-lead-sla, sdr-consecutive-alerts, challenge-expiration-alerts, send-alert-notifications, scheduled-rep…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Parcial.

### F1771 · Deploy de edge functions não é automático — verificação por curl e deploy manual via CLI

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Deploy de functions não é garantido pelo deploy do frontend; cada function alterada deve ser confirmada com curl (DEPLOYMENT.md §4) e deployada manualmente se necessário.
- **Fontes:** `docs/RUNBOOK.md:38-42`
- **O que falta:** Deploy de edge functions não dispara a cada merge nem nas tags reais de release (só por dispatch); migrations seguem manuais por falta de SUPABASE_DB_PASSWORD.
- **Evidência:** Existe workflow com passo de deploy de functions: .github/workflows/deploy.yml:131-152 (supabase functions deploy por allowlist de 100), mas só roda em push de tag v*/dispatch (deploy.yml:31-41), exige environment 'production' com aprovador (linhas 9-11,119) e sai com exit 0 se o secret SUPABASE_ACCESS_TOKEN estiver vazio (linhas 135-139) — existência do secret não é verificável daqui. Não há deploy de functions no merge em main. docs/DEPLOYMENT.md:50-73 (§4) descreve o deploy manual via CLI e a confirmação por curl de health (linhas 71-73); docs/RUNBOOK.md:38-42 idem. Nenhum workflow chamado *deploy*functions* (ls .github/workflows). 'Functions alteradas respondem em produção' não testado (sem rede para o host).| cético: .github/workflows/deploy.yml:31-40: os únicos gatilhos são workflow_dispatch e push de tag 'v*'. As tags reais do release-please são 'promo-champions-v2-v1.10.1' etc. …

### F1780 · Etapa 005 (CI): Disparar manualmente Cron Monitoring, X-Request-Id e Bundle após fase 0

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Registrar os 3 runs verdes.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:68`
- **O que falta:** Adicionar workflow_dispatch ao bundle e ao request-id, corrigir o cron-monitoring e registrar 3 runs verdes.
- **Evidência:** workflow_dispatch existe só em .github/workflows/cron-monitoring.yml:21; .github/workflows/edge-functions-request-id.yml:3-14 e .github/workflows/edge-functions-bundle.yml:3-13 têm apenas push/pull_request (grep workflow_dispatch → 0 nesses dois). Runs reais (github_list_runs_for_workflow): cron-monitoring #330-334 verdes, mas eventos schedule/push (nenhum workflow_dispatch); request-id #927-929 e bundle #956-958 com conclusão action_required (PR #579 do release-please), não há registro de '3 runs verdes disparados manualmente' em docs/execucao.| cético: Reforça o veredito: .github/workflows/edge-functions-bundle.yml:3-21 e edge-functions-request-id.yml:3-23 têm só gatilhos push/pull_request, sem workflow_dispatch, então nem dá para dispará-los manualmente como a etapa pede. cron-monitoring.yml:21 tem workflow_dispatch, mas o verificador registrou 3 runs manuais com failure.

### F1782 · Etapa 022 (CI): Fechar alertas Dependabot #1, #2, #4, #7, #8

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Esperado 0 abertos após etapa 21.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:88`
- **O que falta:** Resolver o alerta Dependabot #62.
- **Evidência:** github_list_dependabot_alerts state=open em 2026-11-20 retorna 1 alerta: #62 minimatch 10.2.6 (GHSA-g3hv-75wg-m249, medium, transitivo dev, criado 2026-11-04). Os alertas #1, #2, #4, #7, #8 citados não aparecem como abertos (fechados). Critério '0 alertas abertos' não atendido por 1 alerta novo.| cético: Sem evidência nova: o verificador encontrou 1 alerta aberto (#62 minimatch), então o critério '0 alertas abertos' não é atendido, embora #1/#2/#4/#7/#8 estejam fechados.

### F1783 · Etapa 043 (CI): Alerta de N falhas consecutivas em schedules via N8N

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Poll github_list_runs_for_workflow a cada 6h.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:115`
- **O que falta:** Acesso à instância N8N para conferir o fluxo de poll. No repo: o alerta existente está inerte sem N8N_ALERT_WEBHOOK_URL e não conta falhas consecutivas.
- **Evidência:** Lado repo: .github/workflows/ci-failure-alert.yml:8-10,46-104 dispara em workflow_run com falha na main e faz POST para secrets.N8N_ALERT_WEBHOOK_URL (pula se vazio, linhas 83-84) — é alerta por evento de falha única, não 'N falhas consecutivas em schedules' nem polling de github_list_runs_for_workflow a cada 6h (grep -i 'consecutiv\|schedule' ci-failure-alert.yml → 0). O fluxo N8N em si (serviço externo) e a existência do secret não são verificáveis daqui; grep -ril n8n em .github/scripts → só ci-failure-alert.yml.| cético: Correção factual: existe artefato no repo. .github/workflows/ci-failure-alert.yml:1-40 avisa o N8N a cada falha na main dos workflows agendados (Cron Monitoring, QA Exhaustive Weekly, DB Backup etc.). Porém o secret N8N_ALERT_WEBHOOK_URL não existe entre os 12 do repo (github_list_actions_secrets), então ci-failure-alert.yml:83-84 sempre sai sem alertar. Não há cont…

### F1788 · Etapa 11 (Graphify): Executar piloto AST do frontend

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Extrair um domínio em modo código; contagens de processados/ignorados/erro.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:147-152`
- **O que falta:** Registrar arquivos com erro no denominador de cobertura e o relatório de custo local; criar as fixtures tests/graphify/ (etapa 10) e conferir o piloto contra elas.
- **Evidência:** A execução AST existe e sem modelo: docs/graphify/BASELINE_AST_SRC_2026-09-11.md:3 (graphifyy 0.9.48, --code-only, 'Nenhum modelo... foi executado') e tabela :7-19. Mas o aceite de docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:147-152 não é cumprido: (1) não há contagem de arquivos com erro no denominador — só 'não classificados' (:10); grep -n -i -E 'custo\|erro' no baseline → só a linha 21, que não é contagem de erro; (2) sem relatório de custo local (grep -i custo → 0); (3) a etapa depende da 10 e pede conferir contra fixtures, mas ls tests/graphify → inexistente; (4) o snapshot piloto .graphify-local/ não está no repo (ls → inexistente; baseline :21 diz que é ignorado pelo Git); (5) extraiu src/ inteiro (2.035 arquivos), não 'um domínio representativo'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1789 · Etapa 19 do plano: Criar baseline automatizado de presença Edge

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Comparar local, origem e destino via Management API/OPTIONS seguro. Saída esperada: manifest por ambiente. Gate: acesso RO.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:678-678`
- **O que falta:** Compara só 1 ambiente (repo × usyxfpqlsspldubptrdl); falta o manifest por ambiente (local, origem e destino) e a sonda OPTIONS segura pedidos em docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:678.
- **Evidência:** Existe baseline automatizado de presença Edge repo × produção: scripts/inventario/gerar-banco.mjs:184-200 (compararEdges: GET /functions da Management API × pastas do repo → publicadas, no_repo_sem_deploy, publicadas_sem_codigo_no_repo) e :265-271 (alertas edge_sem_deploy, edge_publicada_sem_codigo, edge_limite_do_plano); .github/workflows/inventario-estado-semanal.yml:23-25 roda toda segunda (cron '23 10 * * 1') com SUPABASE_ACCESS_TOKEN só leitura (:19-20); saída versionada em inventario/estado/banco.json:96 (alerta edge_sem_deploy), :631 (no_repo_sem_deploy), :704 (publicadas), :1406 (publicadas_sem_codigo_no_repo). O veredito inicial (nenhum artefato) está refutado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1790 · Etapa 2 do plano: Congelar deploys destrutivos

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Suspender migrations, deleções, alteração de grants e deploy não emergencial nos dois projetos. Saída esperada: janela de mudança registrada. Gate: autorização operacional.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:658-658`
- **O que falta:** Registrar formalmente a janela de mudança em docs/execucao/ (data, escopo, autorização) ou declarar a etapa obsoleta/superada por AGENTS.md §5.8, como já sugerido em docs/auditoria/funcionalidades-pendentes-2026-11-28/14-infra-ci-testes-deploy.md:140,2397.
- **Evidência:** Branch protection existe: ruleset `main-protection` ativo (gh api repos/adm01-debug/Promo_Champions_V2.1/rulesets → id 22148182, enforcement active, target branch) e docs/agentes/github-ci.md:23-24 (4 status checks + ruleset). Janela de mudança/congelamento de deploys destrutivos: ausente — docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:120 marca 🔶 'Decisão do operador'; `grep -rniE 'janela de mudan\|congel\|freeze' docs .github` → só menções em planos/status (AUDITORIA_EXAUSTIVA_2026-08-26:658, STATUS:120,279,323). deploy.yml:130-160 continua aplicando `supabase db push` e deploy de edges a cada tag, sem gate de janela.| cético: Confirmado por leitura própria: nenhuma janela de mudança registrada — `grep -rniE 'janela de mudan\|congel\|freeze' docs .github` só retorna menções em planos (AUDITORIA_EXAUSTIVA_2026-08-26:658) e em docs/auditoria/funcionalidades-pendentes-2026-11-28/14-infr…

### F1791 · Etapa 20 (Graphify): Estabelecer cobertura e escala por domínio

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Executar todos os domínios por lotes e juntar snapshots compatíveis.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:212-217`
- **O que falta:** Gerar matriz por domínio (módulos × arquivos cobertos/excluídos/refs não resolvidas) e publicá-la em contexto/codigo/, como já identificado.
- **Evidência:** Grafo AST do repositório inteiro é gerado automaticamente: .github/workflows/contexto.yml:153-165 (`graphify update . --force`, copia GRAPH_REPORT.md) → contexto/codigo/GRAPH_REPORT.md ('21734 nodes · 66712 edges', 'Built from commit 90170947', 'Unclassified: 30 file(s)') e grafo-graphify.json. Matriz de cobertura por domínio (arquivos, símbolos, relações verificáveis, exclusões e referências não resolvidas por domínio) não existe: `grep -rniE 'matriz de cobertura' docs scripts` → 0; docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:154 '20| Cobertura por domínio \| PARCIAL'; graphify.yml:51 só extrai `src/lib/revenueForecast` como smoke. \| cético: Confirmado: `grep -rniE 'matriz de cobertura' docs scripts` não retorna nenhum gerador real de matriz por domínio (só o próprio texto do relatório de auditoria citando a ausência). docs/graphify/ (ls) só tem arquivos datados de 2026-09-11 …

### F1792 · Etapa 20 do plano: Criar baseline de tráfego e erros

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Mapear rotas, RPCs, relações, funções e jobs realmente usados por 30–90 dias. Saída esperada: inventário de consumidores. Gate: retenção/logs disponíveis.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:679-679`
- **O que falta:** Ver o_que_falta do verificador: coletar uso real 30-90 dias (pg_stat_statements/edge logs/cron.job_run_details) e versionar inventário de consumidores.
- **Evidência:** Inventário versionado existe mas é estático/curto prazo: inventario/estado/banco.json (chaves alertas, cron, edge_functions, tabelas com `uso_no_codigo`, medido_em 2026-11-12) gerado por scripts/inventario/gerar-banco.mjs (README inventario/estado/README.md: cron 'falhas e taxa em 24 h/7 d'); rotas.json/edges.json mapeiam consumidores por import estático. Baseline de tráfego real 30–90 dias: ausente — fontes de telemetria quase vazias no banco real (stats.md:127 query_telemetry 0 linhas; stats.md:23 error_logs 3 linhas); `grep -rliE 'invent[áa]rio de consumidores' docs scripts` → 0 (só planos). STATUS_100_ETAPAS:143 🔒.| cético: Não investiguei novas fontes de telemetria além do já citado; aceito a evidência original (inventario/estado/banco.json estático, sem baseline real de 30-90 dias). Sem evidência nova própria para contestar.

### F1793 · Etapa 25 (Graphify): Comparar código, migrations e catálogo observado

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Matriz código × ledger × catálogo com classificação de diferença.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:249-254`
- **O que falta:** Alimentar reconcile-catalog.mjs com o snapshot real do banco (contexto/supabase) como catálogo observado atestado e publicar a matriz, como já apontado.
- **Evidência:** Script existe: scripts/graphify/reconcile-catalog.mjs:1-33 (lê --contracts/--catalog, chama reconcileStaticContracts de scripts/graphify/catalog-adapter.mjs:164, grava em .graphify-local/) e npm `graphify:reconcile` (package.json:54). Porém docs/graphify/README.md: 'O normalizador local marca todo catálogo como não verificado e a reconciliação o recusa até um coletor RO confiável produzir atestação verificável'; REVISAO_EXAUSTIVA:159 '25| Reconciliação \| BLOQUEADA'. Nenhuma matriz código × ledger × catálogo versionada; o snapshot real do banco (contexto/supabase) não é consumido pelo reconciliador. \| cético: Confirmado: scripts/graphify/reconcile-catalog.mjs existe (`ls scripts/graphify/` confirma o arquivo junto de catalog-adapter.mjs, static-contracts.mjs etc.), mas não há matriz código×ledger×catálogo publicada; docs/graphify/ (ls) não tem arquivo posterior a 2026-09-11 que supra e…

### F1794 · Etapa 30 (Graphify): Gerar relatório coerente e auditável

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Visão por domínio, cobertura, limitações, evidências e estado de cada fonte.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:286-291`
- **O que falta:** Acrescentar seção de cobertura e limitações por domínio ao INDEX.md/GRAPH_REPORT, como já identificado.
- **Evidência:** Gerador automático com totais calculados em PT-BR existe: scripts/ai-context/gerar.mjs → contexto/codigo/INDEX.md ('GERADO AUTOMATICAMENTE', 'Commit-base: 90170947…', tabela Números) e indice.py → contexto/00-INDEX.md (coluna 'Estado' por fonte, HEAD fixado), publicados por contexto.yml a cada push/10 min (runs 'Contexto para agentes de IA' success em 2026-11-20). GRAPH_REPORT.md traz 'Unclassified: 30 file(s)' e 'Built from commit'. Falta a visão do plano Graphify por domínio com cobertura/limitações/exclusões do grafo; REVISAO_EXAUSTIVA:164 '30| Relatório auditável \| PARCIAL — gerador por snapshot/fonte e cobertura ausente'. \| cético: Confirmado: scripts/ai-context/gerar.mjs:806,919-920 gera INDEX.md com aviso 'GERADO AUTOMATICAMENTE... não editar à mão' e o INDEX.md existe em contexto/codigo/ (scratchpad). Mas não há seção calculada de cobertura/limitações por domínio nesse gerador…

### F1797 · Etapa 50 (Graphify): Auditar as 50 etapas e comprovar operação real

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Reconciliar commits/PRs/CI/artefatos; ≥3 PRs e 7 dias de operação.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:434-439`
- **O que falta:** Produzir relatório final reconciliando commits/PRs/CI com as 50 etapas, como já apontado.
- **Evidência:** Existe matriz das 50 etapas: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:9 ('25 etapas parciais, 20 pendentes e 5 com validação do banco bloqueada') e :129 '## 5. Matriz completa das 50 etapas'. Mas o próprio doc (:184) registra '50| Aceite e operação \| PARCIAL — faltam fechamento obrigatório, merge, três PRs e sete dias de uso real'; não há relatório final posterior (ls docs/graphify → últimos arquivos de 2026-09-11). A operação real existe parcialmente via contexto.yml (graphify update em cada push), mas sem reconciliação commits/PRs/CI documentada. \| cético: Confirmado: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md existe (ls) com a matriz das 50 etapas citada; nenhum relatório final posterior encontrado (ls docs/graphify → nada após 2026-09-11). .github/workflows/contexto.yml roda graphify em cada push (confirmado indiretamente pelos runs 'Contexto para agentes de IA…

### F1799 · Etapa 79 do plano: Criar SLOs e tracing ponta a ponta

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** request_id de browser→Edge→PostgREST/provider, métricas RED e alertas acionáveis. Saída esperada: dashboards e runbook. Gate: infraestrutura.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:756-756`
- **O que falta:** Criar job pg_cron para fn_check_slo_burn_rate e docs/runbooks/slo.md, como já apontado.
- **Evidência:** Tracing: supabase/functions/_shared/request-id.ts:89 `withRequestId` (X-Request-Id em resposta + log estruturado), adotado em 171 index.ts (`grep -rl 'withRequestId(' supabase/functions --include=index.ts| wc -l`); browser gera o header em src/lib/edgeFetch.ts:20; lint CI .github/workflows/edge-functions-request-id.yml:53-57. SLO: função `public.fn_check_slo_burn_rate` existe no banco real (contexto/supabase/functions.md:179) e rota /admin/platform-slo (src/routes/AppRoutes.tsx:997). Faltas: nenhum cron agenda o burn-rate (`grep -n slo cron.md` → 0; docs/runbooks/alertas-operacionais.md:66 'Agendamento (pg_cron) pendente'); não há runbook/dashboard RED documentado (ls docs/runbooks → sem slo*); propagação até PostgREST/provider não evidenciada. \| cético: Confirmado: `grep -n 'slo\\|burn_rate' cron.md` (snapshot do banco real) só retorna `detect_slow_queries_hourly` (job 16, não relacio…

### F1800 · Etapa 80 do plano: Testar backup e restauração

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** PITR, Storage, secrets, migrations e restore drill isolado. Saída esperada: RPO/RTO medidos. Gate: ambiente/custo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:757-757`
- **O que falta:** Executar restore drill com RPO/RTO medidos e confirmar PITR, como já apontado.
- **Evidência:** Backup: .github/workflows/db-backup.yml:19 (cron diário 03:00 UTC), :47-70 gate que falha sem secret ou com projeto errado, :81-125 pg_dump + validação `pg_restore --list`, :127-151 artifact + S3; run agendado 'DB Backup (off-site)' success em 2026-11-20 03:03 (gh run list main) — logo o backup efetivo roda (docs/DR_PLAN.md:8-11 de 18/10 dizia inoperante, está defasado). PITR: docs/DR_PLAN.md:12-15 'não contratado/evidenciado'. Restore drill com RPO/RTO medidos: ausente — DR_PLAN.md:79 só prescreve teste trimestral; `grep -rniE 'drill\|RPO' docs/runbooks docs/execucao` → 0 registros; ls docs/runbooks → sem restore*/backup*. Backup de Storage/secrets: nenhum workflow (`ls .github/workflows| grep -i backup` → só db-backup.yml). \| cético: Confirmado: docs/DR_PLAN.md:12-13 (lido) — 'Point-in-Time Recovery (PITR): não contratado/evidenciado'; `ls docs/runbooks/` não tem restore*.md nem back…

### F1803 · Etapa canônica 26/08 nº 19: Baseline automatizado de presença Edge (local × origem × destino)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 19 (plano 26/08, matriz de status 30/08, estado 🔒): manifest por ambiente.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:142-142`
- **O que falta:** Obter manifest do ambiente 'origem' (Lovable) ou registrar formalmente que está fora de alcance, como já apontado.
- **Evidência:** Manifest automático local × destino existe: inventario/estado/banco.json chave `edge_functions` {publicadas (slug, status, versao, atualizada_em), no_repo, no_repo_sem_deploy, publicadas_sem_codigo_no_repo}, medido_em 2026-11-12, gerado por scripts/inventario/gerar-banco.mjs via GET /functions (inventario/estado/README.md) e agendado em .github/workflows/inventario-estado-semanal.yml:24 (segunda 10:23 UTC, PR automática); inventario/estado/edges.json (gerado_em 2026-11-12) lista chamadores; allowlist das 100 ativas em deploy.yml:144. Faltas: ambiente 'origem' (Lovable) sem manifest (STATUS_100_ETAPAS:279 'Aguarda acesso Lovable'); snapshot contexto/supabase/edge-functions.md diz 'Management API desabilitada: defina SUPABASE_PROJECT_REF e SUPABASE_ACCESS_TOKEN' (contexto.yml não gera lista de deployadas); nenhum arquivo deployed.txt no repo.| cético: Confirmado: deploy.yml:144-146 (lido)…

### F1804 · Etapa canônica 26/08 nº 20: Baseline de tráfego e erros (rotas, RPCs, relações, funções, jobs 30–90 dias)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 20 (plano 26/08, matriz de status 30/08, estado 🔒): inventário de consumidores.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:143-143`
- **O que falta:** Ligar produtores de telemetria vazios ou coletar 30-90 dias e versionar inventário, como já apontado.
- **Evidência:** Tabelas de telemetria existem no banco real com RLS: contexto/supabase/tables.md:154 error_logs (RLS sim, 4 policies), :261 query_telemetry (RLS sim, 3), :379 web_vitals_samples (RLS sim, 1). Volume: stats.md:18 web_vitals_samples ~15.8k linhas; stats.md:23 error_logs 3 linhas; stats.md:127 query_telemetry 0 linhas — não há base de 30–90 dias para rotas/RPCs/funções. Inventário de consumidores versionado só estático (inventario/estado/banco.json `uso_no_codigo`, cron 24h/7d). STATUS_100_ETAPAS:143 🔒.| cético: Sem nova evidência própria contestando os números de volume (stats.md) citados pelo verificador; aceito como está.

### F1805 · Etapa canônica 26/08 nº 79: SLOs e tracing ponta a ponta (request_id browser→Edge→PostgREST) + alertas

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 79 (plano 26/08, matriz de status 30/08, estado 🔒): métricas RED; thresholds, destino e resposta; dashboards, alertas e runbook.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:234-234`
- **O que falta:** Agendar fn_check_slo_burn_rate no pg_cron; incluir webvitals-regression-alert na allowlist ou desativar o job 44; criar docs/runbooks/slo.md, como já apontado.
- **Evidência:** withRequestId: supabase/functions/_shared/request-id.ts:89, usado em 171 index.ts; browser envia X-Request-Id (src/lib/edgeFetch.ts:20; src/hooks/useQuotes.ts:338); lint CI edge-functions-request-id.yml:53-57. log-web-vitals: supabase/functions/log-web-vitals/index.ts:3 usa withRequestId, está na allowlist (deploy.yml:144) e é chamada por src/lib/webVitals.ts. Alertas: `fn_check_slo_burn_rate` existe no banco (functions.md:179, comentário 'Agendar via pg_cron a cada 15min') mas sem job (cron.md sem 'slo'; runbooks/alertas-operacionais.md:66 'Agendamento pendente'); cron job 44 `webvitals-regression-alert-daily` (cron.md:33) chama edge `webvitals-regression-alert` que está FORA da allowlist (`grep -c webvitals-regression-alert deploy.yml` → 0) → alerta não roda em produção. docs/runbooks/slo* ausente.| cético: Confirmado com leitura direta: `grep -n 'webvitals' cron.md` → linha 33, job 4…

### F1806 · Etapa canônica 26/08 nº 80: Testar backup e restauração (PITR, Storage, secrets, migrations)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 80 (plano 26/08, matriz de status 30/08, estado 🔒): restore drill isolado; RPO/RTO medidos.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:235-235`
- **O que falta:** Restaurar artifact em projeto isolado e medir RPO/RTO, como já apontado.
- **Evidência:** Backup testado quanto à restaurabilidade: .github/workflows/db-backup.yml:111-125 (`pg_restore --list` do dump antes de publicar) com run agendado success 2026-11-20 03:03 em main (gh run list). Restore drill isolado e RPO/RTO: ausentes — `ls docs/runbooks` sem restore*; docs/DR_PLAN.md:79 só prescreve teste trimestral; DR_PLAN.md:12-15 PITR não evidenciado; STATUS_100_ETAPAS:235 🔒 'Aguarda ambiente'.| cético: Confirmado: `ls docs/runbooks/` não tem restore*.md; docs/DR_PLAN.md:12-13 (lido) confirma PITR 'não contratado/evidenciado'. `gh run list` mostra DB Backup (off-site) success recorrente, confirmando que o backup roda mas sem drill de restauração.

### F1814 · Handoff P091: Executar somente limpezas nominais aprovadas

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Fila canônica do handoff (onda 10): Executar somente limpezas nominais aprovadas. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:412-412`
- **O que falta:** Registrar aprovação nominal do proprietário por item removido, ligando-a às PRs já mergeadas, como já apontado.
- **Evidência:** Limpezas foram executadas via PRs mergeadas (git log main: #582 'dropa policies permissive de sales/activities', #552 'remove policy morta', #540 'remove do ledger as 241 versoes de migration sem arquivo local'), mas não há registro de aprovação nominal do proprietário: `grep -rniE 'aprova[çc][ãa]o nominal\|APROVADO' docs/execucao docs/DEAD_TABLES.md docs/DATA_RETENTION.md` → 0 fora dos planos; AGENTS.md §5.7 permite merge sem aprovação para escopo comum e §5.8 exige dono só para DDL. Reviews das PRs no GitHub não verificadas nesta sessão.| cético: Confirmado: `grep -rniE 'aprovação nominal\|APROVADO' docs/execucao docs/DEAD_TABLES.md` não retorna nenhum registro de aprovação nominal específica por item de limpeza (só etapas do plano pendentes de aprovação, ex. STATUS_100_ETAPAS_2026-08-30.md:258-260). As PRs de limpeza mergeadas citadas (#582, #552, #540) não foram verificadas nesta se…

### F1815 · Handoff P093: Entregar correções em PRs pequenos por risco/domínio

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Fila canônica do handoff (onda 10): Entregar correções em PRs pequenos por risco/domínio. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:414-414`
- **O que falta:** Seção obrigatória 'Rollback / reversão' no template de PR (passos de reversão de front, migration e edge function).
- **Evidência:** .github/pull_request_template.md:1-83 existe (checklists tsc/eslint/vitest, Evidência Pós-Aplicação com server_time em :28-47, segurança, performance, a11y) e AGENTS.md §5.6 exige o template; porém grep -i 'rollback' .github/pull_request_template.md → 0 resultados; 'migration reversível' também ausente. docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:414 mantém `[ ] P093` pendente.| cético: .github/pull_request_template.md:1-83 lido inteiro — grep -ni 'rollback\|revers' → 0 resultados confirmado (checklist tem tsc/eslint/vitest, Evidência Pós-Aplicação, segurança, performance, a11y, mas nenhuma seção de rollback/reversão).

### F1816 · Handoff P094: Clone de staging e ensaio de migrations, reconciliação e deploy

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Fila canônica do handoff (onda 10): Clone de staging e ensaio de migrations, reconciliação e deploy. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:415-415`
- **O que falta:** Workflow de dry-run de staging com relatório; projeto/branch Supabase de staging real.
- **Evidência:** docs/STAGING.md:1-30 é só um guia de provisionamento e afirma em :3 'Hoje existe um único projeto Supabase de produção'; supabase/config.staging.toml:1-20 existe com placeholders (site_url staging.salespro.com). grep -rli staging .github/workflows/ → 0 resultados; nenhum workflow de dry-run. docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:183 registra P094 = NI ('Criar staging'). Supabase Branching citado só em docs/agentes/replay-do-repo-261117.md:113, sem branch/workflow no repo.| cético: docs/STAGING.md:3 confirmado 'Hoje existe um único projeto Supabase de produção'; supabase/config.staging.toml existe (confirmado por ls); grep -rli staging .github/workflows/ → 0 resultados confirmado.

### F1818 · Handoff P096: Observabilidade e SLOs para frontend, Edge, banco, jobs e integrações

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Fila canônica do handoff (onda 10): Observabilidade e SLOs para frontend, Edge, banco, jobs e integrações. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:417-417`
- **O que falta:** cron.schedule de fn_check_slo_burn_rate(); docs/runbooks/slo.md com owners; destino externo de alertas (SLACK_CI_WEBHOOK_URL).
- **Evidência:** Existe: supabase/functions/log-web-vitals/index.ts:61-62,113 (insere em web_vitals_samples; na allowlist .github/workflows/deploy.yml:144; tabela com RLS e ~15.8k linhas em snapshot supabase/stats.md:18); src/pages/admin/AdminPlatformSLOPage.tsx + src/hooks/admin/usePlatformSLO.ts:32 (rpc fn_admin_platform_slo, snapshot functions.md:169); supabase/functions/cron-failure-alerter/index.ts:78,149 (rpc fn_admin_get_new_cron_failures → notifications) na allowlist e cron job 38 '_/10' (snapshot cron.md:28, runs 'succeeded' em cron-runs.md:191+); tabela error_logs com RLS (tables.md:154) alimentada por src/lib/errorTracking.ts:100. Falta: find docs -iname '*slo*' → 0 (não há docs/runbooks/slo_); fn_check_slo_burn_rate existe (functions.md:179) mas grep 'slo' snapshot cron.md → só detect_slow_queries, sem cron do burn-rate; docs/runbooks/alertas-operacionais.md:66 'Agendamento (pg_cron) pendent…

### F1820 · Handoff P099: Backup restaurável, rollback ensaiado e go/no-go

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Fila canônica do handoff (onda 10): Backup restaurável, rollback ensaiado e go/no-go. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:420-420`
- **O que falta:** Corrigir secret do db-backup; restore real ensaiado; ata go/no-go.
- **Evidência:** Backup: .github/workflows/db-backup.yml:19 cron diário '0 3 * * *', :81 pg_dump, :111-126 valida o dump com openssl + `pg_restore --list` (prova de dump restaurável, não de restore executado); porém docs/DR_PLAN.md:8-11 declara o workflow 'inoperante' (secret SUPABASE_DB_URL aponta para outro projeto) e :12 PITR 'não contratado/evidenciado'. Rollback: docs/ROLLBACK.md:1-25 e docs/execucao/ROLLBACK_HARDENING_CANONICO_2026-08-31.md são procedimentos, sem ensaio registrado. Go/no-go: find docs -iname '_go-no-go_\|_release_' → 0; A_planos_execucao.md:188 P099 = NI.| cético: .github/workflows/db-backup.yml:1-40 lido — comentário próprio do workflow confirma 'Sem o secret, o job é informativo... sai verde'; docs/DR_PLAN.md:8-11 confirmado literal 'inoperante — secret SUPABASE_DB_URL aponta para outro projeto'; docs/ROLLBACK.md:1-20 lido, é procedimento (sem ensaio registrado); find docs -inam…

### F1833 · Plano 30/08 etapa 19 (P019): Documentar e testar restauração em ambiente isolado

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 19 do plano de 100 etapas (auditoria 30/08; = P019 do handoff): Documentar e testar restore em ambiente isolado; RPO, RTO e evidência de restore utilizável.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:668-668`
- **O que falta:** Restore real executado em ambiente isolado, medido e documentado.
- **Evidência:** Documentação: docs/DR_PLAN.md existe (RTO 4h em :35; PITR 'não contratado/evidenciado' em :12; :79 prevê teste de restauração trimestral em staging — intenção, não evidência); .github/workflows/db-backup.yml:111-126 valida o dump via `pg_restore --list` (integridade, não restore em ambiente isolado) e DR_PLAN.md:8-11 declara o workflow 'inoperante' por secret errado. ausente: find docs -iname '_restore_' → 0 (sem docs/runbooks/restore*.md). A_planos_execucao.md:129 P019 = P 'Execução de restore'.| cético: docs/DR_PLAN.md:1-20 lido — confirma RTO, PITR 'não contratado/evidenciado', workflow db-backup.yml 'inoperante'; find docs -iname '_restore_' → 0 confirmado (sem docs/runbooks/restore*.md).

### F1835 · Plano 30/08 etapa 93 (P093): Entregar correções em PRs pequenos por risco/domínio

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 93 do plano de 100 etapas (auditoria 30/08; = P093 do handoff): Revisão, testes, migration reversível e rollback por PR.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:766-766`
- **O que falta:** Seção 'Rollback / migration reversível' no template de PR.
- **Evidência:** Idem F1815: .github/pull_request_template.md:1-83 existe e é exigido por AGENTS.md §5.6, mas grep -i 'rollback\|revers' .github/pull_request_template.md → 0 resultados; AUDITORIA_EXAUSTIVA_2026-08-30...md:766 exige 'migration reversível e rollback próprios por PR'.| cético: Mesma evidência de F1815 confirmada (.github/pull_request_template.md sem rollback/revers).

### F1836 · Plano 30/08 etapa 94 (P094): Clone de staging e ensaio de migrations, reconciliação e deploy

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 94 do plano de 100 etapas (auditoria 30/08; = P094 do handoff): Relatório de dry-run sem modificar origem ou produção.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:767-767`
- **O que falta:** Provisionar staging e workflow de dry-run.
- **Evidência:** Idem F1816: docs/STAGING.md:3 'Hoje existe um único projeto Supabase de produção'; supabase/config.staging.toml:1-20 com placeholders; grep -rli staging .github/workflows/ → 0; A_planos_execucao.md:183 P094 = NI.| cético: Mesma evidência de F1816 confirmada (docs/STAGING.md:3, config.staging.toml existe, grep staging em workflows → 0).

### F1838 · Plano 30/08 etapa 96 (P096): Observabilidade e SLOs para frontend, Edge, banco, jobs e integrações

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 96 do plano de 100 etapas (auditoria 30/08; = P096 do handoff): Dashboards e alertas acionáveis com owner.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:769-769`
- **O que falta:** docs/runbooks/slo.md com owners; cron.schedule de fn_check_slo_burn_rate(); destino externo de alertas.
- **Evidência:** Idem F1818: log-web-vitals, AdminPlatformSLOPage/fn_admin_platform_slo, cron-failure-alerter (cron job 38, snapshot cron.md:28) e error_logs existem e estão ligados; faltam docs/runbooks/slo* (find → 0), cron para fn_check_slo_burn_rate (snapshot cron.md sem entrada; docs/runbooks/alertas-operacionais.md:66 'Agendamento (pg_cron) pendente') e owner por alerta ('dashboards e alertas acionáveis com owner', AUDITORIA...:769).| cético: Mesma evidência de F1818 confirmada, incluindo a existência da migration 20261002000100_slo_burn_rate.sql (função existe) mas ausência de cron.schedule correspondente no snapshot cron.md e docs/runbooks/alertas-operacionais.md:66 'pendente'.

### F1845 · SLO burn rate e request-id (ADR-006)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 79 P: ADR-006, edge-functions-request-id.yml, 20261002000100_slo_burn_rate.sql.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:80`
- **O que falta:** Agendar fn_check_slo_burn_rate no pg_cron a cada 15 min e versionar em supabase/migrations/. Expor os security_events critical gerados no admin ou num alerta.
- **Evidência:** Request-id OK: docs/decisions/ADR-006-request-id-strategy.md:4 ('Status: Aceito'); .github/workflows/edge-functions-request-id.yml:52-56 (lint scripts/lint-request-id.ts + fuzz request-id-fuzz_test.ts); grep -rl 'request-id' supabase/functions/*/index.ts → 171/171. SLO burn-rate só no banco, sem agendamento nem consumidor: contexto/supabase/functions.md:179 (fn_check_slo_burn_rate existe, comentário 'Agendar via pg_cron a cada 15min'), coluna cron vazia; grep -niE 'slo\|burn' contexto/supabase/cron.md → só detect_slow_queries_hourly (nenhum job chama fn_check_slo_burn_rate); supabase/migrations/20261002000100_slo_burn_rate.sql:255 só agenda detect_slow_queries; grep -rn 'burn_rate\|fn_check_slo_burn_rate' src supabase/functions scripts → só types.ts gerado. contexto/supabase/stats.md:128 security_events = 0 linhas.| cético: Request-id: os artefatos existem (ls docs/decisions/ADR-006-req…

### F1848 · supabase start local falha por chave duplicada em supabase_migrations.schema_migrations

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Doc: replay local do schema para no primeiro grupo duplicado; validação de schema local inválida.
- **Fontes:** `docs/auditoria/RECONCILIACAO_MIGRATIONS_2026-08-26.md:55-57`
- **O que falta:** Criar um job com Supabase CLI + Docker que rode supabase db reset/start, e registrar o resultado no doc de reconciliação.
- **Evidência:** Causa do bug eliminada no repo: node scripts/check-migrations.mjs → 'Gate de migrations OK: 700 arquivos, 700 versões únicas'; scripts/check-migrations.mjs:71-85 (Map de versões, erro 'versão duplicada'); grupos citados em docs/auditoria/RECONCILIACAO_MIGRATIONS_2026-08-26.md:50-53 foram renumerados (20260104143930_audit_trail.sql / 20260104143931_webhooks_system.sql; 20260104170152_additional_indexes.sql / 20260104170153_stored_procedures.sql; 20260530000001/2/3_*.sql); gate em .github/workflows/pr-checks.yml:187-189. Porém o critério ('supabase db reset/start conclui') não é exercitado: grep -rn 'supabase db reset\|supabase start' .github/workflows → 0 (só 'db push --linked' em deploy.yml:167); docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:70 ('Job migrations apply cleanly (supabase db reset)| NÃO INICIADO'); CLI supabase não instalada neste ambiente (w…

### F1849 · Telemetria de retries, cron monitors e threshold alerts

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Observabilidade 9.5/10: telemetria de retries, circuit breaker, monitores de cron e alertas de threshold.
- **Fontes:** `docs/reports/AUDIT_2026-07-13.md:17-17`
- **O que falta:** Adotar o helper de retry com telemetria nas functions com chamadas externas e confirmar linhas em edge_retry_events. Sem dados, o threshold-alert nunca dispara.
- **Evidência:** Infra existe e roda: contexto/supabase/tables.md:142 (edge_retry_events RLS sim) e :76 (circuit_breaker_events RLS sim); supabase/functions/_shared/retry.ts:20,72 (insert em edge_retry_events, fire-and-forget); contexto/supabase/cron.md jobs 17 detect-stalled-cron-15min, 38 cron-failure-alerter-10min, 40 edge-retry-threshold-alert-15min (ativos); contexto/supabase/cron-runs.md:128-135 e :209-216 (succeeded em 20/11/2026); 'edge-retry-threshold-alert' e 'cron-failure-alerter' na allowlist deploy.yml:144; supabase/functions/edge-retry-threshold-alert/index.ts:18,68. Porém telemetria vazia: contexto/supabase/stats.md:274 (edge_retry_events = 0 linhas), :184 (circuit_breaker_events = 0), :128 (security_events = 0); grep -rl 'retry.ts' supabase/functions/*/index.ts → apenas 6 functions usam o helper com telemetria.| cético: Os jobs estão ativos: cron.md:21 (17 detect-stalled-cron-15min), :28…

### F1855 · Teste trimestral do monitor externo

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Pausar deploy/bloquear domínio trimestralmente e confirmar alerta externo em <5 min.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:350`, `docs/RUNBOOK.md:115-118`
- **O que falta:** Incluir 'health' na allowlist de .github/workflows/deploy.yml:144 ou trocar a URL em docs/RUNBOOK.md:112 por uma function deployada. Executar o teste (pausar o deploy e confirmar alerta em menos de 5 min) e registrar data, provedor e resultado em docs/RUNBOOK.md ou docs/execucao/. Só o cadastro real do monitor no provedor não é verificável daqui.
- **Evidência:** O procedimento existe só como prescrição: docs/RUNBOOK.md:121-124 ('Teste trimestral: pausar o deploy na Vercel ou bloquear o domínio no monitor e confirmar que o alerta externo chega em <5 min'). Não há registro de execução: grep -rniE 'monitor externo\|uptime' docs/execucao docs/postmortems → 0; docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:350 ('Teste trimestral do monitor externo| NÃO VERIFICÁVEL \| sem registro'). Não há automação no repo: grep -rniE 'uptimerobot\|betterstack\|better stack\|checkly' .github scripts src → 0. A configuração que o teste exercitaria está quebrada: o monitor de Edge Functions aponta para /functions/v1/health (docs/RUNBOOK.md:112), mas 'health' não está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (só aparecem calculate-deal-health, campaign-health-alert e wal-health-alert); a pasta existe só no repo (supabase/functi…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não verificável.

### F1857 · Triagem semanal de PRs / revisão mensal de dependências

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** NÃO VERIFICÁVEL.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:420`
- **O que falta:** Criar um ritual mensal (workflow que abra issue listando os PRs major pendentes) e registrar as decisões. Opcionalmente, configurar cooldown/ignore de major no dependabot.yml.
- **Evidência:** Triagem de PRs: estado vivo OK (ver F1856: 1 PR aberta, #579 de 19/11; pr-review-sla.yml:10,26). Revisão mensal de dependências: não existe ritual mensal; o que há é Dependabot semanal — .github/dependabot.yml:7,47 ('interval: weekly'), :18,55 (groups), :9,49 (open-pull-requests-limit 10/5) — e .github/workflows/dependabot-automerge.yml:15 (cron diário 11:30 UTC). ausente: grep -rliE 'revisão mensal\|revisao mensal' docs/execucao → 0 registros; docs/PROCESSOS.md:97 exige 'revisão mensal de dependências com PRs major explicitamente decididas'. G_infra_ci_integracoes.md:69 ('Dependabot: cooldown, ignore de major, grupo catch-all| NÃO INICIADO'). \| cético: A triagem de PRs está OK (ver F1856). A revisão de dependências é só o Dependabot semanal: .github/dependabot.yml:7,47 (interval 'weekly'), sem cooldown nem ignore de major (grep 'cooldown\|ignore' → 0). Não há workflow mensal (grep -n …

### F1858 · Uptime monitoring externo nos 2 domínios + log-web-vitals

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Doc aponta ausência de monitoramento de uptime externo; ação: UptimeRobot/Better Stack.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:215,221`
- **O que falta:** Incluir 'health' na allowlist (.github/workflows/deploy.yml:144) ou apontar o monitor para uma function deployada. Adicionar em docs/RUNBOOK.md o check de /functions/v1/log-web-vitals e o segundo domínio. Registrar no RUNBOOK o provedor escolhido, a data do cadastro e o link da status page. O cadastro real no provedor não é verificável pelo repo.
- **Evidência:** A documentação existe: docs/RUNBOOK.md:99-114 (seção 'Monitoramento Externo de Uptime' com UptimeRobot/BetterStack/Checkly, intervalo de 60s e 3 monitores: frontend Vercel :110, auth/v1/health :111, functions/v1/health :112) e alertas em menos de 5 min (:116). Fios quebrados: (1) a function 'health' (RUNBOOK.md:112) não está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (existe só em supabase/functions/health/index.ts), então o monitor receberia 404; (2) não há check para log-web-vitals, que a auditoria pede (docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:219: '1 check por domínio + 1 na edge function log-web-vitals'), embora log-web-vitals esteja deployada (allowlist deploy.yml:144, item 68); (3) o RUNBOOK lista um só domínio de frontend (promo-champions-v2-1.vercel.app), e a auditoria pede os 2 domínios (:221); (4) status page '_pendente_' (RUNBOOK.md:117-119); (5)…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não verificável.

### F3645 · Rota /admin/retry-test-status (3 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** API.md declara a rota `/admin/retry-test-status` renderizando o componente RetryTestStatusPage com acesso "admin".| Rota /admin/retry-test-status (AppRoutes.tsx:290) renderiza src/pages/RetryTestStatusPage.tsx; role: admin. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: link src/pages/RetryTestStatusPage.tsx:138 · sb=1 useQuery=1 mut=1 (árvore 8 arq.) \| Rota registrada em AppRoutes.tsx com acesso "admin", GET em produção 200, chamando as edge functions run-retry-tests. Status no doc: BLOQUEADO: edge run-retry-tests indisponível
- **Fontes:** `docs/API.md:449-449`, `docs/estado/01_FRONTEND_ROTAS.md:208-208`, `docs/prod-readiness.md:95`
- **O que falta:** Publicar run-retry-tests (entrar na allowlist de deploy.yml:144, o que exige tirar outra por causa do limite de 100) e criar link de navegação para a página.
- **Evidência:** rota /admin/retry-test-status → src/pages/RetryTestStatusPage.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Rota em AppRoutes.tsx:1092-1099 (/admin/retry-test-status dentro de <Admin>). A ação principal é src/hooks/useRetryTestRun.ts:25-30, que faz supabase.functions.invoke('run-retry-tests'). A pasta supabase/functions/run-retry-tests existe, mas a função NÃO está na allowlist ACTIVE: grep -o 'run-retry-tests' .github/workflows/deploy.yml → 0. Logo não roda em produção. Não há link de navegação: RetryTestStatusPage.tsx:138 é só <link rel=canonical>, e não há entrada em sidebarMenuData.ts nem em AdminQuickLinks.

### F1860 · CORS wildcard em 100% das edge functions por ALLOWED_ORIGINS ausente

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Todas as functions testadas retornam Access-Control-Allow-Origin: * porque ALLOWED_ORIGINS nunca foi configurada; ~155 functions ainda usam corsHeaders estático em vez de getCorsHeaders().
- **Fontes:** `docs/execucao/VALIDACAO_ADVERSARIAL_E_CORRECOES_2026-09-02.md:96-101`
- **O que falta:** Trocar corsHeaders por getCorsHeaders(req) em _shared/rate-limit.ts:217 e _shared/http-envelope.ts:27,69, passando req. Decidir e documentar o '*' do report-embed-public. Confirmar ALLOWED_ORIGINS no painel e testar com curl usando um Origin externo.
- **Evidência:** Correção estrutural feita: supabase/functions/_shared/cors.ts:7-10,24-31,62 (sem ALLOWED_ORIGINS cai em DEFAULT_ALLOWED_ORIGINS — Vercel, promobrindes, localhost — 'Nunca mais _'); :86-108 getCorsHeaders(req) ecoa origem casada + Vary: Origin. Adoção: grep -rl getCorsHeaders supabase/functions/_/index.ts → 167/171; grep import estático de corsHeaders → 0. Pendências: corsHeaders estático com '*' ainda exportado em cors.ts:112-115; supabase/functions/report-embed-public/index.ts:141-180,324 responde 'Access-Control-Allow-Origin: *' em erros (função pública de embed); 4 functions sem getCorsHeaders (check-quote-expiration, report-embed-public, twilio-call-status, twilio-call-twiml — server-to-server/TwiML). ALLOWED_ORIGINS em produção é secret do painel Supabase (docs/RUNBOOK.md:47-49) — NÃO VERIFICÁVEL daqui; resposta ao vivo não testada.| cético: Fica PARCIAL, mas mais incompleto do que…

### F1861 · Credenciais do smoke nunca impressas no relatório

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Credenciais vêm só de env e não aparecem no relatório.
- **Fontes:** `docs/runbooks/smoke-target-backend.md:33`
- **O que falta:** Remover ou mascarar o e-mail na mensagem de scripts/smoke-target-backend.ts:118.
- **Evidência:** Senha e anon key nunca impressas: scripts/smoke-target-backend.ts:25-28 (lidas só de process.env), :201-207 (erro lista apenas o NOME da variável ausente), :211 (imprime só a URL), :239-241 (resumo numérico); grep -nE 'console\.(log\|error)' com PASSWORD\|ANON → 0. Porém o e-mail de login (parte da credencial) vai para o relatório: scripts/smoke-target-backend.ts:118 (message: `login bem-sucedido para ${EMAIL}`) impresso via record()→console.log(formatLine(r)) em :45-48. docs/runbooks/smoke-target-backend.md:33 afirma 'nunca são impressas'.| cético: Senha e anon key não são impressas: scripts/smoke-target-backend.ts:26-28 (lidas de env) e :201-203 (só os nomes das variáveis). Mas o e-mail de login vai para o relatório: scripts/smoke-target-backend.ts:118 ('login bem-sucedido para ${EMAIL}'), impresso por record()→console.log(formatLine(r)) em :45-48. formatLine inclui r.message (scripts…

### F1862 · Etapa 05 (Graphify): Modelar ameaças e classificação de conteúdo

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Política de leitura mínima, retenção, sanitização e limites de CPU/memória/tempo.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:101-106`
- **O que falta:** Escrever a política de ameaças e conteúdo em docs/graphify/ (classificação, retenção, limites de CPU/memória/tempo) com testes correspondentes.
- **Evidência:** docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:139 ('\| 05| Ameaças e conteúdo \| PARCIAL \| Scanner e restrições básicas existem … faltam política e testes abrangentes'). Mecanismos pontuais existem: scripts/graphify/graphify-utils.mjs:17 (SENSITIVE_PATH), scripts/graphify/catalog-adapter.mjs:9,34 (SENSITIVE_META_KEY, redactSensitiveText). ausente: grep -niE 'política\|ameaça\|threat\|sanitiz' docs/graphify/README.md → 0; grep -rniE 'ameaça\|threat\|classificação de conteúdo' docs/graphify/*.md → só a linha da revisão; nenhum documento de política de leitura mínima/retenção/limites de CPU-memória-tempo. \| cético: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:139 ('05 \| Ameaças e conteúdo \| PARCIAL \| ... faltam política e testes abrangentes'). Há mecanismos pontuais: graphify-utils.mjs:10-18 (padrões sensíveis), graphify-utils.test.mjs:70-81 (testes de redação), extract-c…

### F1863 · Etapa 08 (Graphify): Fortalecer seleção e exclusão de arquivos

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Revisar .graphifyignore/.gitignore; avaliar tokens.css; segredo sintético em .env.example barrado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:124-129`
- **O que falta:** Adicionar testes de exclusão (segredo em .env.example, em comentário SQL e em arquivo não rastreado) e documentar a decisão sobre tokens.css.
- **Evidência:** Regras existem: .graphifyignore:5-6 (.env, .env._); scripts/graphify/graphify-utils.mjs:17 (SENSITIVE_PATH para .env_, pem, key, p12…); docs/graphify/EXECUCAO_LOTE_A_2026-09-11.md:20 (segredo sintético em .env.example barrado no fixture). Faltam cenários: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:142 ('\| 08| Seleção e exclusões \| PARCIAL \| … faltam cenários de conteúdo/arquivos não rastreados e revisão de tokens.css'); grep -nE 'env\|ignore\|exclu' scripts/graphify/graphify-utils.test.mjs → 0 testes de exclusão por conteúdo (segredo em comentário SQL / arquivo não rastreado); grep -rn 'tokens.css' docs/graphify → 0. \| cético: Correção parcial à evidência anterior: tokens.css já está excluído em .graphifyignore:16 (desde o commit 299543f93), então a parte 'revisão de tokens.css' está aplicada no arquivo, embora sem decisão documentada. Continuam faltando testes de exclusão …

### F1864 · Etapa 21 (Graphify): Validar identidade, acesso e sessão de leitura ao Supabase

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Validar projeto usyxfpqlsspldubptrdl, transação read-only e timeouts; 403 interrompe coleta.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:221-226`
- **O que falta:** Ligar o snapshot.py ao catalog-adapter com atestação de identidade e de leitura somente, abortar a coleta em 403 de endpoint obrigatório e comparar o ref com o esperado.
- **Evidência:** Adaptador valida identidade/RO: scripts/graphify/catalog-adapter.mjs:35 (lança se identity.projectRef ≠ esperado), testes catalog-adapter.test.mjs:38-40 (projeto divergente, readOnly:false e linhas de negócio são recusados). Coletor RO existe fora do graphify: scripts/supabase_snapshot/snapshot.py:10,951-952 (SET default_transaction_read_only=on, statement_timeout 90s), :323-327 (redact), usado em .github/workflows/contexto.yml:178,233. Lacunas: snapshot.py:984 trata 403/404 como opcional e segue ('if optional and e.code in (403, 404)'), não interrompe; grep 'usyxfpqlsspldubptrdl' scripts/supabase_snapshot/snapshot.py → 0 (sem checagem do ref esperado no coletor); docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:155 ('\| 21| Identidade e leitura \| BLOQUEADA \| MCP retorna 401'); docs/graphify/README.md:47 (reconciliação recusa catálogo 'até um coletor RO confiável produzir atestação…

### F1865 · Etapa 23 (Graphify): Coletar segurança e objetos programáveis

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** RLS, policies, roles, ACL, funções, SECURITY DEFINER, triggers, views, enums com sanitização.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:235-240`
- **O que falta:** Ponte snapshot.py/inventário → JSON de entrada do catalog-adapter (schemaVersion 1, provenance.independentlyVerified=true, digest) e fixture cobrindo PUBLIC, herança, default grants e policies permissiva/restritiva.
- **Evidência:** Coleta real no banco existe em scripts/supabase_snapshot/snapshot.py:554 (prosecdef), :598 (pg_policies), :608 (pg_enum), :665-686 (aclexplode/pg_default_acl), :696-697 (pg_roles/membership), :773 (pg_trigger). Normalizador do catálogo em scripts/graphify/catalog-adapter.mjs:53 (rls enabled/forced), :60 (policies permissive/roles/using/check), :61-62 (grants/defaultGrants), :63 (triggers), :85 (securityDefiner/searchPath/grants), :112-115 (roles). Contratos estáticos: scripts/graphify/static-contracts.mjs:13-16,170-192 registram POLICY/RLS e expõem GRANT/REVOKE como lacuna (teste ok 36). Porém catalog-adapter exige --input JSON com provenance.independentlyVerified (catalog-adapter.mjs:165,192) e nenhum coletor produz esse formato a partir do snapshot.py; catalog-adapter.test.mjs tem 3 testes (52 linhas) sem fixture de PUBLIC, herança, default grants ou policy restritiva.| cético: Confir…

### F1869 · Padrão X-Cron-Secret (PRs #84/#85/#126) publicado

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** _internal_secrets, trigger_* e X-Cron-Secret são o desenho certo mas nunca foram publicados.
- **Fontes:** `docs/postmortems/2026-08-30_cron_outage.md:62-63`
- **O que falta:** Incluir essas 12 functions na allowlist ACTIVE (deploy.yml:144) ou desagendar os jobs correspondentes; confirmar respostas 200 via net._http_response.
- **Evidência:** Publicado em produção: public._internal_secrets (snapshot tables.md:7, RLS sim), public.trigger_internal_edge_job (functions.md:367; corpo em functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql:62-68 envia X-Cron-Secret), 23 jobs pg_cron ativos chamam a função (cron.md:26-51) e 29 functions validam o header (_shared/cron-job-auth.ts:12-27). Lacuna: 12 dos 24 alvos da allowlist SQL (sql:16-42) estão fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 — check-v4-callback-alerts, process-call-recording-ingest, winloss-webhook-health-monitor, webvitals-regression-alert, process-scheduled-sends, check-quote-expiration, check-lead-sla, sdr-consecutive-alerts, challenge-expiration-alerts, send-alert-notifications, scheduled-reports-runner, rotate-daily-challenges. O 'succeeded' em cron-runs.md (ex.: linhas 331,394) registra só o enfileiramento do net.http_post ('1 row'), …

### F1871 · Segredo de cron migrado para Vault e _internal_secrets versionada

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** NÃO INICIADO (ampliado): toda a malha de crons depende de _internal_secrets, sem CREATE TABLE.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:260`
- **O que falta:** Migrar coaching_cron_secret/anon_key/functions_base_url para vault.secrets (ou documentar a decisão de não usar Vault) e revisar grants de _internal_secrets para anon/authenticated.
- **Evidência:** _internal_secrets está versionada: supabase/migrations/20260715184427_8e4ec70a-caf2-4a8d-9042-e26e29fa3a54.sql:9 e supabase/migrations/20261117070000_reconcilia_objetos_orfaos_producao.sql:19 (CREATE TABLE IF NOT EXISTS public._internal_secrets) — a afirmação 'sem CREATE TABLE' está desatualizada. Vault não foi adotado: snapshot vault.md = '*nenhum*'; grep -rn 'vault\.' supabase/migrations → 0 resultados; supabase/functions/generate-coaching-actions/index.ts:49-65 lê coaching_cron_secret de *internal_secrets. Observação: tables/public/internal_secrets.md Grants concede DELETE/INSERT/SELECT/UPDATE a anon e authenticated, mitigado só pela policy USING false.| cético: Confirmado: grep -n 'CREATE TABLE.*\_internal_secrets' supabase/migrations/*.sql retorna supabase/migrations/20260715184427*...sql:9 e supabase/migrations/20261117070000_...sql:19 — a tabela está versionada, contradizendo a af…

### F1873 · Validação de input com _shared/validation.ts nas 122 functions da allowlist

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** scripts/input-validation-lint-allowlist.txt: 122 de 172 functions gravam no banco sem _shared/validation.ts.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:118`
- **O que falta:** Migrar as ~121 functions da allowlist para _shared/validation.ts por lotes e remover as entradas correspondentes do allowlist.
- **Evidência:** Lint existe e roda em CI: scripts/lint-input-validation.ts:1-20 (regras: escrita sem _shared/validation.ts falha; allowlist congelada; entrada stale falha), .github/workflows/edge-functions-input-validation.yml:54 ('deno run --frozen --allow-read scripts/lint-input-validation.ts'). Validador: supabase/functions/_shared/validation.ts existe; 24 de 172 pastas importam '_shared/validation.ts' (grep -rl). Allowlist ainda tem 120 entradas não comentadas (grep -vc '^#' scripts/input-validation-lint-allowlist.txt) — encolheu de 122 para 120. deno indisponível neste ambiente para executar o lint localmente.| cético: Confirmado por execução direta: grep -vc '^#' scripts/input-validation-lint-allowlist.txt → 121 (veredito inicial disse 120; diferença de 1 não muda o veredito). grep -rl '_shared/validation' supabase/functions/*/index.ts → 24 arquivos, igual ao citado. 172 pastas em supabase/functi…

### F1882 · Circuit breaker compartilhado withEdgeCircuitBreaker em apenas 5 handlers

- **Tipo:** Service/lib
- **O que os docs afirmam:** O circuito compartilhado withEdgeCircuitBreaker aparece em somente 5 handlers principais, longe de política uniforme de resiliência.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:70-71`
- **O que falta:** Definir lista de handlers críticos com chamadas externas e aplicar withEdgeCircuitBreaker neles de forma uniforme (ex.: send-transactional-email, enrich-lead, helpdesk-sync, sales-assistant-chat na allowlist não usam).
- **Evidência:** Helper existe: supabase/functions/_shared/circuit-breaker.ts:95 export async function withEdgeCircuitBreaker, :153 getEdgeCircuitState, :158 resetEdgeCircuit. Usado em 12 de 172 handlers (grep -rl withEdgeCircuitBreaker supabase/functions/_/index.ts): bitrix24-oauth, bitrix24-sync, deal-risk-digest, dispatch-webhook, edge-retry-threshold-alert, elevenlabs-stt, elevenlabs-tts, elevenlabs-voice, notify-quote-conversion, twilio-click-to-call, wal-health-alert, webvitals-regression-alert — mais que os 5 citados, mas sem política uniforme (ex.: send-transactional-email, enrich-lead, helpdesk-sync, sales-assistant-chat na allowlist deploy.yml:144 não o usam).| cético: Confirmado por execução direta: grep -rl 'withEdgeCircuitBreaker' supabase/functions/_/index.ts retorna exatamente 12 arquivos (bitrix24-oauth, bitrix24-sync, deal-risk-digest, dispatch-webhook, edge-retry-threshold-alert, eleve…

### F1885 · Etapa 09 (Graphify): Isolar snapshots por worktree e revisão

- **Tipo:** Service/lib
- **O que os docs afirmam:** Raiz Git sem presumir .git diretório; caches segregados; SHA + digest do conteúdo; controle de concorrência.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:131-136`
- **O que falta:** Segregar saída por revisão (ex.: .graphify-local/<sha>/) e adicionar teste com duas branches simultâneas.
- **Evidência:** Raiz via git rev-parse --show-toplevel sem presumir .git diretório (scripts/graphify/extract-code-only.mjs:55-59; scripts/graphify-local.mjs:870). Fingerprint = pin+config+HEAD+hash dos arquivos+metadados (graphify-local.mjs:432-442); snapshot.json grava commit, worktreeDigest, digest do escopo (extract-code-only.mjs:168-184). Concorrência: running.lock local e fleet.lock global (graphify-local.mjs:900,1003,1013-1016; flock :1072-1130) com testes graphify-local.unit.mjs:265,280,360,416. Lacuna: state/output são fixos por checkout (graphify.local.json: state tools/graphify/.venv/graphify-local-state, output graphify-out) e extract-code-only usa --out .graphify-local/<basename> (extract-code-only.mjs:124) sem SHA/branch no caminho — trocar de branch no mesmo worktree sobrescreve graphify-out/graph.json; nenhum teste com duas branches simultâneas.| cético: Não contestado diretamente nesta …

### F1886 · Etapa 12 (Graphify): Resolver aliases, lazy imports e fronteiras de módulos

- **Tipo:** Service/lib
- **O que os docs afirmam:** Respeitar tsconfig/vite, reexports, barrels e imports lazy; classificar caminhos calculados.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:154-159`
- **O que falta:** Criar resolvedor de alias/tsconfig/vite e tratamento de barrels/reexports, com testes dedicados.
- **Evidência:** Classificação de incerteza existe: importações não resolvidas viram external_reference (scripts/graphify/multigraph.mjs:30-41; graphify-utils.mjs:20,227-231) e dynamic_import/não-EXTRACTED entram em 'limitations' do impacto (multigraph.mjs:118,137). Resolução de alias ausente: grep -rn 'tsconfig\|paths\|alias\|@/' scripts/graphify/_.mjs scripts/graphify-local.mjs → 0 resultados (só realpath); nenhum tratamento de barrels/reexports além de aceitar relação re_exports (graphify-utils.mjs:20).| cético: Confirmado por execução direta: grep -rn 'tsconfig\|paths\|alias' scripts/graphify/_.mjs scripts/graphify-local.mjs → 0 resultados, igual ao citado no veredito inicial. A classificação de incerteza (external_reference para imports não resolvidos) foi confirmada em multigraph.mjs:28-39 nesta sessão (ver F1876).

### F1887 · Etapa 13 (Graphify): Mapear Edge Functions e dependências Deno

- **Tipo:** Service/lib
- **O que os docs afirmam:** Ler entrypoints, _shared, imports remotos/npm e config Deno; separar arquivo, handler, função configurada e implantação.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:161-166`
- **O que falta:** Adicionar nós separados para pasta/handler/config/implantação e arestas de import de _shared/remotos, cruzando com a allowlist ACTIVE de deploy.yml:144.
- **Evidência:** scripts/graphify/static-contracts.mjs:218-220 varre src/, supabase/functions e supabase/migrations e :25 extrai referências literais '.functions.invoke("x")' (teste ok 34). Não lê imports de _shared, imports remotos/npm nem deno.json; não distingue arquivo/handler/configurada/implantada: grep 'ACTIVE\|deploy.yml\|allowlist' scripts/graphify/*.mjs → 0 resultados; .graphify-local/ não existe no checkout (ls → ausente). O índice paralelo docs/contexto/codigo/edge-functions.json (scripts/ai-context/gerar.mjs) lista total 171, verify_jwt_false e chamadores, mas também sem cruzar a allowlist de deploy.yml:144.| cético: Confirmado por execução direta: grep -n 'ACTIVE\|deploy.yml\|allowlist' scripts/graphify/static-contracts.mjs scripts/graphify/multigraph.mjs scripts/graphify/extract-code-only.mjs → 0 resultados, confirmando que o coletor de Edge Functions não cruza com a allowlist de deploy.y…

### F1888 · Etapa 17 (Graphify): Anexar proveniência e confiança verificáveis

- **Tipo:** Service/lib
- **O que os docs afirmam:** Arquivo/linha, hash, extrator/versão, instante e classes EXTRACTED/INFERRED/AMBIGUOUS.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:191-196`
- **O que falta:** Exigir provenance.sourceFile ou confidence!=='EXTRACTED' em validateMultiGraphDocument e cobrir com teste.
- **Evidência:** Proveniência por aresta/nó em scripts/graphify/multigraph.mjs:22-26,57-63 (sourceFile, sourceLocation, origin) e confidence com default 'AMBIGUOUS' (:57); níveis EXTRACTED/INFERRED/AMBIGUOUS validados em graphify-utils.mjs:21,224; snapshot.json com extractor nome/versão, createdAt, digests de fonte/config/multigrafo (extract-code-only.mjs:168-184). Lacuna: campos de proveniência podem ser null sem registrar limitação (multigraph.mjs:59-62), validateEdgeShape só checa confidence quando presente (graphify-utils.mjs:224), e não há hash por aresta/arquivo-fonte — critério 'toda aresta tem origem ou limitação' não é imposto.| cético: Confirmado por leitura direta de scripts/graphify/multigraph.mjs:19-26 (createMultiGraphDocument grava provenance.sourceFile/sourceLocation/origin podendo ser null, sem obrigar limitação registrada) — consistente com a lacuna 'provenance pode ser null sem regist…

### F1889 · Etapa 19 (Graphify): Validar cache e atualização incremental

- **Tipo:** Service/lib
- **O que os docs afirmam:** Chave inclui conteúdo, config, versão do extrator e esquema; renome/exclusão tratados.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:205-210`
- **O que falta:** Implementar modo 'graphify update' incremental e teste de equivalência incremental × integral após add/edit/rename/remove.
- **Evidência:** Chave de cache inclui conteúdo (hash por arquivo via git ls-files, scripts/graphify-local.mjs:389,432-442), configHash, HEAD, pin do extrator e metadados (tsconfig, package.json, wrappers em graphify.local.json metadata); status 'current' evita regenerar (graphify-local.mjs:1004-1008) e renome/exclusão são capturados porque a lista vem do git. Porém não há atualização incremental: só 'extract' integral (graphify-local.mjs:708; extract-code-only.mjs:152); grep "'update'" scripts/graphify-local.mjs scripts/graphify/*.mjs → 0 resultados; nenhum teste de equivalência incremental × integral após add/edit/rename/remove.| cético: Não contestado diretamente nesta sessão (não testei add/edit/rename/remove), mas a ausência de modo incremental é consistente com o padrão observado em extract-code-only.mjs, que sempre reconstrói a árvore extraída do zero (assertSafeRegularTree percorre toda a árvore…

### F1890 · Etapa 22 (Graphify): Coletar estrutura relacional completa

- **Tipo:** Service/lib
- **O que os docs afirmam:** Schemas, tabelas, colunas, tipos, defaults, constraints e índices sem ler linhas.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:228-233`
- **O que falta:** Construir o coletor RO real contra o Supabase e ampliar o fixture de teste para cobrir FK/UNIQUE/CHECK/EXCLUDE/índices parciais.
- **Evidência:** Na stack Graphify não há coletor de catálogo: scripts/graphify/catalog-adapter.mjs:192,205 só normaliza um JSON exportado via --input (não conecta ao banco); docs/graphify/README.md:68-70 declara que o coletor canônico não está habilitado; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:476 marca etapas 22-24 como P. Existe coletor fora do Graphify: scripts/supabase_snapshot/snapshot.py:741 (information_schema.columns), :799-806 (pg_constraint/contype), :862-875 (pg_index), executado por .github/workflows/contexto.yml:178 e gerando tables/, indexes.md, relationships.md do snapshot; nenhum script em scripts/graphify/ consome esse snapshot (grep contexto\|supabase_snapshot scripts/graphify/*.mjs → 0).| cético: Confirmado: ls scripts/graphify/ mostra apenas catalog-adapter.mjs, static-contracts.mjs, multigraph.mjs, extract-code-only.mjs, impact-report.mjs, reconcil…

### F1891 · Etapa 24 (Graphify): Coletar extensões, storage e automações

- **Tipo:** Service/lib
- **O que os docs afirmam:** Extensões, buckets, jobs/cron com redação de segredos; sem executar jobs.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:242-247`
- **O que falta:** Implementar coleta real de extensões/buckets/policies/jobs com estados distintos (ausente/sem permissão/desativado) dentro do Graphify.
- **Evidência:** Sem coletor operacional no Graphify (scripts/graphify/ não lê pg_extension, storage.buckets ou cron.job; README docs/graphify/README.md:70 adia storage/jobs). Coleta equivalente existe no pipeline contexto: scripts/supabase_snapshot/snapshot.py:834,911 (pg_extension), :750 (storage.buckets), :757-764 e :1010 (vault/redação de secret), produzindo extensions.md, storage.md, cron.md e cron-runs.md no snapshot (/…/contexto/supabase/). cron.md tem coluna 'ativo' (ex.: cron.md:26-49), mas não há distinção codificada entre 'extensão ausente' e 'permissão negada' no Graphify.| cético: Mesma listagem de scripts/graphify/ confirma ausência de coletor operacional (extensões/Storage/pg_cron) no Graphify; cron.md real vem de scripts/supabase_snapshot/snapshot.py, fora do escopo Graphify.

### F1892 · Etapa 31 (Graphify): Expor comandos de consulta reproduzíveis

- **Tipo:** Service/lib
- **O que os docs afirmam:** Scripts de projeto para query/path/explain/validate usando comandos confirmados da versão pinada.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:295-300`
- **O que falta:** Expor os comandos graphify:query, graphify:path, graphify:explain da etapa 31.
- **Evidência:** package.json:48-55 define graphify:test/verify/impact/contracts/catalog/reconcile/docs — nenhum graphify:query/path/explain. Consulta existe via scripts/graphify-local.mjs:349 (ações query/path/explain), exposta por package.json:65 'automation:graph' → scripts/automation.config.json:14 ("graph": node scripts/graphify-local.mjs); frescura tratada em graphify-local.mjs:699-706 (status current/stale por fingerprint) e :1001-1016 (regenera antes de consultar quando stale); relatório JSON com runtime/fingerprint em :1068. 23 testes em scripts/graphify-local.unit.mjs.| cético: package.json linhas 48-55 confirma scripts graphify:test, :verify, :impact, :contracts, :catalog, :reconcile, :docs — grep 'graphify' package.json não retorna graphify:query/:path/:explain.

### F1893 · Etapa 54: script compartilhado scripts/ci/check-e2e-env.sh

- **Tipo:** Service/lib
- **O que os docs afirmam:** Substitui lógica duplicada de configuração parcial.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:106`
- **O que falta:** Criar scripts/ci/check-e2e-env.sh e usá-lo nos workflows E2E.
- **Evidência:** ausente: ls scripts/ci/check-e2e-env.sh → No such file. Substituto parcial: scripts/e2e-precheck.mjs:1-19 (valida credenciais E2E), chamado por .github/workflows/pr-checks.yml:529 e quote-to-sale-e2e.yml:154. A lógica de 'configuração parcial' continua duplicada inline nos dois workflows: pr-checks.yml:490-513 e quote-to-sale-e2e.yml:94,119-136.| cético: ausente: find . -iname 'check-e2e-env.sh' → 0 resultados; grep -rn 'check-e2e-env' .github/ scripts/ → 0 resultados. Confirmado que o script não existe.

### F1895 · Graphify resolve aliases e imports lazy (5.595 endpoints)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Etapa 12 P.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:471`
- **O que falta:** Resolver (ou documentar como limite aceito) os 5.595 endpoints de import não materializados.
- **Evidência:** docs/graphify/BASELINE_AST_SRC_2026-09-11.md:15,38 registra 5.595 imports sem nó local não materializados. Nenhuma resolução de alias/lazy no código: grep 'alias\|lazy\|tsconfig\|paths' scripts/graphify/_.mjs → 0. scripts/graphify/multigraph.mjs:29-40 apenas materializa endpoints não resolvidos como nós 'external_reference' (não os liga ao nó local real).| cético: docs/graphify/BASELINE_AST_SRC_2026-09-11.md:15 confirma literalmente '5.595' imports sem nó local, e linha 38 confirma que a CLI 'não materializou' esses endpoints e o wrapper 'continua rejeitando'. grep 'incremental' em scripts/graphify_.mjs → 0 resultados (não é o mesmo tema, mas confirma ausência de lógica própria de resolução).

### F1896 · graphify update incremental incompatível com snapshots externos (etapa 19 parcial)

- **Tipo:** Service/lib
- **O que os docs afirmam:** A CLI pinada grava cache na origem e exige --force após remoções; integração usa só extração integral.
- **Fontes:** `docs/graphify/EXECUCAO_LOTE_D_2026-09-11.md:20-22`
- **O que falta:** Demonstrar equivalência incremental/integral para add/edit/rename/remove antes de habilitar graphify update.
- **Evidência:** Wrapper do projeto só faz extração integral: scripts/graphify-local.mjs:708-716 executa 'extract … --code-only --no-cluster' em staging; scripts/graphify/extract-code-only.mjs:151-153 idem; nenhum uso de 'graphify update' nos wrappers. Incremental existe apenas no hook upstream .husky/post-commit (graphify.watch._rebuild_code(changed_paths=…, force=…) com GRAPHIFY_FORCE=1 quando há deleção), fora do contrato de snapshot/staging do projeto. docs/graphify/EXECUCAO_LOTE_D_2026-09-11.md:20-22 mantém etapa 19 parcial; sem teste de equivalência (grep incremental scripts/graphify → 0).| cético: docs/graphify/EXECUCAO_LOTE_D_2026-09-11.md:20-22 confirmado conforme citado; grep -rn 'incremental' scripts/graphify*.mjs scripts/graphify/ → 0 resultados, confirmando que não há wrapper incremental implementado.

### F1897 · Graphify: cache incremental (graphify update)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Etapa 19 NI: bloqueado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:474`
- **O que falta:** Nenhuma solução alternativa implementada; cache incremental continua bloqueado pelo contrato da CLI pinada.
- **Evidência:** Mesma evidência de F1896: wrappers do projeto só executam 'extract' integral (scripts/graphify-local.mjs:708-716; scripts/graphify/extract-code-only.mjs:151-153); cache incremental só via hook upstream em .husky/post-commit (_rebuild_code com changed_paths) sem integração ao staging/snapshot.json; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:474 marca etapa 19 como NI/bloqueado.| cético: Mesma evidência de F1896; grep -rn 'incremental' scripts/graphify*.mjs scripts/graphify/ → 0 resultados. Cache incremental continua bloqueado.

### F1898 · Handoff P068: Timeout, circuit breaker, idempotência e request ID por criticidade

- **Tipo:** Service/lib
- **O que os docs afirmam:** Fila canônica do handoff (onda 7): Timeout, circuit breaker, idempotência e request ID por criticidade. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:374-374`
- **O que falta:** Aplicar os quatro padrões nos handlers críticos restantes (ex.: send-transactional-email sem timeout/circuit breaker; dispatch-webhook sem fetchWithTimeout) e criar helper compartilhado de idempotência em _shared/ com testes de falha de provedor.
- **Evidência:** Helpers existem: supabase/functions/_shared/fetch-with-timeout.ts:11 fetchWithTimeout; _shared/circuit-breaker.ts:95 withEdgeCircuitBreaker; _shared/request-id.ts:89 withRequestId. Adoção: withRequestId em 171/171 index.ts; fetchWithTimeout em 55; withEdgeCircuitBreaker em 12. Idempotência não tem helper compartilhado (grep -i idempot supabase/functions/_shared/*.ts sem _test → 0); notify-quote-conversion/index.ts trata idempotência inline; send-transactional-email/index.ts usa só withRequestId (sem timeout nem circuit breaker); dispatch-webhook/index.ts usa circuit breaker + requestId sem fetchWithTimeout.| cético: ls supabase/functions/_shared/ confirma fetch-with-timeout.ts, circuit-breaker.ts, request-id.ts existentes. grep -c confirma 134 usos de fetchWithTimeout, 27 de withEdgeCircuitBreaker, 359 de withRequestId em supabase/functions/ (mais que os números citados no parecer inici…

### F1901 · Plano 30/08 etapa 68 (P068): Timeout, circuit breaker, idempotência e request ID por criticidade

- **Tipo:** Service/lib
- **O que os docs afirmam:** Etapa 68 do plano de 100 etapas (auditoria 30/08; = P068 do handoff): Padrões compartilhados e testes de falha de provedores.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:732-732`
- **O que falta:** Completar os quatro padrões nos handlers críticos restantes e criar helper de idempotência em _shared/ com testes de falha de provedor; registrar a classificação de criticidade das functions.
- **Evidência:** Mesma base de F1898: helpers em supabase/functions/_shared/fetch-with-timeout.ts:11, circuit-breaker.ts:95, request-id.ts:89; adoção withRequestId 171/171 index.ts, fetchWithTimeout 55, withEdgeCircuitBreaker 12; sem helper compartilhado de idempotência (grep -i idempot _shared/_.ts sem \_test → 0); send-transactional-email/index.ts só withRequestId; dispatch-webhook/index.ts sem fetchWithTimeout. Testes de falha de provedor existem só para circuit breaker/retry (\_shared/__test.ts, winloss-webhook-dispatcher/retry_*_test.ts), não por 'criticidade' declarada.| cético: Mesma evidência de F1898 (duplicado do mesmo P068/handoff).

### F3650 · Scripts de coverage/typecheck ratchet (check-coverage-ladder, check-coverage-ratchet, check-typecheck-baseline, update-*-baseline, ci/lint-ratchet, ci/typechec…

- **Tipo:** Service/lib
- **O que os docs afirmam:** Ratchets de qualidade; alguns só em package.json, outros em contexto-testes.yml.
- **Fontes:** `docs/AUTOMACAO_LOCAL.md:52-53,58,68,72,129-130`
- **O que falta:** scripts/ci/lint-ratchet.mjs e scripts/ci/typecheck-ratchet.mjs não têm referência em package.json nem chamador em workflow. Também falta corrigir docs/AUTOMACAO_LOCAL.md:68,71, que aponta contexto-testes.yml sem que isso ocorra.
- **Evidência:** scripts/check-coverage-ladder.mjs existe mas nenhum import encontrado (grep)| cético: Os 7 arquivos existem. Cinco têm alias em package.json: :21 coverage:ratchet, :22 coverage:ladder, :24 coverage:baseline:update, :33 typecheck:baseline, :34 typecheck:baseline:update. Os de coverage e typecheck rodam no CI (pr-checks.yml:133, 283, 288; types-sync.yml:184). Já scripts/ci/lint-ratchet.mjs e scripts/ci/typecheck-ratchet.mjs não aparecem em package.json nem em nenhum workflow: grep -rn 'lint-ratchet\|typecheck-ratchet' .github package.json → 0. O doc diz que rodam em contexto-testes.yml (docs/AUTOMACAO_LOCAL.md:68,71), o que é falso: contexto-testes.yml:69-77 só roda *.unit.mjs. Só aparecem como legado manual em automation.config.json:275,299. O próprio cabeçalho de lint-ratchet.mjs:2-6 diz que ele serve a um verificador externo (zapp-verify).

### F3652 · scripts/check-data-layer.mjs e check-domain-boundaries.mjs (só package.json)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Checks arquiteturais sem chamador em workflow.
- **Fontes:** `docs/AUTOMACAO_LOCAL.md:54,56`
- **O que falta:** Os checks arquiteturais não rodam em nenhum workflow nem hook. Falta um step em pr-checks.yml, ou decidir removê-los.
- **Evidência:** scripts/check-data-layer.mjs existe mas nenhum import encontrado (grep)| cético: Os dois existem e têm alias em package.json:37-38 (check:data-layer, check:domain-boundaries). Não há chamador: grep -rn 'data-layer\|domain-boundaries' .github .husky → 0, e o lint-staged (package.json:191+) só roda eslint e prettier. Em automation.config.json:163-166 e :179-182 constam como legacy com triggers ['manual'] e a nota 'O dispatcher não executa esta operação'.

### F1903 · scripts/ci-check-forbidden.sh sem chamador

- **Tipo:** Service/lib
- **O que os docs afirmam:** Apesar do prefixo ci-, nenhum workflow ou script invoca.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:300`
- **O que falta:** Remover o script ou criar um chamador real.
- **Evidência:** Script ainda existe: scripts/ci-check-forbidden.sh:1-20 (grep de padrões LGPD/InstallPrompt). Sem chamador: grep ci-check-forbidden em .github/, package.json, scripts/_.mjs, scripts/_.sh, .husky → 0 resultados. Status 'removido' declarado em docs/estado/12_INFRA_CI_TESTES.md:300 não corresponde ao HEAD (arquivo presente).| cético: scripts/ci-check-forbidden.sh existe no disco (990 bytes). grep -rn 'ci-check-forbidden' .github/workflows/*.yml package.json → 0 resultados. Script não foi removido apesar do status_declarado 'removido'.

### F3655 · scripts/prod-health-check.ts sem chamador

- **Tipo:** Service/lib
- **O que os docs afirmam:** Health check de produção não invocado por nenhum workflow.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:305`
- **O que falta:** Nenhum workflow ou smoke pós-deploy o invoca. A lógica está incompleta (RLS assumido, storage não verificado, sem exit code). Reescrever e agendar, ou remover.
- **Evidência:** scripts/prod-health-check.ts existe mas nenhum import encontrado (grep)| cético: scripts/prod-health-check.ts existe e não tem chamador: não aparece em package.json nem em .github (grep → 0). Em automation.config.json:626-630 consta como 'Legado sem chamador literal'. O conteúdo também é stub: :10 'rls: true, // Assume true'; storage nunca é checado e fica false; :19 auth = !!authData, sempre true; o catch em :29-31 só faz console.error, sem exit code. Por isso o script sempre imprime 'Some systems reported issues' e nunca falha.

### F3656 · Seeds scripts/seed-*.ts para dados de teste

- **Tipo:** Service/lib
- **O que os docs afirmam:** Preferir seeds do repo em vez de copiar PII de produção.
- **Fontes:** `docs/STAGING.md:61-63`
- **O que falta:** Faltam alias, documentação de uso e execução verificada contra um projeto Supabase de teste. Hoje só rodam manualmente com segredo.
- **Evidência:** scripts/seed-fake-data.ts existe mas nenhum import encontrado (grep)| cético: Os 6 scripts/seed-*.ts existem e usam requireSupabaseAdminEnv + createClient com service_role (por exemplo, seed-race-cars.ts:9-13). Não há alias em package.json (grep seed- → 0) nem workflow que os rode. Em automation.config.json:690-735 todos constam como 'Legado sem chamador literal'. A execução contra um projeto Supabase não pôde ser verificada: exige a service_role, e rodar em produção seria destrutivo.

### F5347 · Service/lib circuit-breaker (7 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** A.13 C.| ARCHITECTURE: supabase/functions contém 173 functions Deno + _shared/ com helpers comuns. \| ADR-004: circuit breaker por-isolate em supabase/functions/_shared/circuit-breaker.ts com estados CLOSED→OPEN→HALF_OPEN→CLOSED. \| Timeouts repetidos podem abrir o circuit breaker (withEdgeCircuitBreaker). \| P068 P: _shared/circuit-breaker.ts, fetch-with-timeout.ts, request-id.ts + lint workflow. \| Circuit breaker. Doc mede 5 funções importando _shared/circuit-breaker.ts. \| Não há circuit breaker unificado; tabela circuit_breaker_events existe sem consumo. Plano: helper com estados CLOSED/OPEN/HALF_OPEN por endpoint. V2 confirma ainda não chamado por nenhuma edge function.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:447`, `docs/ARCHITECTURE.md:35-35`, `docs/decisions/ADR-004-circuit-breaker-edge.md:13-15`, `docs/runbooks/deal-risk-digest.md:20-21`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:163`, `docs/estado/10_EDGE_FUNCTIONS.md:96-109` e mais 1
- **O que falta:** Ligar o breaker ao winloss-webhook-dispatcher e deployá-lo; deployar twilio-click-to-call/elevenlabs-stt (ou tirá-los da afirmação); confirmar que alguma transição chega a ser gravada (hoje 0 linhas).
- **Evidência:** supabase/functions/_shared/circuit-breaker.ts:8 define CLOSED/OPEN/HALF_OPEN; :63 grava em circuit_breaker_events via REST, :80 catch vazio (não bloqueia). withEdgeCircuitBreaker é usado por functions na allowlist (deploy.yml:144): dispatch-webhook (index.ts:7), notify-quote-conversion (:99,:148), deal-risk-digest (:37), wal-health-alert (:51), bitrix24-oauth/sync, elevenlabs-tts/voice. Mas winloss-webhook-dispatcher/index.ts:1-8 não importa o circuit-breaker e nem está na allowlist; twilio-click-to-call (:222), elevenlabs-stt (:109) e webvitals-regression-alert usam o breaker mas estão fora da allowlist. public.circuit_breaker_events tem 0 linhas (stats.md:184).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5348 · Service/lib env (2 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** src/integrations/supabase/env.ts tem defaults do projeto; env vazia sobrescreve e quebra o boot.| env.ts:4-12 cai no default de produção sem env.
- **Fontes:** `docs/DEPLOYMENT.md:26-32`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:125`
- **O que falta:** Projeto de staging ou banco efêmero, com VITE_SUPABASE_* de não-produção no Preview da Vercel e nos workflows de E2E.
- **Evidência:** src/integrations/supabase/env.ts:4-12 usa '??' (string vazia não cai no default); o aviso existe em docs/DEPLOYMENT.md:26-32 e docs/estado/IDENTIDADE_BANCO_2026-09-13.md existe. Mas o 2º critério falha: docs/STAGING.md:3 diz que existe um único projeto Supabase de produção; pr-checks.yml:344,493,523,548 e quote-to-sale-e2e.yml:80,122 usam secrets.VITE_SUPABASE_URL (produção); docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:125 (item 11) marca NÃO INICIADO.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3658 · Service/lib extract-code-only (8 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Correção de G-03: wrapper recusa versão 0.9.480 para requisito 0.9.48.| Escopo com um único arquivo regular identificado corretamente. \| Entrada única em scripts/graphify/ validando versão, raiz, configuração, limites e saída; códigos de erro distintos. \| extract-code-only.mjs:119 compara versão com includes. \| Destino com manifest.json sem graph.json era aceito; sem lock, promoção atômica ou SHA/hash de config. \| Só limiar de quantidade de arquivos; --max-workers sem teto; falhas usam código 1. \| Cada --out deve ser novo; atualização incremental da CLI grava cache na origem, então o wrapper recusa reuso até a etapa 19. \| Extração AST somente código por escopo (--scope, --max-workers)…
- **Fontes:** `docs/graphify/EXECUCAO_LOTE_B_2026-09-11.md:20`, `docs/graphify/EXECUCAO_LOTE_D_2026-09-11.md:7,15`, `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:117-122`, `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:53-59`, `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:69-77`, `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:79-85` e mais 2
- **O que falta:** Faltam códigos de saída distintos por tipo de erro e limite de tempo documentado e testado. Os testes de caminho com espaços e de executável ausente não foram localizados em extract-code-only.test.mjs.
- **Evidência:** scripts/graphify/extract-code-only.mjs existe mas nenhum import encontrado (grep)| cético: O CI roda o script em graphify.yml:51 (--scope ... --max-workers 1). Já implementado: teto de workers MAX_WORKERS=8 (:25,134), limites de bytes (:27-28), runtime só em tools/graphify/.venv (:75-76), recusa de scope fora do repo e de symlink (:118-122), staging + renameSync atômico (:149,185), limpeza do staging no finally (:192) e versão exata via assertExactGraphifyVersion (:146, teste em :134). Falha: todo erro sai com o mesmo código (:190, process.exitCode = 1; fail() em :30 só faz throw), embora o critério exija códigos distintos. Também não há limite de tempo (timeout) visível.

### F3660 · Service/lib impact-report (5 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Adaptador local de impacto reverso por nó (--graph multigraph.json --changed <id>), recusando snapshot de outro estado Git/digest divergente salvo --allow-stale.| Base de comparação, símbolos alterados e dependentes reversos. \| Só extract-code-only, verify-output e graphify-utils existiam; sem multigrafo, parser de migrations, coletor, reconciliador ou impacto por diff. \| Etapa 32 P: só --changed <id>. \| Controle de frescor do snapshot e flag de exceção explícita.
- **Fontes:** `docs/graphify/README.md:32-38`, `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:302-307`, `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:87-93`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:483`, `docs/graphify/EXECUCAO_LOTE_F_P0_2026-09-11.md:10`
- **O que falta:** Falta entrada por diff git (--base/--diff) e teste do próprio CLI, cobrindo a recusa padrão de snapshot obsoleto e a flag --allow-stale.
- **Evidência:** scripts/graphify/impact-report.mjs existe mas nenhum import encontrado (grep)| cético: Alias em package.json:51 (graphify:impact). O script scripts/graphify/impact-report.mjs recusa snapshot obsoleto (:23-31) salvo com --allow-stale (:50) e confere o digest do multigraph (:49). A entrada, porém, é só --changed <id> (:35-36): não há entrada por diff. O próprio doc lista isso como pendência ('Etapa 32 P'). Não existe teste do impact-report: grep 'allow-stale' scripts/graphify/*.test.mjs → 0. Só findPotentialImpact é testado (multigraph.test.mjs:27).

### F3662 · Service/lib simulate-migrations-via-mcp (2 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Script reproduzível que executa as migrations do lote de hardening numa única transação com rollback forçado por exceção sentinela.| Mantidos manuais; nenhum workflow/package.json os invoca.
- **Fontes:** `docs/execucao/HARDENING_CANONICO_2026-08-31.md:14-44`, `docs/AUTOMACAO_LOCAL.md:59,74-75,79,81,85-87,106,110-111,117,126,131`
- **O que falta:** Ferramenta só manual, sem alias nem workflow. Falta a decisão registrada de ativar (alias e documentação) ou remover. A execução contra o banco não foi verificada.
- **Evidência:** scripts/db/simulate-migrations-via-mcp.ts existe mas nenhum import encontrado (grep)| cético: scripts/db/simulate-migrations-via-mcp.ts implementa a sentinela de rollback (:37-39, RAISE EXCEPTION com marcador UUID), a transação via supabase_db_transaction (:54) e a verificação do marcador (:65-67). 'deno check' local passou. A segunda afirmação do doc se confirma: não há alias em package.json nem workflow (grep simulate-migrations .github package.json → 0); automation.config.json:362-366 marca 'Legado sem chamador literal'. A execução real exige o endpoint MCP por env, que não estava disponível.

### F3663 · Service/lib smoke-target-backend (2 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Smoke de backend e relatório de dívida técnica.| package.json:29 define smoke:target → scripts/smoke-target-backend.ts; nenhum workflow roda smoke:target; importa scripts/smokeTargetHelpers.ts, testado em src/test/smoke-target-helpers.test.ts.
- **Fontes:** `docs/AUTOMACAO_LOCAL.md:79,125`, `docs/estado/12_INFRA_CI_TESTES.md:296-297`
- **O que falta:** Falta executar smoke:target em algum workflow, por exemplo um smoke pós-deploy em deploy.yml.
- **Evidência:** scripts/smoke-target-backend.ts existe mas nenhum import encontrado (grep)| cético: package.json:46 define smoke:target como 'tsx scripts/smoke-target-backend.ts'. scripts/smokeTargetHelpers.ts e src/test/smoke-target-helpers.test.ts existem, assim como scripts/debt-report.mjs (package.json:59). Nenhum workflow roda smoke:target: grep -rn 'smoke:target\|smoke-target' .github → 0. automation.config.json:738-742 o marca como legado manual.

### F3664 · Service/lib static-contracts (5 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Parser SQL não modela esses comandos ainda; comentários e strings não viram DDL.| Catálogo estático de chamadas Supabase literais no código e eventos DDL previstos nas migrations, sem ler o banco. \| Extrair DDL, versões duplicadas, renomes e drops; SQL dinâmico como lacuna. \| Mapear .from, .rpc, functions.invoke, subscriptions e storage com schema, direção e arquivo/linha. \| A.14 C: etapas 14,16,26,31.
- **Fontes:** `docs/graphify/EXECUCAO_LOTE_F_P0_2026-09-11.md:12`, `docs/graphify/README.md:40-45`, `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:168-173`, `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:175-180`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:463`
- **O que falta:** Faltam a direção das chamadas (SELECT vs insert/update/delete/upsert, com fixtures que as distinguam) e o schema por referência. RENAME não é modelado no parser SQL.
- **Evidência:** scripts/graphify/static-contracts.mjs existe mas nenhum import encontrado (grep)| cético: Alias em package.json:52 (graphify:contracts). scripts/graphify/static-contracts.mjs:23-27 extrai .from, .rpc, functions.invoke, storage.from e .channel; :11,13 extraem CREATE/ALTER/DROP e POLICY; :190-195 registram lacunas de SQL dinâmico e construtos não modelados; :241 registra versões repetidas; :210 registra dynamic_reference. Testes em static-contracts.test.mjs:5,19,34,55. Falta direção leitura/escrita: grep -i 'insert\|upsert\|.update\|.delete\|select\|direction' → 0, e só há 'operation' do DDL em :183. RENAME não é modelado: grep RENAME → 0.

### F5355 · `request_id` persistido em `winloss_webhook_deliveries` e `quote_conversion_audit`

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** ADR-006: tabelas winloss_webhook_deliveries e quote_conversion_audit persistem request_id para trilha end-to-end.
- **Fontes:** `docs/decisions/ADR-006-request-id-strategy.md:19-19`
- **O que falta:** Deployar winloss-webhook-dispatcher para que request_id seja persistido em produção e validar linhas recentes não nulas.
- **Evidência:** Colunas existem: tables/public/winloss_webhook_deliveries.md:30 (request_id uuid) e quote_conversion_audit.md:33 (request_id text). quote_conversion_audit recebe _request_id em notify-quote-conversion/index.ts:255 (function na allowlist deploy.yml:144). O único escritor de winloss_webhook_deliveries.request_id é winloss-webhook-dispatcher/index.ts:33-35, fora da allowlist (winloss-webhook-replay também fora); nenhum trigger/função SQL grava deliveries (triggers.md sem entrada); a tabela tem 1 linha (stats.md:76).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5356 · Tabela circuit_breaker_events (5 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** ADR-004: todo evento de transição é gravado em public.circuit_breaker_events via service_role.| Doc lista a tabela `circuit_breaker_events` (eventos de circuit breaker) com RLS: Auth insert, admin read. \| Doc afirma tabela circuit_breaker_events registra eventos de circuit breaker; breakers em Twilio/ElevenLabs/Bitrix24 (PR #87). \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| Proteção contra cascata de falhas com eventos de circuit breaker.
- **Fontes:** `docs/decisions/ADR-004-circuit-breaker-edge.md:18-18`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:229,285`, `docs/estado/11_DADOS_BANCO.md:169-169`, `docs/FUNCIONALIDADES_COMPLETAS.md:561-561`, `docs/FUNCIONALIDADES_SISTEMA.md:377-377` e mais 1
- **O que falta:** updated_at + trigger (critério e AGENTS.md §7); alinhar policies/doc; revogar DML de anon; confirmar transições reais gravadas.
- **Evidência:** tables/public/circuit_breaker_events.md: RLS sim, 8 colunas sem updated_at e 'Triggers: nenhum'; policies = INSERT 'Admin/manager can log' (WITH CHECK is_admin_or_manager), SELECT admin/manager, DELETE admin — não 'Auth insert'; grants dão DML a anon/authenticated. Escritor existe (_shared/circuit-breaker.ts:63, service_role) e fn_admin_reset_circuit existe (functions.md:171). 0 linhas no banco (stats.md:184); consumidores Twilio/ElevenLabs-stt fora da allowlist (deploy.yml:144).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5360 · Tabela maintenance_log (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Lista B do doc: alimentada por function/trigger/cron das migrations, mas nada em src/ ou supabase/functions/ consome. Revisar utilidade antes de propor drop. Doc: infra interna de auditoria/ops — MANTER, ganhou política de retenção no pacote. Estado real 2026-11-20: existe no banco (~3,1k).| Censo count(*) real em 2026-08-16: 732 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/DEAD_TABLES.md:61`, `docs/estado/11_DADOS_BANCO.md:66-66`
- **O que falta:** Retenção real (DELETE periódico em maintenance_log via cron) e, opcionalmente, leitor admin; hoje só cresce.
- **Evidência:** Tabela com RLS forçado e 1 policy de leitura admin (tables/public/maintenance_log.md:7-8,51), ~3,1k linhas (stats.md:24). Escritores SQL vivos: purge_old_telemetry (functions/public/purge_old_telemetry__5e981af79a5eb478.sql:47, cron 15), fn_cleanup_webhook_dedupe (cron 6), detect_slow_queries (cron 16), admin_reset_query_stats (cron.md:10,19,20). Decisão 'Manter' registrada em docs/DEAD_TABLES.md:69-72 (o cético errou ao dizer que não há). Porém a afirmação de que 'ganhou política de retenção' não se confirma: nenhum DELETE em maintenance_log nas funções do banco nem em cron.md (grep -B2 maintenance_log functions| grep -i delete → 0); sem consumidor em src/ ou supabase/functions (só um contract_test).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5361 · Tabela migration_log (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** O doc lista migration_log entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Log de migrations caseiro, só INSERT one-shot; deny-all.| Lista B do doc: alimentada por function/trigger/cron das migrations, mas nada em src/ ou supabase/functions/ consome. Revisar utilidade antes de propor drop. Doc: infra interna de auditoria/ops — MANTER, ganhou política de retenção no pacote. Estado real 2026-11-20: existe no banco (5). \| Censo count(*) real em 2026-08-16: 3 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:56`, `docs/DEAD_TABLES.md:61`, `docs/estado/11_DADOS_BANCO.md:125-125`
- **O que falta:** Criar um uso vivo (leitor/escritor) ou registrar decisão única de drop, resolvendo a contradição entre DEAD_TABLES.md:69 e F_banco_dados.md:56.
- **Evidência:** Tabela existe com RLS e 1 policy ALL admin/manager (tables/public/migration_log.md:42-50), 5 linhas (stats.md:290). Sem leitor/escritor vivo: grep -rln migration_log src supabase/functions scripts .github → 0 (fora types.ts); grep em functions/, cron.md, views.md, triggers.md → 0. Único escritor é INSERT one-shot de migration (supabase/migrations/20251228000001_add_soft_delete.sql:455). docs/DEAD_TABLES.md:69-72 registra 'Manter', mas o 1º critério exige consumidor vivo e F_banco_dados.md:56 a lista como morta.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5365 · Tabela v_platform_wal_health (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Fonte de métricas de WAL/replicação restrita a service_role.| A relação v_platform_wal_health foi a única não sondável (403) no destino. \| View com active_slots, max_slot_lag_bytes, wal_size_bytes, long_running_tx, oldest_tx_age_seconds, checked_at. \| count(*) real em 2026-08-16: 1 linhas.
- **Fontes:** `docs/runbooks/wal-health.md:13`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:494-494`, `docs/SECURITY_HARDENING.md:137-148`, `docs/reports/BACKEND_DEEP_AUDIT_V2_2026-07-11.md:17-17`, `docs/estado/11_DADOS_BANCO.md:261-261`
- **O que falta:** Alinhar view e wal-health-alert (colunas numéricas wal_size_bytes/long_running_tx em bytes); revogar SELECT de authenticated; confirmar execução sem erro nos logs da edge.
- **Evidência:** views.md:1126-1155: a view tem 7 colunas (wal_dir_size, db_size, active_slots, inactive_slots, max_slot_lag_bytes em texto pg_size_pretty, long_running_tx_count, oldest_tx_age_seconds) — não as 6 documentadas. Consumidor wal-health-alert/index.ts:166 seleciona 'max_slot_lag_bytes, wal_size_bytes, long_running_tx' (2 colunas inexistentes) → erro e throw em :169 a cada execução do cron 41 (*/5, cron.md:31); :173 Number() sobre texto pretty dá NaN. grants.md:1177 concede SELECT a authenticated, contrariando 'restrita a service_role'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5367 · View public.web_vitals_p75_last7d retorna vazio

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 0 linhas. Depende de tabelas zeradas.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:278-278`
- **O que falta:** Hook/página/função que consuma a view (ou drop por duplicar v_web_vitals_p75/fn_admin_web_vitals_p75); revogar grants de anon.
- **Evidência:** View existe (views.md:1383). Sem consumidor: grep -rln web_vitals_p75_last7d src supabase/functions scripts → 0 (fora types.ts); grep em functions/ e cron.md → 0. grants.md:1195-1196 dão DML a anon/authenticated.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1909 · 100% dos testes críticos passando (unit, integration, E2E)

- **Tipo:** Teste
- **O que os docs afirmam:** Checklist afirma 100% dos testes críticos passando nas três camadas.
- **Fontes:** `docs/reports/AUDIT_REPORT.md:48-48`
- **O que falta:** Confirmar execução verde do Playwright E2E completo (chromium-desktop/page-smoke/mobile) fora de workflow_dispatch manual; hoje só quote-to-sale-e2e.yml roda automaticamente.
- **Evidência:** Último run do pr-checks.yml na main (run 44646906324, HEAD 90170947d, 20/11/2026): 'Unit Tests' success; 'Edge Functions Tests (deno)' failure — tier unit '84 ok / 0 falhas', tier live falhou em supabase/functions/process-race-event/index_test.ts ('OPTIONS returns CORS' AssertionError); 'E2E Tests' skipped (pr-checks.yml:471 if: github.event_name == 'workflow_dispatch' — E2E não roda em push na main). Afirmação de 100% em três camadas não se sustenta no HEAD.| cético: Evidência adicional que reforça o PARCIAL: .github/workflows/pr-checks.yml:470 mostra que o job 'E2E Tests' só roda com 'if: github.event_name == workflow_dispatch' — via gh run list/view, os últimos 30 runs de pr-checks.yml em main (incluindo o mais recente, 46211723434, 2026-11-29) mostram o job 'E2E Tests' com conclusion 'skipped' em TODOS. O workflow quote-to-sale-e2e.yml (dedicado, separado) teve execução 'success' em…

### F1910 · 13 testes Deno puros de contrato/autorização

- **Tipo:** Teste
- **O que os docs afirmam:** 13 testes Deno de contrato/autorização aprovados localmente.
- **Fontes:** `docs/execucao/HARDENING_CANONICO_2026-08-31.md:185`
- **O que falta:** Confirmar execução dos 6 contract tests fora de _shared/ ou ligá-los a um workflow; contagem real é 11, não 13.
- **Evidência:** Arquivos de contrato: supabase/functions/_shared/{canonical-hardening,edge-runtime-regressions,operational-cron-auth,privileged-churn-auth,race-leaderboard-status}_contract_test.ts (5) rodam via scripts/deno-test-suite.mjs (pr-checks.yml:367) e qa-exhaustive.yml:81; tests/migrations/{authz_hardening,canonical_hardening,race_leaderboard_status}_contract_test.ts (3) não têm runner: grep 'tests/migrations' .github/workflows/*.yml package.json scripts/deno-test-suite.mjs → 0. A contagem '13 testes' (docs/execucao/HARDENING_CANONICO_2026-08-31.md:185) é de casos, não de arquivos, e não foi reproduzida.| cético: find supabase -iname '*contract_test.ts' confirma exatamente 11 arquivos (não 13): run-retry-tests, enrich-lead, _shared/edge-runtime-regressions, _shared/canonical-hardening, _shared/race-leaderboard-status, _shared/operational-cron-auth, _shared/privileged-churn-auth, inbound-email-…

### F1916 · 51 specs Playwright triadas + flaky-quarantine.json

- **Tipo:** Teste
- **O que os docs afirmam:** P083 P.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:174`
- **O que falta:** Triagem das 51 specs Playwright e um smoke verde comprovado; a quarentena está vazia e serve ao Vitest.
- **Evidência:** tests/e2e tem 48 specs (não 51) + tests/a11y/axe-sweep.spec.ts. tests/flaky-quarantine.json existe mas está vazio (`"specs": []`, linha 3) e é consumido só pelo vitest (pr-checks.yml:262-268 → scripts/flaky-report.mjs), não pelo Playwright. "Smoke verde comprovado": job `e2e` de pr-checks.yml:471 `if: github.event_name == 'workflow_dispatch'` → skipped na run de main 44646906324 e na run dispatch 44207386269 (job 134476861097 skipped). Único E2E verde verificado: suíte quote-to-sale (run 43603690837, job 132476371896 success, 2026-11-14).| cético: tests/flaky-quarantine.json:3 `"specs": []`. O campo _doc (linha 2) mostra que a quarentena é para ids do Vitest (test-results/vitest.json), não para specs Playwright. Não há nenhuma triagem das '51 specs' registrada.

### F1917 · 58 erros de tipo legados em 29 functions (deno-typecheck-baseline.json)

- **Tipo:** Teste
- **O que os docs afirmam:** Doc: baseline de typecheck Deno com 58 erros; não impedem runtime; getClaims existe em auth-js 2.69.1 via pin supabase-js@2.49.4.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:283-283`
- **O que falta:** Zerar a baseline de tipos Deno e corrigir o comentário desatualizado em pr-checks.yml:322.
- **Evidência:** scripts/deno-typecheck-baseline.json existe: 53 diagnósticos em 27 functions (contagem via python sobre `diagnostics`), abaixo dos 58/29 da doc. Ratchet ativo: scripts/check-deno-types.mjs:39 (`deno check`), pr-checks.yml:325-326; step "Deno type-check (supabase/functions, ratchet)" success na run de main 44646906324 (job 135994763452). Pin supabase-js@2.49.4 confirmado em supabase/functions/_shared/auth-client.ts:14. Comentários desatualizados: pr-checks.yml:322 e check-deno-types.mjs:5-6 ainda dizem "58 erros em 31 arquivos".| cético: scripts/deno-typecheck-baseline.json: 53 diagnósticos em 28 arquivos (contados por script). .github/workflows/pr-checks.yml:322 ainda diz '58 erros legados em 31 arquivos'. pr-checks.yml:325-326 roda o gate por ratchet (check-deno-types.mjs).

### F1919 · axe cobre 10 de 174 rotas com regras suprimidas

- **Tipo:** Teste
- **O que os docs afirmam:** O sweep axe cobre somente 10 de 174 rotas; rotas autenticadas são puladas e regras color-contrast/svg-img-alt são parcialmente suprimidas.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:270-270`
- **O que falta:** Ampliar o sweep para as cerca de 170 rotas, injetar sessão no CI para cobrir as rotas autenticadas e remover ou justificar as supressões color-contrast/svg-img-alt.
- **Evidência:** tests/a11y/routes.ts:20-98 lista 10 rotas (2 públicas, 8 `requiresAuth: true`); src/routes/AppRoutes.tsx tem 180 ocorrências de `path=`. axe-sweep.spec.ts:85-91 pula rotas autenticadas quando `LOVABLE_BROWSER_AUTH_STATUS !== 'injected'`; a11y-sweep.yml:46-66 não injeta sessão → em CI só /auth e /404 são avaliadas. Supressões persistem: routes.ts:47,54,75,82 (`color-contrast`,`svg-img-alt`), :61,68,89,96 (`color-contrast`). `npx playwright test -c playwright.a11y.config.ts --list` → 10 tests. Workflow a11y-sweep.yml verde (run 44578380553, 2026-11-19).| cético: tests/a11y/routes.ts tem 12 entradas `path:`. tests/a11y/axe-sweep.spec.ts:5 só ativa as rotas autenticadas com LOVABLE_BROWSER_AUTH_STATUS==='injected', e nenhum workflow define essa variável (`grep -rn LOVABLE_BROWSER_AUTH_STATUS .github/workflows` → 0 resultados).

### F1920 · Bundle Edge integral: 122/170 aprovadas, 14 falhas de import e 34 só de tipo

- **Tipo:** Teste
- **O que os docs afirmam:** Doc: bundle de 170 functions: 14 falham por import, 34 por tipo, não atribuídas ao commit.
- **Fontes:** `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_1_2026-08-27.md:16`
- **O que falta:** As falhas de import zeraram, mas 21 functions ainda falham no deno check por tipo, e esse tipo de falha não bloqueia o CI. O critério 'bundle/deno check de todas as functions passa' não foi atingido.
- **Evidência:** scripts/bundle-edge-functions.ts:215-217 imprime falhas só de tipo como 'do NOT block this CI step' e :232-237 só sai com exit 1 se houver falha de import, então o verde de .github/workflows/edge-functions-bundle.yml:64-71 não cobre o deno check de tipo. `gh run view 45895841055 --log` (main, 26/11/2026, conclusion=success) mostra '✅ 154 passed ❌ 0 import failure(s) ⚠️ 21 typecheck-only failure(s) (total 175)'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Parcial.

### F1921 · Carga k6: scripts/load/k6-smoke.js (auth health + OPTIONS de log-web-vitals, get-client-ip, ranking-api, ai-copilot; p95<2.5s, falhas<5%, checks>95%)

- **Tipo:** Teste
- **O que os docs afirmam:** Smoke de carga com K6_BASE_URL, K6_VUS, K6_DURATION.
- **Fontes:** `docs/testes/suites-ci.md:52-59`
- **O que falta:** Alinhar doc e script sobre as functions-alvo e definir K6_TARGET_BASE_URL para o smoke rodar de fato no CI.
- **Evidência:** scripts/load/k6-smoke.js existe; thresholds batem com a doc: :41 `p(95)<2500`, :43 `http_req_failed rate<0.05`, :46 `checks rate>0.95`; env K6_BASE_URL/K6_VUS/K6_DURATION :20,:37-38; `npm run test:load` (package.json:44). Alvos DIVERGEM da doc (docs/testes/suites-ci.md:58): script :27-32 ataca log-web-vitals, send-multichannel-message, send-transactional-email, detect-client-churn-alerts — get-client-ip, ranking-api e ai-copilot não estão no script. Em CI (pr-checks.yml:416-458) só executa com var `K6_TARGET_BASE_URL`; GitHub Actions variables = 0 (API `list_actions_variables` → total_count 0) → job "k6 Load Smoke" passa sem rodar k6 (run 44646906324 job 135994763451, step 1s).| cético: scripts/load/k6-smoke.js:27-32 tem EDGE_FUNCTIONS = log-web-vitals, send-multichannel-message, send-transactional-email, detect-client-churn-alerts. docs/testes/suites-ci.md:56-57 cita get-client-ip, ran…

### F6344 · Check 'SQL Suites (static + remote)' não valida/aplica a migration diretamente

- **Tipo:** Teste
- **O que os docs afirmam:** O check SQL Suites executa suítes estáticas/remotas mas não aplica nem valida semanticamente a migration em si — um success nesse check não comprova que o SQL da migration é válido.
- **Fontes:** `RELATORIO_CI.md:369`
- **O que falta:** etapa que aplique a migration em Postgres efêmero antes do merge.
- **Evidência:** pr-checks.yml job sql-tests ('SQL Suites (static+remote)', linha 376) chama scripts/run-sql-tests.sh all: roda check-migrations.mjs (higiene), sql-coverage-matrix.mjs (cobertura) e suites remotas (RLS/contrato) contra o schema ATUAL — nenhuma etapa aplica/testa a DDL da migration nova isoladamente, confirmando a lacuna de RELATORIO_CI.md:369.| cético: pr-checks.yml job sql-tests chama scripts/run-sql-tests.sh contra o schema atual (static+remote); nenhuma etapa aplica a DDL da migration nova isoladamente antes do Apply Migration em produção — consistente com a lacuna apontada.

### F1923 · Cobertura 73,03% contra gate 85% em apenas 16 arquivos

- **Tipo:** Teste
- **O que os docs afirmam:** A cobertura mede somente 16 arquivos selecionados e fica em 73,03% de statements/linhas contra gate de 85%.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:89-89`
- **O que falta:** O gate de 85% não é atingido (cobertura real perto de 8,7%; piso de 2,5%). Com all:false, o src sem teste fica fora do denominador, então 'todo src elegível' é medido só em parte.
- **Evidência:** vitest.config.ts:38 tem include 'src/**/*.{ts,tsx}' (a whitelist de 16 arquivos acabou, comentário em :32-37). Mas vitest.config.ts:31 tem `all: false` (só conta arquivo importado por teste), e os thresholds em :65-69 são 2,5/2,5/2,0/2,5, não 85%. O log da run 44646906324 (HEAD 90170947) dá 'All files| 8.47 \| 6.97 \| 7.02 \| 8.73'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não aplicável.

### F1925 · Cobertura de testes (meta 5%)

- **Tipo:** Teste
- **O que os docs afirmam:** coverage-baseline.json: lines 3,99%, branches 3,31%, functions 2,92%.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:178`
- **O que falta:** Rodar `npm run coverage:baseline:update` (package.json:24) para travar 5% ou mais em coverage-baseline.json. Hoje o piso oficial versionado é 4,64%.
- **Evidência:** Dá para verificar pela CI. A run 44646906324 (PR Checks, main, headSha 90170947 = HEAD) registra 'lines 8.73% 4.64% +4.09pp', portanto a medição passa de 5%. Porém o artefato esperado, coverage-baseline.json:3, continua com "lines": 4.64 (abaixo de 5%); vitest.config.ts:66 tem lines 2.5 e vitest.config.ts:31 all:false; docs/TECH_DEBT.md:9 ainda diz 3,59% e 'meta próxima 5%'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não aplicável.

### F1926 · Cobertura dos fluxos P0/P1 (authz e persistência)

- **Tipo:** Teste
- **O que os docs afirmam:** P081 P: piso 3,99%.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:172`
- **O que falta:** Rodar no CI os contratos de authz e persistência em tests/migrations; hoje nenhum job os executa.
- **Evidência:** Testes de authz/persistência existem: tests/e2e/rls-scope-salesperson.spec.ts, rls-authorization-edge-cases.spec.ts, sales-markup-rls-salesperson.spec.ts, security-definer-rpc-access.spec.ts, quote-to-sale-forbidden.spec.ts, quote-to-sale-api-forbidden.spec.ts; SQL: supabase/tests/rls_test_suite.sql:1-25, canonical_role_simulation.sql, role_helpers_matrix_assertions.sql; 33 arquivos *.test.ts(x) em src mencionam rls/authz/forbidden. Tier remoto SQL executou em CI (job 135994763469 log: "[sql-tests] remote — rls_test_suite.sql", "canonical_role_simulation.sql", success). Porém os specs E2E de RLS só rodam no job `e2e` que é dispatch-only (pr-checks.yml:471) e ficou skipped nas runs 44646906324 e 44207386269.| cético: Existem tests/migrations/authz_hardening_contract_test.ts, canonical_hardening_contract_test.ts e race_leaderboard_status_contract_test.ts. deno.json:4 define a task `test:m…

### F1927 · Cobertura global atinge meta de 5% (hoje 3,99% lines)

- **Tipo:** Teste
- **O que os docs afirmam:** coverage-baseline.json:3-6 e vitest.config.ts:65-70: lines 3,99%, branches 3,31%, functions 2,92%; threshold 2,5%; meta 5% (docs/TECH_DEBT.md:9).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:113`
- **O que falta:** Atualizar coverage-baseline.json via coverage:baseline:update e subir o threshold de lines em vitest.config.ts para pelo menos 5%. Também atualizar docs/TECH_DEBT.md:9.
- **Evidência:** O relatório da run 44646906324 (HEAD 90170947) dá 'lines 8.73% 4.64% +4.09pp', o que atende a parte '>= 5% lines'. Mas o threshold não foi atualizado: vitest.config.ts:65-69 continua em lines 2.5, coverage-baseline.json:3 em 4.64 e docs/TECH_DEBT.md:9 em 3,59%.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não aplicável.

### F5368 · core-flows.spec.ts sem asserções condicionais vazias

- **Tipo:** Teste
- **O que os docs afirmam:** core-flows tem asserções dentro de `if (await X.isVisible())` que passam vazias.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:328-331`
- **O que falta:** Trocar os ifs de :30 e :49 por expect(...).toBeVisible() incondicional ou test.skip explícito com motivo.
- **Evidência:** tests/e2e/core-flows.spec.ts:30-39 'if (await aiInsightsButton.isVisible()) {…}' sem else e :49-57 'if (await emailInput.isVisible()) {…}' sem else — passam com zero asserções. Só o teste de :16-21 tem else com expect. Nenhum test.skip explícito. A correção pedida não foi aplicada em 2 de 3 testes.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1932 · Deno check por Edge Function: 124 aprovadas, 45 reprovadas

- **Tipo:** Teste
- **O que os docs afirmam:** Deno check por entrypoint das 169 Edge Functions: 124 passam e 45 falham.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:94-94`
- **O que falta:** 21 entrypoints ainda reprovam no deno check; o critério '169/169' não foi atingido.
- **Evidência:** Critério exige 169/169 passando; hoje 27 functions ainda têm erros de tipo (53 diagnósticos em scripts/deno-typecheck-baseline.json; ex.: `supabase/functions/ai-copilot/index.ts| TS2339`), aceitos por ratchet (check-deno-types.mjs; pr-checks.yml:325-326 verde). Progresso: de 45 reprovadas para 27. Resolução de imports 100% ok (edge-functions-bundle.yml run 44372663751 success em main, 2026-11-18). \| cético: Run 45895841055: 154 entrypoints passam, 21 falham só por tipo (total 175). scripts/deno-typecheck-baseline.json: 53 diagnósticos em 28 arquivos.

### F1934 · deno-tests live com service role válida

- **Tipo:** Teste
- **O que os docs afirmam:** pr-checks.yml:320-321: testes live pulados por "Invalid API key".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:38,166`
- **O que falta:** Corrigir os 2 testes live que falham e a credencial do receive-quote-sync, e tornar o job bloqueante.
- **Evidência:** Secret SUPABASE_SERVICE_ROLE_KEY existe (API list_actions_secrets, atualizado 2026-10-05) e é injetado em pr-checks.yml:346. Tier live executa (scripts/deno-test-suite.mjs:165-196; manifesto tests/deno-live-tests.json 9 suites), mas na run de main 44646906324 (2026-11-20) o job "Edge Functions Tests (deno)" (135994763375) FALHOU no step "Deno live suite": log "live: supabase/functions/process-race-event/index_test.ts FALHOU", "race-commentary/index_test.ts FALHOU", "receive-quote-sync/index.test.ts pulada — credencial inválida/ausente (Invalid API key / env)", resumo "6 ok / 2 falhas / 1 puladas por credencial".| cético: Log da run 44646906324 conferido: '##[error]live: supabase/functions/process-race-event/index_test.ts FALHOU', 'race-commentary/index_test.ts FALHOU', 'receive-quote-sync/index.test.ts pulada — credencial inválida/ausente (Invalid API key / env)' e 'live: 6 ok / 2 falha…

### F1935 · dependency-cruiser com 8 módulos zero-incoming

- **Tipo:** Teste
- **O que os docs afirmam:** dependency-cruiser roda sem erro estrutural mas emite 8 avisos de módulos sem nenhuma importação.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:87-87`
- **O que falta:** O '0 avisos' vem da limitação da regra, não da ausência de zero-incoming. Ainda existe pelo menos 1 módulo zero-incoming sem justificativa. Falta remover o arquivo ou criar regra/checagem que pegue zero-incoming com dependências de saída.
- **Evidência:** A configuração existe e roda no gate (.dependency-cruiser.cjs:28-45 regra no-orphans; package.json:36 deps:check; .github/workflows/pr-checks.yml:140). Mas a regra usa `orphan: true` (.dependency-cruiser.cjs:32), que no depcruise só pega módulo sem entrada e sem saída. src/components/ui/level-up-celebration.tsx importa framer-motion e @/components/ui/button (:2-4) e exporta LevelUpCelebration (:19), mas tem zero importadores: `grep -rn 'level-up-celebration' src e2e tests` → 0 resultados e `grep -rnw LevelUpCelebration src` → só o próprio arquivo. O codigo/INDEX.md:572 registra 'componentes_orfaos: 1 — src/components/ui/level-up-celebration.tsx'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1936 · Diretório tests/graphify/ com fixtures sintéticas

- **Tipo:** Teste
- **O que os docs afirmam:** Local proposto para fixtures sintéticas e testes determinísticos sem dados pessoais.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:56,138-143`
- **O que falta:** Falta o corpus de referência em tests/graphify/ (etapa 10): fixtures TS/TSX, imports Deno, ciclos e overloads, com saídas esperadas revisadas. Hoje há só fixtures inline nos testes de scripts/graphify, sem fixture Deno/TSX dedicada.
- **Evidência:** tests/graphify/ não existe (`ls -d tests/graphify` → No such file or directory), mas há testes offline com fixtures sintéticas em scripts/graphify/*.test.mjs: docs-index.test.mjs:8-16 (mkdtempSync + arquivos sintéticos) e static-contracts.test.mjs:20,35,56 (SQL sintético de migration). Eles rodam via package.json:48 graphify:test e no CI em .github/workflows/pr-checks.yml:142-143. O plano docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:56 e :138-143 pede tests/graphify/ com corpus TS/TSX/Deno/SQL e resultados esperados revisados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1939 · E2E do PR #131 falhou (20 falhas, 101 aprovações)

- **Tipo:** Teste
- **O que os docs afirmam:** Job E2E com timeouts de locator.fill e navegação; causa-raiz não diagnosticada.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:122`
- **O que falta:** É um snapshot histórico de CI, não uma funcionalidade verificável.
- **Evidência:** Critério "E2E verde em main" não demonstrável: job `e2e` de pr-checks.yml:460-471 roda só em `workflow_dispatch`; na run de main 44646906324 (push, 2026-11-20) o job "E2E Tests" (135998002812) foi skipped; na última run dispatch 44207386269 (2026-11-18) também skipped (job 134476861097). Não há run E2E completa recente verde — só a suíte quote-to-sale (run 43603690837 success, 2026-11-14). A causa-raiz das 20 falhas do PR #131 segue sem diagnóstico no repo (docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:122).| cético: O item registra o resultado de uma run de uma PR já mergeada. .github/workflows/pr-checks.yml:471 restringe o E2E a workflow_dispatch, então não existe 'E2E em main' contínuo a aferir; a lacuna real está coberta em F1915/F1938.

### F1941 · E2E novos para cada CRÍTICO/ALTO sem cobertura

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 36: escrever E2E faltantes como prova de existência de cada falha CRÍTICA/ALTA.
- **Fontes:** `docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md:117`
- **O que falta:** Specs E2E para roleta, prompt e o fluxo funcional de cadência, mais uma matriz que ligue cada um dos 10 CRÍTICOS de docs/auditoria/RELATORIO_FALHAS.md ao spec que o cobre.
- **Evidência:** Specs E2E existem (52 em tests/e2e: 23 quote-to-sale-_.spec.ts, tests/e2e/rls-authorization-edge-cases.spec.ts, tests/e2e/rls-scope-salesperson.spec.ts, tests/e2e/security-definer-rpc-access.spec.ts, tests/e2e/sales-markup-rls-salesperson.spec.ts) e rodam em .github/workflows/pr-checks.yml:558 e .github/workflows/quote-to-sale-e2e.yml:182. Porém docs/auditoria/RELATORIO_FALHAS.md:758 registra 10 CRÍTICOS/33 ALTOS e não há rastreabilidade crítico→spec; faltam specs para itens listados como ausentes: roleta (grep -liE 'roleta\|roulette\|wheel' tests/e2e/_.spec.ts → 0), prompt (grep -liE 'prompt' tests/e2e/*.spec.ts → 0); cadência só smoke de página (tests/e2e/pages-automation-ai.spec.ts:57,67 loadPage('/cadencias')).| cético: Reproduzido: `grep -liE 'roleta\|roulette\|wheel\|spin' tests/e2e/*.ts` → 0 resultados; `grep -liE 'prompt' tests/e2e/*.ts` → 0 resultados. Cadência aparece só em te…

### F1942 · E2E para cada CRÍTICO/ALTO (cadência, CSV, roleta, prompt)

- **Tipo:** Teste
- **O que os docs afirmam:** A.4 #36 P.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:239`
- **O que falta:** Specs para roleta, prompt e cadência funcional (criar, inscrever, avançar) em tests/e2e/.
- **Evidência:** tests/e2e/rls-authorization-edge-cases.spec.ts e tests/e2e/rls-scope-salesperson.spec.ts existem; CSV coberto em tests/e2e/revenue-forecast-v2.spec.ts:159-163 ('export CSV baixa arquivo…', botão /Exportar CSV/); cadência apenas smoke de rota (tests/e2e/pages-automation-ai.spec.ts:57,67); roleta e prompt sem spec (grep -liE 'roleta\|roulette\|wheel\|prompt' tests/e2e/_.spec.ts → 0). Fonte declara 'parcial' em docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:239.| cético: Reproduzido: CSV coberto só em tests/e2e/revenue-forecast-v2.spec.ts (único arquivo com 'csv'). Roleta e prompt sem spec (grep → 0). Cadência só como smoke de página (pages-automation-ai.spec.ts). Os arquivos rls-_.spec.ts existem.

### F1945 · Escada de cobertura services 40%

- **Tipo:** Teste
- **O que os docs afirmam:** services em 20,65% contra meta de 40%.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:291`
- **O que falta:** Testes em src/services/ até ≥40% de linhas e subir o piso com `npm run coverage:baseline:update`.
- **Evidência:** Escada existe e roda no CI: coverage-ladder-baseline.json ('src/services/': lines 13.5), scripts/check-coverage-ladder.mjs:61-74, .github/workflows/pr-checks.yml:288 `npm run coverage:ladder`. Meta de 40% em docs/estado/15_PLANO_COBERTURA_MODULOS.md:49 ('src/services/ → 40% → 60%'); histórico de queda em :58 (18,7% → 16,5%); piso atual 13.5% < 20,65% declarado e muito abaixo de 40%.| cético: coverage-ladder-baseline.json: 'src/services/' lines 13.5, abaixo dos 40% da meta (docs/estado/15_PLANO_COBERTURA_MODULOS.md:49). O histórico em :58 registra queda de 18,7% para 16,5%, e o piso atual é ainda menor. A escada roda no CI (pr-checks.yml:288).

### F1948 · Etapa 007 (CI): Validar credenciais E2E com node scripts/e2e-precheck.mjs em workflow_dispatch

- **Tipo:** Teste
- **O que os docs afirmam:** Anexar run verde ao PR da fase.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:70`
- **O que falta:** Validar os secrets E2E e anexar um run verde via workflow_dispatch.
- **Evidência:** Script existe e está integrado: scripts/e2e-precheck.mjs:1-16 (contrato exit 0/1/3), :23 lê E2E_TEST_EMAIL, :73,82 exit 3; chamado em .github/workflows/pr-checks.yml:529 (job e2e, com `workflow_dispatch` em pr-checks.yml:12) e .github/workflows/quote-to-sale-e2e.yml:154. 'Run verde' não confirmado: docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:237 registra credenciais E2E 'Inválidas desde ≥09-28'.| cético: O script existe e é chamado no job e2e de pr-checks.yml, que aceita workflow_dispatch (pr-checks.yml:12). O run verde não está comprovado: docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:237 registra credenciais inválidas. Não encontrei evidência nova.

### F1951 · Etapa 10 (Graphify): Construir corpus sintético de referência

- **Tipo:** Teste
- **O que os docs afirmam:** Fixtures TS/TSX, Deno, SQL, docs, ciclos, referências ausentes, overloads e nomes repetidos.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:138-143`
- **O que falta:** Corpus versionado (TS/TSX, Deno, SQL, docs, ciclos, ausentes, overloads, homônimos) com resultados esperados e teste de mutação por contrato.
- **Evidência:** Há fixtures efêmeras nos testes de scripts/graphify/*.test.mjs (39 testes; scripts/graphify/extract-code-only.test.mjs:11 mkdtemp, :59-92; scripts/graphify/catalog-adapter.test.mjs:6 fixture JSON) rodando via package.json:48 `graphify:test` e .github/workflows/graphify.yml:50. Não existe tests/graphify/ (`ls tests/graphify` → não existe) nem corpus persistente TS/TSX/Deno/SQL com ciclos, overloads e schemas homônimos — docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:144 'PARCIAL'.| cético: Só há fixtures pontuais e efêmeras: scripts/graphify/docs-index.test.mjs:13-16, extract-code-only.test.mjs:15, static-contracts.test.mjs:20 (SQL inline). `ls tests/graphify` → não existe. Não há corpus persistente com ciclos, overloads ou nomes homônimos (REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:144 PARCIAL).

### F1952 · Etapa 41 (Graphify): Exercitar cenários hostis de arquivos e conteúdo

- **Tipo:** Teste
- **O que os docs afirmam:** Segredo sintético, arquivo enorme, encoding inválido, symlink, path traversal, prompt injection, HTML malicioso.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:369-374`
- **O que falta:** Casos de encoding inválido, prompt injection e HTML malicioso. Não falta ligar graphify-local.unit.mjs ao CI: já roda via automation-local.yml:45.
- **Evidência:** Cobertos: symlink (scripts/graphify/extract-code-only.test.mjs:86; scripts/graphify-local.unit.mjs:182,459), path traversal (scripts/graphify/graphify-utils.test.mjs:5), segredo sintético/redação (graphify-utils.test.mjs:70,76,81), arquivo >512MB/FIFO (graphify-local.unit.mjs:459). Não cobertos: encoding inválido, prompt injection, HTML malicioso (grep -niE 'encoding\|injection\|html' scripts/graphify/*.test.mjs scripts/graphify-local.unit.mjs → 0). scripts/graphify-local.unit.mjs não tem runner (grep -rn 'graphify-local.unit' package.json .github/workflows → 0). docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:175 'PARCIAL'.| cético: O veredito se mantém, mas a evidência inicial erra num ponto: scripts/graphify-local.unit.mjs RODA no CI. Ele está em scripts/automation.config.json:8 (testSuites), é executado por scripts/automation.mjs:640-645 (`node --test`) e chamado em .github/work…

### F1953 · Etapa 42 (Graphify): Validar adaptador de catálogo em banco descartável

- **Tipo:** Teste
- **O que os docs afirmam:** Fixtures em PostgreSQL/Supabase local; testar roles, ACL, RLS, overloads, views, triggers, jobs.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:376-381`
- **O que falta:** Fixture SQL (DDL de roles, ACL/default ACL, RLS, overloads de função, views, triggers, índices, jobs, permissões negadas) aplicada em PostgreSQL/Supabase local descartável no CI (service postgres ou supabase start em .github/workflows/graphify.yml), coletor real do catálogo rodando contra esse banco e comparação automatizada DDL x catálogo coletado, em tests/graphify/; casos de overload hoje não testados.
- **Evidência:** Existe validação do adaptador, mas só em memória: scripts/graphify/catalog-adapter.test.mjs:6-17 fixture JSON com roles, grants/defaultGrants (ACL), RLS enabled/forced, policies, triggers, views, functions, enums, extensions, buckets, jobs; :36-40 recusa projectRef errado, readOnly:false e linhas de negócio (rows). Roda no CI: package.json:48 (graphify:test) e .github/workflows/graphify.yml:50. O adaptador só lê JSON de --input (scripts/graphify/catalog-adapter.mjs:192,205), sem coletor ligado a banco. Banco descartável ausente: grep -nE 'postgres\|supabase start\|services:' .github/workflows/graphify.yml → 0; ls tests/graphify → não existe; grep -rl overload scripts/graphify → 0. O próprio repo registra a etapa como pendente: docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:176 '\| 42| Banco descartável \| PENDENTE \| Nenhum coletor/fixture relacional implementado'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1954 · Etapa 43 (Graphify): Testar recuperação, concorrência e equivalência

- **Tipo:** Teste
- **O que os docs afirmam:** Interromper extração, corromper cache, duas worktrees, downgrade compatível.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:383-388`
- **O que falta:** Casos de cache corrompido, duas worktrees (equivalência) e downgrade compatível. Não falta ligar o arquivo ao CI.
- **Evidência:** Testes de lock/concorrência/snapshot existem em scripts/graphify-local.unit.mjs:212 ('grafo vazio ou inválido não substitui snapshot anterior'), :222, :265 ('trava local impede concorrência e recupera apenas dono comprovadamente morto'), :280, :291, :360 — mas o arquivo não é executado por nenhum script/workflow (grep -rn 'graphify-local.unit' package.json .github/workflows scripts/*.mjs → 0). Sem suíte de interrupção da extração, corrupção de cache, duas worktrees e downgrade (docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:177 'PENDENTE').| cético: O veredito se mantém, mas a evidência inicial erra num ponto: scripts/graphify-local.unit.mjs É executado no CI (scripts/automation.config.json:8 → scripts/automation.mjs:640-645 → .github/workflows/automation-local.yml:45). Ele já cobre: interrupção por timeout sem grafo parcial (:291), grafo inválido não substitui o snapshot anterior …

### F3669 · Etapa 46: seed determinístico para conta E2E

- **Tipo:** Teste
- **O que os docs afirmam:** Hoje depende de dados reais.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:94`
- **O que falta:** O seed não é executado no setup E2E nem em CI: falta job que suba Supabase local (supabase start/db reset aplicando seed.sql) e aponte o Playwright/global-setup para ele.
- **Evidência:** supabase/seed.sql existe (114 linhas), linhas 1-4: 'seed mínimo determinístico... Executado por supabase db reset / supabase seed... UUIDs e timestamps fixos'. Mas o E2E não usa o seed: tests/e2e/global-setup.ts:15-20 exige VITE_SUPABASE_URL e E2E_TEST_EMAIL/E2E_TEST_PASSWORD (Supabase real). ausente: grep -rnE 'seed\|db reset\|supabase start' .github/workflows/_.yml| grep -v automation → 0 resultados; grep -n seed tests/e2e/global-setup.ts playwright.config._ → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1959 · Etapa 83 do plano: Medir cobertura real

- **Tipo:** Teste
- **O que os docs afirmam:** Incluir todo src elegível, separar generated/UI trivial e elevar progressivamente até 85% significativo. Saída esperada: relatório não-curado. Gate: política de qualidade.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:763-763`
- **O que falta:** `all: true` (ou equivalente) para todo src elegível, publicar o relatório como artifact e subir os pisos rumo a 85%.
- **Evidência:** Escopo real configurado: vitest.config.ts:38 include 'src/**/*.{ts,tsx}', :39-57 exclusões justificadas (types.ts gerado, components/ui, exporters), :27 reporters json/json-summary/html; CI mede em pr-checks.yml:253 e aplica ratchet (:283) e escada (:288). Porém vitest.config.ts:31 `all: false` conta só arquivos importados por testes; coverage-baseline.json: lines 4.64%, branches 3.72%; thresholds vitest.config.ts:65-70 = 2.5/2.5/2.0/2.5 — longe de '85% significativo'.| cético: vitest.config.ts:31 `all: false`: só conta arquivos importados por testes, então o relatório é curado. Pisos baixos em coverage-baseline.json (lines 4.64, branches 3.72). O relatório de cobertura não é publicado: os upload-artifact de pr-checks.yml são só flaky-report (:274), sql-coverage-matrix (:406) e playwright-report (:564).

### F1960 · Etapa 86 do plano: Automatizar testes Edge

- **Tipo:** Teste
- **O que os docs afirmam:** Testes por 169 entrypoints, contratos, auth negativa, CORS, SSRF, webhooks e service-role. Saída esperada: cobertura por função. Gate: ambiente isolado.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:766-766`
- **O que falta:** Testes para as ~140 functions sem cobertura (prioridade: allowlist de deploy.yml:144) e `deno test --coverage` com relatório por função.
- **Evidência:** 93 arquivos _\_test.ts/_.test.ts em supabase/functions, distribuídos em 32 de 172 pastas (find …| cut -d/ -f3 \| sort -u \| wc -l); rodam no CI em .github/workflows/pr-checks.yml:367,370 via scripts/deno-test-suite.mjs (tiers unit/live, manifesto tests/deno-live-tests.json). Sem 'cobertura por função': nenhum `deno test --coverage` (grep '\-\-coverage' em workflows/scripts → só vitest); ~140 functions sem teste. \| cético: Reproduzido: 93 arquivos de teste em 32 das 172 pastas de supabase/functions (find \| cut \| sort -u). Rodam via pr-checks.yml:367,370. Não há cobertura por função (`grep 'deno coverage'` → 0).

### F1961 · Etapa 90 do plano: Executar carga e caos controlados

- **Tipo:** Teste
- **O que os docs afirmam:** Rate limits, retries, DLQ, providers fora, DB lento e concorrência, nunca em produção sem janela. Saída esperada: relatório e capacidade. Gate: ambiente/custo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:770-770`
- **O que falta:** Ambiente isolado para carga (K6_TARGET_BASE_URL), deploy das 3 functions ou remoção dos chamadores, e relatório de carga/caos versionado.
- **Evidência:** Functions de carga/caos existem no repo: supabase/functions/simulate-load (126 linhas), supabase/functions/stress-test-contracts (135), supabase/functions/run-retry-tests (2030, com fuzz_test.ts), chamadas por src/components/debug/WebhookSimulationPanel.tsx e src/hooks/useRetryTestRun.ts — mas NENHUMA está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (checagem programática: simulate-load False, stress-test-contracts False, run-retry-tests False), logo não rodam em produção. Smoke de carga k6 existe (scripts/load/k6-smoke.js) mas pr-checks.yml:413,455 só executa se var K6_TARGET_BASE_URL estiver definida ('smoke de carga documentado, não executado'). Sem relatório de capacidade versionado.| cético: Parse de deploy.yml:144 (ACTIVE separado por \n): simulate-load, stress-test-contracts e run-retry-tests não constam (só execute-workflow aparece no filtro), então não rodam em prod…

### F1962 · Etapa 99 do plano: Executar smoke ponta a ponta em produção

- **Tipo:** Teste
- **O que os docs afirmam:** Login, quote→sale, pedido, webhook, gamificação, relatórios e jobs sem fabricar dados. Saída esperada: evidência assinada e sem PII. Gate: janela/tráfego autorizado.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:782-782`
- **O que falta:** Deploy da function health (ou outro alvo) com falha real em HTTP≠200, e um job de smoke read-only pós-deploy com evidência sem PII.
- **Evidência:** Pós-deploy só checa `health`: .github/workflows/deploy.yml:177-185 (curl https://usyxfpqlsspldubptrdl.supabase.co/functions/v1/health; HTTP≠200 vira apenas ::warning::) e a function `health` NÃO está na allowlist ACTIVE (deploy.yml:144; checagem programática health False) — o smoke bate numa function não deployada. tests/e2e/smoke.spec.ts tem 2 testes triviais (:4 home, :11 redirect auth). scripts/smoke-target-backend.ts:2-13 é smoke de backend de DESTINO pós-migração (TARGET_* env), não agendado para produção (package.json:46 `smoke:target`, sem workflow). Sem smoke de quote→sale/pedido/webhook/gamificação/relatórios/jobs em produção nem evidência assinada.| cético: .github/workflows/deploy.yml:177-185: o health check só emite ::warning:: em HTTP≠200. supabase/functions/health/index.ts existe, mas 'health' não está em ACTIVE (deploy.yml:144, parse → ausente). Não há smoke de quote→sale…

### F1964 · Etapa canônica 26/08 nº 83: Medir cobertura real (elevar até 85% significativo)

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa canônica 83 (plano 26/08, matriz de status 30/08, estado ⬜): todo src elegível; separar generated/UI trivial; relatório não-curado.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:243-243`
- **O que falta:** Relatório não-curado (todo src elegível), upload como artifact e plano de subida dos pisos.
- **Evidência:** Cobertura configurada e medida: vitest.config.ts:25-70 (provider v8, include src/**, exclusões para gerado/UI trivial em :39-57, thresholds 2.5/2.5/2.0/2.5), pr-checks.yml:253 `--coverage`, ratchet (:283, coverage-baseline.json lines 4.64%) e escada (:288, coverage-ladder-baseline.json). Falta o 'relatório não-curado': vitest.config.ts:31 `all: false` (só arquivos importados) e nenhum upload do relatório de cobertura do Vitest como artifact (grep 'coverage' pr-checks.yml → só sql-coverage-matrix em :402-407). Distante de 85%.| cético: A cobertura é medida (vitest.config.ts:27 reporters; :38 include; :65 thresholds; pr-checks.yml:253), mas vitest.config.ts:31 tem `all: false`, então o relatório é curado. O coverage/ não é publicado como artifact (pr-checks.yml só sobe :274, :406, :564). Os pisos ficam em 4.64% (coverage-baseline.json), longe de 85%.

### F1965 · Etapa canônica 26/08 nº 86: Automatizar testes Edge por entrypoint

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa canônica 86 (plano 26/08, matriz de status 30/08, estado 🔒): contratos, auth negativa, CORS, SSRF, webhooks, service-role; cobertura por função.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:246-246`
- **O que falta:** Nenhuma evidência nova muda o veredito: cobertura por entrypoint continua parcial (145 das 171 funções sem *_test.ts, conforme já apurado).
- **Evidência:** 83 arquivos _\_test.ts em supabase/functions cobrindo apenas 26 das 171 funções (find supabase/functions -name '__test.ts'| awk -F/ '{print $3}' \| sort -u → 27 entradas incl. _shared); suíte roda no CI em .github/workflows/pr-checks.yml:335-370 (job deno-tests, tiers unit/live via scripts/deno-test-suite.mjs:1-22); contratos transversais existem: _shared/cors_lint_test.ts:1-16 (CORS), _shared/webhook-auth_test.ts, _shared/internal-service-auth_test.ts, _shared/operational-cron-auth_contract_test.ts (service-role/auth), simulate-load/index.ts:8-18 (SSRF por regex, sem teste próprio). Última run na main (gh run 44646906324): 'Deno unit suite' ✓, 'Deno live suite' ✗ (race-commentary/index_test.ts OPTIONS CORS FALHOU). \| cético: Confirmado por releitura: .github/workflows/deploy.yml:144 lista 100 funções ACTIVE (contadas via split do heredoc); supabase/functions/_shared/fuzz_test.ts:38-95 …

### F1966 · Etapa canônica 26/08 nº 90: Executar carga e caos controlados

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa canônica 90 (plano 26/08, matriz de status 30/08, estado 🔒): rate limits, retries, DLQ, providers fora, DB lento, concorrência; relatório e capacidade.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:250-250`
- **O que falta:** Nenhuma evidência nova: continua faltando incluir as funções na allowlist (ou remover o painel que as chama) e definir K6_TARGET_BASE_URL para a carga real executar.
- **Evidência:** supabase/functions/simulate-load/index.ts:20-50 e supabase/functions/stress-test-contracts/index.ts:12-50 existem no repo, mas NENHUMA das duas está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep -cx simulate-load → 0; stress-test-contracts → 0); stress-test-contracts é invocada pela UI em src/components/debug/WebhookSimulationPanel.tsx:43 (montado em src/pages/WebhooksPage.tsx:266) → chamada a função não deployada; simulate-load sem chamador (comentário em index.ts:24-26). Carga real: scripts/load/k6-smoke.js + job k6-smoke em pr-checks.yml:416-458 que sai com exit 0 quando K6_TARGET_BASE_URL está vazio (runs recentes duram 5-9s = pulado). Nenhum relatório de capacidade/caos versionado (ls docs/reports| grep -i load/carga/caos → só STRESS_TEST_REPORT.md, sem números). tests/load removido no commit 0be0c2e69. \| cético: Confirmado: simulate-load e stress-test-contracts NÃ…

### F1967 · Etapa canônica 26/08 nº 99: Smoke ponta a ponta em produção sem fabricar dados

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa canônica 99 (plano 26/08, matriz de status 30/08, estado 🔒): login, quote→sale, pedido, webhook, gamificação, relatórios, jobs; evidência assinada sem PII.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:264-264`
- **O que falta:** Nenhuma evidência nova: smoke real ponta a ponta sem dados fictícios e com evidência assinada continua ausente/não habilitado em PR/push.
- **Evidência:** tests/e2e/smoke.spec.ts:1-16 só verifica título (/vite/i — divergente de index.html:8 'PROMO CHAMPIONS - Plataforma de Gestão de Vendas') e redirect /dashboard→/auth; tests/e2e/mobile-auth-smoke.spec.ts:20-40 usa MOCK_USER/MOCK_SESSION e page.route (dados fictícios); fluxo quote→sale/webhook/gamificação/jobs só em tests/e2e/quote-to-sale-*.spec.ts que grava vendas reais (comentário pr-checks.yml:552-555); scripts/smoke-target-backend.ts:4,56-80,100-133 cobre conectividade/login/RLS/dados sem fabricar registros. Job e2e só roda em workflow_dispatch (pr-checks.yml:471) e nas runs recentes aparece como '-' (pulado) em gh run 44646906324 e 43970155448.| cético: Confirmado: tests/e2e/smoke.spec.ts:8 usa `toHaveTitle(/vite/i)`, mas index.html:8 tem `<title>PROMO CHAMPIONS - Plataforma de Gestão de Vendas</title>` — divergência real, o teste está desalinhado com o app. tests/e2e/mobile-auth-sm…

### F1971 · Fuzz das Edge de escrita

- **Tipo:** Teste
- **O que os docs afirmam:** A.4 #38 P: _shared/fuzz_test.ts, request-id-fuzz_test.ts.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:241`
- **O que falta:** Nenhuma evidência nova: fuzz continua restrito a 3 schemas, 2 deles de funções que nem rodam em produção.
- **Evidência:** supabase/functions/_shared/fuzz_test.ts:38,60,77 — 3 Deno.test fuzzando apenas os schemas Zod WebhookContracts.leadScoring/workflowExecution/aiCopilot via validateWebhookPayload in-process (não chama handlers HTTP); _shared/request-id-fuzz_test.ts:64-211 fuzz do middleware withRequestId; run-retry-tests/fuzz_test.ts:1-30 fuzz de dispatchOne com fetch mockado. Schemas usados por lead-scoring/index.ts:42, execute-workflow/index.ts:56, ai-copilot/index.ts:49 — lead-scoring e ai-copilot NÃO estão na allowlist deploy.yml:144 (grep -cx → 0). Rodam no tier unit do CI (pr-checks.yml:367).| cético: Confirmado: supabase/functions/_shared/fuzz_test.ts:38,60,77 tem exatamente 3 Deno.test fuzzando apenas os schemas Zod (leadScoring/workflowExecution/aiCopilot) via validateWebhookPayload — não chamam handlers HTTP reais. lead-scoring e ai-copilot continuam fora da allowlist ACTIVE em .github/workflow…

### F1972 · Fuzz de contrato em Edge Functions de escrita

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 38: testar Edge Functions de escrita com payloads maliciosos.
- **Fontes:** `docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md:119`
- **O que falta:** Nenhuma evidência nova: fuzz de payload malicioso contra os handlers reais das Edge de escrita em produção continua ausente.
- **Evidência:** Mesmos artefatos de F1971: supabase/functions/_shared/fuzz_test.ts:38-95 (3 contratos), run-retry-tests/fuzz_test.ts, lead-scoring/lead-scoring_test.ts:9-34 (payload inválido/campos faltando), dispatch-webhook/authz_test.ts:10-26 (JWT/role), dispatch-webhook/index.ts:117-138 (validação manual com 400). Diretório tests/edge/ inexistente (ls tests → a11y, deno-live-tests.json, e2e, flaky-quarantine.json, migrations). Executados pelo job deno-tests (pr-checks.yml:367), unit ✓ na run 44646906324.| cético: Confirmado: dispatch-webhook/index.ts:117-138 faz validação manual (não Zod) do body (checagem de tipo/trim/UUID) retornando 400; dispatch-webhook/authz_test.ts:10-29 só testa JWT/role (autorização), não payloads maliciosos de conteúdo. Diretório tests/edge/ não existe no repo.

### F1973 · Fuzz tests em _shared (fuzz_test.ts, request-id-fuzz) e testes paramétricos run-retry-tests

- **Tipo:** Teste
- **O que os docs afirmam:** Doc afirma fuzz tests em _shared/fuzz_test.ts e request-id-fuzz, testes paramétricos de retry em run-retry-tests/ (57 KB) e 12 contract tests.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:363`
- **O que falta:** Nenhuma mudança no veredito: 'deno test verde' na main ainda depende da suíte live (CORS do race-commentary) citada pelo verificador original, que não pude re-executar aqui por bloqueio de rede ao deno.land.
- **Evidência:** Arquivos existem: supabase/functions/_shared/fuzz_test.ts (3 testes, l.38/60/77), _shared/request-id-fuzz_test.ts (10 testes, l.64-211), supabase/functions/run-retry-tests/ (88K: retry_test.ts 43KB, retry_parametric_test.ts 13KB, contract_test.ts, fuzz_test.ts, 64 Deno.test). Contract tests: 15 arquivos *contract*test* (12 em supabase/functions + 3 em tests/migrations). 'deno test passa': deno não está instalado neste ambiente (which deno → vazio); evidência indireta: step 'Deno unit suite (self-contained)' ✓ em gh run 44646906324 e 44617891245 (main), mas step 'Deno live suite' ✗ na run 44646906324 (race-commentary/index_test.ts FALHOU, 2 falhas live).| cético: Arquivos confirmados existentes (fuzz_test.ts, request-id-fuzz_test.ts, run-retry-tests/ com contract_test.ts/fuzz_test.ts/retry_test.ts/retry_parametric_test.ts). Correção pontual: deno ESTÁ instalado neste ambiente (`which den…

### F1974 · Fuzzing em Lead Scoring, Webhook Dispatcher, AI Copilot e Behavioral Analysis

- **Tipo:** Teste
- **O que os docs afirmam:** Testes de integração e fuzzing (1000+ variações de inputs maliciosos) nos 4 módulos.
- **Fontes:** `docs/reports/STRESS_TEST_REPORT.md:4-6`
- **O que falta:** Nenhuma evidência nova: behavioral-analysis continua sem teste e sem Zod; 2 dos 4 módulos citados não estão deployados em produção.
- **Evidência:** Lead Scoring: supabase/functions/lead-scoring/lead-scoring_test.ts:9-34 (3 testes de contrato) + _shared/fuzz_test.ts:38 — porém lead-scoring NÃO está na allowlist deploy.yml:144 (não roda em produção). Webhook Dispatcher: dispatch-webhook/authz_test.ts:10-26 (2 testes de autorização, sem fuzz de payload) e validação manual em dispatch-webhook/index.ts:117-138 (não Zod); run-retry-tests/fuzz_test.ts fuzz do retry (função run-retry-tests fora da allowlist). AI Copilot: _shared/fuzz_test.ts:77 fuzz do schema; ai-copilot fora da allowlist. Behavioral Analysis: supabase/functions/behavioral-analysis/ só index.ts (nenhum teste); index.ts:60-61 faz `(await req.json()) as AnalysisRequest` sem Zod, única checagem é text.length<100 (l.63). '1000+ variações' não existe: generateMalformedData gera ~7+5·campos cenários por schema (fuzz_test.ts:9-36). docs/reports/STRESS_TEST_REPORT.md:1-24 não cita…

### F1975 · Gates locais: ESLint 0 warnings, tsc, detector de credencial, Vitest 516/2 skip, cobertura 99,93%, build, budget

- **Tipo:** Teste
- **O que os docs afirmam:** Doc registra todos os gates locais passando após regenerar tipos.
- **Fontes:** `docs/auditoria/VALIDACAO_SINCRONIA_GITHUB_SUPABASE_2026-09-10.md:23-31`
- **O que falta:** Nenhuma evidência nova: cobertura real (~4,6%) continua muito abaixo do '99,93%' do doc auditado, e o doc não foi corrigido.
- **Evidência:** Gates existem e estão encadeados: package.json ci (lint --max-warnings 0, typecheck, security:secrets, graphify:test, test:coverage, build, scripts/check-bundle-budget.mjs [4031 bytes]); vitest.config.ts:28-78 coverage sobre src/**. Rodados nesta sessão: typecheck exit 0, lint:complexity exit 0 (131 warnings), vitest 983 passed/2 skipped exit 0, npm audit 0 vulns (scratchpad/gates.log). Números do doc estão defasados/irreais: Vitest hoje tem 985 testes (não 516) e a cobertura 99,93% era medida sobre whitelist de 16 arquivos (vitest.config.ts:35-41 explica); baseline real é lines 4,64% (coverage-baseline.json). build e bundle-budget não executados localmente nesta sessão (passaram na run da main 44617891245: Build Check ✓; Bundle Size Check pulado).| cético: Confirmado: coverage-baseline.json tem lines 4.64/branches 3.72/functions 3.4/statements 4.57 — bem diferente dos '99,93%' citados …

### F1978 · Handoff P063: Corrigir os 28 testes Deno falhos

- **Tipo:** Teste
- **O que os docs afirmam:** Fila canônica do handoff (onda 7): Corrigir os 28 testes Deno falhos. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:369-369`
- **O que falta:** Nenhuma evidência nova: corrigir as falhas do tier live continua pendente (não verificável localmente nesta sessão por bloqueio de rede).
- **Evidência:** Suíte Deno integrada ao CI (pr-checks.yml:335-370; scripts/deno-test-suite.mjs tiers unit/live; manifesto tests/deno-live-tests.json). Tier unit ✓ nas runs da main 44617891245 e 44646906324; tier live ✗ na run mais recente da main 44646906324 (job 135994763375: 'live: 6 ok / 2 falhas / 1 puladas por credencial' — race-commentary/index_test.ts 'OPTIONS CORS' FALHOU, AssertionError) e receive-quote-sync/index.test.ts pulada por credencial inválida (run 44617891245). deno não instalado localmente para contagem exata de falhas.| cético: Confirmado: scripts/deno-test-suite.mjs:1-18 implementa exatamente os tiers unit/live descritos, com manifesto tests/deno-live-tests.json e regra CREDENTIAL_FAILURE (linha ~37) para não reprovar falhas de credencial. Não consegui reexecutar a suíte live nesta sessão (bloqueio de proxy para deno.land, ver F1973), então não pude confirmar nem refutar o estado …

### F1979 · Handoff P081: Elevar cobertura unitária nos fluxos P0/P1

- **Tipo:** Teste
- **O que os docs afirmam:** Fila canônica do handoff (onda 9): Elevar cobertura unitária nos fluxos P0/P1. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:397-397`
- **O que falta:** Nenhuma evidência nova: não há piso específico nem relatório dedicado para fluxos P0/P1 (quote→sale, auth, RLS, webhooks); src/lib/race/ continua em 0%.
- **Evidência:** Infra de ratchet existe: vitest.config.ts:28-78 (coverage sobre src/** com thresholds piso 2,5%/2,0%), coverage-baseline.json (lines 4,64 / branches 3,72 / functions 3,4 / statements 4,57), coverage-ladder-baseline.json com pisos por módulo (src/lib/validators 100, src/lib/bi 27,9, src/services 13,5, src/hooks/reports 82,7, src/lib/race 0), job test em pr-checks.yml:282-289 roda coverage:ratchet e coverage:ladder; 144 arquivos de teste em src. Cobertura global ~4,6% e módulos P0 como src/lib/race/ em 0% (coverage-ladder-baseline.json) — fluxos P0/P1 não têm meta nem relatório próprio.| cético: Confirmado: coverage-ladder-baseline.json lista pisos por módulo incluindo `src/lib/race/`: 0, `src/services/`: 13.5, `src/lib/bi/`: 27.9, `src/hooks/reports/`: 82.7 — exatamente como citado. vitest.config.ts:13,25,65 confirma setupFiles e bloco de thresholds de coverage.

### F1980 · Handoff P083: Triar 483 testes Playwright e estabilizar smoke crítico

- **Tipo:** Teste
- **O que os docs afirmam:** Fila canônica do handoff (onda 9): Triar 483 testes Playwright e estabilizar smoke crítico. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:399-399`
- **O que falta:** Nenhuma evidência nova muda o veredito; apenas correção de apoio: 48 specs / 258 chamadas test(, não 49/477. Smoke crítico ainda não roda em PR/push nem é required.
- **Evidência:** 477 chamadas test( em tests/e2e/_.spec.ts (49 specs); playwright.config.ts:43-80 define projetos quote-to-sale/chromium-desktop/page-smoke/mobile-_; tests/flaky-quarantine.json 'specs: []' (nada quarentenado); job e2e em .github/workflows/pr-checks.yml:460-566 só executa com `if: github.event_name == 'workflow_dispatch'` (l.471) e não está no needs do ci-gate (l.711); nas runs da main 44646906324/44617891245 'E2E Tests' aparece como '-' (pulado) e nas runs workflow_dispatch 43970155448 também '-' (0s). tests/e2e/smoke.spec.ts:8 espera título /vite/i ≠ index.html:8.| cético: Núcleo do veredito confirmado e reforçado: .github/workflows/pr-checks.yml:471 tem `if: github.event_name == 'workflow_dispatch'` no job e2e, e pr-checks.yml:711 (`needs: [lint-and-typecheck, test, build, instrucoes-agentes]`) confirma que e2e NÃO está no ci-gate. Correção pontual na evidência numérica do verificador…

### F1981 · Handoff P097: Testes de carga, concorrência e degradação

- **Tipo:** Teste
- **O que os docs afirmam:** Fila canônica do handoff (onda 10): Testes de carga, concorrência e degradação. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:418-418`
- **O que falta:** Nenhuma evidência nova: K6_TARGET_BASE_URL continua indefinido e não há relatório de carga/caos versionado.
- **Evidência:** Idem F1966: supabase/functions/simulate-load/index.ts existe mas fora da allowlist deploy.yml:144 e sem chamador (index.ts:24-26); tests/load/ não existe (removido no commit 0be0c2e69, substituído por scripts/load/k6-smoke.js:1-15); job k6-smoke (pr-checks.yml:416-458) pula com exit 0 sem K6_TARGET_BASE_URL (runs da main duram 5-9s); nenhum relatório de carga versionado (docs/reports só tem STRESS_TEST_REPORT.md sem métricas). Concorrência coberta pontualmente por tests/e2e/quote-to-sale-concurrent*.spec.ts (não executam no CI, F1980).| cético: Confirmado: mesmos artefatos de F1966 — simulate-load fora da allowlist deploy.yml:144; scripts/load/k6-smoke.js:1-30 existe com alvo real e thresholds, mas pr-checks.yml:444-456 sai com exit 0 e aviso quando `K6_BASE_URL` (vars.K6_TARGET_BASE_URL) está vazio.

### F1983 · Infra de testes: src/test/setup.ts e test-utils.tsx (Vitest + Testing Library)

- **Tipo:** Teste
- **O que os docs afirmam:** Setup global do Vitest e utilitários de teste.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1570-1577`
- **O que falta:** Nenhuma evidência nova: doc continua desatualizado citando um arquivo removido há meses; setup.ts está íntegro.
- **Evidência:** src/test/setup.ts existe (1548 bytes; jest-dom, mock de @supabase/supabase-js, ResizeObserver/matchMedia, cleanup) e vitest.config.ts:13 `setupFiles: ['./src/test/setup.ts']`; src/test/test-utils.tsx NÃO existe (ls → No such file) — foi removido no commit 8a18a1263 (2026-03-05 'Refactor test assets cleanup', -41 linhas); docs/DOCUMENTACAO_SISTEMA.md:1573-1577 ainda o lista e docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:141 afirma erroneamente 'nunca existiu'. Nenhum substituto (find src -iname '_test-utils_' → 0).| cético: Confirmado: src/test/setup.ts existe (ls src/test/ lista setup.ts) e vitest.config.ts:13 `setupFiles: ['./src/test/setup.ts']`. src/test/test-utils.tsx NÃO existe (find não encontra; único resultado de 'test-utils' é supabase/functions/_shared/test-utils.ts, arquivo diferente). Confirmei a remoção: `git log --oneline -- src/test/test-utils.tsx` → commit 8a18a1263 'Refac…

### F1985 · Job E2E required (skips por !HAS_AUTH em pages-*.spec.ts)

- **Tipo:** Teste
- **O que os docs afirmam:** 172 skips por !HAS_AUTH em tests/e2e/pages-*.spec.ts; rodam só no job E2E, não required (última run da PR #240 cancelada antes do merge).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:82`
- **O que falta:** nada além do já apontado: habilitar o job em PR/push, configurar segredos no environment pr-preview e incluir no ci-gate.
- **Evidência:** tests/e2e/helpers/auth.ts:32 define HAS_AUTH; 182 ocorrências de HAS_AUTH em tests/e2e/pages-_.spec.ts (grep -c por arquivo: 29/17/27/13/13/21/16/4/32/10); job e2e em .github/workflows/pr-checks.yml:460-566 restrito a `if: github.event_name == 'workflow_dispatch'` (l.471), environment pr-preview, e NÃO consta em ci-gate.needs (l.711: lint-and-typecheck, test, build, instrucoes-agentes); nas runs recentes (44646906324, 43970155448) 'E2E Tests' = pulado. Projeto page-smoke roda pages-_.spec.ts (playwright.config.ts:67-70) só quando o job executa.| cético: Confirmado com precisão numérica: `grep -c HAS_AUTH tests/e2e/pages-*.spec.ts` deu exatamente 29/17/27/13/13/21/16/4/32/10, somando 182 — igual ao citado. tests/e2e/helpers/auth.ts:32 define `HAS_AUTH = Boolean(SUPABASE_URL && SUPABASE_ANON && SESSION_JSON && STORAGE_KEY)`. .github/workflows/pr-checks.yml:471 e :711 confirmam o job e2e r…

### F1986 · k6 smoke executa no CI

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 90 P: scripts/load/k6-smoke.js pulado sem K6_TARGET_BASE_URL.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:89`
- **O que falta:** Nenhuma evidência nova: variável K6_TARGET_BASE_URL continua indefinida (não consultável via gh CLI nesta sessão por restrição de proxy, mesma limitação do verificador original).
- **Evidência:** scripts/load/k6-smoke.js:1-30 (alvo real, thresholds) e npm run test:load; job k6-smoke em .github/workflows/pr-checks.yml:416-458 instala k6 v1.8.1 e em l.444-456 faz `exit 0` com ::warning:: quando K6_BASE_URL (vars.K6_TARGET_BASE_URL) está vazio; runs da main 44646906324 (5s) e 44617891245 (9s) indicam pulo — tempo insuficiente para rodar carga. Variável do repo não consultável (gh variable list → HTTP 403 via proxy).| cético: Confirmado por releitura: scripts/load/k6-smoke.js:1-30 (alvo real usyxfpqlsspldubptrdl.supabase.co, thresholds); .github/workflows/pr-checks.yml:444-456 faz `if [ -z "$K6_BASE_URL" ]; then ... echo '::warning::K6_TARGET_BASE_URL não definido...'; exit 0; fi`.

### F1996 · Plano 30/08 etapa 63 (P063): Corrigir os 28 testes Deno falhos

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 63 do plano de 100 etapas (auditoria 30/08; = P063 do handoff): Suíte determinística com mocks explícitos, separando ambiente de defeito real.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:727-727`
- **O que falta:** nada — minha tentativa de reprodução foi inconclusiva por bloqueio de rede do sandbox (deno.land inacessível), não por falha real da suíte.
- **Evidência:** 93 arquivos _\_test.ts/_.test.ts em supabase/functions; suíte integrada ao CI em dois tiers via scripts/deno-test-suite.mjs:1-20 (unit self-contained reprova; live pula sem secrets) e .github/workflows/pr-checks.yml:367,370 (job `Edge Functions Tests (deno)`); tests/deno-live-tests.json com 9 suítes live. Porém o job está VERMELHO no último push em main (run 44646906324, 20/11 00:34): `process-race-event: OPTIONS returns CORS ... FAILED` e `race-commentary: OPTIONS CORS ... FAILED` (supabase/functions/process-race-event/index_test.ts, race-commentary/index_test.ts); run anterior 44617891245 verde. Handoff ainda marca `[ ] P063` (docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:369). Deno não instalado neste ambiente — não reproduzido localmente.| cético: Tentei reexecutar `node scripts/deno-test-suite.mjs` localmente e obtive 'unit: 24 ok / 60 falhas', mas ao investigar…

### F1997 · Plano 30/08 etapa 81 (P081): Elevar cobertura unitária nos fluxos P0/P1

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 81 do plano de 100 etapas (auditoria 30/08; = P081 do handoff): Testes de autorização, cálculo, persistência e falha externa.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:751-751`
- **O que falta:** Mantém-se: cobertura ainda concentrada em poucos módulos com piso definido; maioria do código (services/, bi/, race/) com cobertura baixa/zero.
- **Evidência:** Infra existe: ratchet global (scripts/check-coverage-ratchet.mjs, pr-checks.yml:283) e escada por módulo (coverage-ladder-baseline.json com 9 prefixos; pr-checks.yml:288). Cobertura real medida localmente: lines 8,73% (baseline 4,64%). Não há definição nem relatório de cobertura dos "fluxos P0/P1": `grep -rn 'P0/P1' docs` só retorna o plano/handoff e docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:172 (`\| 81| Cobertura dos fluxos P0/P1 \| P \| piso global 3,99%`); coverage-ladder-baseline.json tem `src/lib/race/: 0`; handoff `[ ] P081` (HANDOFF_CLINE...:397). \| cético: scripts/check-coverage-ladder.mjs lê `modules` de um baseline e aplica pisos por prefixo de caminho (check-coverage-ladder.mjs:36,61); reexecutando test:coverage no HEAD atual a cobertura total ficou em 8.73% linhas / 6.97% branches — baixa, confirmando a lacuna ampla relatada (serviços/bi/race …

### F1998 · Plano 30/08 etapa 83 (P083): Triar 483 testes Playwright e estabilizar smoke crítico

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 83 do plano de 100 etapas (auditoria 30/08; = P083 do handoff): Smoke verde e backlog nominal para skips/falhas.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:753-753`
- **O que falta:** Confirmar execução real e verde do smoke crítico Playwright via workflow_dispatch manual — hoje o job simplesmente não roda no fluxo normal de CI.
- **Evidência:** `npx playwright test --list` em HEAD: `Total: 530 tests in 48 files` (não mais 483/46). Smoke crítico quote→sale tem workflow próprio .github/workflows/quote-to-sale-e2e.yml:182 (`--project=quote-to-sale --workers=1`) com 3 últimos runs `success` (43603690837, 43435802928, 43427530170). Porém a suíte E2E geral (chromium-desktop, page-smoke, mobile) só roda por `workflow_dispatch` (pr-checks.yml:471 `if: github.event_name == 'workflow_dispatch'`) e aparece `skipped` nos runs de main 44646906324 e 44617891245; 224 ocorrências de `test.skip(` em tests/e2e; handoff `[ ] P083` (HANDOFF_CLINE...:399).| cético: .github/workflows/pr-checks.yml:471 confirma `if: github.event_name == 'workflow_dispatch'` no job 'E2E Tests' — ou seja, o job NUNCA roda em push/PR normal, só quando alguém dispara manualmente. Isso reforça (não refuta) o achado do verificador inicial de que o smoke crítico Playwright…

### F1999 · Plano 30/08 etapa 97 (P097): Testes de carga, concorrência e degradação

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 97 do plano de 100 etapas (auditoria 30/08; = P097 do handoff): Limites conhecidos para filas, RLS, Realtime, storage e APIs externas.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:770-770`
- **O que falta:** Testes reais de carga/concorrência/degradação cobrindo filas, RLS, Realtime, storage e APIs externas; decidir deploy ou remoção de simulate-load (hoje órfã, fora da allowlist de produção).
- **Evidência:** Existe scripts/load/k6-smoke.js (thresholds p95/erro; k6-smoke.js:1-30) e package.json:46 `test:load: k6 run scripts/load/k6-smoke.js`; job `k6 Load Smoke` em pr-checks.yml:416-458, mas no run 44617891245 o passo registrou `::warning::K6_TARGET_BASE_URL não definido — smoke de carga documentado, não executado` (exit 0 sem rodar). `ls tests/load` → não existe; `ls scripts/load-test*` → não existe; supabase/functions/simulate-load/index.ts existe mas `grep -w simulate-load .github/workflows/deploy.yml` → 0 (fora da allowlist, não deployada) e sem chamador em src (index.ts:24-26 admite 'Nenhum chamador existe no repo'). Nenhum relatório de carga versionado; handoff `[ ] P097` (HANDOFF_CLINE...:418). Testes de concorrência/RLS/Realtime/storage: ausentes.| cético: scripts/load/k6-smoke.js:52 só chama `http.get(${BASE_URL}/auth/v1/health)`; duração 30s (linha 38), threshold único p(95)<2500 (…

### F2000 · Playwright anônimo: 34 passam, 3 autenticados pulam

- **Tipo:** Teste
- **O que os docs afirmam:** Suíte Playwright anônima tem 37 testes: 34 passaram e 3 autenticados foram pulados.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:90-90`
- **O que falta:** Mesma lacuna do F1998: sem execução recente e automática do job E2E para reconfirmar a contagem.
- **Evidência:** tests/e2e/global-setup.ts:35-56 autentica com E2E_TEST_EMAIL/E2E_TEST_PASSWORD e persiste sessão; tests/e2e/helpers/auth.ts:32-38 `HAS_AUTH` + `skipReason()`; specs usam `test.skip(!HAS_AUTH, skipReason())` (224 ocorrências). No CI, pr-checks.yml:493-513 injeta os secrets (environment pr-preview) e falha se configuração parcial, mas o job e2e só roda com `workflow_dispatch` (pr-checks.yml:471) — `skipped` nos runs de main. Só quote-to-sale-e2e.yml:82-83,182 executa autenticado automaticamente (runs verdes).| cético: Confirmado: .github/workflows/pr-checks.yml:471 `if: github.event_name == 'workflow_dispatch'` — o job E2E só roda sob disparo manual, nunca em push/PR regular, então não há execução recente e automática para reconfirmar '34 passam/3 pulam'.

### F2009 · Script de simulação de carga (load testing)

- **Tipo:** Teste
- **O que os docs afirmam:** Script de Load Testing disponível para stress preventivo.
- **Fontes:** `docs/reports/AUDIT_REPORT.md:52-52`
- **O que falta:** nada (ver F1999 para a lacuna de abrangência do teste — cobre só 1-2 endpoints)
- **Evidência:** Script existe: scripts/load/k6-smoke.js (thresholds, alvo auth health + OPTIONS de edge functions; :1-30) e package.json:46 `test:load: k6 run scripts/load/k6-smoke.js`; job `k6 Load Smoke` em pr-checks.yml:416-458. Porém o job nunca executa k6: log do run 44617891245 → `##[warning]K6_TARGET_BASE_URL não definido — smoke de carga documentado, não executado`. `scripts/load-test*` e `tests/load` não existem (fachadas antigas removidas, k6-smoke.js:1-4); supabase/functions/simulate-load existe no repo mas fora da allowlist deploy.yml:144 (grep → 0) e sem chamador em src. k6 não instalado localmente — não executado aqui.| cético: scripts/load/k6-smoke.js existe; package.json:44 registra `test:load`. .github/workflows/pr-checks.yml:416-458 define job 'k6 Load Smoke' que instala k6 e executa o script.

### F2013 · Script npm run lint:complexity com teto 130 avisos

- **Tipo:** Teste
- **O que os docs afirmam:** Fechamento: lint:complexity 130 avisos, teto 130 (TECH_DEBT.md diz teto 126 — divergência).
- **Fontes:** `docs/prod-readiness.md:1044`
- **O que falta:** Reconciliar TECH_DEBT.md (126) e prod-readiness.md (130) com o teto/contagem real atual (131).
- **Evidência:** package.json:26 `lint:complexity ... --max-warnings 131` (não 130 nem 126); execução local: `✖ 131 problems (0 errors, 131 warnings)` exit 0 — exatamente no teto; gate em pr-checks.yml:119 e qa-exhaustive.yml:48. Docs divergem entre si e do código: docs/TECH_DEBT.md:10,21 diz teto 126 (meta -25/trimestre), docs/prod-readiness.md:1057 diz 130 avisos/teto 130. O teto subiu de 126→130→131 em vez de a dívida cair.| cético: Reexecutei `npm run lint:complexity` no HEAD atual: '✖ 131 problems (0 errors, 131 warnings)', exit 0 — bate com package.json:28 (`--max-warnings 131`). Confirmei docs/TECH_DEBT.md:10,21 citando teto 126 — divergência real entre docs (126) e package.json/execução real (131), como já apontado.

### F2018 · Script scripts/inventario/gerar-rotas.mjs --check (inventário de rotas em dia)

- **Tipo:** Teste
- **O que os docs afirmam:** O script confere que inventario/estado/rotas.json está em dia, sem imports quebrados nem rota sem arquivo (0 problemas).
- **Fontes:** `docs/prod-readiness.md:30`
- **O que falta:** Regenerar e commitar inventario/estado/rotas.json. Adicionar o `--check` ao CI de PR.
- **Evidência:** scripts/inventario/gerar-rotas.mjs:322-329 implementa `--check` (compara bytes com inventario/estado/rotas.json, exit 1 se diferente). Execução em main (HEAD 19/11): `inventario/estado/rotas.json desatualizado: rode node scripts/inventario/gerar-rotas.mjs` → exit 1. Regeneração: `179 URLs, 173 paginas, 169 itens de menu, 821 hooks, 0 problemas` (commitado tem hooks_distintos 789, arquivos_lidos 3; diff 718+/91-). Último commit do JSON: ef8074050 (04/11); AppRoutes.tsx mudou depois (89aacaff8 e seguintes). Nenhum workflow roda `--check` (grep `gerar-rotas` em .github/workflows → só inventario-estado-semanal.yml:74, que regenera semanalmente). scripts/ci/inventario-rotas.unit.mjs:170-175 passa porque compara só a estrutura de URLs, não hooks.| cético: Confirmado: rodei `node scripts/inventario/gerar-rotas.mjs --check` e a saída foi 'inventario/estado/rotas.json desatualizado: rode node sc…

### F2019 · Scripts ci/*.unit.mjs de contexto (ai-context-generator, contexto-indice, contexto-publicacao, inventario-banco, inventario-mudou, inventario-rotas, regras-neg…

- **Tipo:** Teste
- **O que os docs afirmam:** Suites unit chamadas por contexto-testes.yml.
- **Fontes:** `docs/AUTOMACAO_LOCAL.md:61-73`
- **O que falta:** Corrigir a asserção em scripts/ci/contexto-indice.unit.mjs para aceitar o sufixo '(coleta ... UTC)'.
- **Evidência:** Os 9 arquivos existem em scripts/ci/ (ai-context-generator, contexto-indice, contexto-publicacao, inventario-banco, inventario-mudou, inventario-rotas, regras-negocio, supabase-snapshot, types-sync .unit.mjs) e .github/workflows/contexto-testes.yml:67-77 executa todos com `node --test` (gatilho pull_request/push em main por paths, :8-33). Execução local em main: `# tests 122 / pass 121 / fail 1` → scripts/ci/contexto-indice.unit.mjs:28-31 falha: regex `/\\| ok ·d+ min atrás \\|/` não casa com a saída `ok · 0 min atrás (coleta 2026-11-20 12:02 UTC)` gerada por scripts/regras_negocio/indice.py:206-207 (sufixo introduzido em 25f595037 PR #566, 17/11; o teste não foi atualizado desde ef8074050, 04/11). \| cético: Os 9 arquivos existem em scripts/ci/ e .github/workflows/contexto-testes.yml:67-77 executa todos. Rodei `node --test scripts/ci/contexto-indice.unit.mjs`: deu '# pass 20 / # fail 1…

### F2021 · Simulação Graphify: Alias TS, import lazy e barrel → resolução correta ou pendência explícita

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Criar um teste de extração com fixture TS real (alias `@/` via tsconfig paths, `import()` lazy e barrel index.ts) que verifique, no grafo gerado, a resolução correta ou o nó external_reference/limitation.
- **Evidência:** A pendência explícita de import não resolvido existe e tem teste no CI. scripts/graphify/multigraph.mjs:3 define UNRESOLVED_IMPORT_RELATIONS ('imports','imports_from','dynamic_import','re_exports'); :30-41 materializa o alvo não resolvido como nó kind 'external_reference'; :118 trata dynamic_import como relação ambígua; :137 emite a limitation. Testes: multigraph.test.mjs:18-25 (import externo vira external_reference) e :27-38 (dynamic_import INFERRED dá limitations.length 1); graphify-utils.test.mjs:39-52 (unresolvedImports: 1) e :101-111 (re_exports preservado). Tudo roda no CI: package.json:48 graphify:test e pr-checks.yml:144. Os testes, porém, usam grafos sintéticos; nenhum parte de fonte TS real. `ls tests/graphify` dá diretório inexistente, e no grep de 'alias\|barrel' em scripts/graphify/*.test.mjs não há fixture com alias `@/` nem barrel.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2022 · Simulação Graphify: Arquivo renomeado ou excluído → nenhuma referência residual após atualização

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Adicionar um caso em graphify-local.unit.mjs: gerar o grafo, remover ou renomear um arquivo, rodar `ensure` e verificar que o nó antigo sumiu do graph.json. A inclusão no CI já existe.
- **Evidência:** Sem teste do cenário: grep -rniE 'renome\|rename\|exclu\|removid\|residual\|deleted' nos testes Graphify → só usos de fs.rename (scripts/graphify-local.unit.mjs:439-441). Mecanismo existe sem teste: .husky/post-commit (bloco graphify-hook) força rebuild completo quando há deleções (`git diff --diff-filter=D` → GRAPHIFY_FORCE=1, comentário 'Arquivos removidos/renomeados precisam de rebuild forcado'); scripts/graphify-local.unit.mjs:172-181 cobre só arquivo NOVO tornando snapshot stale, não remoção/renomeação.| cético: Continua sem teste de arquivo renomeado ou excluído: graphify-local.unit.mjs:172-181 cobre só arquivo novo, que torna o snapshot stale. Correção ao o_que_falta original: a suíte graphify-local.unit.mjs JÁ roda no CI, pelo caminho .github/workflows/automation-local.yml:45 (`node scripts/automation.mjs test`) → scripts/automation.mjs:639-653 (runTests) → scripts/automation.co…

### F2025 · Simulação Graphify: Credencial sintética em exemplo/documento → bloqueio de artefato e de envio externo

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Adicionar varredura de segredo em docs-index.mjs, com teste de credencial sintética em documento.
- **Evidência:** Bloqueio de artefato testado e no CI: scripts/graphify/extract-code-only.test.mjs:142-150 (erro sensível redigido `[REDACTED]`, nada publicado) e :153-160 (verify-output.mjs detecta `sbp_` após decodificar JSON e falha sem imprimir); scripts/graphify/graphify-utils.test.mjs:70-86 (findSecretSignals/redactSensitiveText/sanitizeMetadata); scripts/graphify/catalog-adapter.test.mjs:20-27 (gaps e Authorization redigidos). Rodam via `graphify:test` (package.json:48) em pr-checks.yml:144 e graphify.yml:50. Bloqueio de envio externo só em scripts/graphify-local.unit.mjs:310-320 (`offline:false` recusado) e :378-384 (segredo do processo pai não chega ao extrator) — suíte não executada por nenhum workflow/npm script (grep 'graphify-local' em .github package.json → só graphify.yml:51 que roda extract-code-only). 'Documento': scripts/graphify/docs-index.mjs não tem detecção de segredo (grep 'sens\|…

### F2026 · Simulação Graphify: Cron contém URL/segredo sensível → redação antes de persistir; nunca executar

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Adicionar um job com URL e token no command e verificar `[REDACTED]` no catálogo normalizado.
- **Evidência:** Redação existe: scripts/graphify/catalog-adapter.mjs:127-129 `command: safeText(job.command)` → :33-35 safeText usa redactSensitiveText (graphify-utils.mjs:44). Mas nenhum teste cobre cron com URL/segredo: scripts/graphify/catalog-adapter.test.mjs:15 usa job com `command: 'select cron_job()'` (sem segredo) e não asserta redação do command. 'Nunca executar': adaptador só normaliza JSON (catalog-adapter.mjs:205), sem caminho de execução. Snapshot real de crons (contexto/supabase/cron.md) não é consumido por scripts/graphify.| cético: A redação existe: catalog-adapter.mjs:129 aplica `command: safeText(job.command)` e :34 faz safeText chamar redactSensitiveText. O fixture catalog-adapter.test.mjs:15 usa `command: 'select cron_job()'`, sem segredo, e nenhum teste verifica a redação do command do cron.

### F2027 · Simulação Graphify: Duas funções homônimas em schemas diferentes → IDs e assinaturas distintos

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Adicionar sync_score em public e em private no fixture e verificar IDs distintos sem erro de duplicata.
- **Evidência:** IDs incluem schema+nome+assinatura: scripts/graphify/catalog-adapter.mjs:83-85 `objectId('function', `${schema}.${name}.${signature}`)`, duplicata lança erro em :27-28; teste scripts/graphify/catalog-adapter.test.mjs:26 asserta `function:public.sync_score.uuid`, mas a fixture tem uma única função (:12) — o cenário 'duas homônimas em schemas diferentes' não é exercitado.| cético: O ID inclui schema.nome.assinatura (catalog-adapter.mjs:85), mas o fixture tem uma única função (catalog-adapter.test.mjs:12) e o teste checa só um ID (:26). O cenário de duas homônimas não é exercitado.

### F2028 · Simulação Graphify: Duas worktrees e dois merges simultâneos → saídas isoladas; promoção por SHA

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Implementar e testar a promoção por SHA alvo com dois merges simultâneos.
- **Evidência:** Isolamento local testado em scripts/graphify-local.unit.mjs:265-278 (trava local, dono morto), :280 (lease global/flock), :222-229 (mudança de fonte impede promoção), :416-458 (descritor bloqueia troca concorrente) e scripts/graphify/extract-code-only.test.mjs:107-113 (escopo mutado → não publica, no CI). 'Promoção ordenada por SHA' não existe: .github/workflows/graphify.yml:31-51 não promove artefato algum; scripts/graphify-local.unit.mjs não roda em nenhum workflow (grep 'graphify-local' em .github → só graphify.yml:51, outro script).| cético: O isolamento local tem teste (graphify-local.unit.mjs:230-237, mudança de fonte impede promoção; locks em :265-289). Correção: essa suíte JÁ roda no CI (automation-local.yml:45 → automation.config.json:10). Promoção ordenada por SHA não existe: graphify.yml:51 gera um smoke em .graphify-local/ci-smoke e não promove nada.

### F2029 · Simulação Graphify: Falha de parser no meio do lote → cobertura parcial explícita; cache não marca sucesso

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Definir e testar um relatório de cobertura parcial para falha de parser no meio do lote.
- **Evidência:** 'Cache não marca sucesso' coberto: scripts/graphify/extract-code-only.test.mjs:142-150 (GRAPHIFY_FIXTURE_ERROR → status ≠ 0, saída não criada; no CI via graphify:test) e scripts/graphify-local.unit.mjs:212-220 (grafo inválido não substitui snapshot anterior), :291-309 (timeout não deixa grafo parcial). 'Cobertura parcial explícita' por falha de parser no meio do lote não é testada: grep -rniE 'parser\|parcial\|cobertura' nos testes → só 'destino incompleto' (:134), 'corpus parcial' (graphify-local.unit:243) e timeout; o wrapper falha fechado (extract-code-only.mjs:92-94) em vez de publicar cobertura parcial.| cético: 'Cache não marca sucesso' tem teste: graphify-local.unit.mjs:212-220 (grafo inválido não substitui o anterior) e :291-300 (timeout sem grafo parcial), ambos no CI via automation-local.yml:45. 'Cobertura parcial explícita' para falha de parser no meio do lote não tem teste n…

### F2032 · Simulação Graphify: MCP aponta para outro banco ou retorna 403 → coleta bloqueada, sem fallback

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Criar o coletor RO e testar 403/erro de conexão → coleta bloqueada, sem fallback.
- **Evidência:** 'Outro banco' coberto: scripts/graphify/catalog-adapter.test.mjs:37-41 recusa projectRef divergente, sessão não read-only e linhas (catalog-adapter.mjs:69-70), no CI via graphify:test. '403 do MCP' não é testável: não existe coletor MCP em scripts/graphify (grep -rniE '403\|MCP\|project_ref' → 0); docs/graphify/README.md:47 confirma que o adaptador só aceita exportação de metadados produzida fora da CLI.| cético: 'Outro banco' tem teste: catalog-adapter.test.mjs:37-41 recusa projectRef divergente, sessão não read-only e linhas de negócio. O caso '403 do MCP' não é testável porque não existe coletor MCP em scripts/graphify (o grep de '403\|MCP' dá 0).

### F2035 · Simulação Graphify: Relatório antigo com grafo ausente → aviso, sem inventar resposta

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Fixture com GRAPH_REPORT.md antigo e sem graph.json, verificando aviso de indisponibilidade em vez de resposta baseada no relatório.
- **Evidência:** scripts/graphify-local.unit.mjs:128-131 `status` sem grafo → `missing_graph`; :148-160 query/path/explain verificam freshness antes de responder (regeneram em vez de usar grafo velho); :172-181 snapshot `stale`. Suíte passa localmente (26/26) mas não é executada por nenhum workflow nem npm script (package.json:48 `graphify:test` cobre só scripts/graphify/*.test.mjs; grep 'graphify-local' em .github → só graphify.yml:51 com outro script).| cético: Correção à evidência original: a suíte JÁ roda no CI (automation-local.yml:45 → automation.config.json:10); rodei localmente, 26/26 pass. O teste cobre grafo ausente → status 'missing_graph' (graphify-local.unit.mjs:130), e query/path regeneram em vez de responder com grafo velho (:148-156). A parte 'relatório antigo' não é modelada: `grep -n GRAPH_REPORT scripts/graphify-local.mjs scripts/graphify-local.unit.mjs` → 0 resultados. Nenhum fixture…

### F2036 · Simulação Graphify: RLS/default ACL visível parcialmente → "não observado" em vez de conclusão

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de teste planejado antes do rollout; o doc afirma que é desenho de testes, não resultado executado.
- **Fontes:** `docs/planos/PLANO_GRAPHIFY_50_ETAPAS_2026-09-11.md:456-480`
- **O que falta:** Em scripts/graphify/catalog-adapter.mjs:59-62, devolver null (não observado) quando grants, defaultGrants ou policies estiverem ausentes, e verificar isso no teste da tabela parcial em catalog-adapter.test.mjs:30-33.
- **Evidência:** Só o RLS parcial vira 'não observado'. scripts/graphify/catalog-adapter.mjs:20-22 observedBoolean devolve null, e catalog-adapter.test.mjs:30-33 confirma `rls.enabled === null` na tabela parcial. Para ACL o caso é outro: catalog-adapter.mjs:61 `grants: (table.grants ?? [])` e :62 `defaultGrants: (table.defaultGrants ?? [])` transformam ausência em `[]`, que não dá para distinguir de "observado sem privilégios" e que é uma conclusão, não 'não observado'. O grep de defaultGrants em scripts/graphify/*.mjs só encontra catalog-adapter.mjs:62, sem teste do estado ausente. A cobertura de ACL existe apenas no parser de migration: static-contracts.test.mjs:34-54 (ALTER DEFAULT PRIVILEGES vira lacuna 'privilégios/ACL'). Roda no CI: pr-checks.yml:144.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2040 · Smoke de produção (smoke-target-backend, prod-health-check)

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 99 P: scripts/smoke-target-backend.ts, runbook, scripts/prod-health-check.ts.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:98`
- **O que falta:** Job pós-deploy que rode `npm run smoke:target` com secrets TARGET_* e registre o resultado; reescrever scripts/prod-health-check.ts com createClient(process.env) e checagem real de storage, ou removê-lo.
- **Evidência:** scripts/smoke-target-backend.ts:1-60 (4 fases, exit 1 em falha) e docs/runbooks/smoke-target-backend.md:19-22 existem; package.json:46 `smoke:target`. Nenhum workflow chama o script: grep -rn 'smoke-target-backend\|smoke:target' .github/workflows/ → 0 resultados (docs/estado/12_INFRA_CI_TESTES.md:296 e G_infra_ci_integracoes.md:126 confirmam). scripts/prod-health-check.ts não roda: `npx tsx scripts/prod-health-check.ts` → TypeError em src/integrations/supabase/env.ts:5 (import.meta.env indefinido fora do Vite); além disso `storage:false` (linha 8) nunca é atualizado, logo o 'SYSTEM 10/10' (linha 24) é inalcançável; não há script npm para ele. Nenhum registro de execução assinada encontrado nos docs.| cético: Confirmado: scripts/smoke-target-backend.ts e docs/runbooks/smoke-target-backend.md existem; package.json:46 `smoke:target`. Nenhum workflow chama o script: `grep -rn 'smoke-target\…

### F2041 · Smoke Playwright de 16 rotas (runtime)

- **Tipo:** Teste
- **O que os docs afirmam:** 16 rotas públicas + protegidas testadas em modo signed_out validando redirect seguro.
- **Fontes:** `docs/reports/QA_ONDA_L_FINAL.md:15-39`
- **O que falta:** Fazer o job e2e (page-smoke) rodar de fato em PR interna ou por agendamento.
- **Evidência:** A rodada de 16 rotas foi manual no ambiente Lovable (docs/reports/QA_ONDA_L_FINAL.md:40-55, `LOVABLE_BROWSER_AUTH_STATUS=signed_out`); não existe spec com essas 16 rotas: tests/e2e/smoke.spec.ts tem só 2 testes (linhas 4 e 11). O repo cobre rotas via projeto `page-smoke` (playwright.config.ts:67-69, testMatch pages-_.spec.ts; tests/e2e/pages-navigation.spec.ts:34-36 valida redirect anônimo → /auth em 36 rotas). Porém esse projeto só roda no job `e2e` com `if: github.event_name == 'workflow_dispatch'` (.github/workflows/pr-checks.yml:470) e, nos últimos 40 runs do pr-checks (gh run list), o job `E2E Tests` nunca executou (run 44207386269 por dispatch: todos os jobs skipped exceto detect-changes/k6/CI Gate).| cético: Confirmado: tests/e2e/smoke.spec.ts tem só 2 `test(`; a cobertura de rotas fica no projeto page-smoke (playwright.config.ts:66-70, testMatch pages-_.spec.ts, 10 arquivos test…

### F2043 · sql-tests remoto com secret correto e cobertura ampliada

- **Tipo:** Teste
- **O que os docs afirmam:** pr-checks.yml:327-351 e scripts/run-sql-tests.sh:60-68 pulam porque o secret aponta ao ref errado; cobertura 45 de 406 tabelas.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:37,107`
- **O que falta:** Ampliar supabase/tests/*.sql para as tabelas críticas sem cobertura e definir um piso mínimo na matriz de cobertura.
- **Evidência:** Secret já funciona: job `sql-tests` (.github/workflows/pr-checks.yml:376-400, scripts/run-sql-tests.sh:50-98) executou de fato no run 44617891245 (main, 2026-11-19): log mostra `[sql-tests] remote — rls_test_suite.sql`, `canonical_post_migration_assertions.sql`, `canonical_role_simulation.sql`, `quote-to-sale-stress.sql` (NOTICE seq_before=46733 → seq_after=46783, duplicates=0) e `[sql-tests] ok`. Cobertura NÃO ampliada: `node scripts/sql-coverage-matrix.mjs` → 415 tabelas public, 46 tocadas, 369 sem referência (CI emite ::warning:: idêntico). Ref do banco no secret não verificável (mascarado); run-sql-tests.sh:53 só documenta usyxfpqlsspldubptrdl.| cético: Log do run 44617891245, job 'SQL Suites (static + remote)': `[sql-tests] ok`, então o job remoto roda e passa. A cobertura não foi ampliada (46 de 415 tabelas, segundo o verificador; não contestado).

### F2046 · Suíte de testes: fuzzing + Deno tests + Playwright E2E

- **Tipo:** Teste
- **O que os docs afirmam:** Testes 9/10: fuzzing, testes Deno de edge functions e E2E Playwright abrangentes.
- **Fontes:** `docs/reports/AUDIT_2026-07-13.md:18-18`
- **O que falta:** Rodar chromium-desktop, page-smoke e mobile em CI e fazer os 5 testes FORBIDDEN de quote-to-sale executarem.
- **Evidência:** Fuzz e Deno: existem e rodam no CI (pr-checks.yml:367-370; log run 44617891245 `unit: 84 ok / 0 falhas`, `live: 8 ok / 0 falhas / 1 puladas`). Playwright: 48 specs + playwright.config.ts; só o projeto quote-to-sale roda em PR (quote-to-sale-e2e.yml:4,106,182; run 43603690837 em 2026-11-14: 27 passed / 5 skipped). O job `e2e` geral (chromium-desktop, page-smoke, mobile) é `workflow_dispatch`-only (pr-checks.yml:470) e não executou em nenhum dos últimos 40 runs.| cético: Fuzz e Deno rodam no CI (run 44617891245). No Playwright, só o projeto quote-to-sale roda em PR (.github/workflows/quote-to-sale-e2e.yml:182), e nele os 5 testes FORBIDDEN se pulam em todo run (run 45888694315 de 26/11: `5 skipped`, `27 passed`). chromium-desktop, page-smoke e mobile ficam só no job gated por workflow_dispatch (pr-checks.yml:470, :558), que saiu skipped no run 44948678480.

### F2048 · Suite Deno completa: 573 testes, 28 falhando por legado/integração sem ambiente

- **Tipo:** Teste
- **O que os docs afirmam:** Doc: 545/573 testes Deno aprovados; 28 falham por dependência de ambiente.
- **Fontes:** `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_0_2026-08-26.md:17`
- **O que falta:** Trocar o `return` silencioso por `ignore`/skip explícito do Deno, ou por falha, em index.test.ts:306 e :335. Alinhar o secret SUPABASE_SERVICE_ROLE_KEY do CI com o da edge function de produção, para que os 2 testes E2E executem de verdade.
- **Evidência:** A partição unit/live existe: scripts/deno-test-suite.mjs:5-18 e tests/deno-live-tests.json:9-11 (cron-failure-alerter/index.test.ts está no manifesto live, com requer_service_role). Mas supabase/functions/cron-failure-alerter/index.test.ts:306-308 e :335-337 tratam o 401 com console.warn seguido de `return`, sem ignore/t.skip, e por isso o teste conta como aprovado. Confirmado no log do run 44686390684 (20/11/2026): 2 linhas 'E2E skip: cron-failure-alerter retornou 401 …' e depois `ok| 16 passed \| 0 failed`. `grep -rn 'console.warn(.*skip' supabase/functions --include='*test.ts'` → só essas 2 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2049 · Suíte Deno integrada de cron condicionada a credenciais do workflow

- **Tipo:** Teste
- **O que os docs afirmam:** Suíte Deno integrada de cron aprovada em typecheck; execução viva depende de credenciais isoladas do workflow.
- **Fontes:** `docs/execucao/HARDENING_CANONICO_2026-08-31.md:186-187`
- **O que falta:** Alinhar o secret SUPABASE_SERVICE_ROLE_KEY e fazer o 401 reprovar o teste ou marcá-lo como ignore explícito.
- **Evidência:** Suíte roda de verdade com credenciais: .github/workflows/cron-monitoring.yml:17-21 (schedule diário), :83-89 (deno test com SUPABASE_SERVICE_ROLE_KEY); run 44686390684 (2026-11-20): 'SERVICE_ROLE presente — rodando suite completa', testes fn_cron_* e guard-rails `ok`, `16 passed| 0 failed`. Porém os 2 testes E2E HTTP se auto-pulam com `return` e ficam verdes: supabase/functions/cron-failure-alerter/index.test.ts:306-308 e :335-337; log: 'E2E skip: cron-failure-alerter retornou 401 — SUPABASE_SERVICE_ROLE_KEY do CI diverge do ambiente da edge function'. Também no tier live do pr-checks (manifesto requer_service_role). \| cético: Confirmado: no run 44686390684, os 2 testes E2E logaram 'E2E skip: … retornou 401' e o resumo saiu `ok \| 16 passed \| 0 failed`. O auto-skip silencioso está em supabase/functions/cron-failure-alerter/index.test.ts:306-308 e :335-337.

### F2050 · Suíte Deno recursiva: 543 aprovados, 26 falhas por fixtures/credenciais

- **Tipo:** Teste
- **O que os docs afirmam:** Após correções, suíte Deno recursiva tem 26 falhas que dependem de fixtures/credenciais/Deno.serve no import; não foram mascaradas.
- **Fontes:** `docs/execucao/RECONCILIACAO_GITHUB_SUPABASE_2026-08-31.md:102-123`
- **O que falta:** Substituir os 2 `return` (index.test.ts:308 e :337) por skip/ignore explícito ou por falha, e corrigir o secret de service_role usado no CI.
- **Evidência:** O isolamento por tier está documentado: scripts/deno-test-suite.mjs:5-18 e tests/deno-live-tests.json:2 (`_doc`), com 9 suites e o motivo de cada uma. Porém a afirmação 'não foram mascaradas' falha em supabase/functions/cron-failure-alerter/index.test.ts:306-308 e :335-337: o 401 vira `return` depois do console.warn e o teste conta como aprovado. Log do run 44686390684: 2x 'E2E skip … 401' e `16 passed| 0 failed`.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2052 · Suíte E2E Playwright do fluxo crítico executada

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 35: rodar playwright do fluxo quote→sale e registrar gaps.
- **Fontes:** `docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md:116`
- **O que falta:** Criar uma segunda conta E2E sem privilégio de ownership, ou um seed via service_role no CI, para que os 5 cenários FORBIDDEN executem em vez de pular.
- **Evidência:** A infraestrutura existe: 23 arquivos tests/e2e/quote-to-sale*.spec.ts e o workflow .github/workflows/quote-to-sale-e2e.yml:3-23 (pull_request com filtro de paths, mais workflow_dispatch). Mas o critério 'executam (não skip) em CI autenticado' não é atendido. O log do run 45888694315 (26/11/2026) mostra 5 testes pulados (`-`): quote-to-sale-api-forbidden.spec.ts:75, quote-to-sale-error-payload-ui.spec.ts:114, quote-to-sale-forbidden.spec.ts:76, quote-to-sale-seq-no-advance.spec.ts:88 e quote-to-sale-validations.spec.ts:162, com resumo `5 skipped / 27 passed`. O próprio veredito inicial registra 27 passed / 5 skipped no run 43603690837. Os skips vêm de tests/e2e/quote-to-sale-api-forbidden.spec.ts:56,95, quote-to-sale-forbidden.spec.ts:57,86, quote-to-sale-error-payload-ui.spec.ts:132,151, quote-to-sale-seq-no-advance.spec.ts:101,114 e quote-to-sale-validations.spec.ts:174: a sessão E2E t…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2053 · Suite E2E Playwright em tests/e2e/

- **Tipo:** Teste
- **O que os docs afirmam:** Testes end-to-end com Playwright.
- **Fontes:** `docs/FEATURE_SUMMARY.md:94-94`
- **O que falta:** Rodar chromium-desktop, page-smoke e mobile em CI, via PR interna ou agendamento.
- **Evidência:** 48 specs em tests/e2e/, playwright.config.ts (testDir tests/e2e, 5 projetos), package.json:25 `test:e2e`. Em CI só o projeto quote-to-sale executa (quote-to-sale-e2e.yml, run 43603690837 success). Os projetos chromium-desktop, page-smoke e mobile-* (22 specs restantes) estão no job `e2e` de pr-checks.yml:460-558 gated por `if: github.event_name == 'workflow_dispatch'` (:470) e nunca executaram nos últimos 40 runs (inclusive o dispatch 44207386269, em que `E2E Tests=skipped`).| cético: Confirmado: pr-checks.yml:470 `if: github.event_name == 'workflow_dispatch'`, e o job E2E Tests saiu skipped até no dispatch 44948678480 (21/11). O único Playwright em PR é quote-to-sale (quote-to-sale-e2e.yml:182), com 5 skips em todo run (run 45888694315).

### F2054 · Suíte E2E total de 483 testes dependente de env ausente no CI

- **Tipo:** Teste
- **O que os docs afirmam:** 483 testes em 46 arquivos; caminhos autenticados dependem de variáveis de ambiente ausentes no CI e são pulados.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:91-91`
- **O que falta:** Executar o job e2e com as credenciais existentes e eliminar os 5 skips de FORBIDDEN com uma conta sem privilégio.
- **Evidência:** Credenciais estão definidas: pr-checks.yml:495-496,525-526,552-553 e quote-to-sale-e2e.yml:82-83,124-125 usam secrets E2E_TEST_EMAIL/E2E_TEST_PASSWORD; o precheck passou e os testes autenticados de quote-to-sale rodaram (run 43603690837: 27 passed / 5 skipped). Mas 40 dos 48 specs têm `test.skip(...)` condicional (ex.: rls-authorization-edge-cases.spec.ts:42, sales-markup-rls-salesperson.spec.ts:53,81) e só rodam no job `e2e` (pr-checks.yml:470, workflow_dispatch-only), que nunca executou. Contagem atual: 256 `test(` em 48 arquivos (não 483/46).| cético: Confirmado: o job e2e completo nunca executou (pr-checks.yml:470; run 44948678480 com E2E Tests skipped). Mesmo com as credenciais E2E válidas no quote-to-sale, 5 testes autenticados de FORBIDDEN são pulados em todo run (run 45888694315: `5 skipped`).

### F5374 · Teste fn-cleanup-webhook-dedupe-privileges.test.ts (2 afirmações nos docs)

- **Tipo:** Teste
- **O que os docs afirmam:** Único teste automatizado do privilégio service_role sobre fn_cleanup_webhook_dedupe; canRun depende de VITE_SUPABASE_URL/VITE_SUPABASE_PUBLISHABLE_KEY (linhas 11-23), nunca injetadas no vitest em CI → suíte pulada, job verde.| src/test/security/fn-cleanup-webhook-dedupe-privileges.test.ts:13-44 com describe.skipIf(!canRun), canRun=false no CI.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:125,158,210`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:83`
- **O que falta:** Job de integração que rode este arquivo no vitest com VITE_SUPABASE_URL/PUBLISHABLE_KEY reais.
- **Evidência:** src/test/security/fn-cleanup-webhook-dedupe-privileges.test.ts:13,22 — canRun = !VITE_SUPABASE_TEST_MODE && URL && KEY. vitest.config.ts:4-7,16-22 força VITE_SUPABASE_TEST_MODE='true' sem credenciais reais. Job 'Unit Tests' (pr-checks.yml:220-226) só define HUSKY; qa-exhaustive.yml não injeta VITE_SUPABASE_*; deploy.yml:88 roda test:coverage sem env (placeholder só no build, :92-93). Resultado: suíte sempre pulada no CI. A função existe no banco (cron.md:10, cron 6).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5375 · Teste index.test.ts (8 afirmações nos docs)

- **Tipo:** Teste
- **O que os docs afirmam:** Teste Deno da edge function create-stagnant-tasks identificado.| Linhas 10-14: VITE_SUPABASE_URL! e TEST_USER_ACCESS_TOKEN ?? "" — cenários autenticados degradam em silêncio; teste sem runner em CI. \| supabase/functions/forecast-narrative/index.test.ts:76-177: 7 cenários ignore: !USER_TOKEN; secrets não existem. \| check-v4-callback-alerts, create-stagnant-tasks, cron-failure-alerter/dead-letter-rbac, forecast-narrative, notify-v4-quote-status, process-race-event, race-commentary, receive-quote-sync, start-race-season têm index.test.ts contra ambiente vivo sem runner. \| Linhas 19-20: non-null assertion; sem env a URL vira "undefined/rest/v1/rpc/…" e o fetch lança. \| index.test.ts cobre G…
- **Fontes:** `docs/reports/BACKEND_ANALYSIS_REPORT.md:680-680`, `docs/estado/12_INFRA_CI_TESTES.md:212,242`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:84`, `docs/estado/12_INFRA_CI_TESTES.md:159,242`, `docs/estado/12_INFRA_CI_TESTES.md:211`, `docs/SECURITY_HARDENING.md:91-97` e mais 2
- **O que falta:** Testes para webauthn, helpdesk-sync, external-db-bridge, receive-quote-webhook, twilio-_, elevenlabs-_ e bitrix24-*; tier live depende de TEST_USER_ACCESS_TOKEN/secrets (NÃO VERIFICADO).
- **Evidência:** Existem index.test.ts em create-stagnant-tasks, forecast-narrative, check-v4-callback-alerts, notify-v4-quote-status, cron-failure-alerter (+dead-letter-rbac.test.ts), receive-quote-sync (+security_test.ts); process-race-event, race-commentary, start-race-season têm index_test.ts; inbound-email-webhook tem contract_test.ts. Runner existe (pr-checks.yml:330,367,370; scripts/deno-test-suite.mjs). Ausentes (ls| grep -i test → vazio): webauthn, helpdesk-sync, external-db-bridge, receive-quote-webhook, twilio-call-status, twilio-call-twiml, twilio-click-to-call, elevenlabs-stt/tts/voice, bitrix24-oauth/sync.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5376 · Teste rls-scope-salesperson.spec.ts (2 afirmações nos docs)

- **Tipo:** Teste
- **O que os docs afirmam:** Salesperson não lê/escreve linhas de terceiros.| OK.
- **Fontes:** `docs/RLS_MATRIX.md:6-7`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:396`
- **O que falta:** Rodar os specs de RLS em um workflow que execute de fato (PR ou agendado) com as credenciais E2E. Hoje não há prova de que passam.
- **Evidência:** Os specs existem: tests/e2e/rls-scope-salesperson.spec.ts:186-187 (test.skip(!HAS_AUTH)), tests/e2e/sales-markup-rls-salesperson.spec.ts, tests/e2e/rls-authorization-edge-cases.spec.ts e src/hooks/rolePermissions.test.ts. Mas o único Playwright que pegaria esses specs (.github/workflows/pr-checks.yml:558) está em job com `if: github.event_name == 'workflow_dispatch'` (pr-checks.yml:471). No run de dispatch 44948678480 o job 'E2E Tests' ficou skipped (gh api runs/44948678480/jobs). `grep -rn 'rls-scope\|rls-authorization' .github/workflows` → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2064 · Testes de autorização não se auto-pulam

- **Tipo:** Teste
- **O que os docs afirmam:** 8 testes de autorização se auto-pulam; credenciais de CI inválidas desligam suítes live.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:139`
- **O que falta:** Criar um secret de conta E2E sem privilégio (ou seed por service_role) e transformar esses skips em falha no CI; rodar o job e2e chromium-desktop.
- **Evidência:** Os testes de autorização continuam se auto-pulando: tests/e2e/rls-authorization-edge-cases.spec.ts:42 `test.skip(!HAS, ...)` (HAS = VITE_SUPABASE_URL && PUBLISHABLE_KEY, :14-16), security-definer-rpc-access.spec.ts:70 `test.skip(!HAS_PG|\| !HAS_HTTP)`, sales-markup-rls-salesperson.spec.ts:53,81 (skipReason em helpers/auth.ts:34-36). Esses specs pertencem ao projeto chromium-desktop, que só roda no job `e2e` de pr-checks.yml:470 (`workflow_dispatch` apenas) — nunca executado nos últimos 40 runs. Secrets E2E existem no repo (quote-to-sale autenticou com sucesso no run 43603690837), mas se a conta E2E é 'sem privilégio' não é verificável (segredo). \| cético: Confirmado e reforçado. Além dos specs chromium-desktop que nunca rodam (pr-checks.yml:470), os testes de autorização que rodam em CI se pulam em todo run: no run 45888694315 (26/11) os 5 cenários FORBIDDEN de quote-to-sale saem `-` (…

### F2065 · Testes Deno completos: 545 aprovados e 28 reprovados

- **Tipo:** Teste
- **O que os docs afirmam:** Testes Deno completos reprovados (545 ok / 28 falhas); testes compartilhados 95 ok / 1 falha.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:84-85`
- **O que falta:** Corrigir o teste ou a implementação de CORS do race-commentary e investigar a 2ª falha live, como já indicado.
- **Evidência:** Suíte Deno existe e roda em CI: .github/workflows/pr-checks.yml:335-370 (job deno-tests → node scripts/deno-test-suite.mjs --mode unit/live); scripts/deno-test-suite.mjs:1-24 (tiers unit/live); tests/deno-live-tests.json (manifesto live). Resultado real do último run em main (gh run 44646906324, 20/11/2026, job 'Edge Functions Tests (deno)'): 'unit: 84 ok / 0 falhas'; 'live: 6 ok / 2 falhas / 1 puladas por credencial' — falhas em supabase/functions/process-race-event/index_test.ts e supabase/functions/race-commentary/index_test.ts (teste 'OPTIONS returns CORS' FAILED contra a edge deployada), job concluído com failure. Execução local (npx deno 2.9.0): 24 ok / 60 falhas, todas as 60 por 'unsuccessful tunnel' ao baixar https://deno.land/std@0.224.0 (proxy), não por asserção. A contagem '545/28' é snapshot de 30/08 e não vale mais.| cético: scripts/deno-test-suite.mjs existe (commit 0be0c2…

### F2066 · Testes Deno por function (90 arquivos/31 dirs)

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 86 P; job deno-tests.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:85`
- **O que falta:** Criar testes para as pastas de edge function ainda sem *_test.ts.
- **Evidência:** find supabase/functions -name '_\_test.ts' -o -name '_.test.ts' → 93 arquivos em 32 diretórios (inclui _shared); 171 pastas de functions. Job deno-tests em .github/workflows/pr-checks.yml:335-370 executa toda a suíte via scripts/deno-test-suite.mjs; tier unit = 84 suites ok no run 44646906324 (main, 20/11/2026). Suíte está integrada ao CI, mas apenas ~31 functions têm teste próprio.| cético: find supabase/functions -maxdepth 1 -type d → 173 pastas (bate com o citado). find ... -name '_\_test.ts' -o -name '_.test.ts' \| dirs únicos → 32 pastas com teste (bate com o citado); contagem de arquivos ficou em 93 nesta leitura (vs 83 citado), diferença pequena que não altera o veredito: cobertura por function continua minoritária (~18% das pastas).

### F2073 · tests/e2e/global-setup.ts grava session.json e faz return silencioso sem credenciais

- **Tipo:** Teste
- **O que os docs afirmam:** global-setup.ts:62-73 escreve tests/e2e/.auth/session.json; linhas 41-49 fazem console.warn e return (não falham) quando faltam E2E_TEST_EMAIL/PASSWORD/URL/ANON/PROJECT_ID.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:83-84`
- **O que falta:** Trocar o console.warn+return por throw quando as credenciais forem obrigatórias no CI, como já indicado.
- **Evidência:** Comportamento descrito continua: tests/e2e/global-setup.ts:41-49 — se faltar E2E_TEST_EMAIL/PASSWORD/VITE_SUPABASE_URL/PUBLISHABLE_KEY/PROJECT_ID faz console.warn e `return` (não lança); :62-73 grava tests/e2e/.auth/session.json. Mitigação existe só no workflow: .github/workflows/pr-checks.yml:500-515 reprova (exit 1) com secrets parciais e pula com ::warning:: quando nenhum existe; :518-540 roda scripts/e2e-precheck.mjs e reprova credencial inválida.| cético: tests/e2e/global-setup.ts:41-49 — quando faltam E2E_TEST_EMAIL/PASSWORD/VITE_SUPABASE_URL/PUBLISHABLE_KEY/PROJECT_ID, faz console.warn e `return` (não throw); linhas 61-73 gravam session.json quando há credenciais. Código idêntico ao descrito.

### F2086 · 14 vulnerabilidades npm sanadas

- **Tipo:** Workflow CI
- **O que os docs afirmam:** P086 P: npm audit fora dos obrigatórios.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:176`
- **O que falta:** Mover security-audit para dentro de needs do ci-gate se o objetivo for bloquear merge em vulnerabilidade nova.
- **Evidência:** npm audit --omit=dev --audit-level=high (mesmo comando de .github/workflows/pr-checks.yml:217-218, job 'npm audit' fora dos required checks conforme comentário :192-195) → 'found 0 vulnerabilities', EXIT=0. npm audit completo (com devDependencies) → '6 moderate severity vulnerabilities' (glob 9.0.0-14.0.1 e minimatch 7.0.0-11.0.0 via workbox-build/vite-plugin-pwa e eslint/@eslint/config-array), EXIT=1; fix exige vite-plugin-pwa@1.1.0 (downgrade breaking).| cético: pr-checks.yml:195-218 define o job 'security-audit' (Security Audit, npm audit --omit=dev --audit-level=high) com needs: detect-changes — não aparece no needs do ci-gate (linha 711: [lint-and-typecheck, test, build, instrucoes-agentes]), confirmando que fica fora do gate obrigatório, como indicado.

### F3691 · actionlint, zizmor, dependency-review e CodeQL para actions

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Nenhum existe.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:59`
- **O que falta:** Workflow com actionlint; workflow que rode zizmor; incluir 'actions' nas linguagens do CodeQL (codeql.yml:41).
- **Evidência:** .github/workflows/dependency-review.yml:8-9,32-34 (dependency-review-action em pull_request para main, fail-on-severity high); .github/workflows/codeql.yml:16-17 (schedule '23 4 * * 1') mas codeql.yml:41 'languages: javascript-typescript' (sem 'actions'). actionlint ausente: grep -rln actionlint .github/workflows → 0 resultados. zizmor só em comentários de supressão (contexto.yml:310, inventario-estado-semanal.yml:43, types-sync.yml:143), nenhum workflow o executa.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2093 · Baseline Deno typecheck zerada (58 diagnósticos)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Etapa 43 P.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:47`
- **O que falta:** Corrigir os 53 diagnósticos da baseline e rodar --update-baseline até ficar [].
- **Evidência:** scripts/deno-typecheck-baseline.json: `diagnostics.length` = 53 (node -e) — baseline não está vazia (caiu de 58 para 53). Gate ratchet em pr-checks.yml:325-326.| cético: scripts/deno-typecheck-baseline.json: `diagnostics.length` = 53 (confirmado via node -e), não vazia. Gate ratchet confirmado em pr-checks.yml:318-325 (step 'Deno type-check (supabase/functions, ratchet)' chamando scripts/check-deno-types.mjs).

### F2094 · Branch protection clássica da main: 4 status checks, strict, sem force-push/deleção

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Exige Lint & Type Check, Unit Tests, Build Check, Edge Functions Lint (deno); strict:true; allow_force_pushes:false; allow_deletions:false; enforce_admins:false.
- **Fontes:** `docs/agentes/github-ci.md:18-23`
- **O que falta:** Ativar strict=true na proteção clássica ou corrigir a doc.
- **Evidência:** GET /repos/adm01-debug/Promo_Champions_V2.1/branches/main/protection (via MCP GitHub): contexts = ['Lint & Type Check','Unit Tests','Build Check','Edge Functions Lint (deno)'] ✓; allow_force_pushes=false ✓; allow_deletions=false ✓; enforce_admins=false ✓; MAS `required_status_checks.strict` = false, enquanto docs/agentes/github-ci.md:21 afirma `strict: true`. Ruleset 22148182: CI Gate, strict false, deletion+non_fast_forward.| cético: GET /repos/adm01-debug/Promo_Champions_V2.1/branches/main/protection (confirmado via MCP GitHub): contexts=['Lint & Type Check','Unit Tests','Build Check','Edge Functions Lint (deno)'] ✓, allow_force_pushes=false ✓, allow_deletions=false ✓, enforce_admins=false ✓, mas required_status_checks.strict=false — contradiz docs/agentes/github-ci.md:21 que afirma 'strict: true' na tabela de branch protection clássica (confirmado lendo o arquivo).

### F2095 · Bundle budget 2.423 KiB gzip em 414 chunks aprovado

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Bundle budget aprovado (2.423,0 KiB gzip em 414 chunks), mas chunks grandes como App e WinLoss não têm budget próprio.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:86-94`
- **O que falta:** Adicionar budget para chunks de página (App, WinLoss) ou teto genérico para chunks untracked.
- **Evidência:** Gate existe: pr-checks.yml:660 (ANALYZE_BUNDLE=1 npm run build) e :668 (node scripts/check-bundle-budget.mjs). Porém scripts/check-bundle-budget.mjs:18-42 só define budget para chunks `vendor-*` e `__entry__`; chunks sem bucket caem em `bucketFor` → null e são marcados '⚪ untracked' (linhas 89-91) sem nunca reprovar. Nenhuma entrada para App/WinLoss (grep WinLoss em scripts/check-bundle-budget.mjs e vite.config.ts → 0).| cético: scripts/check-bundle-budget.mjs:18-39 (BUDGETS_KB) só lista chunks vendor-* e **entry**; função bucketFor (linhas 60-67) devolve null para qualquer outro chunk, e o loop de validação (linhas 81-90) marca null como '⚪ untracked' sem nunca adicionar a failures — nenhuma entrada para App/WinLoss. Gate chamado em pr-checks.yml:668 ('Enforce per-chunk bundle budget').

### F2096 · Bundler do CI classifica erros TypeScript das Edges como warning

- **Tipo:** Workflow CI
- **O que os docs afirmam:** O bundler atual classifica erros TypeScript como warning e só falha por import; o CI pode aceitar as 38 quebras.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:293-293`
- **O que falta:** Zerar a baseline Deno e/ou tratar failureKind 'typecheck' como falha no bundler.
- **Evidência:** scripts/bundle-edge-functions.ts:36-39 e 83-94: `classifyFailure` devolve 'typecheck' para erros TS e só 'import' falha o CI (:157-174, legenda 't' = typecheck-only warning). Mitigação parcial: pr-checks.yml:325-326 roda scripts/check-deno-types.mjs, que reprova apenas diagnóstico FORA da baseline (53 erros tolerados, scripts/check-deno-types.mjs:118-151).| cético: scripts/bundle-edge-functions.ts: função classifyFailure (linha ~48) devolve 'typecheck' para erro TS puro e só retorna 'import' quando há falha de resolução; legenda confirmada no arquivo ('.'=ok, 'F'=import failure/falha CI, 't'=typecheck-only/warning). Mitigação real: pr-checks.yml roda check-deno-types.mjs com ratchet de 53 erros tolerados (baseline não-vazia, ver F2093).

### F2097 · Canal de alerta de falha de CI (SLACK_CI_WEBHOOK_URL / N8N)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** SLACK_CI_WEBHOOK_URL não existe; 5 workflows vermelhos todo dia sem aviso.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:139`
- **O que falta:** Criar os secrets N8N_ALERT_WEBHOOK_URL e/ou SLACK_CI_WEBHOOK_URL nas settings do repo.
- **Evidência:** Workflows existem: .github/workflows/ci-failure-alert.yml:8-39 (workflow_run em 19 workflows, branch main/tags) e :52-104 (POST para N8N_ALERT_WEBHOOK_URL); codeql.yml:61 e cron-monitoring.yml:109 usam SLACK_CI_WEBHOOK_URL. Porém a lista de secrets do repo (GitHub API, 10 secrets) NÃO contém N8N_ALERT_WEBHOOK_URL nem SLACK_CI_WEBHOOK_URL → step cai em 'não configurado — pulando alerta' (ci-failure-alert.yml:83-84; codeql.yml:68-69).| cético: Workflows confirmados: ci-failure-alert.yml:54,83-84,104 (N8N_ALERT_WEBHOOK_URL); codeql.yml:61,68-69,74, cron-monitoring.yml:109,116-117,122 e qa-exhaustive.yml:173,180-181,186 (SLACK_CI_WEBHOOK_URL), todos com fallback 'não configurado — pulando' quando o secret está vazio. Confirmado via GitHub API (github_list_actions_secrets, 12 secrets no total): nem N8N_ALERT_WEBHOOK_URL nem SLACK_CI_WEBHOOK_URL constam na lista.

### F2098 · check-deno-types bloqueia qualquer erro

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Etapa 44 P: ratchet (pr-checks.yml:276-277) bloqueia só erro novo.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:48`
- **O que falta:** Baseline vazia para o ratchet equivaler a bloquear qualquer erro.
- **Evidência:** scripts/check-deno-types.mjs:118-157: compara fingerprints com a baseline e só `process.exit(1)` quando há diagnóstico FORA dela (:141-151); 53 erros legados passam (scripts/deno-typecheck-baseline.json). Invocado em pr-checks.yml:325-326.| cético: Mesma evidência de F2093: baseline com 53 diagnósticos legados tolerados; scripts/check-deno-types.mjs só falha (process.exit(1)) para diagnóstico fora da baseline. Invocado em pr-checks.yml:324-325.

### F2099 · check:data-layer e check:domain-boundaries no CI

- **Tipo:** Workflow CI
- **O que os docs afirmam:** package.json:33-34 e scripts/baselines/*.txt (134 e 70 entradas); nenhum workflow chama.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:125`
- **O que falta:** Adicionar os dois `npm run check:*` como steps em pr-checks.yml.
- **Evidência:** Scripts existem: package.json `check:data-layer` → scripts/check-data-layer.mjs e `check:domain-boundaries` → scripts/check-domain-boundaries.mjs; scripts/baselines/ existe. `grep -rn 'check:data-layer\\|check:domain-boundaries\\|check-data-layer\\|check-domain-boundaries' .github/workflows/ .husky/` → 0 resultados: nenhum workflow nem hook chama.| cético: package.json:37-38 confirma scripts check:data-layer → scripts/check-data-layer.mjs e check:domain-boundaries → scripts/check-domain-boundaries.mjs (arquivos existem). `grep -rln 'check:data-layer\|check:domain-boundaries\|check-data-layer\|check-domain-boundaries' .github/workflows/ .husky/` → 0 resultados confirmados: nenhum workflow nem hook chama os scripts.

### F6362 · Checks 'Migrations Gate', 'Lint & Type Check' e 'Build Check' obrigatórios no PR Checks

- **Tipo:** Workflow CI
- **O que os docs afirmam:** pr-checks.yml inclui, entre outros, os jobs Migrations Gate, Lint & Type Check e Build Check, todos reportados como success nas sessões mais recentes.
- **Fontes:** `RELATORIO_CI.md:351-352`
- **O que falta:** tornar 'Migrations Gate' required na branch protection, ou documentar que é informativo.
- **Evidência:** Os 3 jobs existem (Migrations Gate:165, Lint & Type Check:88, Build Check:569). Mas required_status_checks.contexts da branch main (via API) = ['Lint & Type Check','Unit Tests','Build Check','Edge Functions Lint (deno)'] — Migrations Gate NÃO é obrigatório; o job interno ci-gate também só depende de [lint-and-typecheck,test,build,instrucoes-agentes].| cético: Confirmado via API github_get_branch_protection(main): required_status_checks.contexts = ['Lint & Type Check','Unit Tests','Build Check','Edge Functions Lint (deno)'] — 'Migrations Gate' NÃO está na lista de checks obrigatórios da branch main.

### F3692 · CI principal reprovado/bloqueado antes dos steps

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Execuções recentes do CI encerradas antes dos steps por orçamento/infraestrutura; E2E histórico 92 falharam, 382 pularam, 9 passaram.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:88-89`
- **O que falta:** E2E crítico executando (e verde) em main/PR de forma automática; hoje o job e2e só roda por workflow_dispatch (pr-checks.yml:468) e não há evidência de E2E verde na main.
- **Evidência:** O bloqueio 'antes dos steps' não se reproduz hoje: pr-checks.yml:8-12 roda em push:main e 'gh run list -w pr-checks.yml -b main -e push -L 5' → 5 execuções 'success' (46170328166 de 2026-11-28, 46166643535, 45915846195, 45912631645, 45904886856). Porém o E2E não roda automaticamente: job e2e em pr-checks.yml:460-468 tem "if: github.event_name == 'workflow_dispatch'" (nem em PR nem em push:main), e quote-to-sale-e2e.yml:3-5 só dispara em pull_request com paths.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2102 · Convenção: nunca editar migration histórica já aplicada

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Correções vão em arquivo novo; migration aplicada não é editada. Regra mecânica — NÃO verificada.
- **Fontes:** `docs/SCHEMA_CONVENTIONS.md:51`
- **O que falta:** Guard em scripts/check-migrations.mjs que falhe ao detectar modificação (não criação) de arquivo em supabase/migrations/.
- **Evidência:** Convenção documentada em docs/SCHEMA_CONVENTIONS.md:51, mas violada na prática e sem guard: `git log --diff-filter=M -- supabase/migrations/` mostra cf25752e7 (2026-11-17, +13 linhas em 20260715184427_…sql, versão que consta como aplicada em contexto/supabase/migrations.md), af22304fa (2026-10-18) editando 20260522130044, e 3 commits (2dd0eff12, 18aadd0f5, 8999bdec9) editando 20261014000002 — todas aplicadas. scripts/check-migrations.mjs:10-23 só valida ARQUIVOS NOVOS com --base; não reprova modificação de migration existente.| cético: `git log --diff-filter=M --oneline -- supabase/migrations/` confirmado: mostra cf25752e7, af22304fa, 8999bdec9, 18aadd0f5, 2dd0eff12 e outros commits que modificam migrations já existentes (ex.: 'fix(db): guarda products.active na migration 20261014000002', 'fix(db): cria _internal_secrets antes de usa-la na migration de 15/07') — exatamente os commits ci…

### F2103 · corsHeaders centralizado com lint que quebra build se duplicado

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Constraint enforça corsHeaders centralizado em _shared/cors.ts; lint quebra build se duplicado.
- **Fontes:** `docs/reports/BACKEND_DEEP_AUDIT_2026-07-11.md:156-158`
- **O que falta:** Criar lint que falhe quando index.ts define corsHeaders fora de _shared e migrar as 134 funções.
- **Evidência:** supabase/functions/_shared/cors.ts existe (4625 bytes), mas 134 edge functions definem `const corsHeaders =` próprio (grep -rln em supabase/functions/*/index.ts, ex.: personal-assistant-stream, semantic-search, analyze-conversation). Nenhum lint/teste: `grep -rln corsHeaders scripts/ tests/ supabase/tests/ .github/workflows/` → só scripts/ai-context/cenarios.mjs (gerador de contexto, não gate). A afirmação 'lint quebra build se duplicado' (docs/reports/BACKEND_DEEP_AUDIT_2026-07-11.md:156-158) não tem artefato.| cético: `grep -rl 'const corsHeaders' supabase/functions/*/index.ts \| wc -l` → 134 (confirmado); supabase/functions/_shared/cors.ts existe (4625 bytes); `grep -rln corsHeaders scripts/ tests/ supabase/tests/ .github/workflows/` → 0 resultados (nenhum lint/teste real).

### F2105 · D7: runs de push:main cancelados por grupo de concorrência

- **Tipo:** Workflow CI
- **O que os docs afirmam:** concurrency sem github.sha descarta run pendente anterior.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:16,124`
- **O que falta:** Incluir github.sha no group desses 6 workflows para push em main.
- **Evidência:** main.yml:27-29 já usa `group: ci-main-${{ github.sha }}` (D7 corrigido ali). Porém pr-checks.yml:21-23 (`group: ${{ github.workflow }}-${{ github.ref }}`, cancel-in-progress só em PR) e edge-functions-bundle.yml:29, edge-functions-request-id.yml:29, edge-functions-input-validation.yml:29, migrations-drift.yml:33, graphify.yml:27 mantêm group por ref em push:main — o GitHub só guarda 1 run pendente por grupo, cenário descrito em docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:16.| cético: Confirmado: main.yml:27-29 usa group: ci-main-${{ github.sha }} (corrigido); mas pr-checks.yml:21-23, edge-functions-bundle.yml:28-30, edge-functions-request-id.yml:28-30, edge-functions-input-validation.yml:28-30, migrations-drift.yml:32-34 e graphify.yml:26-28 usam group por ${{ github.ref }} sem sha, com cancel-in-progress só true em PR — em push:main um run anterior pendente pode ser descartado pelo gr…

### F2106 · debt:report, graphify:* e a11y:report no CI

- **Tipo:** Workflow CI
- **O que os docs afirmam:** package.json:37,46-53: scripts nunca chamados pelo CI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:127`
- **O que falta:** Workflow agendado para debt:report e a11y:report com upload-artifact.
- **Evidência:** graphify:test roda em pr-checks.yml:144 e graphify.yml:50 ✓; a11y-sweep.yml:57-60 roda axe sweep (equivalente a a11y:sweep) em PRs de UI ✓. `grep -rn 'debt:report\\|debt-report\\|a11y:report' .github/workflows/` → 0 resultados: debt:report (package.json → scripts/debt-report.mjs) nunca roda em CI e não há workflow agendado publicando artefato.| cético: Confirmado: `npm run graphify:test` roda em pr-checks.yml:144 e graphify.yml:50; a11y-sweep.yml roda Playwright a11y separadamente (linhas 24,66,72). `grep -rn 'debt:report\|debt-report\|a11y:report' .github/workflows/` → 0 resultados: esses dois scripts de package.json nunca são chamados por workflow.

### F2108 · Erros strict zerados (882 front, 58 Deno)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** 882 erros strict no front e 58 no Deno.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:292`
- **O que falta:** Zerar as duas baselines (882 front + 53 Deno) para então promover strict mode.
- **Evidência:** scripts/typecheck-baseline.json: `total: 882` (geradoEm 2026-10-01, tsconfig.strict.json) — não zerado; scripts/deno-typecheck-baseline.json: 53 diagnósticos. Gates ratchet em pr-checks.yml:133 (typecheck:baseline) e :326 (check-deno-types).| cético: Confirmado via node -e: scripts/typecheck-baseline.json.total = 882 (front, não zerado); scripts/deno-typecheck-baseline.json.diagnostics.length = 53 (Deno, não zerado — número real é 53, não 58, mas segue não-zero). Gates ratchet confirmados em pr-checks.yml (typecheck:baseline e check-deno-types).

### F2113 · Etapa 042 (CI): Workflow reutilizável .github/workflows/_notify.yml (workflow_call)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Chamado por cron-monitoring, qa-exhaustive e codeql em if: failure().
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:114`
- **O que falta:** Extrair .github/workflows/_notify.yml (workflow_call) e criar o secret para a notificação disparar.
- **Evidência:** `ls .github/workflows/_*` → 0; `grep -rln workflow_call .github/workflows/` → 0: _notify.yml não existe. A notificação existe inline e duplicada nos 3 workflows: cron-monitoring.yml:100-105, qa-exhaustive.yml:164-169, codeql.yml:52-57 (job notify-failure, if: failure()), todos dependentes de SLACK_CI_WEBHOOK_URL, que não está na lista de secrets do repo (GitHub API) → pulam.| cético: `ls .github/workflows/_notify.yml` → 'No such file or directory' (confirmado); `grep -rln workflow_call .github/workflows/` → 0 resultados. Notificação permanece inline e duplicada em cron-monitoring.yml, qa-exhaustive.yml e codeql.yml, todas dependentes de SLACK_CI_WEBHOOK_URL, que não existe nos secrets do repo (ver F2097).

### F2115 · Etapa 062 (CI): setup-node com cache-dependency-path e node-version-file .nvmrc

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Criar .nvmrc = 22.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:137`
- **O que falta:** Trocar node-version: '22' por node-version-file: '.nvmrc' nos 6 workflows restantes e decidir automation-local.yml (Node 24).
- **Evidência:** .nvmrc existe e está versionado com `22` (`git ls-files .nvmrc`; `cat .nvmrc` → 22). node-version-file: '.nvmrc' usado só em .github/workflows/contexto.yml:132, contexto-testes.yml:62, inventario-estado-semanal.yml:57, types-sync.yml:66 e :169. Os demais 20+ steps de setup-node continuam com node-version: '22' hardcoded (pr-checks.yml:81,104,182,210,235,394,483,583,614,652; deploy.yml:74; main.yml:45; graphify.yml:41; qa-exhaustive.yml:30; quote-to-sale-e2e.yml:48,73,114; a11y-sweep.yml:39) e automation-local.yml:35 usa '24'. cache-dependency-path: package-lock.json presente em 10 steps (graphify.yml:43, deploy.yml:76, pr-checks.yml:106,212,237,485,585,616,654, qa-exhaustive.yml:32).| cético: .nvmrc existe (22). `node-version-file: '.nvmrc'` confirmado em .github/workflows/contexto-testes.yml:62, contexto.yml:132, inventario-estado-semanal.yml:57, types-sync.yml:66 e :169 (lido diretame…

### F3693 · Etapa 082 (CI): Workflow migrations-check.yml validando versão crescente e cabeçalho

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Sem aplicar nada.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:163`
- **O que falta:** Validação de cabeçalho/comentário descritivo obrigatório nas migrations novas em scripts/check-migrations.mjs.
- **Evidência:** Sem arquivo migrations-check.yml, mas o gate existe como job: .github/workflows/pr-checks.yml:165-190 (migrations-gate roda 'node scripts/check-migrations.mjs --base origin/<base_ref>' em PR); scripts/check-migrations.mjs:4-16 valida nome, versões únicas, não-vazia, versão estritamente crescente em arquivo novo (linhas 10-12), RLS em CREATE TABLE e literais proibidos. Também em deploy.yml:106-111. Cabeçalho descritivo não é validado: grep -n -i 'cabe\\|header\\|coment' scripts/check-migrations.mjs → só a regra de migration vazia (linhas 8, 92).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3694 · Etapa 085 (CI): Workflow de rollback workflow_dispatch com function_name + git_sha

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Só se etapa 79 = a.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:166`
- **O que falta:** Input function_name para redeploy de uma única function numa SHA anterior; confirmar secret SUPABASE_ACCESS_TOKEN no environment production (NÃO VERIFICADO: 'gh secret list -e production' → HTTP 403 do proxy).
- **Evidência:** rollback-function.yml ausente (ls .github/workflows → não existe). Rollback possível via .github/workflows/deploy.yml:32-37 (workflow_dispatch com input 'ref' = branch/tag/SHA) + deploy.yml:124-125 (checkout da ref) + loop de deploy da allowlist (deploy.yml:144-150) — redeploya TODAS as 100 functions, sem input function_name; e o step sai com exit 0 se SUPABASE_ACCESS_TOKEN faltar (deploy.yml:135-138).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2116 · Etapa 086 (CI): Smoke pós-deploy com scripts/smoke-target-backend.ts via workflow_run

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Falha com alerta (etapa 41).
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:167`
- **O que falta:** Criar workflow on: workflow_run do Deploy Pipeline que rode npm run smoke:target com secrets e falhe/alerte em reprovação.
- **Evidência:** Script existe: scripts/smoke-target-backend.ts:1-14 (4 fases: conectividade, login, RLS, dados; exit 1 em falha) e package.json:46 `smoke:target`. Nenhum workflow o chama: `grep -rn smoke-target-backend .github/` → 0 resultados. O único workflow_run do repo é ci-failure-alert.yml:9 (alerta N8N), não smoke. deploy.yml:177-186 faz só um curl na function `health` que nunca falha (::warning::).| cético: package.json:46 `smoke:target: tsx scripts/smoke-target-backend.ts` confirmado; script existe em scripts/smoke-target-backend.ts. `grep -rn smoke-target-backend .github/` → 0 resultados confirmado (só aparece em scripts/automation.config.json e no próprio script). Único workflow_run real é ci-failure-alert.yml (alerta), não smoke pós-deploy — confirmado via grep -rln workflow_run.

### F2121 · Etapa 44 do plano: Tornar check de tipos bloqueante no CI

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Falhar por qualquer erro TS, sintaxe, import não versionado ou byte de controle. Saída esperada: teste negativo do workflow. Gate: nenhum.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:712-712`
- **O que falta:** Mover o check Deno para dentro do needs do ci-gate (hoje fora) para ser de fato bloqueante.
- **Evidência:** tsc bloqueante: pr-checks.yml:122 `npm run typecheck` no job lint-and-typecheck, que está no needs do ci-gate (pr-checks.yml:711). Deno: pr-checks.yml:329-331 roda `node scripts/check-deno-types.mjs` (ratchet por fingerprint, falha fechado — scripts/check-deno-types.mjs:3-16, baseline de 58 erros legados em scripts/deno-typecheck-baseline.json) dentro do job edge-functions-lint, que é declaradamente informativo e FORA do ci-gate (pr-checks.yml:708-711). Não há teste negativo do workflow: `grep -rn -i 'teste negativo\\|negative' .github/` → 0 resultados.| cético: Confirmado: typecheck (pr-checks.yml:122, job lint-and-typecheck) está no needs do ci-gate. check-deno-types.mjs roda dentro do job edge-functions-lint (pr-checks.yml:290-326), que o próprio comentário em pr-checks.yml:708-709 declara 'informativo — intencionalmente fora do gate'; portanto falha de tipos Deno não bloqueia merge.

### F2122 · Etapa 59: security-audit fora dos required checks, abrir issue automática quando falhar em main

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Observabilidade de audit.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:111`
- **O que falta:** Adicionar step que abra/atualize issue em falha do security-audit em push:main, no padrão de types-sync.yml.
- **Evidência:** security-audit fora dos required checks: pr-checks.yml:192-194 (comentário) e :704-711 (ci-gate não depende dele); job roda `npm audit --omit=dev --audit-level=high` (pr-checks.yml:217-218) também em push:main (pr-checks.yml:9-10). Issue automática: ausente — `grep -rn 'issues.create' .github/workflows/` só retorna types-sync.yml:135,207 (alerta de types). O que existe para falha em main é ci-failure-alert.yml:9-37 (workflow_run de 'PR Checks' em main) que faz POST para webhook N8N (`curl … $N8N_ALERT_WEBHOOK_URL`) e sai verde sem o secret.| cético: Confirmado: security-audit (pr-checks.yml:195) está fora do needs do ci-gate (pr-checks.yml:711, comentário :708-709 confirma 'informativo'). Nenhuma ocorrência de github.rest.issues.create associada a security-audit; as únicas chamadas issues.create/createComment do repo são em types-sync.yml:131-135 e :203-207 (alerta de types, não de secu…

### F2123 · Etapa 71: node-version-file: .nvmrc em vez de 22 hardcoded

- **Tipo:** Workflow CI
- **O que os docs afirmam:** .nvmrc existe com 22.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:131`
- **O que falta:** Substituir node-version: '22' por node-version-file: '.nvmrc' nos workflows restantes listados.
- **Evidência:** .nvmrc = 22 versionado. node-version-file: '.nvmrc' em contexto.yml:132, contexto-testes.yml:62, inventario-estado-semanal.yml:57, types-sync.yml:66,169. node-version: '22' hardcoded permanece em pr-checks.yml (10 steps: 81,104,182,210,235,394,483,583,614,652), deploy.yml:74, main.yml:45, graphify.yml:41, qa-exhaustive.yml:30, quote-to-sale-e2e.yml:48,73,114, a11y-sweep.yml:39; automation-local.yml:35 usa '24'.| cético: Mesma evidência de F2115, confirmada diretamente: .nvmrc=22 versionado; node-version-file usado só em 4 workflows (contexto.yml, contexto-testes.yml, inventario-estado-semanal.yml, types-sync.yml); node-version: '22' hardcoded permanece em pr-checks.yml, deploy.yml, main.yml, graphify.yml, quote-to-sale-e2e.yml, a11y-sweep.yml; automation-local.yml usa '24'.

### F2125 · Etapa 84 do plano: Executar E2E autenticado no CI

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Contas/fixtures isoladas, secrets protegidos e cleanup; falhar quando auth não estiver configurada. Saída esperada: fluxos críticos não pulados. Gate: ambiente de teste.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:764-764`
- **O que falta:** Habilitar o job e2e de pr-checks.yml também em pull_request internas; reprovar ausência total de secrets em push:main; isolar fixtures em projeto de teste.
- **Evidência:** E2E autenticado roda em CI para a suíte quote-to-sale: quote-to-sale-e2e.yml:3-24 (pull_request por paths) job e2e-quote-to-sale (:99-184) com environment pr-preview, secrets E2E_TEST_EMAIL/PASSWORD (:124-125), config parcial → exit 1 (:136-137), credencial inválida → exit 1 (:163), `npx playwright test --project=quote-to-sale --workers=1` (:182); run real 43603690837 (14/11/2026) com step 'Playwright — quote-to-sale specs=success'. Cleanup: tests/e2e/quote-to-sale-cleanup-contract.spec.ts; login em tests/e2e/global-setup.ts (playwright.config.ts:13). Porém o job e2e de pr-checks.yml (projects chromium-desktop, page-smoke, mobile — core-flows, pipeline-flows, pages-*.spec) só roda em `workflow_dispatch` (pr-checks.yml:471) e saiu 'skipped' no último push:main (run 44646906324); ausência total de secrets vira skip verde (pr-checks.yml:510-512), não falha; a suíte usa o projeto de produçã…

### F2126 · Etapa 87 do plano: Endurecer supply chain

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Resolver 15 vulnerabilidades, pin Deno/npm, SBOM, Dependabot e gitleaks em pre-receive/CI. Saída esperada: zero crítica/alta sem aceite. Gate: upgrades avaliados.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:767-767`
- **O que falta:** Adicionar gitleaks e geração de SBOM; tornar security-audit bloqueante ou documentar aceite formal.
- **Evidência:** Existe: .github/dependabot.yml:1-30 (npm semanal, grupos, labels); dependency-review.yml:1-12 (bloqueia dependência nova alta/crítica em PR); codeql.yml (push/PR main + cron semanal :17); npm audit --audit-level=high em pr-checks.yml:217-218 (job informativo, fora do ci-gate :708-711); actions pinadas por SHA em todos os workflows; Deno pinado v2.9.x (pr-checks.yml:308); verificação própria de segredos scripts/security/check-no-committed-service-role.ts via `npm run security:secrets` (pr-checks.yml:135). Ausente: `grep -rn -i 'gitleaks\\|sbom\\|cyclonedx\\|syft' .github/workflows/*.yml package.json` → 0 resultados; `ls .gitleaks.toml` → não existe. 'Zero crítica/alta sem aceite' não é verificável no repo (depende do advisory DB em tempo de execução).| cético: Confirmado: `grep -rni 'gitleaks\|sbom\|cyclonedx\|syft' .github/workflows/*.yml package.json` → 0 resultados; .gitleaks.toml não…

### F3695 · Etapa 93: auto-merge de patch/minor do Dependabot (dependabot/fetch-metadata)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Quando required checks passarem.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:161`
- **O que falta:** Adicionar dependabot/fetch-metadata e restringir o auto-merge a update-type patch/minor (hoje habilita também em major).
- **Evidência:** .github/workflows/dependabot-automerge.yml:27,34 (pull_request do dependabot[bot] → 'gh pr merge --auto --squash') e cron diário '30 11 * * *' (linha 15) com merge --auto (linha 66). Não usa dependabot/fetch-metadata nem filtra patch/minor: grep 'fetch-metadata\\|update-type\\|semver' no workflow → 0 resultados; .github/dependabot.yml também não tem ignore/update-types de major (grep 'update-types\\|ignore\\|major' → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3696 · Etapa 96: workflow de deploy das Edge Functions em push:main com Environment production e aprovação manual

- **Tipo:** Workflow CI
- **O que os docs afirmam:** supabase functions deploy só das alteradas; hoje deploy é manual.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:168`
- **O que falta:** Gatilho push:main com deploy só das functions alteradas (ou decisão documentada de manter manual); confirmar SUPABASE_ACCESS_TOKEN e required reviewers no environment production (NÃO VERIFICADO: API de environments → HTTP 403 do proxy).
- **Evidência:** .github/workflows/deploy.yml:119 'environment: production' e deploy.yml:148 'supabase functions deploy "$FN" --yes --project-ref usyxfpqlsspldubptrdl' por allowlist. Gatilho é workflow_dispatch/tag v* (deploy.yml:31-41), não push:main; deploya as 100 da allowlist, não só as alteradas; exit 0 sem SUPABASE_ACCESS_TOKEN (deploy.yml:135-138); required reviewers dependem de config do GitHub (comentário deploy.yml:9-11).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2128 · Etapa 97: smoke test pós-deploy (health das funções críticas e URL do Lovable)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Após o merge.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:169`
- **O que falta:** Incluir 'health' na allowlist ACTIVE ou apontar para function ativa; fazer o check falhar de fato; adicionar job pós-merge que valide a URL pública do frontend.
- **Evidência:** deploy.yml:177-186 tem step 'Post-deploy health check' com curl em https://usyxfpqlsspldubptrdl.supabase.co/functions/v1/health, mas: nunca falha (não-200 vira ::warning::, :185); a function `health` (supabase/functions/health/index.ts) NÃO está na allowlist ACTIVE de deploy.yml:144 nem aparece no snapshot de produção (grep em …/contexto/supabase/edge-functions.md → 0 resultados), logo o endpoint não existe em produção; deploy.yml dispara só por workflow_dispatch/tag (deploy.yml:31-40), não pós-merge; main.yml (post-merge, :20-22) não chama health nem URL do frontend; URL Vercel/Lovable não é testada em nenhum workflow (`grep -rn -i 'vercel.app\\|lovable' .github/workflows/` → 0). scripts/prod-health-check.ts importa src/integrations/supabase/client (código de browser), checa só DB/auth e não é chamado por workflow (`grep -rn prod-health-check .github/` → 0).| cético: Confirmado: deploy…

### F2130 · Etapa canônica 26/08 nº 84: Executar E2E autenticado no CI

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Etapa canônica 84 (plano 26/08, matriz de status 30/08, estado 🔒): contas/fixtures isoladas; falhar quando auth não configurada; segredos protegidos; limpeza das fixtures.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:244-244`
- **O que falta:** Habilitar o job e2e de pr-checks.yml em pull_request internas; isolar fixtures em ambiente de teste.
- **Evidência:** Mesmo achado de F2125: quote-to-sale-e2e.yml:99-184 roda Playwright autenticado em PRs internas (run 43603690837 verde com step Playwright executado), config parcial/inválida reprova (:136-137,:163), cleanup em tests/e2e/quote-to-sale-cleanup-contract.spec.ts. Mas o job e2e de pr-checks.yml (demais specs em tests/e2e/) só roda em workflow_dispatch (pr-checks.yml:471) e ficou 'skipped' no último push:main (run 44646906324); ausência total de secrets gera skip verde (pr-checks.yml:510-512); fixtures não isoladas — grava no banco de produção compartilhado (pr-checks.yml:554-557).| cético: Mesma lacuna de F2125 confirmada: job e2e geral de pr-checks.yml só roda com `if: github.event_name == 'workflow_dispatch'`, não em pull_request.

### F2131 · Etapa canônica 26/08 nº 89: Definir orçamentos de desempenho (chunks, LCP/INP/CLS, consultas, memória, PWA)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Etapa canônica 89 (plano 26/08, matriz de status 30/08, estado ⬜): gate de regressão; Lote 1 — não é "criar npm run ci".
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:249-249`
- **O que falta:** Incluir bundle-size (e lighthouse) no needs do ci-gate; adicionar métrica INP e orçamentos de consulta/memória/PWA.
- **Evidência:** Budgets versionados existem: .lighthouserc.json:10-21 (performance ≥0.45, FCP ≤5500ms, LCP ≤8500ms, CLS ≤0.1 como error; TBT/interactive como warn — sem INP) rodado em pr-checks.yml:598-634 (job lighthouse); scripts/check-bundle-budget.mjs:18-41 (teto gzip por chunk) rodado em pr-checks.yml:665 (job bundle-size) e qa-exhaustive.yml:96-97; vite.config.ts:132 chunkSizeWarningLimit 800. Porém lighthouse e bundle-size NÃO estão no needs do ci-gate (pr-checks.yml:711: lint-and-typecheck, test, build, instrucoes-agentes), logo não bloqueiam merge; ambos saíram 'skipped' em push:main (run 44646906324). Não há orçamento de consultas (SQL), memória ou PWA: `grep -rn -i 'budget' vite.config.ts` → 0; VitePWA configurado (vite.config.ts:12-17) sem limite medido.| cético: Confirmado .lighthouserc.json: assertions de performance/FCP/LCP/CLS como error, mas nenhuma menção a 'interactive-to-next-paint'…

### F2134 · Handoff P014: Fingerprint não secreto do projeto em pipelines e comandos

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Fila canônica do handoff (onda 2): Fingerprint não secreto do projeto em pipelines e comandos. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:295-295`
- **O que falta:** Adicionar checagem do ref usyxfpqlsspldubptrdl em requireSupabaseAdminEnv.ts, apply-migration.yml e contexto.yml.
- **Evidência:** Fingerprint do projeto verificado em alguns pontos: db-backup.yml:64-68 e db-probe.yml:39-43 abortam se SUPABASE_DB_URL não contiver usyxfpqlsspldubptrdl; scripts/e2e-precheck.mjs:49 deriva project_ref da URL e exporta para pr-checks.yml:551 e quote-to-sale-e2e.yml:176; types-sync.yml:44 PROJECT_REF fixo. Não verificado: scripts/lib/requireSupabaseAdminEnv.ts:1-58 exige SUPABASE_URL HTTPS + CONFIRM_SUPABASE_ADMIN_WRITE, mas não compara o ref do projeto (grep 'usyxfpqlsspldubptrdl' no arquivo → 0); apply-migration.yml:40,75-89 e contexto.yml:221-227 usam SUPABASE_DB_URL sem checar o ref (grep do ref nesses arquivos → 0); deploy.yml e migrations-drift.yml usam --project-ref fixo (deploy.yml:148,166; migrations-drift.yml:67) sem validar o secret contra ele.| cético: Confirmado: `grep -n usyxfpqlsspldubptrdl scripts/lib/requireSupabaseAdminEnv.ts` → 0 resultados (arquivo não verifica o ref …

### F2135 · Handoff P082: Corrigir configuração de ambiente do workflow E2E/CI

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Fila canônica do handoff (onda 9): Corrigir configuração de ambiente do workflow E2E/CI. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:398-398`
- **O que falta:** Definir ambiente de teste isolado para a suíte completa e habilitar o job e2e de pr-checks em pull_request.
- **Evidência:** Configuração de ambiente corrigida: environment pr-preview declarado em pr-checks.yml:472 e quote-to-sale-e2e.yml:66,107; .github/ENVIRONMENTS.md:3-41 fixa que pr-preview nunca recebe secrets e que os de E2E ficam no repositório; precheck de credenciais (scripts/e2e-precheck.mjs:1-20) com exit 1 em credencial inválida; E2E quote-to-sale verde em CI (run 43603690837, step Playwright executado). Mas o 'env de teste' é o projeto de produção usyxfpqlsspldubptrdl (pr-checks.yml:551; comentário em :554-557 sobre vendas reais no banco compartilhado), não um ambiente de teste separado, e o job e2e geral de pr-checks só roda manualmente (:471).| cético: Confirmado .github/ENVIRONMENTS.md:1-41 lido na íntegra: environment pr-preview é deliberadamente vazio de secrets por design em camadas (plataforma/workflow/aplicação), exatamente como a evidência original descreve. O job e2e geral de pr-checks.…

### F2137 · Handoff P087: Eliminar ciclos de chunks e impor orçamento a App e WinLoss

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Fila canônica do handoff (onda 9): Eliminar ciclos de chunks e impor orçamento a App e WinLoss. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:403-403`
- **O que falta:** Adicionar budget para o chunk WinLoss em check-bundle-budget.mjs; incluir bundle-size no needs do ci-gate.
- **Evidência:** Ciclos: .dependency-cruiser.cjs:15-25 regra no-circular severity error, executada por `npm run deps:check` (package.json:36) em pr-checks.yml:141 (job lint-and-typecheck, no ci-gate); vite.config.ts:160-162 e scripts/check-bundle-budget.mjs:36-39 documentam a fusão React/Radix/catch-all em `vendor` para eliminar o ciclo de tela branca. Orçamento: entry do App tem budget `__entry__: 90` KB (check-bundle-budget.mjs:41, detecção em :67-68), mas WinLoss não tem budget — `grep -n -i winloss vite.config.ts scripts/check-bundle-budget.mjs` → 0 resultados; chunks sem bucket ficam 'n/a' e nunca falham (check-bundle-budget.mjs:76-95). O job bundle-size (pr-checks.yml:636-666) não está no needs do ci-gate (:711) e saiu 'skipped' em push:main (run 44646906324).| cético: Confirmado: `grep -ni winloss vite.config.ts scripts/check-bundle-budget.mjs` → 0 resultados (nenhum budget específico para o chun…

### F2146 · Notificação de falha de CI (notify-failure com SLACK_CI_WEBHOOK_URL)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** notify-failure em pr-checks.yml:674-702, codeql.yml:44-66, cron-monitoring.yml:105-127, qa-exhaustive.yml:164-186 não tem efeito: secret SLACK_CI_WEBHOOK_URL não existe. db-backup, release-please, dependabot e pr-review-sla nem têm o job.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:39`
- **O que falta:** Configurar o secret SLACK_CI_WEBHOOK_URL e adicionar o job aos 5 workflows que não o têm.
- **Evidência:** Jobs existem: .github/workflows/pr-checks.yml:724-752, codeql.yml:52-74, cron-monitoring.yml:100-122, qa-exhaustive.yml:164-186 (todos `if [ -z "$SLACK_CI_WEBHOOK_URL" ]; then ... exit 0`). Além disso .github/workflows/ci-failure-alert.yml:8-40 cobre via workflow_run os 19 workflows (inclui DB Backup, Release Please, PR Review SLA, Dependabot Auto-merge) com N8N_ALERT_WEBHOOK_URL. Porém a lista real de Actions secrets do repo (API, 10 nomes: BACKUP_ENCRYPTION_KEY, E2E_TEST_EMAIL, E2E_TEST_PASSWORD, RESEND_API_KEY, SUPABASE_ACCESS_TOKEN, SUPABASE_DB_URL, SUPABASE_SERVICE_ROLE_KEY, VITE_SUPABASE_PROJECT_ID, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_URL) NÃO contém SLACK_CI_WEBHOOK_URL nem N8N_ALERT_WEBHOOK_URL. Run 44646906324 (main falhou) job 'Notify on failure' rodou e saiu verde sem enviar nada. Não existe .github/workflows/_notify.yml.| cético: Job notify-failure confirmado em pr-…

### F2147 · Notificação de falha de CI via Slack (if: failure())

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Doc aponta que crons semanais falham em silêncio; ação: step final curl no Slack webhook em if: failure().
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:138,143,217,575`
- **O que falta:** Configurar o secret para que o step já implementado produza notificação real.
- **Evidência:** Steps `if: failure()` existem nos workflows agendados: cron-monitoring.yml:100-122, qa-exhaustive.yml:164-186, codeql.yml:52-74, e ci-failure-alert.yml:8-40 cobre os demais (db-backup, migrations-drift, pr-review-sla...) por workflow_run em main. Secret SLACK_CI_WEBHOOK_URL / SLACK_WEBHOOK_URL / N8N_ALERT_WEBHOOK_URL ausente da lista real de Actions secrets (API), então o curl nunca executa (pr-checks.yml:746-749 exit 0).| cético: Mesmos arquivos (cron-monitoring.yml:100-122, qa-exhaustive.yml:164-186, codeql.yml:52-74) já têm o step condicional com curl ao Slack; código lido confirma que o step só loga aviso sem o secret, consistente com o veredito inicial.

### F2151 · persist-credentials: false e permissions: {} nos workflows

- **Tipo:** Workflow CI
- **O que os docs afirmam:** actions: write em vários workflows.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:60`
- **O que falta:** Aplicar persist-credentials: false nos demais workflows e revisar permissions mínimas onde actions: write está concedido.
- **Evidência:** Todos os 27 workflows declaram `permissions:` top-level (grep ^permissions: → 27/27), maioria `contents: read`. Porém `actions: write` permanece em pr-checks.yml:16, cron-monitoring.yml:25, edge-functions-bundle.yml:25, quote-to-sale-e2e.yml:27, inventario-estado-semanal.yml, types-sync.yml (6 arquivos); `contents: write` em dependabot-automerge.yml:19, dependabot-fix-lockfile.yml:16, release-please.yml:14. `persist-credentials: false` só em 6 workflows (automation-local, contexto-testes, contexto ×5, dependency-review, inventario-estado-semanal, types-sync ×2); pr-checks.yml tem 15 checkouts e nenhum persist-credentials: false; nenhum workflow usa `permissions: {}`.| cético: grep -rl 'persist-credentials: false' .github/workflows/*.yml retorna exatamente 6 arquivos (automation-local.yml, contexto-testes.yml, contexto.yml, dependency-review.yml, inventario-estado-semanal.yml, types-sync…

### F3697 · Pipeline deploy-db com approval e revogação de DDL manual

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Ação 8: workflow deploy-db com environment approval; revogar DDL manual (etapas 13, 16).
- **Fontes:** `docs/postmortems/2026-08-30_cron_outage.md:43-45,83`
- **O que falta:** Docs proibindo DDL manual (hoje AGENTS.md:64 a prescreve — decisão de negócio do dono) e pipeline como caminho único; approval em apply-migration.yml; secrets e required reviewers NÃO VERIFICADOS (API → 403).
- **Evidência:** Sem deploy-db.yml, mas deploy.yml:119 (environment production) + deploy.yml:157-167 ('supabase db push --linked', exit 0 sem SUPABASE_ACCESS_TOKEN/SUPABASE_DB_PASSWORD); apply-migration.yml:14-15,84 (workflow_dispatch aplicando via psql, sem environment de aprovação: grep environment apply-migration.yml → 0). A revogação de DDL manual não existe: AGENTS.md:64 prescreve o oposto ('Migrations: DDL direto com db_query no MCP').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2152 · Plano 30/08 etapa 14 (P014): Fingerprint não secreto do projeto em pipelines e comandos

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Etapa 14 do plano de 100 etapas (auditoria 30/08; = P014 do handoff): Adicionar fingerprint não secreto do projeto (ref) às pipelines e comandos operacionais; proteção contra execução no projeto errado.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:663-663`
- **O que falta:** Implementar guard real que compare o project ref do ambiente/API contra o esperado antes de scripts administrativos.
- **Evidência:** Fingerprint existe em parte dos pipelines: .github/workflows/db-backup.yml:64-68 (case _usyxfpqlsspldubptrdl_ senão exit 1), db-probe.yml:41-42 (idem), deploy.yml:148,166 (--project-ref fixo), types-sync.yml:44 PROJECT_REF, pr-checks.yml:551 project_ref derivado por scripts/e2e-precheck.mjs:47-49, scripts/inventario/gerar-banco.mjs:34 PROJETO_OFICIAL. Lacunas: apply-migration.yml (aplica DDL em produção via SUPABASE_DB_URL, linhas 40,75,84,89) não valida o ref da URL; scripts/lib/requireSupabaseAdminEnv.ts:49-57 valida só HTTPS + confirmação, sem checar project ref (grep usyxfpqlsspldubptrdl scripts/lib → 0).| cético: scripts/lib/requireSupabaseAdminEnv.ts lido por completo: só valida presença de SUPABASE_URL/SERVICE_ROLE_KEY, HTTPS e confirmação explícita de escrita (CONFIRM_SUPABASE_ADMIN_WRITE) — nenhuma checagem de fingerprint/ref do projeto. grep 'fingerprint' em scripts/ e .github…

### F2157 · pre-commit com typecheck/testes

- **Tipo:** Workflow CI
- **O que os docs afirmam:** L368 NI: .husky/pre-commit = npx lint-staged.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:293`
- **O que falta:** Adicionar step de typecheck ao hook de pre-commit.
- **Evidência:** .husky/pre-commit:1 = "npx lint-staged" (só eslint --fix/prettier/eslint --max-warnings 0 nos arquivos staged, package.json lint-staged); .husky/commit-msg = commitlint; não existe .husky/pre-push; nenhum hook roda `tsc --noEmit` ou `vitest` (grep typecheck\|vitest .husky/pre-commit → 0). post-commit/post-checkout em .husky/ são da automação local, não typecheck.| cético: .husky/pre-commit lido por completo: contém apenas a linha 'npx lint-staged', sem typecheck nem testes.

### F2160 · Ratchet as unknown não piora (168 vs 155)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Ratchet piorou.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:292`
- **O que falta:** Criar gate de CI real comparando a contagem contra o baseline; hoje 168 > 155 e nada automatiza essa checagem.
- **Evidência:** Contagem real no HEAD: grep -rn 'as unknown as' src → 161 ocorrências (+32 em supabase/functions), acima do piso 155 citado. Não existe ratchet: scripts/debt-report.mjs:194-201 apenas reporta o número ('teto: 0'), não falha; debt:report não roda em nenhum workflow (grep debt-report .github/workflows → 0).| cético: `grep -rn "as unknown" src/ \| wc -l` executado agora retorna 168, igual ao valor citado como 'pior' pelo item/veredito inicial (vs piso de 155); scripts/debt-report.mjs existe mas grep -rln debt-report .github/workflows/ → 0 resultados, confirmando que não há gate de CI usando esse script.

### F2162 · Script `verify-dispatcher-request-id.sh` valida propagação em CI

- **Tipo:** Workflow CI
- **O que os docs afirmam:** ADR-006: script verify-dispatcher-request-id.sh valida propagação do request id em CI.
- **Fontes:** `docs/decisions/ADR-006-request-id-strategy.md:23-23`
- **O que falta:** Ligar o script a um workflow de CI real para validar propagação do request-id automaticamente; hoje é só execução manual opcional.
- **Evidência:** Script existe: scripts/verify-dispatcher-request-id.sh:1-60 (curl + jq comparando X-Request-Id header x body). Nenhum workflow o executa: grep verify-dispatcher-request-id .github/ package.json → 0; scripts/automation.config.json:802-803 o lista como execução manual. Agravante: DEFAULT_BASE_URL (linha 18) aponta para projeto saejqkojleeaxzrslzfg.supabase.co, que NÃO é o banco oficial usyxfpqlsspldubptrdl (AGENTS.md §7), com anon key desse outro projeto embutida (linha 22). A validação de request-id que roda em CI é outra: .github/workflows/edge-functions-request-id.yml (scripts/lint-request-id.ts, estático).| cético: scripts/verify-dispatcher-request-id.sh existe no repo, mas grep -rln 'verify-dispatcher-request-id' .github/workflows/ → 0 resultados, confirmando que nenhum workflow o referencia/executa.

### F2165 · Secret SLACK_CI_WEBHOOK_URL para job notify-failure (pr-checks, cron-monitoring, qa-exhaustive, codeql) — não criado

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Jobs notify-failure dependem de secret ainda não criado.
- **Fontes:** `docs/SECRETS_ROTATION.md:63,117-122`
- **O que falta:** Criar o secret SLACK_CI_WEBHOOK_URL em GitHub → Settings → Secrets and variables → Actions (docs/SECRETS_ROTATION.md §3.4); hoje o job roda e sai verde mas não envia nada ao Slack.
- **Evidência:** Jobs notify-failure existem nos 4 workflows: .github/workflows/pr-checks.yml:724-752 (needs lint-and-typecheck…bundle-size, if: failure(), curl para $SLACK_CI_WEBHOOK_URL), .github/workflows/cron-monitoring.yml:100-122, .github/workflows/qa-exhaustive.yml:164-186, .github/workflows/codeql.yml:52-74. Todos tratam ausência do secret como no-op (pr-checks.yml:746-748 'SLACK_CI_WEBHOOK_URL não configurado — pulando notificação Slack.'; exit 0). Secret NÃO existe: listagem de Actions secrets do repo adm01-debug/Promo_Champions_V2.1 (API GitHub, 20/11/2026) retorna 10 nomes (BACKUP_ENCRYPTION_KEY, E2E_TEST_EMAIL, E2E_TEST_PASSWORD, RESEND_API_KEY, SUPABASE_ACCESS_TOKEN, SUPABASE_DB_URL, SUPABASE_SERVICE_ROLE_KEY, VITE_SUPABASE_PROJECT_ID, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_URL) — SLACK_CI_WEBHOOK_URL ausente. Run cron-monitoring 44686390684 (20/11/2026): job 'Notify on failure' skip…

### F2168 · smoke:target em workflow de CI

- **Tipo:** Workflow CI
- **O que os docs afirmam:** OK: package.json:42, scripts/smokeTargetHelpers.ts, src/test/smoke-target-helpers.test.ts existem; não está em workflow.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:336`
- **O que falta:** Adicionar um step/job que rode `npm run smoke:target` em algum workflow (ex.: pr-checks.yml, pós-deploy); hoje só roda manualmente, nenhum workflow chama.
- **Evidência:** Script existe: package.json:46 "smoke:target": "tsx scripts/smoke-target-backend.ts"; scripts/smoke-target-backend.ts:23 importa ./smokeTargetHelpers; scripts/smokeTargetHelpers.ts e src/test/smoke-target-helpers.test.ts existem (ls OK). Não está em nenhum workflow: `grep -rn 'smoke-target\\|smoke:target' .github/` → 0 resultados (único chamador fora de package.json é scripts/automation.config.json:746, automação local).| cético: package.json:46 confirma "smoke:target": "tsx scripts/smoke-target-backend.ts" (script existe, roda local). `grep -rn "smoke:target" .github/workflows/` → 0 resultados (rodei eu mesmo, confirmado).

### F2169 · supabase/functions/** ignorado pelo ESLint sem nenhum deno lint em CI

- **Tipo:** Workflow CI
- **O que os docs afirmam:** eslint.config.js:17 exclui supabase/functions/** com comentário (8-9) prometendo deno lint; grep por "deno lint" nos workflows = 0.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:24,375,422`
- **O que falta:** Hoje um PR com erros de `deno lint` em supabase/functions passa o CI Gate e pode ser mergeado. Falta mover `edge-functions-lint` para dentro de `needs` do job `ci-gate` (pr-checks.yml:711) para o lint bloquear merge de fato.
- **Evidência:** Job 'edge-functions-lint' existe e roda `deno lint` (.github/workflows/pr-checks.yml:290, 318). Mas pr-checks.yml:704-711 mostra `ci-gate` com `needs: [lint-and-typecheck, test, build, instrucoes-agentes]` — edge-functions-lint NÃO está na lista, e o comentário em pr-checks.yml:709 diz 'edge-functions-lint são informativos — intencionalmente fora do gate'. A linha 732 citada na evidência inicial pertence ao job `notify-failure` (pr-checks.yml:724-732), que só decide quem é notificado em falha, não ao `ci-gate`.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2170 · Teto de complexidade não sobe (126→130)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Teto subiu contrariando regra só desce.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:292`
- **O que falta:** Reduzir lint:complexity de 131 para 126 corrigindo as violações introduzidas nos dois aumentos, e adicionar um guard de CI que impeça o teto de subir de novo.
- **Evidência:** Ratchet existe e roda por PR (pr-checks.yml:118-119, qa-exhaustive.yml:47-48), mas o teto subiu duas vezes, contrariando a regra 'só desce' escrita no próprio workflow (pr-checks.yml:114-117, 'teto (126, calibrado em 2026-09)'): package.json:28 `--max-warnings 131`. Histórico git de package.json: 693f38a7b (2026-09-07) 126 → e7ffbe832 (2026-10-02, #219) 130 → 80b3a0b80 (2026-11-16, #516) 131. Execução local `npm run lint:complexity` em HEAD: '✖ 131 problems (0 errors, 131 warnings)', exit 0 — código está exatamente no teto.| cético: Confirmado e piorado: package.json:28 hoje tem `--max-warnings 131` (não 130 como o claim original cita). `git log -p -S "lint:complexity" -- package.json` mostra a progressão: commit e7ffbe832 (2026-10-02) subiu de 126→130; commit 693f38a7b subiu de 130→131 (valor atual confirmado por leitura direta de package.json:28). scripts/debt-report.mjs:6 ainda docum…

### F3699 · Workflow bundle diário (P100 #52)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Planejado, inexistente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:72`
- **O que falta:** Agendamento diário da checagem de bundle (ou decisão registrada de que semanal + por PR basta).
- **Evidência:** bundle-daily.yml ausente; verificação de bundle existe em pr-checks.yml:636-641 (job bundle-size, só "if: github.event_name == 'pull_request'") e em qa-exhaustive.yml:11 (cron semanal '0 3 * * 1') com 'node scripts/check-bundle-budget.mjs' (linha 97). Por PR e semanal, não diário.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5383 · Workflow CI codeql.yml (11 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** OWASP Top 10 endereçado; auditorias regulares, pentest e scanning de vulnerabilidades.| Doc afirma CodeQL e qa-exhaustive rodam semanalmente; qa-exhaustive.yml:38 usa npx tsgo não declarado em package.json. \| security-events: write só no CodeQL. \| Zera ruído de 21 alertas de qualidade. \| Reduz runs. \| CodeQL com 89 alertas abertos (14 high) e sem gate; sem issue automática. \| O doc afirma que .github/workflows/codeql.yml existe no main, tem gatilho "push main" e sua última execução (43208825057 (e324e95)) terminou com success. \| Agendado segunda 04:23 UTC. \| codeql.yml roda CodeQL JavaScript por workflow_dispatch e cron semanal; não bloqueia PR. \| CodeQL analisa os próprios workflow…
- **Fontes:** `docs/SECURITY.md:89-94`, `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:131,137`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:83`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:107`, `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:141`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:68` e mais 5
- **O que falta:** Incluir 'actions' na matriz, adicionar paths-ignore de .md, criar issue em falha agendada ou tornar o CodeQL required, e zerar os alertas high. A contagem de alertas não foi verificada.
- **Evidência:** codeql.yml existe, com cron '23 4 * * 1' (codeql.yml:17) e github/codeql-action (linhas 38-45). Mas `languages: javascript-typescript` (codeql.yml:41) não inclui 'actions'. Há um único job com um conjunto de queries (linha 43). paths-ignore não tem **/*.md (linhas 5-15). O notify-failure só tenta Slack e faz `exit 0` sem o secret (codeql.yml:66-70); não cria issue. O CI Gate (pr-checks.yml:711) não inclui o CodeQL.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5384 · Workflow CI contexto-testes.yml (2 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** O doc afirma que .github/workflows/contexto-testes.yml existe no main, tem gatilho "push main" e sua última execução (43021280381 (22662d4)) terminou com success.| Testes offline das automações: node --test scripts/ci/*.unit.mjs.
- **Fontes:** `docs/prod-readiness.md:46`, `docs/agentes/github-ci.md:48; docs/agentes/contexto-gerado.md:16`
- **O que falta:** Corrigir o teste ou o gerador de INDEX.md (regex em scripts/ci/contexto-indice.unit.mjs:30) para voltar ao verde, e incluir o workflow no ci-failure-alert.yml.
- **Evidência:** O workflow existe e roda node --test nas 9 suítes (.github/workflows/contexto-testes.yml:66-77). Mas está vermelho: o último push em main, run 45299397560 (2026-11-24), terminou com failure (gh api). Localmente no HEAD 27e29ce43, `node --test scripts/ci/contexto-indice.unit.mjs` → '# fail 1', com 'not ok 1 - fonte recente sem erro continua disponível como ok' (scripts/ci/contexto-indice.unit.mjs:28-31). O workflow não está na lista do ci-failure-alert.yml:10-29.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5386 · Workflow CI cron-monitoring.yml (20 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** NÃO INICIADO: cron-monitoring.yml roda 1×/dia e não consulta cron.job.| Comentário diz que secrets não existem, mas existem desde 03/09; falha agendada 12x sem alerta. \| cron-monitoring está entre os 5 workflows vermelhos todo dia. \| Elimina E2E-only silencioso (J). \| Warning só em pull_request de fork. \| Hoje sem cache. \| 13 MB/866 arquivos por run inúteis. \| Replicar group fixo como qa-exhaustive; hoje github.ref permite 2 schedules. \| Falha direto sem mutar o lock. \| Mesma regra. \| Doc aponta cron-monitoring.yml:38-47 e quote-to-sale-e2e.yml:55-58,80-86 saem com sucesso quando secrets faltam. \| Chave de bypass RLS armazenada em Supabase Edge Secrets e GitHub Secrets (CI cron-mo…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:361`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:33`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:139`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:71`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:73`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:116` e mais 14
- **O que falta:** Monitorar cron.job_run_details na frequência prevista, remover --frozen=false, passar os valores por env: em vez de ${{ }} em run: e restringir a service_role ao env do step.
- **Evidência:** O hack da publishable key foi removido: sem service_role o step falha com exit 1 (cron-monitoring.yml:95-97). Mas o workflow roda 1x/dia ('0 6 * * *', linha 20) e não consulta cron.job_run_details (`grep -n cron.job cron-monitoring.yml` → 0); só roda o deno test do cron-failure-alerter (linhas 85-89). Ainda tem `deno install --frozen=false` (linha 59) e `${{ github.event_name }}` dentro de run: (linhas 66 e 70). SUPABASE_SERVICE_ROLE_KEY está no env do job (linha 44), não do step.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5387 · Workflow CI db-backup.yml (7 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** PARCIAL: db-backup.yml:34-60 pg_dump mas pula sem SUPABASE_DB_URL.| db-backup.yml:74-80 step comentado; faltam bucket e secrets. \| O doc afirma que .github/workflows/db-backup.yml existe no main, tem gatilho "schedule" e sua última execução (43145634947 (2026-11-12 03:03)) terminou com success. \| 6/6 runs falharam: pg_dump contra db.cfmzkthhgliqelozlmwu.supabase.co (outro projeto, host IPv6) com Network is unreachable. Secret deve apontar ao pooler IPv4 de usyxfpqlsspldubptrdl. \| Diário 03:00 UTC. \| Workflow existe mas SUPABASE_DB_URL aponta para outro projeto; backup efetivo do canônico não roda. \| db-backup.yml falha 6/6 runs: secret aponta para outro project ref e host IPv6; upload …
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:368`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:49`, `docs/prod-readiness.md:49`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:16,158`, `docs/agentes/github-ci.md:73`, `docs/DR_PLAN.md:8-11` e mais 1
- **O que falta:** Configurar os secrets AWS_BACKUP_ACCESS_KEY_ID/SECRET e as vars AWS_BACKUP_REGION/BUCKET para o upload off-site rodar, ou definir outra retenção longa.
- **Evidência:** O dump funciona: no run 46101005509 (2026-11-28), 'pg_dump → artifact', 'Validar restauração' e 'Upload artifact (retenção 7 dias)' terminaram com success. Mas 'Configurar credenciais AWS (off-site)' e 'Upload para bucket off-site (S3)' ficaram skipped (gh api runs/46101005509/jobs), porque dependem de AWS_BACKUP_* (db-backup.yml:40-45 e 135-140). A retenção é de 7 dias (db-backup.yml:127-133).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5389 · Workflow CI dependabot-automerge.yml (6 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** dependabot-automerge vermelho todo dia.| Revisão mensal de dependências. \| O doc afirma que .github/workflows/dependabot-automerge.yml existe no main, tem gatilho "schedule" e sua última execução (43210130993 (e324e95)) terminou com success. \| fatal: not a git repository (falta checkout/GH_REPO); repo com allow_auto_merge=false; sem filtro de major. \| Diário 11:30 UTC. \| Automerge de dependências e correção de lockfile.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:139`, `docs/PROCESSOS.md:59-66`, `docs/prod-readiness.md:51`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:18`, `docs/agentes/github-ci.md:75`, `docs/AUTOMACAO_LOCAL.md:158-159`
- **O que falta:** Restringir o auto-merge a patch/minor (dependabot/fetch-metadata ou ignore de semver-major) e criar a label needs-e2e.
- **Evidência:** O GH_REPO foi corrigido (dependabot-automerge.yml:30 e 43). Mas `gh pr merge --auto --squash` roda em qualquer PR do dependabot[bot], sem filtro de semver (linhas 27-34 e 64-66). `grep -n 'major\|ignore\|update-types' .github/dependabot.yml` → 0. `grep -rn needs-e2e .github` → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3701 · Workflow CI dependabot.yml (4 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Doc afirma 11 workflows em .github/workflows, Dependabot semanal (npm + actions) e CodeQL semanal.| Etapa 40 P. \| Etapa canônica 87 (plano 26/08, matriz de status 30/08, estado ⬜): zero crítica/alta sem aceite. \| Etapa 87 P: npm audit fora dos checks obrigatórios; dependabot.yml; actions por SHA.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:30`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:489`, `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:247-247`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:86`
- **O que falta:** Ecossistema pip no dependabot.yml (há Python em scripts/regras_negocio/), gitleaks (.gitleaks.toml + workflow) e geração de SBOM no CI.
- **Evidência:** .github/dependabot.yml existe: npm weekly (linhas 4,7) e github-actions weekly (linhas 44,47); .github/workflows/codeql.yml:16-17 schedule semanal. Contagem atual: 28 workflows em .github/workflows (não 11). Faltam: ecossistema pip/uv (dependabot.yml só npm e github-actions, embora existam scripts/regras_negocio/*.py); gitleaks (ls .gitleaks.toml → ausente; grep -rlni gitleaks .github/workflows → 0); SBOM (grep -rlni sbom .github/workflows → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3702 · Workflow CI deploy-functions.yml (2 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Merge ≠ produção; PR template exige evidência manual pós-aplicação.| Path filter supabase/functions/**, concurrency sem cancel, changed-files.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:37`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:161`
- **O que falta:** Falta o gatilho push em main com path filter supabase/functions/**. Falta deployar só as funções alteradas (changed-files). Sem SUPABASE_ACCESS_TOKEN, o step sai com exit 0 e o run fica verde sem deploy (deploy.yml:135-139). NÃO VERIFICADO se o secret existe e se houve run com deploy real: exige a API e os secrets do GitHub.
- **Evidência:** deploy-functions.yml nunca existiu: `git log --all -- .github/workflows/deploy-functions.yml` → 0 resultados. Mas o deploy de edge functions existe em .github/workflows/deploy.yml. Gatilho só por workflow_dispatch ou tag v* (:31-41). Concurrency deploy-production com cancel-in-progress: false (:46-48). O job roda em environment: production (:119). O step 'Deploy das edge functions' faz `supabase functions deploy` por allowlist ACTIVE (:131-152). Sem o token, o step sai com `exit 0` (:135-139). apply-migration.yml existe, por workflow_dispatch e com concurrency sem cancel (:14-32). Não há path filter nem changed-files: `grep -n 'branches\\|paths' deploy.yml` e `grep -rn changed-files .github/workflows/` → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5391 · Workflow CI deploy.yml (14 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** deploy.yml:133-144 usa db push; com schema_migrations incompleta reaplicaria centenas de migrations.| PARCIAL/DIVERGENTE: deploy.yml:140-144 supabase db push condicional; CLAUDE.md ainda manda DDL direto via MCP. \| Deploy é Vercel+GitHub; comentários do YAML referem Lovable. \| Planejado, inexistente (deploy publica as 172). \| Etapa 98 NI: só gate de aprovação; front publicado pela Lovable (deploy.yml:24). \| deploy.yml:122-144 nunca rodou e faria db push, que é proibido. \| protection_rules: [] no env Production. \| Bundle das edge functions no CI. \| deploy.yml:154-163 só emite ::warning::; scripts de smoke existentes (smoke:target) não são usados. \| package.json:42 não é usado no depl…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:178`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:367`, `docs/SIZING.md:23-25`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:72,177`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:97`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:126` e mais 8
- **O que falta:** Remover o db push, tornar o smoke/health bloqueante contra uma function deployada, fazer deploy por diff e canário. Required reviewers do environment production não foi verificado.
- **Evidência:** O deploy roda: o workflow_dispatch 45897875460 teve success. Mas `supabase db push --linked` continua em deploy.yml:166-167, contra AGENTS.md §7. O health check só emite ::warning:: (deploy.yml:177-185), e a function 'health' não está na allowlist ACTIVE (parse de deploy.yml:144 → 100 nomes, 'health' ausente). Não há chamada a smoke:target, nem diff de functions, nem canário. A tag dispara (deploy.yml:39-41), mas `gh api workflows/deploy.yml/runs?event=push` → total_count 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5392 · Workflow CI edge-functions-bundle.yml (10 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Workflows Deno têm paths: sem package.json/deno.lock, então mudança npm quebra Deno sem PR vermelha.| Chave usa hashFiles(supabase/functions/**/*.ts); pr-checks (Deno lint) e cron-monitoring sem cache. \| deno.lock em main desatualizado faz 4 workflows Deno falharem. \| Fecha brecha B em edge-functions-bundle, edge-functions-request-id e cron-monitoring. \| Etapa canônica 44 (plano 26/08, matriz de status 30/08, estado ⬜): qualquer erro TS, sintaxe, import não versionado, byte de controle; teste negativo do workflow; Lote 1. \| O doc afirma que .github/workflows/edge-functions-bundle.yml existe no main, tem gatilho "push main" e sua última execução (43208825021 (e324e95)) terminou com succe…
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:20`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:44`, `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:11`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:66`, `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:184-184`, `docs/prod-readiness.md:54` e mais 4
- **O que falta:** Tornar o deno check bloqueante para erros de tipo, incluir package-lock.json nos paths e tornar o check obrigatório no ruleset.
- **Evidência:** O workflow existe, com paths que incluem deno.lock, deno.json e package.json (edge-functions-bundle.yml:6-12 e 15-21). Mas erros de TypeScript não bloqueiam: scripts/bundle-edge-functions.ts:37 marca 'typecheck' como 'warn only' e as linhas 215-217 imprimem 'do NOT block this CI step'. Só falha de import gera Deno.exit(1) (linhas 232-234). package-lock.json não está nos paths. O CI Gate (pr-checks.yml:711) não inclui este check.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5396 · Workflow CI inventario-estado-semanal.yml (4 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Inventário semanal de estado.| O doc afirma que .github/workflows/inventario-estado-semanal.yml existe no main, tem gatilho "schedule, dispatch" e sua última execução ([43229936051](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/43229936051) (566ef2f)) terminou com success. \| Segunda 10:23 UTC; grava inventario/estado/*.json e abre PR com auto-merge. \| O workflow reseta a branch a partir de main a cada execução semanal.
- **Fontes:** `docs/AUTOMACAO_LOCAL.md:102-105`, `docs/prod-readiness.md:58`, `docs/agentes/github-ci.md:74; docs/agentes/contexto-gerado.md:13`, `docs/agentes/telas-orfas-da-reescrita-261117.md:190-194`
- **O que falta:** Ajustar a tolerância do ledger em scripts/inventario/gerar-banco.mjs:138-141 ao estado real, ou reconciliar o ledger, para a geração semanal voltar a passar. Depois incluir o workflow no ci-failure-alert.
- **Evidência:** O cron '23 10 * * 1' existe (inventario-estado-semanal.yml:23-24). Mas a última execução agendada, run 45156321108 (2026-11-23), terminou com failure no step 'Inventário do banco (somente leitura)' (gh api). A checagem de origem do ledger fica em scripts/inventario/gerar-banco.mjs:131-141 ('a resposta nao parece ser do banco oficial … minimo'). O workflow não está no ci-failure-alert.yml:10-29.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5399 · Workflow CI pr-checks.yml (115 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** … (+1 descrições omitidas)
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:89-91`, `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:357-357`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:70`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:717-717`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:139`, `docs/ZERO_DOWNTIME_MIGRATIONS.md:33-34` e mais 107
- **O que falta:** Reativar o E2E em PR ou agendado, ligar o check:domain-boundaries no CI e incluir os jobs relevantes no needs do CI Gate.
- **Evidência:** Os jobs principais existem, e o CI Gate depende de [lint-and-typecheck, test, build, instrucoes-agentes] (pr-checks.yml:711). Mas o E2E só roda em workflow_dispatch (pr-checks.yml:471) e ficou skipped no run 44948678480. migrations-gate, sql-tests, e2e e bundle-size não estão no needs do gate (linha 711). check:domain-boundaries só existe em package.json:38: `grep -rn domain-boundaries .github/workflows .husky` → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5400 · Workflow CI pr-review-sla.yml (6 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** JÁ RESOLVIDO.| Enforcement 'a implementar' no doc; pr-review-sla.yml existe no repo. \| pr-review-sla vermelho todo dia. \| O doc afirma que .github/workflows/pr-review-sla.yml existe no main, tem gatilho "schedule" e sua última execução (43214239232 (e324e95)) terminou com success. \| 4/4 runs falharam (gh sem checkout/GH_REPO). \| Existe no repo; PROCESSOS.md diz que label needs-review automática é 'a implementar'.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:417`, `docs/PROCESSOS.md:43-49`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:139`, `docs/prod-readiness.md:62`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:19`, `docs/AUTOMACAO_LOCAL.md:169` e mais 1
- **O que falta:** Aplicar a label needs-review após 2 dias úteis, como prevê docs/PROCESSOS.md:43-49.
- **Evidência:** O workflow roda em dias úteis ('0 12 * * 1-5', pr-review-sla.yml:9-10), com GH_REPO corrigido (linha 23). Mas usa SLA_HOURS=48 corridas (linha 24) e só comenta (linhas 3-6). `grep -n 'needs-review\|label' pr-review-sla.yml` → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5401 · Workflow CI qa-exhaustive.yml (32 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** … (+1 descrições omitidas)
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:22`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:47`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:46`, `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:22,103-104`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:48`, `docs/estado/12_INFRA_CI_TESTES.md:377,423` e mais 26
- **O que falta:** Tirar o --no-check, fixar a versão do lhci, fazer o Lighthouse falhar em regressão, dividir em jobs paralelos e criar issue com label ci-weekly-failure em falha semanal.
- **Evidência:** O workflow existe com schedule e um job qa-exhaustive (qa-exhaustive.yml:9 e 22). Mas o deno test roda com `--no-check` (linhas 81 e 86). O lhci não tem versão exata (`@lhci/cli@0.14.x`, linha 109) e `lhci autorun …|\| echo '::warning::…'` (linha 117) não falha o job em regressão. Há continue-on-error e `\|\| echo` no deps:graph (linhas 56-57). Não há jobs paralelos, só qa-exhaustive mais notify-failure (linha 164). `grep -rn ci-weekly-failure .github` → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5402 · Workflow CI quote-to-sale-e2e.yml (20 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** paths não incluem functions **convert** nem RPCs; usa secrets.VITE_SUPABASE_PROJECT_ID; última execução falhou nos specs.| Condição head.repo.full_name == github.repository como em pr-checks.yml:147. \| Linhas 59-62 e 86-91; skip só sem nenhum secret. \| functions **convert**, migrations **quote**, src/pages/_Quote_, src/components/quotes/**. \| Hoje falha nessas PRs. \| Os 7 padrões de paths (useQuotes.ts, quoteErrorMessages.ts, tests/e2e/quote-to-sale-*, verify-quote-to-sale-invariants.ts, migrations **convert**, quote-to-sale-stress.sql) deixam a RPC de conversão, UI de venda e serviços fora do gatilho. \| Workflow usa actions/checkout@v7 e setup-node@v6 não-GA; recomenda @v4. \| Linhas …
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:48`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:84`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:146`, `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:147`, `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:105`, `docs/estado/12_INFRA_CI_TESTES.md:130-134` e mais 14
- **O que falta:** Ampliar os paths para src/services/**, src/pages/** e src/components/**, e isolar a suíte da base de produção (staging ou branch Supabase).
- **Evidência:** O workflow existe, roda os specs quote-to-sale (quote-to-sale-e2e.yml:182) e tem modo tri-estado para secrets (linhas 85-95). Mas os paths (linhas 4-22) não incluem src/services/** nem src/pages/** amplo (só src/pages/_Quote_) nem src/components/** amplo. Sem nenhum secret, os invariantes saem com exit 0 e só um warning (linhas 90-92). O próprio workflow declara rodar contra a 'MESMA base de produção' (linhas 28-30), e o critério pede 'não usa URL de produção'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5403 · Workflow CI release-please.yml (8 afirmações nos docs)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Branch do bot release-please que mantém PR de release com CHANGELOG, package.json, lock, manifest.| Tag criada com GITHUB_TOKEN não dispara workflow (release-please.yml:3-6; deploy.yml:38-40). \| JÁ RESOLVIDO. \| release-please falha em todo push (0 tags). \| Doc diz que configurar release-please fica como próximo passo; AUTOMACAO_LOCAL lista release-please.yml. \| O doc afirma que .github/workflows/release-please.yml existe no main, tem gatilho "push main" e sua última execução (43208825294 (e324e95)) terminou com success. \| Todos os runs de push falham com "GitHub Actions is not permitted to create or approve pull requests"; 0 tags e 0 releases. \| Existe no repo; PROCESSOS.md diz que re…
- **Fontes:** `docs/agentes/veredicto-branches-vivas-261117.md:16`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:165`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:418`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:126`, `docs/PROCESSOS.md:79-88`, `docs/prod-readiness.md:65` e mais 3
- **O que falta:** Disparar o deploy.yml a partir do release (PAT/App token ou workflow_dispatch chamado pelo release-please), ou corrigir o comentário e os docs.
- **Evidência:** O release-please funciona: há releases promo-champions-v2-v1.10.1, v1.10.0 e v1.9.0 (gh api releases), e existem CHANGELOG.md e .release-please-manifest.json. Mas o comentário em release-please.yml:5-6 promete que a tag 'dispara o Deploy Pipeline', e `gh api actions/workflows/deploy.yml/runs?event=push` → total_count 0. Todos os deploys foram por workflow_dispatch, porque tag criada com GITHUB_TOKEN não dispara workflow.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2175 · Workflow Edge Functions Lint (deno) existe

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Plano referencia um workflow "Edge Functions Lint (deno)" como required check candidato.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:11,54`
- **O que falta:** Workflow/job existem e rodam, mas não bloqueiam merge. Falta incluir `edge-functions-lint` em `needs` do job `ci-gate` (pr-checks.yml:711) para ser gate de fato.
- **Evidência:** Mesma evidência de F2169: job existe e roda (pr-checks.yml:290,318), mas está fora do `needs` do `ci-gate` (pr-checks.yml:711), confirmado pelo comentário explícito de pr-checks.yml:709 ('informativos — intencionalmente fora do gate'). A linha 732 citada no veredito inicial é do job `notify-failure`, não do gate.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2176 · Workflow semanal de reconciliação deploy×repo (supabase functions list vs git)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Doc propõe workflow semanal comparando functions deployadas com diretórios do repo, com alerta.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:294-295`
- **O que falta:** A comparação deployado×repo existe e roda automaticamente (via Management API, não via CLI `supabase functions list`), com prova committada. Mas não há alerta/falha de CI quando `no_repo_sem_deploy` ou `publicadas_sem_codigo_no_repo` não estão vazios — só atualiza um JSON via PR que pode passar despercebida. Falta um step que falhe/notifique explicitamente nesse caso.
- **Evidência:** Grep literal por 'supabase functions list' dá 0 resultados no repo. Porém existe comparação equivalente e automatizada: .github/workflows/inventario-estado-semanal.yml (cron linha 24, semanal) roda scripts/inventario/gerar-banco.mjs, que consulta `GET /functions` da Management API (gerar-banco.mjs:13,36) e calcula a comparação deployado×repo em `compararEdges` (gerar-banco.mjs:185-199), gerando `no_repo_sem_deploy` e `publicadas_sem_codigo_no_repo`. Resultado real committado em inventario/estado/banco.json:631-633 (no_repo_sem_deploy populado, ex. 'admin-conversion-trail') e banco.json:1406 (publicadas_sem_codigo_no_repo: []). Essas divergências só entram em `alertas` (gerar-banco.mjs:265-267) e são apenas logadas no console (gerar-banco.mjs:338-341); grep por 'alertas' em .github/workflows/ não retornou nenhum arquivo, confirmando que nenhum step do workflow falha ou notifica com base …
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

## Não verificável (35)

### F1169 · Agendador externo (GitHub Actions, n8n, Zapier) não verificado

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Só cron.job e migrations foram checados; n_tup_ins=0 nas tabelas de destino indica que, se existe, não produz efeito.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:404-404`
- **O que falta:** acesso ao painel externo do dono para confirmar ausência de fluxo externo chamando as edge functions do domínio SDR.
- **Evidência:** Lado GitHub verificado: `grep -ln 'functions/v1\\|supabase functions invoke' .github/workflows/*.yml` → só deploy.yml:179 (health check pós-deploy, não agendador); 10 workflows com schedule (codeql, contexto, cron-monitoring, db-backup, dependabot-automerge, inventario-estado-semanal, migrations-drift, pr-review-sla, qa-exhaustive, types-sync) e nenhum chama edge function do domínio SDR. N8N aparece só em .github/workflows/ci-failure-alert.yml:46-54 (webhook de alerta de CI). As functions do domínio hoje são agendadas por pg_cron (cron.md ids 77 sequence-runner, 78 process-cadence-tasks, 81 check-lead-sla, 82 sdr-consecutive-alerts).| cético: `grep -rln -i n8n .github/workflows/*.yml` → só ci-failure-alert.yml (webhook de alerta de CI, não agendador de domínio); painel N8N/Zapier do dono não está acessível a este agente.

### F3622 · Timer noturno local 04:30 (repo-maintenance.service → repo-automation nightly → central.mjs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Configuração do timer fica fora do repositório; presença dos arquivos não comprova serviço ativo.
- **Fontes:** `docs/AUTOMACAO_LOCAL.md:29-31`
- **O que falta:** Acesso à máquina do runtime local para rodar systemctl --user status repo-maintenance.timer.
- **Evidência:** Os scripts versionados existem: scripts/automation.mjs:67,145 (ação 'nightly') e scripts/maintenance/run.mjs:439 ('repo-maintenance'). A unit e o central.mjs não estão no repo: git ls-files| grep -iE 'central\.mjs\|repo-maintenance\|\.timer$\|\.service$' → 0. O próprio docs/AUTOMACAO_LOCAL.md:29 diz que o timer fica fora do repositório.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1195 · Acesso a logs de edge functions e Postgres (Management API / Logs Explorer)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Sem conector Supabase para este projeto; endpoint logs.all removido (410) e o novo responde tabela inexistente (B3). Contornado via net._http_response e cron.job_run_details.
- **Fontes:** `docs/prod-readiness.md:897`
- **O que falta:** Token da Management API ou conector MCP oficial do projeto usyxf para consultar logs de edge functions.
- **Evidência:** Nesta sessão não há conector Supabase do projeto usyxfpqlsspldubptrdl com acesso a logs: o MCP 'SUPABASE - GESTÃO DE CLIENTES' aponta para https://pgxfvjmuubtbowutlide.supabase.co (get_project_url), outro projeto; o gateway ZAPP (db_query) não expõe function_edge_logs. Snapshot supabase/edge-functions.md:3: 'Management API desabilitada: defina SUPABASE_PROJECT_REF e SUPABASE_ACCESS_TOKEN'. docs/prod-readiness.md:897: 'sem conector Supabase para este projeto; token recusado'. Contorno existe: snapshot supabase/cron-runs.md (cron.job_run_details).| cético: Nenhum MCP Supabase disponível nesta sessão aponta para o projeto usyxfpqlsspldubptrdl (os disponíveis são GESTÃO DE CLIENTES, PROMO GIFTS V4 e ZAPP WEB V2, outros projetos); snapshot contexto/supabase/vault.md → 'nenhum' secret listado; nenhum arquivo do snapshot contém function_edge_logs.

### F1206 · ALERT_FROM_EMAIL configurado em prod

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO VERIFICÁVEL: fallback onboarding@resend.dev só entrega para conta Resend.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:322`
- **O que falta:** Acesso a `supabase secrets list --project-ref usyxfpqlsspldubptrdl` para confirmar ALERT_FROM_EMAIL.
- **Evidência:** Código: supabase/functions/_shared/alert-escalation.ts:33 `Deno.env.get("ALERT_FROM_EMAIL") ?? "Alertas <onboarding@resend.dev>"` com comentário :11-13 avisando que o fallback só entrega para a conta Resend. O valor é secret de Edge Function do projeto usyxf: não está nos snapshots (grep ALERT_FROM_EMAIL em contexto/supabase/*.md → 0, vault.md não o lista) nem é visível nesta sessão (MCP Supabase disponível aponta para outro projeto). RESEND_API_KEY existe como secret do GitHub Actions (API), mas isso não prova a configuração do remetente no Supabase.| cético: supabase/functions/_shared/alert-escalation.ts:33 `Deno.env.get("ALERT_FROM_EMAIL") ?? "Alertas <onboarding@resend.dev>"`; snapshot do banco real contexto/supabase/vault.md → 'nenhum' segredo listado (ALERT_FROM_EMAIL é secret de Edge Function, não aparece no vault nem é acessível pelos MCPs Supabase desta sessão, que apontam a ou…

### F1209 · App Lovable championgifts.lovable.app desativado/redirecionado

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO VERIFICÁVEL: compilado para saejqkojleeaxzrslzfg.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:311`
- **O que falta:** Dono precisa abrir o painel Lovable/a URL para confirmar desativação.
- **Evidência:** Serviço externo: `curl -sI https://championgifts.lovable.app` → 403 do proxy da sessão ('no rule or network setting allows this host'). No repo: grep 'lovable.app' em src/ só aparece no teste que garante ausência (src/config/dominio-publico.test.ts:19); nenhuma referência a saejqkojleeaxzrslzfg em src/. Observação: src/integrations/lovable/index.ts:3-5 (@lovable.dev/cloud-auth-js) ainda é usado por src/hooks/auth/useAuthForm.ts:9,183 para OAuth Google.| cético: Sem acesso de rede externo a championgifts.lovable.app (bloqueado pelo proxy desta sessão). src/config/dominio-publico.test.ts:19 só testa ausência de /lovable\.app/ nos arquivos públicos do próprio build (index.html, robots.txt, sitemap.xml), não o status do site externo. src/integrations/lovable/index.ts:3-15 e src/hooks/auth/useAuthForm.ts:9,183 ainda usam @lovable.dev/cloud-auth-js para OAuth Google — integração distinta do s…

### F1223 · Backup diário gerenciado Supabase (depende do plano)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Free = sem backup gerenciado; Pro = 7d. Tier vigente deve ser confirmado.
- **Fontes:** `docs/DR_PLAN.md:5-7`
- **O que falta:** Token da Management API ou acesso ao Dashboard (Database → Backups) para confirmar tier e backups; decisão de custo do dono.
- **Evidência:** Exige Dashboard Supabase/Management API (plano e lista de backups), sem acesso aqui; o snapshot não traz essa seção (grep -ic pitr …/supabase/project-config.md → 0). Última leitura registrada no repo: docs/agentes/replay-do-repo-261117.md:139-150 — GET /database/backups → backups:[], pitr_enabled:false, walg_enabled:true; GET /organizations/xkwxmfhdzgjzbkmbozcg → plan "free". Backup próprio: .github/workflows/db-backup.yml (pg_dump diário 03:00 UTC, artifact 7 dias) com run 44665111215 (2026-11-20) verde em todos os passos reais ("pg_dump → artifact", "Validar restauração" success; S3 skipped), o que contradiz docs/DR_PLAN.md:8-12 ("inoperante").| cético: Snapshot não traz plano/backups: …/contexto/docs/contexto/supabase/project-config.md:3 "_Management API desabilitada._". Exige Dashboard Supabase/Management API. Última leitura registrada: docs/agentes/replay-do-repo-261117.md:139-150 …

### F1224 · Backup do banco oficial: PITR desligado, backups vazios, walg_enabled true, plano free

- **Tipo:** Doc/config
- **O que os docs afirmam:** GET /v1/projects/usyxfpqlsspldubptrdl/database/backups retorna backups:[]; organização xkwxmfhdzgjzbkmbozcg plan=free. Ligar backup = decisão de custo do dono.
- **Fontes:** `docs/agentes/replay-do-repo-261117.md:137-160`
- **O que falta:** Acesso à Management API (GET /v1/projects/usyxfpqlsspldubptrdl/database/backups e organização) para confirmar PITR/backups; ligar backup gerenciado é decisão de custo do dono.
- **Evidência:** Exige Management API/Dashboard (sem token aqui). Estado registrado em docs/agentes/replay-do-repo-261117.md:139-158: backups:[], pitr_enabled:false, walg_enabled:true, organização xkwxmfhdzgjzbkmbozcg plan=free (coincide com supabase/.temp/linked-project.json organization_id). Mitigação existente: .github/workflows/db-backup.yml, run 44665111215 (2026-11-20) com pg_dump + validação de restauração success e upload S3 skipped (sem credenciais AWS).| cético: Mesmo bloqueio: project-config.md:3 do snapshot "Management API desabilitada"; estado só registrado em docs/agentes/replay-do-repo-261117.md:137-160. Mitigação no repo: .github/workflows/db-backup.yml (pg_dump diário).

### F1338 · Domínio legado championgifts.lovable.app responde bundle antigo (não é produção)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Domínio antigo ainda ativo com bundle desatualizado.
- **Fontes:** `docs/agentes/vercel-deploy.md:10`
- **O que falta:** Acesso ao domínio e ao painel Lovable para confirmar se responde e, se sim, desligar o projeto ou redirecionar para promo-champions-v2-1.vercel.app.
- **Evidência:** `curl -sS --max-time 20 https://championgifts.lovable.app` → 'CONNECT tunnel failed, response 403' (proxy de saída do ambiente bloqueia o host; HTTP 000). Não há artefato no repo que controle esse domínio (serviço de terceiros Lovable). Docs afirmam que ainda responde bundle antigo: docs/agentes/vercel-deploy.md:10, docs/DEPLOYMENT.md:6-7, docs/DR_PLAN.md:53-54.| cético: Nenhum artefato do repo controla o domínio championgifts.lovable.app: ele aparece só em docs (docs/agentes/vercel-deploy.md:10, docs/DEPLOYMENT.md:6, docs/DR_PLAN.md:53-54). Verificar se ainda responde exige acesso de rede ao host e ao painel Lovable, que é serviço de terceiro.

### F1350 · Etapa 006 (CI): Rotacionar VITE_SUPABASE_PUBLISHABLE_KEY e E2E_TEST_PASSWORD

- **Tipo:** Doc/config
- **O que os docs afirmam:** Atualizar secrets para valores atuais do projeto usyxfpqlsspldubptrdl.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:69`
- **O que falta:** Rodar pr-checks.yml (workflow_dispatch ou PR tocando src/) e confirmar que `node scripts/e2e-precheck.mjs` passa com os secrets atuais.
- **Evidência:** API actions/secrets: VITE_SUPABASE_PUBLISHABLE_KEY updated_at 2026-10-05, E2E_TEST_PASSWORD updated_at 2026-10-11 — ambos atualizados após o plano (27/09), indício de rotação. Valores não legíveis. Critério 'Precheck E2E passa' não comprovável: job 'E2E Tests' (pr-checks.yml:496-529, scripts/e2e-precheck.mjs:23-24) ficou `skipped` nos 15 runs mais recentes de pr-checks.yml (ex.: 44643738622, 44598903424, 44365849118).| cético: scripts/e2e-precheck.mjs:1-24 (lido) confirma que o script valida credenciais E2E reais contra o Supabase (signInWithPassword), mas essa sessão não tem acesso às runs de workflow para confirmar execução bem-sucedida recente, nem aos valores dos secrets VITE_SUPABASE_PUBLISHABLE_KEY/E2E_TEST_PASSWORD para saber se foram de fato rotacionados.

### F1437 · Execução das 170+ Edge Functions não verificável por logs (só inferida por linhas)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc não teve acesso aos logs de invocação; execução inferida pela presença de linhas nas tabelas de destino.
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:233-236`
- **O que falta:** Acesso a logs (query_logs/Management API) do projeto usyxfpqlsspldubptrdl.
- **Evidência:** Logs de invocação das edge functions de usyxfpqlsspldubptrdl não acessíveis nesta sessão: os 3 conectores Supabase disponíveis apontam a outros projetos (get_project_url → pgxfvjmuubtbowutlide e doufsxqlfjyuvxuezpln; ping ZAPP → tnnnlkbymytvtqngbbqh); gateway MCP do banco oficial não está entre as ferramentas. Snapshot supabase/edge-functions.md: '_Management API desabilitada: defina SUPABASE_PROJECT_REF e SUPABASE_ACCESS_TOKEN._'; docs/prod-readiness.md (2026-11-12) registra 'falta de acesso de leitura a logs do Supabase'. Repo: 171 pastas em supabase/functions/, 100 na allowlist ACTIVE de deploy.yml:144.| cético: Snapshot supabase/edge-functions.md: '_Management API desabilitada: defina SUPABASE_PROJECT_REF e SUPABASE_ACCESS_TOKEN._'; nenhuma tabela de log de invocação no snapshot (grep -i 'edge_function\|function_log\|invocation' tables.md → só public.winloss_webhook_replay_invocatio…

### F1445 · Frontend promo-champions-v2-1.vercel.app (main) quebrado: VITE_SUPABASE_URL is not set

- **Tipo:** Doc/config
- **O que os docs afirmam:** Env não configurado no Vercel.
- **Fontes:** `docs/estado/IDENTIDADE_BANCO_2026-09-13.md:77,102-104`
- **O que falta:** Confirmar no painel Vercel (projeto promo-champions-v2-1) que VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY estão preenchidas ou ausentes (nunca vazias) e abrir a URL de produção conferindo chamadas a usyxfpqlsspldubptrdl.supabase.co.
- **Evidência:** Painel Vercel inacessível nesta sessão; `curl https://promo-champions-v2-1.vercel.app/` → http 000 (proxy 403 connect_rejected). No código o cenário 'VITE_SUPABASE_URL is not set' não existe mais: src/integrations/supabase/env.ts:4-5 tem fallback público. docs/agentes/vercel-deploy.md:15 e docs/DEPLOYMENT.md (revisado 2026-10-18) registram incidente de 2026-10-12 com env vazia e exigem envs preenchidas; docs/estado/IDENTIDADE_BANCO_2026-09-13.md:77 é snapshot anterior a essas correções.| cético: Sem acesso ao painel/URL da Vercel nesta sessão. Código: grep -rn 'is not set' src → 0 resultados (a mensagem do incidente não existe mais); env.ts:4-5 tem fallback, mas usa `??` — env vazia no painel ainda quebra o boot (docs/agentes/vercel-deploy.md:15), então o estado real depende só da configuração da Vercel.

### F1447 · Gateway MCP `supabase-promo-champions-v2-mcp.adm01.workers.dev` (conector `SUPABASE_PROMO_CHAMPIONS_-_V2_MCP` morto)

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE: gateway MCP rotulado 'LOVABLE CLOUD' aponta para usyxfpqlsspldubptrdl; o conector SUPABASE_PROMO_CHAMPIONS_-_V2_MCP está morto.
- **Fontes:** `docs/ARCHITECTURE.md:113-113`
- **O que falta:** Acessar o health endpoint de supabase-promo-champions-v2-mcp.adm01.workers.dev (liberar host ou conectar o gateway como MCP) e atualizar os rótulos em banco-e-mcp.md:18 e ARCHITECTURE.md:113.
- **Evidência:** `curl https://supabase-promo-champions-v2-mcp.adm01.workers.dev/health` → bloqueado pelo proxy (403 connect_rejected). Nenhum conector desta sessão corresponde aos rótulos de docs/agentes/banco-e-mcp.md:16 ('MCP - SUPABASE LOVABLE CLOUD…' / 'SUPABASE_PROMO_CHAMPIONS_-_V2_MCP'): os disponíveis são SUPABASE_-_ZAPP_WEB_V2_-_MCP (ping → project https://tnnnlkbymytvtqngbbqh.supabase.co, outro banco), SUPABASE_-_GEST_O_DE_CLIENTES e SUPABASE_-_GEST_O_DE_PRODUTOS_-_PROMO_GIFTS_V4. docs/ARCHITECTURE.md:113 repete o rótulo antigo.| cético: Nenhum conector desta sessão tem o rótulo citado em docs/agentes/banco-e-mcp.md:18 ('MCP - SUPABASE LOVABLE CLOUD - PROMO CHAMPIONS V2'); docs/ARCHITECTURE.md:113 repete o rótulo. O próprio doc (:18) manda conferir pelo health endpoint do gateway, que não é alcançável daqui.

### F1448 · Gatilhos de upgrade Supabase (DB > 4 GB, invocações > 500k/mês, egress > 80 GB)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Sinais práticos para subir de plano; revisar trimestralmente.
- **Fontes:** `docs/SIZING.md:6-19`
- **O que falta:** Ler Supabase Dashboard → Usage (invocações e egress do mês) e registrar a revisão trimestral em docs/SIZING.md ou ADR.
- **Evidência:** Gatilhos documentados em docs/SIZING.md:6-19 (DB > 4 GB, invocações > 500k/mês, egress > 80 GB). Único gatilho mensurável offline: snapshot supabase/stats.md:9 tamanho do banco 251.3 MB (abaixo de 4 GB). Invocações de edge e egress só existem no dashboard Supabase Usage (não acessível). grep -rln 'SIZING\|upgrade' docs/decisions/ → 0 resultados (nenhuma decisão registrada; ADR-001..010 não tratam de plano).| cético: docs/SIZING.md:15-19 lista os gatilhos e manda 'verificar no dashboard'. Único mensurável offline: contexto/supabase/stats.md (tamanho 251.3 MB < 4 GB). Invocações/egress só no dashboard Usage. grep -rli 'sizing\|upgrade' docs/decisions → 0 (nenhuma revisão registrada).

### F1500 · METRICS_INGEST_URL configurado

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO VERIFICÁVEL: ausente = no-op silencioso.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:323`
- **O que falta:** Confirmar no Dashboard Supabase → Edge Functions → Secrets se METRICS_INGEST_URL existe.
- **Evidência:** Secret do Edge Runtime do Supabase (não visível no repo nem no snapshot): `grep -ni 'METRICS' contexto/supabase/project-config.md contexto/supabase/vault.md` → 0 resultados. Código: supabase/functions/_shared/metrics-exporter.ts:38 lê Deno.env.get('METRICS_INGEST_URL') e é no-op sem a env (linha 32); chamador cron-failure-alerter/index.ts:201 está na allowlist (deploy.yml:144). docs/runbooks/alertas-operacionais.md:23 documenta.| cético: supabase/functions/_shared/metrics-exporter.ts:38 confirmado lendo `Deno.env.get('METRICS_INGEST_URL')`, comentário na linha 32 confirma no-op se ausente. Secret não está no repo nem no snapshot (vault.md/project-config.md não mostram esse secret). Dashboard de Edge Function Secrets do Supabase não é acessível a este agente.

### F1503 · Node da Vercel alinhado ao .nvmrc (24.x vs 22)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Produção roda em versão diferente da testada no CI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:175`
- **O que falta:** Fixar engines.node para '22.x' (faixa fechada) ou configurar Node 22.x diretamente no painel Vercel.
- **Evidência:** Versão de Node da Vercel é configuração do painel (sem acesso). No repo: .nvmrc = 22; package.json:188-190 engines.node '>=22.0.0' (a Vercel escolhe a maior versão que satisfaz a faixa, o que permite 24.x); vercel.json sem configuração de Node; docs/agentes/vercel-deploy.md não cita versão de Node (`grep -ni node` → 0 resultados). Divergência registrada em docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:175.| cético: .nvmrc = '22' confirmado; package.json:188-190 `engines.node: '>=22.0.0'` (faixa aberta, permite 24.x na Vercel). docs/agentes/vercel-deploy.md não cita versão de Node (`grep -ni node` → 0 resultados). Configuração real do painel Vercel não é acessível a este agente.

### F1519 · PITR (Point-in-Time Recovery) no Supabase

- **Tipo:** Doc/config
- **O que os docs afirmam:** Não contratado/evidenciado; exige plano Pro+.
- **Fontes:** `docs/DR_PLAN.md:12-15,29-30`
- **O que falta:** Igual ao original: dono confirmar no dashboard Supabase se PITR está ativo.
- **Evidência:** Exige painel Supabase (Backups → PITR) ou Management API, indisponíveis nesta sessão (MCPs Supabase listados são de outros projetos; gh/curl não alcançam o dashboard). docs/DR_PLAN.md:12-13 declara "não contratado/evidenciado (2026-10-18)"; snapshot contexto/supabase/project-config.md sem menção a PITR (grep -i pitr → 0); .github/workflows/db-backup.yml sem PITR (grep → 0).| cético: Confirmado: docs/DR_PLAN.md:12-13 declara explicitamente "não contratado/evidenciado (2026-10-18)"; `grep -i pitr .github/workflows/*.yml` → 0 resultados. Não há acesso ao painel Supabase/Management API nesta sessão para confirmar o estado real de produção, exatamente como descrito.

### F1571 · Rollback de edge function via supabase functions deploy do commit anterior

- **Tipo:** Doc/config
- **O que os docs afirmam:** Redeploy manual via CLI a partir do histórico git.
- **Fontes:** `docs/ROLLBACK.md:19-25`
- **O que falta:** Acesso ao Supabase CLI autenticado no projeto usyxfpqlsspldubptrdl para testar; no doc, acrescentar `--project-ref` e nota sobre a allowlist de deploy.yml:144.
- **Evidência:** Procedimento documentado em docs/ROLLBACK.md:19-25 (`supabase functions deploy <nome-da-funcao>`). Executabilidade exige Supabase CLI autenticada (SUPABASE_ACCESS_TOKEN) no projeto usyxfpqlsspldubptrdl — .github/workflows/deploy.yml:20-21 informa que o deploy exige esse secret; não tenho o token nesta sessão. O doc também não cita `--project-ref` nem a allowlist ACTIVE de deploy.yml:144 (function fora dela não é redeployada pelo pipeline).| cético: docs/ROLLBACK.md:19-25 documenta `supabase functions deploy <nome>`, sem `--project-ref` nem menção à allowlist ACTIVE de .github/workflows/deploy.yml:144. Executar o comando exige Supabase CLI autenticado com token desta sessão, que não tenho (nem está nos MCPs disponíveis o gateway oficial `supabase-promo-champions-v2-mcp.adm01.workers.dev` citado em AGENTS.md §7).

### F1572 · Rollback de frontend via painel Lovable/Vercel (Redeploy/Promote)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Reverter deploy anterior pelo painel.
- **Fontes:** `docs/ROLLBACK.md:5-9`
- **O que falta:** Acesso ao painel Vercel (projeto promo-champions-v2-1) para confirmar a ação Redeploy/Promote; atualizar docs/ROLLBACK.md:5-7 removendo 'Lovable'.
- **Evidência:** Doc: docs/ROLLBACK.md:5-9 ('painel do Lovable/Vercel', Redeploy/Promote). Histórico de deployments existe no espelho GitHub (`gh api repos/adm01-debug/Promo_Champions_V2.1/deployments` → production 2026-11-20T11:33Z sha 9017094, Preview 2026-11-20T01:09Z, Production 2026-11-20T00:35Z), mas a ação 'Redeploy/Promote' é do painel Vercel, não acessível: docs/agentes/vercel-deploy.md:20-22 registra que o MCP Vercel não lê este projeto. Doc ainda cita Lovable (desatualizado).| cético: `gh api repos/adm01-debug/Promo_Champions_V2.1/deployments` (executado agora) confirma histórico real de deployments (environment 'production' e 'Preview', últimos em 2026-11-29), mas a ação de UI 'Redeploy/Promote' é do painel Vercel, inacessível nesta sessão (sem MCP Vercel configurado para este repo). docs/ROLLBACK.md:5-9 ainda cita 'Lovable/Vercel' misturado.

### F1573 · Rollback rápido do frontend pela Vercel (<2 min)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Rollback via Vercel → Deployments do projeto promo-champions-v2-1 → restaurar versão anterior.
- **Fontes:** `docs/RUNBOOK.md:63-68`
- **O que falta:** Acesso ao painel Vercel para confirmar 'Instant Rollback' no projeto promo-champions-v2-1.
- **Evidência:** Nome do projeto no RUNBOOK bate com a fonte oficial: docs/RUNBOOK.md:63-66 (`promo-champions-v2-1`) = docs/agentes/vercel-deploy.md:8-9 e .github/workflows/deploy.yml:28. Deployments de produção registrados no GitHub (gh api …/deployments → environment production, 2026-11-20). O painel Vercel (restaurar versão, <2 min) não é acessível nesta sessão (vercel-deploy.md:20-22).| cético: Nome do projeto bate: docs/RUNBOOK.md:63-65 ('Vercel → Deployments do projeto promo-champions-v2-1') e deploy.yml:28. Deployments de produção confirmados via `gh api .../deployments` (environment production, 2026-11-29). O painel Vercel (restaurar versão <2min) permanece inacessível nesta sessão.

### F1599 · Secrets de IA/voz/SMS configurados (LOVABLE_API_KEY, ELEVENLABS_API_KEY, TWILIO_*)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Functions de IA dependem desses secrets; sem eles respondem erro/503.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:722-724`
- **O que falta:** Listar os secrets do projeto usyxfpqlsspldubptrdl (painel Supabase → Edge Functions → Secrets) e invocar elevenlabs-tts/semantic-search verificando 200. Observar que as functions Twilio não estão deployadas.
- **Evidência:** Código lê os secrets: LOVABLE_API_KEY em 46 arquivos (ex.: supabase/functions/personal-assistant-stream/index.ts, semantic-search/index.ts), ELEVENLABS_API_KEY em 3 (elevenlabs-tts/index.ts, elevenlabs-voice/index.ts), TWILIO_AUTH_TOKEN em 4 (twilio-call-status, twilio-call-twiml), TWILIO_ACCOUNT_SID → 0 (`grep -rl`). Essas functions estão na allowlist ACTIVE de .github/workflows/deploy.yml:144 (personal-assistant-stream, semantic-search, elevenlabs-tts, elevenlabs-voice). Snapshot vault.md: '_nenhum_' (vault não guarda esses segredos). A existência dos secrets no painel de Edge Functions do projeto usyxfpqlsspldubptrdl não pôde ser listada: nenhum conector MCP desta sessão aponta para esse projeto (SUPABASE - GESTÃO DE CLIENTES = pgxfvjmuubtbowutlide; demais são outros projetos) e `curl https://usyxfpqlsspldubptrdl.supabase.co/functions/v1/health` → CONNECT tunnel failed 403 (proxy blo…

### F1600 · Secrets RESEND_API_KEY, BULK_EMAIL_FROM e credenciais Twilio/Meta via Deno.env.get

- **Tipo:** Doc/config
- **O que os docs afirmam:** Lidos em email-bulk-send/index.ts:88 e check-lead-sla/index.ts:27; vault não acessível ao doc.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:402-402`
- **O que falta:** Confirmar RESEND_API_KEY e BULK_EMAIL_FROM nos secrets de Edge Functions do projeto usyxfpqlsspldubptrdl. check-lead-sla não roda em produção.
- **Evidência:** Leituras confirmadas: supabase/functions/email-bulk-send/index.ts:90 `Deno.env.get('BULK_EMAIL_FROM')` (doc cita :88, deslocou 2 linhas); supabase/functions/check-lead-sla/index.ts:32 `Deno.env.get('RESEND_API_KEY')` (doc cita :27 — nessa linha hoje está SUPABASE_URL); supabase/functions/_shared/alert-escalation.ts:119 `Deno.env.get("RESEND_API_KEY")`. check-lead-sla NÃO está na allowlist ACTIVE (.github/workflows/deploy.yml:144, `grep -c check-lead-sla deploy.yml` → 0) → não roda em produção; email-bulk-send está. RESEND_API_KEY existe como Actions secret do GitHub (github_list_actions_secrets, criado 2026-11-11), mas isso não prova configuração nas Edge Functions. vault.md: '_nenhum_'. Sem conector MCP para o projeto usyxfpqlsspldubptrdl nesta sessão.| cético: supabase/functions/email-bulk-send/index.ts:90 `Deno.env.get('BULK_EMAIL_FROM')`; supabase/functions/check-lead-sla/index.ts:3…

### F1604 · Sentry do front: VITE_SENTRY_DSN definida na Vercel (B12)

- **Tipo:** Doc/config
- **O que os docs afirmam:** src/lib/errorTracking.ts:42 exige VITE_SENTRY_DSN; não existe na Vercel.
- **Fontes:** `docs/prod-readiness.md:1020`
- **O que falta:** Confirmar VITE_SENTRY_DSN em Production no painel da Vercel e a chegada de eventos ao Sentry.
- **Evidência:** src/lib/errorTracking.ts:42-43 `const dsn = import.meta.env.VITE_SENTRY_DSN ...; if (!dsn) return;` (Sentry só inicia com a env); .env.example:21-23 comenta `# VITE_SENTRY_DSN=`; vite.config.ts:79-83 plugin de source maps só com SENTRY_AUTH_TOKEN; @sentry/react ^10.75.3 em package.json:103. Nenhum workflow define VITE_SENTRY_DSN (`grep -rn VITE_SENTRY_DSN .github` → 0). Env da Vercel não acessível nesta sessão (sem MCP Vercel) e bundle de produção não baixável: `curl https://promo-champions-v2-1.vercel.app/` → CONNECT tunnel failed 403 (proxy).| cético: src/lib/errorTracking.ts:42-43 só inicia o Sentry com VITE_SENTRY_DSN. Nenhum workflow define a variável (`grep -rn VITE_SENTRY_DSN .github` → 0). O env da Vercel não é acessível nesta sessão.

### F1635 · Upgrade de plano Supabase (172 fns > 100)

- **Tipo:** Doc/config
- **O que os docs afirmam:** LEDGER bloqueado no dono.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/LEDGER_EXECUCAO_2026-10-14.md:26`
- **O que falta:** O dono confirmar o plano no Supabase Dashboard → Billing.
- **Evidência:** Plano/billing do Supabase só é visível no painel (não acessível na sessão). Evidência de que o limite ainda vigora no código: .github/workflows/deploy.yml:140-143 ('plano limita a 100 functions ... 402 function.max_count na 101ª') e allowlist de exatamente 100 (:144); 171 functions no repo → 71 fora de produção. LEDGER_EXECUCAO_2026-10-14.md:26 registra 'bloqueado no dono'.| cético: O plano do Supabase só aparece no painel de Billing, sem acesso nesta sessão. O código ainda assume o limite: deploy.yml:140-143 (comentário 'plano limita a 100... 402 na 101ª') e allowlist de exatamente 100 (:144); o run 44727693642 deployou exatamente 100.

### F1642 · Vercel acessível ao usuário final (domínio custom / SSO protection)

- **Tipo:** Doc/config
- **O que os docs afirmam:** ssoProtection: all_except_custom_domains e nenhum domínio custom: URL de produção exige login na Vercel.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:173`
- **O que falta:** Confirmar no painel Vercel (Settings → Deployment Protection) se produção abre sem login, fora desta sessão.
- **Evidência:** Exige API/painel da Vercel. docs/agentes/vercel-deploy.md:9 ainda lista como domínio de produção https://promo-champions-v2-1.vercel.app (sem domínio custom); vercel-deploy.md:20-22 registra que o MCP Vercel não lê este projeto; curl -I em promo-champions-v2-1.vercel.app bloqueado pelo proxy (403). grep -rniE 'ssoProtection\|deployment protection\|domínio custom' docs/ (fora da auditoria 2026-10-12) → 0 resultados: nenhum doc registra a resolução.| cético: curl -I https://promo-champions-v2-1.vercel.app → 403 bloqueado pelo proxy desta sessão ('no rule or network setting allows this host'); nenhum MCP Vercel disponível apontando para este projeto. Confirma que painel/domínio não é acessível daqui.

### F1657 · 100 edge functions deployadas × 171 no repo, 0 só em produção

- **Tipo:** Edge function
- **O que os docs afirmam:** Todas as deployadas existem no repo; o teto do plano é 100.
- **Fontes:** `docs/agentes/achados-auditoria-261117.md:121`
- **O que falta:** Rodar snapshot da Management API do projeto usyxfpqlsspldubptrdl (functions list) e comparar com a allowlist de 100.
- **Evidência:** Verificado no repo: allowlist ACTIVE em .github/workflows/deploy.yml:144 tem exatamente 100 nomes e todos têm pasta (loop [ -d supabase/functions/$FN ] → 0 ausentes); find supabase/functions -mindepth 1 -maxdepth 1 -type d ! -name _shared → 171. Não verificado: lista real da Management API — snapshot /contexto/supabase/edge-functions.md diz 'Management API desabilitada: defina SUPABASE_PROJECT_REF e SUPABASE_ACCESS_TOKEN'; o MCP Supabase disponível aponta para outro projeto (pgxfvjmuubtbowutlide), não usyxfpqlsspldubptrdl.| cético: .github/workflows/deploy.yml:144 lista ACTIVE com exatamente 100 nomes (contados na allowlist colada no workflow), todos com pasta correspondente em supabase/functions/; find supabase/functions -mindepth 1 -maxdepth 1 -type d ! -name _shared → 171. Nenhum dos MCPs Supabase disponíveis nesta sessão (Gestão de Clientes, Gestão de Produtos V4, ZAPP WEB V2) apont…

### F3634 · OPTIONS 500/503 em 8 rotas da origem e 4 do destino

- **Tipo:** Edge function
- **O que os docs afirmam:** OPTIONS respondeu 500/503 em oito rotas presentes na origem e quatro no destino; exige logs/runtime.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:313-313`
- **O que falta:** Sondas HTTP OPTIONS nas functions publicadas e query_logs das edge functions do projeto usyxfpqlsspldubptrdl, hoje inacessíveis deste ambiente. A origem é outro projeto.
- **Evidência:** O item é uma observação de runtime (preflight OPTIONS com 5xx em produção). O snapshot não lista as functions publicadas: contexto/supabase/edge-functions.md:3 diz 'Management API desabilitada'. Tentei uma sonda: curl -X OPTIONS https://usyxfpqlsspldubptrdl.supabase.co/functions/v1/activity-goal-alerts → 'CONNECT tunnel failed, response 403' (proxy bloqueia o host).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1688 · Conector MCP Vercel com acesso ao projeto juca1/promo-champions-v2-1 (B5)

- **Tipo:** Integração externa
- **O que os docs afirmam:** MCP Vercel volta vazio/404 para o projeto (docs/agentes/vercel-deploy.md:21); contornado com token da API colado no chat, que deve ser revogado.
- **Fontes:** `docs/prod-readiness.md:1014`
- **O que falta:** acesso a um conector MCP Vercel funcional ou ao painel Vercel para confirmar revogação do token e listagem do projeto.
- **Evidência:** Nesta sessão não há nenhum conector Vercel (nenhuma tool mcp__Vercel__* na lista de ferramentas disponíveis), então não é possível testar list_projects/get_project. docs/agentes/vercel-deploy.md:21-24 continua registrando que o MCP Vercel não lista o projeto (team_QyN41X0q8hrqhW80AwokbFLv) e docs/prod-readiness.md:1022 (B5) registra o contorno com token colado e a pendência de revogação. Revogação do token só é verificável no painel Vercel.| cético: Confirmado: nesta sessão não há nenhuma tool/MCP com 'Vercel' no nome entre as ferramentas disponíveis ou deferidas (lista completa de tools e MCPs conferida), reproduzindo exatamente a limitação da evidência original.

### F1693 · Etapa 11 do plano: Reparar o conector SQL somente leitura do destino

- **Tipo:** Integração externa
- **O que os docs afirmam:** Provisionar exec_sql seguro ou token Management API de leitura, sem função genérica gravável. Saída esperada: SELECT de catálogo aprovado. Gate: autorização de infraestrutura.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:670-670`
- **O que falta:** Acesso ao host do gateway (bloqueado pelo proxy desta sessão) ou a um conector MCP apontando para usyxfpqlsspldubptrdl para confirmar SELECT real sem 401.
- **Evidência:** Gateway documentado em docs/agentes/banco-e-mcp.md:12,17 e docs/estado/IDENTIDADE_BANCO_2026-09-13.md:17-20. Último estado registrado: docs/prod-readiness.md:1024 (B8) — 'supabase_db_query → ERRO: Management API 401: Invalid access token (reconfirmado 2026-11-13 14:29 UTC)', contornado com token do dono fora do gateway. Função exec_sql não existe no banco real (ausente: grep -i exec_sql …/supabase/functions.md → 0 resultados). Tentativa daqui: curl https://supabase-promo-champions-v2-mcp.adm01.workers.dev/health → 'CONNECT tunnel failed, response 403' (proxy da sessão bloqueia o host). Nenhum conector MCP desta sessão aponta para usyxfpqlsspldubptrdl (ZAPP_WEB_V2, GESTÃO DE CLIENTES e PROMO GIFTS V4 são outros projetos).| cético: docs/agentes/banco-e-mcp.md:1-17 confirma a identidade do gateway supabase-promo-champions-v2-mcp.adm01.workers.dev e o histórico de 401 na Management API. gre…

### F1695 · Gateway MCP /health retorna project usyxf e 90 tools

- **Tipo:** Integração externa
- **O que os docs afirmam:** curl supabase-promo-champions-v2-mcp.adm01.workers.dev/health → {"ok":true,"project":"https://usyxfpqlsspldubptrdl.supabase.co","tools":90}.
- **Fontes:** `docs/estado/IDENTIDADE_BANCO_2026-09-13.md:17-20`
- **O que falta:** Ambiente com saída de rede liberada para o host do gateway.
- **Evidência:** Afirmação registrada em docs/estado/IDENTIDADE_BANCO_2026-09-13.md:17-20 (saída `{"ok":true,"service":"supabase-mcp-gateway","project":"https://usyxfpqlsspldubptrdl.supabase.co","tools":90}`) e reconfirmada em docs/prod-readiness.md:882 ('/health → project usyxf…'). Reprodução nesta sessão: `curl -sS https://supabase-promo-champions-v2-mcp.adm01.workers.dev/health` → 'curl: (56) CONNECT tunnel failed, response 403' (host fora da allowlist do proxy da sessão).| cético: Host *.workers.dev fora da allowlist do proxy desta sessão (mesma limitação relatada pelo verificador inicial); não há como reproduzir o GET /health daqui.

### F1696 · Gateway MCP supabase-promo-champions-v2-mcp.adm01.workers.dev com token válido

- **Tipo:** Integração externa
- **O que os docs afirmam:** O gateway existe (/health responde o projeto) mas toda tool devolvia "Management API 401: Invalid access token" (B8); contornado com token salvo pelo dono; token colado no chat deve ser revogado.
- **Fontes:** `docs/prod-readiness.md:881`
- **O que falta:** Chamar db_query via gateway com token válido e confirmar revogação do token colado no chat — nenhum dos dois verificável nesta sessão.
- **Evidência:** docs/prod-readiness.md:1024 (B8): toda tool do gateway devolvia 'Management API 401: Invalid access token' (reconfirmado 2026-11-13 14:29 UTC); contorno = token da Management API salvo pelo dono no ambiente da sessão (POST /v1/projects/usyxfpqlsspldubptrdl/database/query → 201). docs/prod-readiness.md:1047,1065 listam 'B8 (token do gateway)' e 'revogar o token colado no chat' como decisões pendentes do dono. docs/agentes/banco-e-mcp.md:17: conector SUPABASE_PROMO_CHAMPIONS_-_V2_MCP responde 401. Host do gateway bloqueado pelo proxy desta sessão (403 no CONNECT) e nenhum conector MCP ativo aponta para usyxf.| cético: docs/agentes/banco-e-mcp.md:17 confirma rótulo do conector e histórico de 401; nenhum conector MCP ativo nesta sessão aponta para usyxfpqlsspldubptrdl (apenas ZAPP_WEB_V2, GESTÃO DE CLIENTES e PROMO GIFTS V4, todos projetos distintos, confirmados pela lista de ferramentas di…

### F1697 · Monitor externo de uptime (UptimeRobot/BetterStack/Checkly) cadastrado para 3 endpoints

- **Tipo:** Integração externa
- **O que os docs afirmam:** Cadastrar monitores a cada 60s para o frontend Vercel, /auth/v1/health e /functions/v1/health com alerta por canal independente após 2 falhas.
- **Fontes:** `docs/RUNBOOK.md:91-113`
- **O que falta:** Conta em provedor de uptime externo (não verificável nesta sessão) e inclusão de `health` na allowlist ACTIVE (deploy.yml:144) antes de monitorar o 3º endpoint.
- **Evidência:** Só documentação: docs/RUNBOOK.md:102-119 ('Monitores a cadastrar', 3 URLs, alertas após 2 falhas) e docs/PROCESSOS.md:75-77 ('depende de observabilidade externa (Sentry, uptime) que exige criar contas de terceiros' — ainda não criadas). Ausente: grep -rni 'uptimerobot\\|betterstack\\|checkly' em .github/ scripts/ src/ → só comentário em supabase/functions/health/index.ts:3-7. Lacuna verificável no repo: a function `health` existe (supabase/functions/health/index.ts:1-30, verify_jwt=false em supabase/config.toml:88-89) mas NÃO está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep 'health' na linha → 0) e em produção responde 404: log do job 'Deploy → production' (run 44727693642, 2026-11-20 11:36:55 UTC): `{"code":"NOT_FOUND","message":"Requested function was not found"}` → 'Health check retornou HTTP 404'.| cético: Confirmado nesta sessão: supabase/functions/health/index.ts…

### F1702 · Uptime externo (RUNBOOK → Monitoramento Externo de Uptime)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Monitor externo documentado no RUNBOOK; PROCESSOS diz que depende de contas de terceiros ainda não criadas.
- **Fontes:** `docs/DEPLOYMENT.md:108`
- **O que falta:** Acesso à conta do provedor de uptime (não verificável) e publicação da function `health` na allowlist antes de cadastrar o 3º monitor.
- **Evidência:** docs/DEPLOYMENT.md:108 aponta para docs/RUNBOOK.md 'Monitoramento Externo de Uptime' (RUNBOOK.md:98-125: monitores 'a cadastrar', status page '_pendente_'). docs/PROCESSOS.md:75-77: 'depende de observabilidade externa (Sentry, uptime — etapas 26/27) que exige criar contas de terceiros'. Nenhum artefato de configuração de provedor no repo (grep -rni 'uptimerobot\\|betterstack\\|checkly' .github scripts → 0). Endpoint /functions/v1/health da tabela do RUNBOOK responde 404 em produção (log deploy 20/11/2026 11:36:55: 'Requested function was not found'; `health` fora da allowlist deploy.yml:144).| cético: docs/RUNBOOK.md referenciado por docs/DEPLOYMENT.md:108 (seção Monitoramento Externo); nenhum artefato de configuração de provedor de uptime encontrado no repo.

### F1785 · Etapa 065 (CI): Relatório mensal de minutos de Actions via N8N → planilha

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** github_get_workflow_usage; meta −40%.
- **Fontes:** `docs/execucao/PLANO_WORKFLOWS_GITHUB_ACTIONS_100_ETAPAS_2026-09-27.md:140`
- **O que falta:** Acesso ao N8N/planilha do dono para confirmar se o relatório mensal existe.
- **Evidência:** Nenhum artefato no repo: grep -ril n8n .github scripts → só ci-failure-alert.yml (alerta de falha, não relatório de minutos); grep -rn 'get_workflow_usage\|workflow_usage' .github scripts → 0 resultados. O relatório mensal viveria no N8N e numa planilha externa, aos quais não tenho acesso.| cético: grep -rn -i "workflow_usage" .github scripts → 0 resultados; nenhum workflow coleta minutos de Actions. O fluxo seria do lado N8N/planilha, fora do repo.

### F1940 · E2E isolado com mocks: 4 specs/fixtures Playwright desatualizados (login mock vs rate limiter, chave de sessão, reset modal, heading Win/Loss)

- **Tipo:** Teste
- **O que os docs afirmam:** Doc: 6/10 specs aprovados; 4 falhas por fixtures desatualizadas.
- **Fontes:** `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_0_2026-08-26.md:20,69`
- **O que falta:** Rodar `npx playwright test --project=chromium-desktop` com E2E_TEST_EMAIL e E2E_TEST_PASSWORD válidos e anexar o relatório.
- **Evidência:** Os 4 specs existem e foram ajustados após o doc (git log: commit f145194c9 2026-08-27 'fix: corrigir acessibilidade e isolamento dos testes' alterou tests/e2e/auth-navigation.spec.ts (129 linhas) e src/components/auth/AuthFormCard.tsx). Alinhamento estático confirmado: heading Win/Loss — tests/e2e/win-loss-analysis.spec.ts:78 (/Win\/Loss Analysis/) vs src/pages/WinLossAnalysisPage.tsx:32 (h1 'Win/Loss Analysis'); reset — tests/e2e/reset-password-hibp.spec.ts:84 ('Atualizar Senha') vs src/pages/ResetPassword.tsx:160; login — tests/e2e/auth-navigation.spec.ts:76-79 vs src/components/auth/AuthFormCard.tsx:257,276,356; rate limiter — src/hooks/useLoginRateLimiter.ts:41 rpc get_login_lockout_status coberto pelo mock genérico tests/e2e/auth-navigation.spec.ts:66 ('**/rest/v1/**'); chave de sessão — tests/e2e/global-setup.ts:68 `sb-${projectId}-auth-token` (padrão supabase-js). Rodam no CI via…

### F2092 · actionlint aprovado nos workflows

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Workflows do GitHub Actions têm sintaxe válida segundo actionlint.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:92-92`
- **O que falta:** Rodar actionlint localmente ou adicionar step em pr-checks.yml para tornar a afirmação verificável em CI.
- **Evidência:** actionlint não está instalado no sandbox e o download do binário (gh release download / script oficial) foi bloqueado pela política de execução; `grep -rn actionlint .github/ package.json scripts/` → 0 resultados (nenhum step de CI roda actionlint). Checagens indiretas OK: 118 `uses:` pinados por SHA (grep inverso → 0) e scripts/ci/check-workflow-pins-resolvem.mjs roda em pr-checks.yml:150.| cético: `which actionlint` → vazio (não instalado no sandbox); `grep -rn actionlint .github/ package.json scripts/` → 0 resultados (nenhum step de CI roda actionlint). Sem o binário e sem acesso para instalar/baixar, não há como rodar o gate aqui.
