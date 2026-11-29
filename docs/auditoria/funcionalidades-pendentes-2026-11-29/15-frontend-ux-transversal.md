# Frontend transversal e UX

[Voltar ao índice](README.md)

202 itens não implementados, parciais ou não verificáveis neste domínio.

## Não implementado (41)

### F0627 · Etapa 61 do plano: Inventariar cada ação sem efeito

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Para os 16 módulos, decidir implementar, ocultar ou marcar “em breve”. Saída esperada: matriz botão→efeito→owner. Gate: decisão produto.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:735-735`
- **O que falta:** Produzir em docs/ a matriz botão→efeito→owner dos 16 módulos (casos conhecidos: EmptyStateGuide.tsx:69-78, ApprovalQueue citado em A_planos_execucao.md:65).
- **Evidência:** ausente: grep -rln 'matriz botão\|botão→efeito\|ação sem efeito' docs scripts → só o próprio plano (AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:735), o status (STATUS_100_ETAPAS_2026-08-30.md:211, estado 🔶 'Inventário repo-local; decisão do operador') e menções genéricas em docs/estado/01_FRONTEND_ROTAS.md:368 e docs/prod-readiness.md:907. Nenhum documento com matriz botão→efeito→owner por módulo.| cético: Confirmado e reforçado: docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:65 registra a etapa 61 como 'NI \| sem matriz'; docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:211 está 🔶 sem artefato. grep -rlniE 'matriz.*botão\|botão.*efeito.*owner' docs → só o plano, o status e A_planos_execucao.md (que declara a ausência).

### F0636 · Branding multi-tenant

- **Tipo:** Componente
- **O que os docs afirmam:** A.13 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:456`
- **O que falta:** Tabela de branding por tenant com RLS, hook de leitura e aplicação de CSS vars no ThemeProvider.
- **Evidência:** ausente: grep -rln 'tenant_branding\|tenantBranding\|branding\|Branding' src supabase/functions supabase/migrations → 0; grep -in 'branding\|tenant' snapshot supabase/tables.md → 0; src/contexts só tem DashboardThemeContext.tsx sem 'tenant'. Claim 'NI' CONFIRMADA.| cético: Confirmado: grep -ciE 'brand\|tenant\|franq\|franchise\|white.?label\|logo_url' snapshot supabase/tables.md → 0. Nenhuma tabela _\_settings de tema ou organização no banco real (só settings funcionais: user_app_settings, portfolio_settings etc.). Os hits de primary_color em src/components/race/_ são livery de carro, não tema por tenant.

### F3435 · Componente/tela SettingsPanel (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `SettingsPanel.tsx` — painel principal de configurações.| Doc: construídos e não usados.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:972-986`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:169-169`
- **O que falta:** componente inteiro: criar src/components/settings/SettingsPanel.tsx, rota/menu e montagem, ou remover a afirmação do doc
- **Evidência:** componente SettingsPanel ausente (componentes.json e src/)| cético: ausente: find src -iname "SettingsPanel*" → 0 resultados; grep -rli settingspanel src → 0 resultados (só aparece em docs/DOCUMENTACAO_SISTEMA.md, docs/auditoria/..., nunca em src/)

### F3436 · Componente/tela SlideOverPanel (4 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `SlideOverPanel.tsx` — painel lateral deslizante.| Apêndice A lista 1 módulo(s) de molecules não alcançados pelo grafo determinístico a partir de src/main.tsx. \| SlideOverPanel não move/restaura foco, sem trap, sem Escape, sem role/aria-modal; backdrop sem teclado. \| L84/L90 NI.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1350-1363`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:849-849`, `docs/auditoria/RELATORIO_FALHAS.md:84-88`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:286`
- **O que falta:** componente inteiro: criar o painel lateral com Radix Dialog (role=dialog, aria-modal, foco, Escape) ou remover a afirmação do doc
- **Evidência:** componente SlideOverPanel ausente (componentes.json e src/)| cético: ausente: find src -iname "SlideOverPanel*" → 0 resultados; grep -rli "slideover\\|slide-over" src → 0 resultados; src/components/ui/level-up-celebration.tsx:1-20 é um modal de celebração não relacionado

### F3438 · Componentes não alcançados em src/components/atoms (5)

- **Tipo:** Componente
- **O que os docs afirmam:** Apêndice A lista 5 módulo(s) de atoms não alcançados pelo grafo determinístico a partir de src/main.tsx.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:823-823`
- **O que falta:** os 5 módulos citados (SmartImage.tsx e os 4 'atoms' que na verdade são componentes shadcn de src/components/ui) não existem em src/components/atoms; decisão nominal manter/migrar/deprecar nunca foi tomada
- **Evidência:** componente SmartImage ausente (componentes.json e src/)| cético: ausente: find src -iname "SmartImage*" → 0 resultados; src/components/atoms/ contém apenas LanguageToggle.tsx, LazySection.tsx, SearchTrigger.tsx, SystemHealthBadge.tsx, ThemeToggle.tsx, skeleton.tsx — nenhum dos 5 citados (SmartImage, badge, button, card, input) está nessa pasta

### F3439 · Componentes não alcançados em src/components/errors (2)

- **Tipo:** Componente
- **O que os docs afirmam:** Apêndice A lista 2 módulo(s) de errors não alcançados pelo grafo determinístico a partir de src/main.tsx.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:843-843`
- **O que falta:** PageErrorBoundary.tsx e withErrorBoundary.tsx citados nunca existiram nesse diretório; só há o ErrorBoundary genérico
- **Evidência:** componente PageErrorBoundary ausente (componentes.json e src/)| cético: src/components/errors/ contém só ErrorBoundary.tsx (confirmado por ls); grep -rln "withErrorBoundary\\|PageErrorBoundary" src → 0 resultados

### F3440 · Componentes não alcançados em src/components/ui (13)

- **Tipo:** Componente
- **O que os docs afirmam:** Apêndice A lista 13 módulo(s) de ui não alcançados pelo grafo determinístico a partir de src/main.tsx.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:869-869`
- **O que falta:** componente-âncora do item (Microinteractions.tsx) e 10 dos 13 arquivos citados não existem em lugar nenhum do repo; accordion.tsx e stepper.tsx também ausentes apesar de @radix-ui/react-accordion estar instalado e não usado (package.json:76)
- **Evidência:** componente Microinteractions ausente (componentes.json e src/)| cético: ls src/components/ui (46 arquivos) não contém nenhum dos 13 nomes citados (Microinteractions, accordion, command-palette, enhanced-select, expandable-card, floating-action-button, password-input, password-strength, premium-empty-state, ripple-button, sonner, stepper, swipeable-card); grep -rln para cada termo em src → 0 para 11 deles. Duas funcionalidades equivalentes existem sob outro nome/pasta mas não resgatam o artefato citado: toast via lib 'sonner' direto (package.json:145, usado em src/components/closer/CloserHandoffs.tsx e outros) em vez de wrapper ui/sonner.tsx; command palette existe em src/components/command/CommandPalette.tsx e É montado em src/App.tsx (diferente do ui/command-palette.tsx citado).

### F0649 · Global Multi-Tenant Branding (cores e logos por franquia)

- **Tipo:** Componente
- **O que os docs afirmam:** Backlog: franquias com cores e logos próprias (prioridade baixa).
- **Fontes:** `docs/auditoria_enterprise_v5.md:72`
- **O que falta:** Tabela tenant_branding (cores, logos) com RLS e aplicação no ThemeProvider/CSS vars por tenant.
- **Evidência:** ausente: grep -rln 'tenant_branding\|branding\|franquia\|franchise' src supabase → 0; snapshot supabase/tables.md sem tabela de branding/tenant; src/contexts/DashboardThemeContext.tsx sem 'tenant'. Backlog de prioridade baixa (docs/auditoria_enterprise_v5.md:72) CONFIRMADO como não iniciado.| cético: Confirmado: grep -ciE 'brand\|tenant\|franq\|franchise\|white.?label\|logo_url' snapshot supabase/tables.md → 0. grep -rliE 'tenant_branding\|whitelabel\|franquia' src supabase/functions → 0; os hits de primary_color em src/components/race/* são cores de carro.

### F0657 · Page Layouts customizáveis por perfil

- **Tipo:** Componente
- **O que os docs afirmam:** Falta layouts de página por perfil.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:146`
- **O que falta:** Tudo: tabela de layouts de página de detalhe por perfil (com RLS e updated_at), hook de leitura, editor na UI e aplicação nas páginas de detalhe.
- **Evidência:** ausente: grep -rn 'user_layout_preferences\\|page_layout\\|pageLayout' src supabase → 0; ausente: grep -rniE 'layout.*(role\|perfil)\|(role\|perfil).*layout' src → 0. No banco real só há public.dashboard_layouts (snapshot tables.md:116), layout de dashboard por usuário, que é outra funcionalidade e não layout de página de detalhe por perfil. A própria fonte docs/GAPS_CLASSE_MUNDIAL.md:146 lista o item como gap.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Parcial.

### F0728 · @deprecated removidos

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO VERIFICADO.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:248`
- **O que falta:** Remover o alias Task (types.ts:33-34) migrando consumidores para TaskRecord, e a função legada em useWinLossScenarios.ts:240 migrando para tCritical.
- **Evidência:** grep -rn '@deprecated' src/ supabase/functions/ → 2 ocorrências, as mesmas registradas em docs/estado/09_HOOKS_SERVICES.md §5.4: src/hooks/tasks/types.ts:33 ('@deprecated Use TaskRecord instead') e src/hooks/win-loss/useWinLossScenarios.ts:240 ('@deprecated Use tCritical(dof, 0.95)'). docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:248 marca 'NÃO VERIFICADO'; verificado agora: nada foi removido.| cético: Confirmado. grep -rn '@deprecated' src supabase/functions → as mesmas 2 marcações de docs/estado/09_HOOKS_SERVICES.md:387-390: src/hooks/tasks/types.ts:33-34 (type Task = TaskRecord) e src/hooks/win-loss/useWinLossScenarios.ts:240. Nenhuma foi removida.

### F0776 · Etapa 70 do plano: Criar Definition of Done por rota

- **Tipo:** Doc/config
- **O que os docs afirmam:** Para as 174 rotas, exigir UI, contrato, auth, estados, testes, observabilidade e tráfego. Saída esperada: catálogo 174/174 sem “pronta” por inferência. Gate: owners.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:744-744`
- **O que falta:** Criar catálogo DoD por rota (180 paths atuais de src/routes/AppRoutes.tsx) com os critérios e evidência, ex. docs/rotas-dod.md, e marcar a etapa 70.
- **Evidência:** Etapa segue ⬜ em docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:220 e 'NI — ausente' em docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:72. Catálogo ausente: `ls docs/rotas-dod*` → 0; `grep -rli 'definition of done' docs/` só retorna os 3 docs de plano/postmortem, nenhum catálogo por rota. docs/estado/01_FRONTEND_ROTAS.md existe mas é inventário de rotas (08-16), sem DoD (UI/contrato/auth/estados/testes/observabilidade/tráfego).| cético: ausente: `find . -iname '*dod*' -o -iname '*definition*done*'` (fora node_modules) → só AcompanhamentoPedidoDetalhe.tsx (falso positivo); `grep -rliE '\bdod\b\|routeCatalog\|ROUTE_MANIFEST' scripts e2e tests src` → 0; `grep -rli 'definition of done' docs scripts .github` → só docs de plano/postmortem (AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md, STATUS_100_ETAPAS_2026-08-30.md, A_planos_execucao.md, postmortems/2026-08-30_…

### F0777 · Etapa canônica 26/08 nº 70: Definition of Done por rota (175 rotas)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 70 (plano 26/08, matriz de status 30/08, estado ⬜): UI, contrato, auth, estados, testes, observabilidade, tráfego; catálogo sem "pronta" por inferência.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:220-220`
- **O que falta:** Idem F0776: catálogo 175/175 (ou 180 atuais) com DoD por rota.
- **Evidência:** Mesmo artefato de F0776: docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:220 (⬜, denominador 175); `ls docs/rotas-dod*` → 0 resultados; AppRoutes.tsx tem 180 `path=` únicos extraídos (grep -oE 'path="[^"]*"'| sort -u), mas nenhum catálogo de DoD os referencia. \| cético: Mesmo artefato de F0776: `ls docs/rotas-dod*` → 0; buscas por dod/routeCatalog em scripts/e2e/tests/src → 0. AppRoutes.tsx tem 180 `path=` únicos sem catálogo associado.

### F0791 · Literais de status soltos (~35) em goals/tasks/activities/orders/battles/bets/quote_cadence_items/onboarding_tracks → constantes por domínio

- **Tipo:** Doc/config
- **O que os docs afirmam:** Domínios ainda comparam literal solto (=== 'completed'/'won'); criar constante por domínio no padrão SALE_STATUS. pipeline_stages.id === 'won' e AudioContext.state são exceções.
- **Fontes:** `docs/TYPE_DEBT.md:92-103`
- **O que falta:** Criar TASK/GOAL/ACTIVITY/ORDER/BATTLE/BET/QUOTE_CADENCE_ITEM/ONBOARDING_TRACK_STATUS em src/constants/index.ts e substituir os literais.
- **Evidência:** src/constants/index.ts só define DEAL_STATUS (:28) e SALE_STATUS (:95); `grep -n 'TASK_STATUS\\|GOAL_STATUS\\|ORDER_STATUS\\|BATTLE_STATUS\\|BET_STATUS\\|ACTIVITY_STATUS' src/constants/index.ts` → 0 e `grep -rln 'export const TASK_STATUS\\|GOAL_STATUS\\|ORDER_STATUS' src` → 0. Literais soltos persistem (45 ocorrências de `=== 'completed'`/`=== 'won'` fora de testes), ex.: src/hooks/bi/useChurnTaskCompletion.ts:43, src/hooks/useSDRMetrics.ts:366, src/hooks/cadences/useQuoteCadenceComparison.ts:55, src/components/competitive/BattleArena.tsx:77, PerformanceBets.tsx:281, src/components/clients/OrderDetailsDialog.tsx:47-150, OrdersTable.tsx:72. Confere com docs/TYPE_DEBT.md:92-103 (pendente).| cético: `grep -rln 'TASK_STATUS\\|GOAL_STATUS\\|ORDER_STATUS\\|BATTLE_STATUS\\|BET_STATUS\\|ACTIVITY_STATUS' src` → só artefatos que não atendem: src/hooks/orders/useOrderTracking.ts:32 `const ORDER_ST…

### F0793 · Matriz botão→efeito (ações sem efeito)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 61 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:65`
- **O que falta:** Produzir matriz botão→efeito (doc ou script que liste onClick sem mutation/navegação).
- **Evidência:** `grep -rln 'botão→efeito\\|matriz.*bot[aã]o' docs/ scripts/` só retorna os docs de plano (AUDITORIA_EXAUSTIVA_2026-08-26, A_planos_execucao.md:65 'NI — sem matriz', STATUS_100_ETAPAS); nenhum arquivo de matriz ou script de inventário de ações. (O exemplo citado 'aprovada e enviada' em ApprovalQueue.tsx não existe mais: `grep -rn 'aprovada e enviada' src` → 0.)| cético: ausente: `find . -iname '*matriz*' -o -iname '*botao*efeito*' -o -iname '*button*effect*'` → só docs/auditoria/MATRIZ_FORENSE_BANCOS_E_CONTRATOS_2026-08-26.md (outro tema); `grep -rniE 'button.?effect\|action.?inventory' scripts` → 0.

### F0838 · Storybook / Component-Driven Development

- **Tipo:** Doc/config
- **O que os docs afirmam:** Componentes isolados via Storybook ou equivalente.
- **Fontes:** `docs/ENGINEERING_MANIFESTO.md:15`
- **O que falta:** Configurar Storybook (ou equivalente) ou documentar a alternativa formal.
- **Evidência:** ausente: `ls -d .storybook` → não existe; `grep -i 'storybook\|ladle\|histoire' package.json` → 0 resultados; `grep -rni storybook docs/` → só docs/ENGINEERING_MANIFESTO.md:15 (diretriz aspiracional: 'Storybook ou padrões de isolamento total'), nenhuma alternativa documentada.| cético: ausente: `ls -d .storybook` → não existe; `grep -ci storybook package.json` → 0; `grep -rli 'storybook\|ladle' docs` → só docs/ENGINEERING_MANIFESTO.md.

### F3444 · Helper órfão useAnnounce

- **Tipo:** Hook
- **O que os docs afirmam:** useAnnounce: A11y announcer não plugado em rotas; arquivo de lógica pura nunca importado (ou quase).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:127`
- **O que falta:** arquivo src/hooks/useAnnounce.ts não existe no HEAD atual
- **Evidência:** hook useAnnounce ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "useAnnounce*" → 0 resultados; grep -rln useAnnounce src → 0 resultados

### F3445 · Helper órfão useCursorPagination

- **Tipo:** Hook
- **O que os docs afirmam:** useCursorPagination: paginação cursor-based não adotada nas listas grandes; arquivo de lógica pura nunca importado (ou quase).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:122`
- **O que falta:** arquivo src/hooks/useCursorPagination.ts não existe no HEAD atual
- **Evidência:** hook useCursorPagination ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "useCursorPagination*" → 0 resultados; grep -rln useCursorPagination src → 0 resultados

### F3446 · Helper órfão useOptimisticMutation

- **Tipo:** Hook
- **O que os docs afirmam:** useOptimisticMutation: wrapper de mutations otimistas não aplicado em CRUDs; arquivo de lógica pura nunca importado (ou quase).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:123`
- **O que falta:** arquivo src/hooks/useOptimisticMutation.ts não existe no HEAD atual
- **Evidência:** hook useOptimisticMutation ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "useOptimisticMutation*" → 0 resultados; grep -rln useOptimisticMutation src → 0 resultados

### F3447 · Helper órfão usePrefetchRoute

- **Tipo:** Hook
- **O que os docs afirmam:** usePrefetchRoute: prefetch de rotas não usado; arquivo de lógica pura nunca importado (ou quase).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:128`
- **O que falta:** arquivo src/hooks/usePrefetchRoute.ts não existe no HEAD atual
- **Evidência:** hook usePrefetchRoute ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "usePrefetchRoute*" → 0 resultados; grep -rln usePrefetchRoute src → 0 resultados

### F3448 · Helper órfão useUnsavedChanges

- **Tipo:** Hook
- **O que os docs afirmam:** useUnsavedChanges: guard de mudanças não salvas não plugado em forms; arquivo de lógica pura nunca importado (ou quase).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:126`
- **O que falta:** arquivo src/hooks/useUnsavedChanges.ts não existe no HEAD atual
- **Evidência:** hook useUnsavedChanges ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "useUnsavedChanges*" → 0 resultados; grep -rln useUnsavedChanges src → 0 resultados

### F3449 · Hook órfão useIsDesktop

- **Tipo:** Hook
- **O que os docs afirmam:** Exportado em `src/hooks/useMediaQuery.ts` com zero referência em src/, tests/ e scripts/, inclusive dentro do próprio arquivo (critério rg -w).
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:187`
- **O que falta:** símbolo useIsDesktop não existe em src/hooks/useMediaQuery.ts nem em nenhum outro arquivo
- **Evidência:** hook useIsDesktop ausente (hooks.json e arquivos src/)| cético: src/hooks/useMediaQuery.ts:1-38 (arquivo lido inteiro) só exporta useMediaQuery, useIsMobile e usePrefersReducedMotion — useIsDesktop não existe mais nesse arquivo, mais grave que 'órfão' (nem a definição está presente)

### F3450 · Hook órfão useIsTablet

- **Tipo:** Hook
- **O que os docs afirmam:** Exportado em `src/hooks/useMediaQuery.ts` com zero referência em src/, tests/ e scripts/, inclusive dentro do próprio arquivo (critério rg -w).
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:188`
- **O que falta:** símbolo useIsTablet não existe em src/hooks/useMediaQuery.ts nem em nenhum outro arquivo
- **Evidência:** hook useIsTablet ausente (hooks.json e arquivos src/)| cético: src/hooks/useMediaQuery.ts:1-38 (arquivo lido inteiro) só exporta useMediaQuery, useIsMobile e usePrefersReducedMotion — useIsTablet não existe nesse arquivo

### F3451 · Hook órfão useIsTouchDevice

- **Tipo:** Hook
- **O que os docs afirmam:** Exportado em `src/hooks/useMediaQuery.ts` com zero referência em src/, tests/ e scripts/, inclusive dentro do próprio arquivo (critério rg -w).
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:189`
- **O que falta:** símbolo useIsTouchDevice não existe em src/hooks/useMediaQuery.ts nem em nenhum outro arquivo
- **Evidência:** hook useIsTouchDevice ausente (hooks.json e arquivos src/)| cético: src/hooks/useMediaQuery.ts:1-38 (arquivo lido inteiro) só exporta useMediaQuery, useIsMobile e usePrefersReducedMotion — useIsTouchDevice não existe nesse arquivo

### F3452 · Hook órfão usePrefersDarkMode

- **Tipo:** Hook
- **O que os docs afirmam:** Exportado em `src/hooks/useMediaQuery.ts` com zero referência em src/, tests/ e scripts/, inclusive dentro do próprio arquivo (critério rg -w).
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:195`
- **O que falta:** símbolo usePrefersDarkMode não existe em src/hooks/useMediaQuery.ts nem em nenhum outro arquivo
- **Evidência:** hook usePrefersDarkMode ausente (hooks.json e arquivos src/)| cético: src/hooks/useMediaQuery.ts:1-38 (arquivo lido inteiro) só exporta useMediaQuery, useIsMobile e usePrefersReducedMotion — usePrefersDarkMode não existe nesse arquivo

### F3453 · Hook useAsync.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useAsync.ts` — async wrapper.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** arquivo src/hooks/useAsync.ts (wrapper async genérico) não existe no HEAD atual
- **Evidência:** hook useAsync ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "useAsync.ts" → 0 resultados; único achado parecido é src/hooks/win-loss/useAsyncReplayQueue.ts, hook de domínio (fila de replay de win-loss) não relacionado a um wrapper async genérico

### F3454 · Hook useAutoSave.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useAutoSave.ts` — auto-save.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** arquivo src/hooks/useAutoSave.ts não existe no HEAD atual
- **Evidência:** hook useAutoSave ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "useAutoSave*" → 0 resultados; grep -rln useAutoSave src → 0 resultados

### F3455 · Hook useBulkSelection.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useBulkSelection.ts` — seleção em massa.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** arquivo src/hooks/useBulkSelection.ts não existe no HEAD atual
- **Evidência:** hook useBulkSelection ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "useBulkSelection*" → 0 resultados; grep -rln useBulkSelection src → 0 resultados

### F3457 · Hook useCopyToClipboard.tsx

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useCopyToClipboard.tsx` — copiar para clipboard.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** arquivo src/hooks/useCopyToClipboard.tsx não existe no HEAD atual
- **Evidência:** hook useCopyToClipboard ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "useCopyToClipboard*" → 0 resultados; grep -rln useCopyToClipboard src → 0 resultados

### F3458 · Hook useDataExport.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useDataExport.ts` — exportação de dados.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** arquivo src/hooks/useDataExport.ts não existe no HEAD atual
- **Evidência:** hook useDataExport ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "useDataExport*" → 0 resultados; grep -rln useDataExport src → 0 resultados

### F3459 · Hook useDataImport.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useDataImport.ts` — importação de dados.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** arquivo src/hooks/useDataImport.ts não existe no HEAD atual
- **Evidência:** hook useDataImport ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "useDataImport*" → 0 resultados; grep -rln useDataImport src → 0 resultados

### F3461 · Hook useEnhancedToast.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useEnhancedToast.ts` — toast aprimorado.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** arquivo src/hooks/useEnhancedToast.ts não existe no HEAD atual
- **Evidência:** hook useEnhancedToast ausente (hooks.json e arquivos src/)| cético: ausente: find src -iname "useEnhancedToast*" → 0 resultados; grep -rln useEnhancedToast src → 0 resultados

### F3462 · Hook useFilter.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useFilter.ts` — filtros genéricos.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** um hook de filtro genérico (src/hooks/useFilter.ts) não existe; só há implementações de filtro duplicadas por domínio
- **Evidência:** hook useFilter ausente (hooks.json e arquivos src/)| cético: ausente como hook genérico: find src -iname "useFilter.ts" → 0 resultados. Existem apenas hooks de domínio com nome parecido mas não equivalentes — src/hooks/customer-success/useFilteredCS360Data.ts:12 e src/hooks/win-loss/useWinLossData.ts:22 (useFilteredWinLossAnalyses) — ambos acoplados a uma entidade específica, não um 'useFilter' genérico reutilizável como descrito.

### F3464 · Hook useHapticFeedback.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useHapticFeedback.ts` — feedback háptico.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** não há hook useHapticFeedback.ts em src/hooks; a função equivalente mora em src/lib/haptics.ts e não é um hook React
- **Evidência:** hook useHapticFeedback ausente (hooks.json e arquivos src/)| cético: ausente como hook: find src/hooks -iname "useHapticFeedback*" → 0 resultados; o critério deste item exige arquivo em src/hooks (diferente de F3443, cujo próprio artefato esperado já previa 'navigator.vibrate' como alternativa). Existe utilitário relacionado mas fora de src/hooks: src/lib/haptics.ts:16-22 (triggerHaptic/navigator.vibrate), que não satisfaz o critério específico deste item ('arquivo existe em src/hooks... exporta o hook').

### F0883 · App nativo iOS/Android (hoje PWA)

- **Tipo:** Outro
- **O que os docs afirmam:** Hoje é PWA; falta app nativo.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:114`
- **O que falta:** Projeto nativo (Capacitor/React Native) com build e publicação nas lojas; hoje só PWA.
- **Evidência:** Só PWA: package.json:185 vite-plugin-pwa, vite.config.ts:4,12 VitePWA, public/manifest.json. `rg -i 'capacitor\|react-native\|expo' package.json vite.config.ts` → 0 resultados.| cético: Rodei `rg -i 'capacitor\|react-native\|expo' package.json` → 0 resultados, confirmando ausência de qualquer wrapper nativo.

### F0884 · App nativo/offline/scanner de cartão/notas de voz/check-in geo/rotas

- **Tipo:** Outro
- **O que os docs afirmam:** Só PWA via VitePWA; geolocation, MediaRecorder e OCR = 0.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:37`
- **O que falta:** Nenhum artefato de geolocalização, gravação de voz ou OCR existe em src/.
- **Evidência:** vite.config.ts:12 VitePWA presente; `rg -n 'geolocation\|MediaRecorder\|getUserMedia\|tesseract' src/` → 0 resultados (nenhum check-in geo, nota de voz ou OCR).| cético: Rodei `rg -n 'geolocation\|MediaRecorder\|getUserMedia\|tesseract' src/` → 0 resultados, confirmando ausência total dessas capacidades.

### F0886 · Custom Apps (mini-apps internos)

- **Tipo:** Outro
- **O que os docs afirmam:** Falta mini-apps internos.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:148`
- **O que falta:** Nenhum artefato de registro dinâmico de mini-apps existe.
- **Evidência:** ausente: `rg -i 'mini-?app\|custom.?app\|miniApp' src/` → 0 resultados; src/components/layout/sidebar/sidebarMenuData.ts é menu estático sem registro dinâmico.| cético: Rodei `rg -i 'mini-?app\|custom.?app' src/` → 0 resultados, confirmando ausência de qualquer mecanismo de mini-apps.

### F0888 · i18n / multi-idioma

- **Tipo:** Outro
- **O que os docs afirmam:** UI hardcoded em pt-BR; nenhum framework multi-idioma.
- **Fontes:** `docs/FEATURE_SUMMARY.md:87-87`
- **O que falta:** Nenhum framework de internacionalização instalado; UI 100% pt-BR hardcoded.
- **Evidência:** ausente: `rg 'i18next\|react-intl\|lingui\|formatjs' package.json` → 0 resultados; `ls src/locales src/i18n` → não existem.| cético: Rodei `rg -n 'i18next\|react-intl\|lingui\|formatjs' package.json` → 0 resultados, confirmando ausência de framework i18n.

### F0889 · Lightning App Builder equivalente

- **Tipo:** Outro
- **O que os docs afirmam:** Falta construtor de apps/páginas drag-and-drop.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:152`
- **O que falta:** Construtor de páginas/apps drag-and-drop genérico não existe.
- **Evidência:** Só existe @dnd-kit (package.json:71-73) usado em src/components/tasks/TaskQueue.tsx:14 (fila de tarefas) e src/components/win-loss/DashboardLayoutEditor.tsx (reordenar widgets de um dashboard, montado em src/pages/WinLossIntelligence.tsx:525); `rg -i 'page.?builder\|app.?builder'` src/ → 0 resultados.| cético: Rodei `rg -i 'page.?builder\|app.?builder' src/` → 0 resultados; apenas @dnd-kit usado em contextos pontuais (fila de tarefas, editor de layout de dashboard Win/Loss), nenhum construtor de páginas/apps genérico.

### F0914 · Multi-timezone awareness

- **Tipo:** Service/lib
- **O que os docs afirmam:** Falta tratamento de fuso horário por usuário.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:162`
- **O que falta:** Coluna de fuso por usuário com RLS, mais um hook que o aplique nas datas da UI e nos agendamentos.
- **Evidência:** Banco real: tabela profiles não existe (grep 'public.profiles' tables.md → 0; tables/public/ só tem send_time_profiles, contact_send_time_profile); nenhuma tabela de usuário tem fuso (grep timezone em tables.md → 0; colunas timezone só em auto_task_queue_settings.md:23, cadence_alert_templates.md:30, cadence_outcome_rules.md:30, default 'America/Sao_Paulo'). Front: src/types/index.ts:71 timezone?: string no tipo Profile, mas rg '\.timezone' em src/hooks e src/contexts → 0; usos de timezone são por regra de cadência/fila (src/components/sales/cadence/CadenceOutcomeConfig.tsx:81, src/pages/AdminFilaTarefasAutomaticas.tsx:64), não por usuário. src/utils/dateHelpers.ts usa o fuso do navegador.| cético: Banco real: grep timezone em tables/public/*.md → só auto_task_queue_settings, cadence_alert_templates, cadence_outcome_rules e send_time_profiles. send_time_profiles é por venda (policy em s…

### F3495 · Preferências granulares de notificação (notification_preferences.push_enabled, deal_updates, task_reminders, team_mentions, daily_digest)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas fantasmas: declaradas num segundo CREATE TABLE IF NOT EXISTS (mig/20260104182000:35) que virou no-op; não estão em types.ts.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:212,245`
- **O que falta:** Tudo: criar as 5 colunas por migration nova (ALTER TABLE notification_preferences ADD COLUMN), regenerar types.ts, montar a UI de preferências que grave essas flags e fazer os envios (push, lembretes de tarefa, menções, resumo diário) respeitarem cada uma.
- **Evidência:** coluna push_enabled ausente em tables/public/notification_preferences.md (tabela existe)| cético: Banco real: snapshot tables/public/notification_preferences.md, tabela de colunas linhas 18-33, tem só id, email, is_active, frequency, notify_stagnant_deals, notify_inactive_clients, notify_at_risk_goals, stagnant_threshold_days, inactive_threshold_days, preferred_time, created_at, updated_at, consecutive_days_threshold e user_id. Nenhuma das 5 colunas aparece. grep -rl 'push_enabled\|team_mentions\|daily_digest\|task_reminders\|deal_updates' no diretório tables do snapshot → 0 resultados, ou seja, não estão em nenhuma tabela de produção. Código: o mesmo grep em src e supabase/functions → 0 resultados, e as variantes camelCase (pushEnabled, teamMentions, dailyDigest, taskReminders, dealUpdates) em src → 0 resultados. Quem usa notification_preferences (src/hooks/useNotificationPreferences.t…

### F0928 · Chaos Engineering Suite para resiliência de UI

- **Tipo:** Teste
- **O que os docs afirmam:** Suíte de Chaos Engineering implementada para resiliência de UI.
- **Fontes:** `docs/reports/AUDIT_REPORT.md:53-53`
- **O que falta:** Nenhum artefato existe. Falta criar a suíte (ex.: tests/e2e/chaos-*.spec.ts com page.route abortando ou atrasando chamadas ao Supabase) ou corrigir o doc que afirma que ela existe.
- **Evidência:** ausente: grep -rli chaos --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=docs . → 0 resultados (nenhum arquivo em src/, tests/, e2e/, scripts/, supabase/). A única menção é a própria afirmação em docs/reports/AUDIT_REPORT.md:53.| cético: ausente: grep -rli 'chaos\|fault.inject\|injectFault' --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git . \| grep -v ^./docs → 0 resultados; ausente: grep -rln 'route.abort' tests e2e src → 0 (nenhum teste de falha de rede injetada).

## Parcial (161)

### F0626 · Botões/comandos sem handler real em EmptyStateGuide

- **Tipo:** Ação/botão
- **O que os docs afirmam:** A auditoria confirmou botões/comandos visíveis sem handler real no módulo EmptyStateGuide.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:234-234`
- **O que falta:** Dar handler real aos dois botões de EmptyStateGuide.tsx:69-78 ou ocultá-los/marcá-los como 'em breve'.
- **Evidência:** src/components/purchase-intelligence/EmptyStateGuide.tsx:69-80: dois <Button> ('Começar Configuração' e 'Ver Documentação') sem onClick, sem asChild/href e sem rótulo 'em breve'. Componente montado em PurchaseIntelligenceHub.tsx:19,103 → src/pages/PurchaseIntelligence.tsx:7 → AppRoutes.tsx:701, menu sidebarMenuData.ts:276 (/inteligencia-compras). Incompletude declarada CONFIRMADA.| cético: Confirmado: src/components/purchase-intelligence/EmptyStateGuide.tsx:69-78 tem dois <Button> ('Começar Configuração' e 'Ver Documentação') sem onClick/asChild/href e sem rótulo 'em breve'; o componente é montado em PurchaseIntelligenceHub.tsx:19,103.

### F0628 · Etapa canônica 26/08 nº 61: Inventariar cada ação sem efeito (16 módulos)

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Etapa canônica 61 (plano 26/08, matriz de status 30/08, estado 🔶): implementar, ocultar ou "em breve"; matriz botão→efeito→owner.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:211-211`
- **O que falta:** Concluir o inventário da etapa 61 e corrigir ou ocultar os botões sem handler (pelo menos EmptyStateGuide.tsx:69-78).
- **Evidência:** Critério 'nenhum botão sem handler real sem rótulo em breve' falha: src/components/purchase-intelligence/EmptyStateGuide.tsx:69-80 tem dois botões sem onClick. Rótulos 'em breve' no src são só textos de estado vazio (DailyChallengesCard.tsx:108, WeeklyChallengesCard.tsx:322, TournamentBrackets.tsx:177). Status 🔶 em docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:211.| cético: Confirmado: o critério 'nenhum botão sem handler sem rótulo em breve' falha em src/components/purchase-intelligence/EmptyStateGuide.tsx:69-78 (dois botões sem onClick). A etapa está 🔶 em STATUS_100_ETAPAS_2026-08-30.md:211 e 'NI' em A_planos_execucao.md:65.

### F4695 · 14 handlers só com toast e ~55 botões sem onClick

- **Tipo:** Componente
- **O que os docs afirmam:** Doc: 14 handlers que só mostram toast; cerca de 55 botões sem onClick confirmados; 4 `disabled` fixos com efeito de negócio (AssinaturaDigital 2×, NextBestWinLossCard "Sem conta", QuoteCadenceCard).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:204-206`
- **O que falta:** Critério exige 'contagem de botões mortos/toast-only zerada'; o caso NextBestWinLossCard 'Sem conta' (citado no próprio doc como pendência) segue sem handler nem CTA alternativo. Falta adicionar ação/explicação a esse botão.
- **Evidência:** src/components/win-loss/NextBestWinLossCard.tsx:49-51: botão 'Sem conta' com `disabled` fixo, sem handler, quando !data.accountId — beco sem saída real. src/pages/AssinaturaDigital.tsx:429 (botão Eye disabled quando !doc.file_url — estado correto, não é bug) e :437-447 (botão Send disabled fixo, com tooltip signatureIntegrationMessage e banner em :266-278 'Envio e assinatura eletrônica desativados' — limitação documentada ao usuário, não dead-button silencioso).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0633 · 82 botões icon-only sem nome acessível

- **Tipo:** Componente
- **O que os docs afirmam:** Há 82 botões icon-only alcançáveis sem nome acessível estático.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:269-269`
- **O que falta:** Injetar a sessão autenticada no a11y-sweep (ou storageState) para varrer as rotas internas, ampliar routes.ts e adicionar aria-label aos <Button size="icon"> sem nome.
- **Evidência:** Gate existe: tests/a11y/axe-sweep.spec.ts:106-146 roda AxeBuilder withTags (inclui button-name) e expect(blocking).toEqual([]) salvo A11Y_REPORT_ONLY; .github/workflows/a11y-sweep.yml dispara em pull_request paths src/** sem REPORT_ONLY (env só HUSKY/VITE placeholders, linhas 32-52); tests/a11y/routes.ts cobre 10 rotas (/auth, /, /pipeline, /clientes, /playbooks, /win-loss-intelligence, /bi-gestor, /admin/conexoes, /configuracoes, 404) e ignoreRules nunca inclui button-name. Heurística estática: 209 ocorrências de size="icon" em src, só 113 com aria-label em até 3 linhas → ~96 botões icon-only potencialmente sem nome estático fora das rotas cobertas. Contagem '82' não verificável sem executar axe no app.| cético: Confirmado e reforçado: a cobertura real no CI é ainda menor. tests/a11y/axe-sweep.spec.ts:5 define AUTH_INJECTED = LOVABLE_BROWSER_AUTH_STATUS==='injected' e :85-86 aplica tes…

### F0635 · App mobile/offline

- **Tipo:** Componente
- **O que os docs afirmam:** Não iniciado; só shell offline PWA.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:171`
- **O que falta:** Fila offline persistente (IndexedDB e replay ao reconectar) para atividades, com indicação na UI.
- **Evidência:** Shell offline existe: vite.config.ts:12-45 VitePWA com precache, navigateFallback index.html e runtimeCaching NetworkFirst para *.supabase.co (maxAgeSeconds 300). Fila offline de atividades ausente: grep -rln 'offlineQueue\|useOfflineQueue\|BackgroundSync\|navigator.onLine' src → só src/components/atoms/SystemHealthBadge.tsx (indicador). Claim 'só shell offline PWA' CONFIRMADA.| cético: Confirmado: o shell PWA está em vite.config.ts:12-45. Não há fila offline persistente: grep -rliE 'offline\|indexeddb\|idb-keyval\|localforage' src → só badges, useSyncedSetting e App.tsx:47 (networkMode 'offlineFirst' de queries do TanStack, em memória e sem persistência); nenhuma dependência idb/dexie/localforage em package.json.

### F0637 · Button com variantes default, destructive, outline, secondary, ghost, link, glow, glow-secondary, glow-success, glow-accent, glow-pulse, glow-pulse-success, gl…

- **Tipo:** Componente
- **O que os docs afirmam:** @/components/ui/button com 13 variantes.
- **Fontes:** `docs/DESIGN_SYSTEM.md:129-163,466-471`
- **O que falta:** Adicionar as 3 variantes em buttonVariants ou corrigir docs/DESIGN_SYSTEM.md:129-163.
- **Evidência:** src/components/ui/button.tsx:12-25 define 10 variantes: default, destructive, outline, secondary, ghost, link, glow, glow-pulse, glow-pulse-success, glow-success. Ausentes: glow-secondary, glow-accent, glow-pulse-accent (grep -rn 'glow-secondary\|glow-accent' src → 0). Doc DESIGN_SYSTEM.md:129-163 afirma 13.| cético: Confirmado: src/components/ui/button.tsx:10-25 tem 10 variantes; faltam glow-secondary, glow-accent e glow-pulse-accent. git log -S 'glow-secondary' -- button.tsx → removidas em 2ee31b410 ('fix: button/ripple-button haptic+ripple...'), commit que não registra decisão de remover variantes, então não conta como REMOVIDO_INTENCIONALMENTE.

### F0639 · Centro de preferências de push (categorias, horários)

- **Tipo:** Componente
- **O que os docs afirmam:** Falta UI de preferências de push por categoria e horário.
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:104`
- **O que falta:** Preferências de push por categoria/horário (dado, UI e filtro em send-push-notification) e inclusão de push-subscribe/send-push-notification na allowlist de deploy.yml:144.
- **Evidência:** Tabela public.notification_preferences existe com RLS (snapshot tables.md:215, 5 policies; colunas notify_stagnant_deals/notify_inactive_clients/notify_at_risk_goals/frequency/preferred_time) e UI em src/components/notifications/NotificationPreferenceCard.tsx:142-211 via src/hooks/useNotificationPreferences.ts:26,44,67, montada em src/pages/Notificacoes.tsx (rota AppRoutes.tsx:952). Porém são preferências de e-mail/alertas: supabase/functions/send-push-notification/index.ts não lê notification_preferences (grep 'notification_preferences\|quiet\|categor' → 0); BrowserPushSettings.tsx só subscribe/unsubscribe (linhas 29-32,155-164). Além disso push-subscribe e send-push-notification NÃO estão na allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep → 0) → não deployadas em produção, embora src/hooks/usePushNotifications.ts:58,136,187 as invoque.| cético: Confirmado: public.notificati…

### F4704 · Componente NavLink.tsx

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `NavLink.tsx` — link de navegação.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1350-1363`
- **O que falta:** Critério exige componente 'importado/renderizado por uma página alcançável por rota'; não ocorre — NavLink.tsx é código órfão, usado só pelo próprio re-export.
- **Evidência:** src/components/navigation/NavLink.tsx:54-105 existe e é reexportado em src/components/navigation/index.ts:3. grep -rn "NavLink" src só retorna o próprio arquivo e esse barrel — nenhuma página/componente alcançável por rota importa NavLink do barrel e o renderiza. AppSidebar.tsx importa apenas NavItem/NavGroup do mesmo barrel.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4720 · Componente/tela App (7 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** src/App.tsx importa Toaster as SonnerComponent direto de sonner; main tem src/components/ui/toaster.tsx próprio.| App.tsx encadeia HelmetProvider → QueryClientProvider → TooltipProvider → PageErrorBoundary → XPToastProvider → BrowserRouter → KeyboardShortcutsProvider → AuthProvider → CommandPalette → Routes. \| React 10/10: error boundaries presentes. \| Checklist de acessibilidade. \| ADR-002: DevTools integrado para debugging. \| React.StrictMode está aninhado em src/main.tsx e src/App.tsx. \| JÁ RESOLVIDO (órfão), mas duplicidade persiste: App.tsx:20 importa components/performance; MainLayout.tsx:61 outro em components/admin.
- **Fontes:** `docs/agentes/veredicto-branches-vivas-261117.md:187-190`, `docs/DOCUMENTACAO_SISTEMA.md:99-125`, `docs/reports/QA_ONDA_L_FINAL.md:86-86`, `docs/accessibility-checklist.md:8`, `docs/decisions/ADR-002-react-query-over-redux.md:29-29`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:272-272` e mais 1
- **O que falta:** Unificar StrictMode (manter só em main.tsx ou só em App.tsx) e as duas implementações de PerformanceMonitor (performance/ vs admin/) — bugs já apontados pelo próprio doc seguem presentes. React Query Devtools e nome 'PageErrorBoundary' citados nos docs não existem no código atual.
- **Evidência:** src/main.tsx:27-29 envolve <App/> em <React.StrictMode>; src/App.tsx:87,128 envolve toda a árvore em outro <React.StrictMode> aninhado — viola 'apenas um StrictMode na árvore'. PerformanceMonitor duplicado: App.tsx:20,114 monta '@/components/performance/PerformanceMonitor'; MainLayout.tsx:60-62,223 monta outra implementação de '@/components/admin/PerformanceMonitor' — viola 'uma única implementação'. 'PageErrorBoundary' citado nos docs não existe no código (grep -rn "PageErrorBoundary" src → 0 resultados; App.tsx usa GlobalErrorBoundary, src/App.tsx:13,94,123). '@tanstack/react-query-devtools' ausente de package.json (grep → 0 resultados) e <ReactQueryDevtools/> não aparece em App.tsx.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4721 · Componente/tela AppSidebar (6 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Sidebar com 3 modos de visualização, switcher para admin/manager, menus contextuais por perfil (5 principais + ferramentas), seções Sistema e Administração (somente admin).| Doc lista o componente `AppSidebar.tsx` — sidebar com navegação completa. \| Navegação lateral por modo. \| Sidebar colapsável com tooltips e skeleton durante carregamento de roles; footer com avatar, nome, e-mail e badge. \| src/components/layout/sidebar/sidebarMenuData.ts (310 linhas) consumido por AppSidebar.tsx:42 (getMainItems/getGroupedItems/systemItems/adminOnlyItems) → RoleAwareSidebar.tsx → MainLayout.tsx:106. \| NÃO INICIADO: interface MenuItem {title,url,icon} sem papel; só adminOnlyItems filtrado em AppSideb…
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:392-398; docs/FUNCIONALIDADES_SISTEMA.md:434-434`, `docs/DOCUMENTACAO_SISTEMA.md:1350-1363`, `docs/FUNCIONALIDADES_COMPLETAS.md:630-630`, `docs/FUNCIONALIDADES_SISTEMA.md:399-401`, `docs/estado/01_FRONTEND_ROTAS.md:235-236`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:56`
- **O que falta:** Critério 'itens Manager ocultos para vendedor via metadado de papel' não satisfeito: ocultação funciona na prática, mas via array fixo separado, não via campo de papel na interface MenuItem — lacuna já declarada no doc e ainda presente.
- **Evidência:** Cadeia real: sidebarMenuData.ts → AppSidebar.tsx:40-42,61 (useUserRoles) → RoleAwareSidebar.tsx → MainLayout.tsx. sidebarMenuData.ts:61-65 define `export interface MenuItem { title: string; url: string; icon: LucideIcon; }` — sem campo de papel, como o doc já descrevia ('NÃO INICIADO: interface MenuItem sem papel'). Bloqueio de 'Administração' em AppSidebar.tsx:287-296 é por `userType === 'admin'` sobre array separado (adminOnlyItems), não por metadado de papel no item.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4724 · Componente/tela BrowserPushSettings (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** BrowserPushSettings em Notificacoes.tsx; sem categorias nem horários.| Doc lista o componente `BrowserPushSettings.tsx` — push notifications do navegador.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:169`, `docs/DOCUMENTACAO_SISTEMA.md:972-986`
- **O que falta:** UI e persistência de preferências por categoria de alerta e de janela de silêncio (não perturbe) — inexistentes no componente.
- **Evidência:** src/components/settings/BrowserPushSettings.tsx (234 linhas, lido por completo): só há subscribe/unsubscribe/botão de teste; grep por 'categoria\|silen\|silêncio\|quiet\|dnd\|horário' no arquivo → 0 resultados. Rota/montagem confirmadas (src/pages/Notificacoes.tsx:49,486; src/routes/AppRoutes.tsx:952), mas o critério 'preferências por categoria e janela de silêncio persistidas' não é atendido.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4729 · Componente/tela LeadScoringDashboard (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** 46 arquivos > 400 linhas; plano de extrair helpers/sub-componentes (<300 linhas) de LeadScoringDashboard (1061), RaceArena (982), Client360View (943), Speedometer (878) e PricingIntelligenceHub.| Doc lista componentes gigantes e index.css de 63 KB; gap pede quebrar os 5 maiores.
- **Fontes:** `docs/reports/AUDIT_2026-07-13.md:37-56`, `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:53,55`
- **O que falta:** Quebrar RaceArena.tsx (630 linhas) e Speedometer.tsx (803 linhas) em subcomponentes/*Helpers.ts — ainda não feito.
- **Evidência:** wc -l confirma: src/components/race/RaceArena.tsx = 630 linhas; src/components/dashboard/Speedometer.tsx = 803 linhas (ambos acima do limite de 400 do critério). Em contraste, src/components/pricing/PricingIntelligenceHub.tsx = 155 linhas e os diretórios src/components/lead-scoring/ (LeadScoringDashboard.tsx, LeadScoringHeader.tsx, LeadScoringKpis.tsx, LeadScoringSkeleton.tsx) e src/components/clients/ (Client360View.tsx + Client360ViewHelpers.ts, Client360Header.tsx, Client360KpiCards.tsx etc.) já foram quebrados em subcomponentes/helpers.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4733 · Componente/tela OnboardingChecklist (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** onboarding/OnboardingChecklist.tsx, focus/FocusModeToggle.tsx, race/RaceOnboardingChecklist.tsx via useCalmMode.ts; estado local, sem banco.| Checklist de onboarding do usuário no dashboard. \| Tour passo a passo de onboarding; hoje só OnboardingChecklist estático em Index.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:219`, `docs/FUNCIONALIDADES_COMPLETAS.md:53-53`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:21`
- **O que falta:** Tour guiado passo a passo (lib ou componente dedicado) para novos usuários — inexistente; há apenas o checklist estático de progresso.
- **Evidência:** src/components/onboarding/OnboardingChecklist.tsx é o único componente em src/components/onboarding/ (ls confirma); grep em package.json por 'joyride\|driver.js\|intro.js\|shepherd' → 0 resultados; grep por 'Tour\|tour' em src/components/onboarding/ → 0 resultados. useOnboardingChecklist.ts persiste progresso com dados reais (salespeople/sales/sales_goals), mas não há tour guiado passo a passo.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4736 · Componente/tela ResetPassword (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** ResetPassword exibe 'pelo menos 6 caracteres' mas zod exige min(8).| L62 NI: ResetPassword.tsx:20 (min 8) vs :122 ("6 caracteres"). \| Doc lista o componente `ResetPassword.tsx` — fluxo de recuperação de senha.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:62-64`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:284`, `docs/DOCUMENTACAO_SISTEMA.md:161-169`
- **O que falta:** Alinhar o texto da linha 122 ao mínimo real do schema (8 caracteres) ou vice-versa.
- **Evidência:** src/pages/ResetPassword.tsx:20 — passwordSchema = z.string().min(8, 'Senha deve ter pelo menos 8 caracteres'); src/pages/ResetPassword.tsx:122 — texto exibido ao usuário: 'Escolha uma senha forte com pelo menos 6 caracteres'. Mismatch confirmado: schema exige 8, texto informa 6.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4738 · Componente/tela SecurityAlertSettings (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `SecurityAlertSettings.tsx` — configurações de alertas de segurança.| `Configuracoes.tsx:199-200`; security_alert_settings/security_alert_history 0/0.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:972-986`, `docs/estado/08_ADMIN_SEGURANCA.md:150`
- **O que falta:** Nenhuma configuração gravada nem histórico alimentado em produção até o snapshot — feature implementada no código mas sem uso real confirmado; checar se o fluxo de escrita está de fato acionado em produção.
- **Evidência:** Snapshot real do banco (stats.md:396-397, coletado 20/11/2026): public.security_alert_history = 0 linhas; public.security_alert_settings = 0 linhas em produção. Componente existe e está montado em Configuracoes.tsx com RLS permitindo INSERT/UPDATE para admin/manager, mas nenhum dado real foi persistido/gerado até a data da coleta.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3437 · Componente/tela ThemeProvider (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** UX/A11y 10/10 cita dark mode.| Tema escuro e 8 cores de destaque.
- **Fontes:** `docs/reports/QA_ONDA_L_FINAL.md:87-87`, `docs/FUNCIONALIDADES_COMPLETAS.md:612-612`
- **O que falta:** A cor de destaque escolhida fica gravada, mas não é reaplicada quando o app carrega: nenhum provider global lê 'theme-config' (useCustomTheme só roda dentro de Configuracoes). Se o usuário recarrega qualquer outra página, a cor volta ao padrão até ele abrir /configuracoes de novo. Falta ler a configuração na inicialização, num provider ou hook montado em App.tsx/MainLayout. Também não existe nenhum componente com o nome ThemeProvider (só DashboardThemeProvider, em src/contexts/DashboardThemeContext.tsx:22, que é outra coisa).
- **Evidência:** Dark mode está ligado: tailwind.config.ts:4 (darkMode: ["class"]); src/hooks/useTheme.ts:15-20 aplica a classe 'dark'/'light' na raiz e grava em localStorage; src/components/atoms/ThemeToggle.tsx:10-15 chama toggleTheme e é montado em src/components/templates/MainLayout.tsx:185 e src/components/organisms/DesktopTopBar.tsx:268. As 8 cores de destaque também existem, ao contrário do que disse o cético: src/hooks/useCustomTheme.ts:3-4 e :15-25 (purple, blue, green, orange, pink, cyan, amber, rose), aplicadas via --primary em :50-55 e gravadas em localStorage 'theme-config' em :87-88. A tela ThemeCustomizer (src/components/settings/ThemeCustomizer.tsx:86) está montada só em src/pages/Configuracoes.tsx:274, na rota /configuracoes (src/routes/AppRoutes.tsx:953). useCustomTheme só é chamado em ThemeCustomizer.tsx:49 (grep em src), e o veredito inicial NAO_IMPLEMENTADO está refutado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4740 · Componente/tela ThemeToggle (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `ThemeToggle.tsx` — toggle de tema dark/light.| ThemeToggle + useTheme + ThemeCustomizer/useCustomTheme. \| aria-label fixo 'Tema claro' independente do tema.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1350-1363`, `docs/DOCUMENTACAO_SISTEMA.md:1356,973,1283,1312`, `docs/auditoria/RELATORIO_FALHAS.md:106-108`
- **O que falta:** Tornar aria-label dinâmico conforme theme (ex.: 'Ativar modo escuro'/'Ativar modo claro') — hoje é texto estático incorreto para leitores de tela.
- **Evidência:** src/components/atoms/ThemeToggle.tsx:23 — aria-label="Tema claro" é literal fixo, não depende de theme (que só altera ícones Sun/Moon em 27-39 e o texto do Tooltip em 45). O aria-label nunca reflete o estado atual do tema.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0640 · Componentes UI que envolvem elementos nativos usam forwardRef e displayName

- **Tipo:** Componente
- **O que os docs afirmam:** Regra obrigatória para src/components/ui/*.
- **Fontes:** `docs/component-guidelines.md:16-26`
- **O que falta:** Converter SkeletonShimmer para React.forwardRef<HTMLDivElement> com displayName e definir displayName nos outros 8 arquivos listados (collapsible.tsx só re-exporta primitivos Radix, que já têm displayName próprio).
- **Evidência:** A regra em docs/component-guidelines.md:16-26 exige forwardRef em todo componente que envolve elemento nativo e displayName em todo componente. 35 arquivos de src/components/ui usam forwardRef com displayName (ex.: button.tsx). Violações: src/components/ui/skeleton-shimmer.tsx:4 estende React.HTMLAttributes<HTMLDivElement>, :12 é React.FC sem forwardRef, :44 e :62 espalham {...props} em <div>, e não há displayName. grep -L displayName src/components/ui/*.tsx → 9 arquivos: ProgressRing, ScrollToTop, animated-counter, collapsible, gamified-toast, level-up-celebration, skeleton-shimmer, toaster, virtualized-list.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0643 · Dois design systems coexistindo: components/atoms/card.tsx e components/ui/card.tsx

- **Tipo:** Componente
- **O que os docs afirmam:** Doc aponta duplicação de design system (atoms/ + ui/) e propõe codemod para eliminar atoms/.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:51,57`
- **O que falta:** Migrar os 3 imports de atoms/skeleton para ui/skeleton, apagar atoms/skeleton.tsx e realocar os 5 componentes restantes para eliminar atoms/.
- **Evidência:** src/components/atoms/card.tsx não existe (ls src/components/atoms/ → 6 arquivos sem card/badge/input), mas o diretório atoms/ persiste com skeleton.tsx byte-idêntico a ui/skeleton.tsx (md5 82127afd ambos) e 3 imports de '@/components/atoms/skeleton', além de 5 componentes próprios (ThemeToggle, LanguageToggle etc.) importados por 7 arquivos.| cético: Confirmado: atoms/card.tsx foi removido em 89aacaff8 (git show --stat: 'src/components/atoms/card.tsx \| 144 ---'), mas o diretório atoms/ persiste: skeleton.tsx tem md5 idêntico a ui/skeleton.tsx (82127afd...) e é importado em BriefingHistoryTimeline.tsx:7, PersonalAssistantSummaryCard.tsx:8 e MeuAssistente.tsx:10; restam mais 5 componentes próprios importados por DesktopTopBar.tsx:14,16,25, MainLayout.tsx:5-6, CloserDashboard.tsx:27 e SDRDashboard.tsx:61.

### F0644 · Duplicações byte a byte atoms/ui (badge, input, skeleton)

- **Tipo:** Componente
- **O que os docs afirmam:** Há duplicações exatas entre atoms/badge e ui/badge, atoms/input e ui/input, atoms/skeleton e ui/skeleton; a variante atoms/skeleton ainda é usada.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:261-261`
- **O que falta:** Migrar os 3 imports para '@/components/ui/skeleton' e remover src/components/atoms/skeleton.tsx.
- **Evidência:** Pares badge e input consolidados (atoms/badge.tsx e atoms/input.tsx ausentes; só ui/badge.tsx e ui/input.tsx). Par skeleton ainda duplicado: md5sum src/components/atoms/skeleton.tsx = ui/skeleton.tsx (82127afd) e grep '@/components/atoms/skeleton' → 3 imports externos.| cético: Confirmado: os pares badge/input foram consolidados (removidos em 89aacaff8). O par skeleton segue byte-idêntico (md5sum 82127afd176a3c8f792341b8e988842c nos dois) e tem 3 imports de '@/components/atoms/skeleton' (BriefingHistoryTimeline.tsx:7, PersonalAssistantSummaryCard.tsx:8, MeuAssistente.tsx:10).

### F0645 · Etapa 54 do plano: Isolar todos os mocks produtivos

- **Tipo:** Componente
- **O que os docs afirmam:** Substituir por dados reais ou modo DEMO não persistente com banner. Saída esperada: catálogo dos 15 casos e testes. Gate: decisão produto por módulo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:725-725`
- **O que falta:** Ligar os mocks 'NÃO INICIADO' a dado real ou isolá-los com banner DEMO explícito, com testes.
- **Evidência:** Catálogo existe como doc: docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:60-67 lista Mock #5..#13 com status (vários 'NÃO INICIADO'). Mocks produtivos persistem: src/hooks/bi/useClientVsIndustry.ts:39 'client: 85, // Mock client value'; src/components/security/GeoBlockingMap.tsx:8 'Mock paths'. Modo DEMO com banner ausente: grep -rln 'DemoBanner\|isDemoMode\|VITE_DEMO\|Modo Demo' src → 0. Math.random restante em src é visual/ids (race/, effects/, PipelineBoard confetti, useLeadAssignment sorteio ponderado).| cético: Confirmado: o catálogo existe em C_estado_runbooks.md:60-67, com vários itens 'NÃO INICIADO'. Os mocks persistem em src/hooks/bi/useClientVsIndustry.ts:38 ('client: 85, // Mock client value') e src/components/security/GeoBlockingMap.tsx:8 ('Mock paths'). A_planos_execucao.md:58 lista outros remanescentes (ApprovalQueue MOCK_PENDING, SDRConversationI…

### F0646 · Etapa 92 do plano: Validar os 131 módulos, 21 hooks, 2 services e 2 páginas

- **Tipo:** Componente
- **O que os docs afirmam:** Cruzar imports, flags, telemetria, docs e owners. Saída esperada: manter/migrar/deprecar por item. Gate: nenhum.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:775-775`
- **O que falta:** Registrar em docs/ a tabela manter/migrar/deprecar por item para os ~20 módulos restantes (A_planos_execucao.md:91), com owner, e atualizar STATUS_100_ETAPAS_2026-08-30.md:257.
- **Evidência:** docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:91 registra a etapa 92 como 'P', com 7 dos ~27 módulos removidos (useAICopilot, useRevenueIntelligence, useGoals, sessionHelpers, useSessionManagement, lib/bi/mockData, utils/fuzzing). Depois, o commit 89aacaff8 (#285) removeu mais 128 arquivos inalcançáveis, achados pelo grafo de imports. A saída exigida em docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:775 ('manter/migrar/deprecar por item') não existe como tabela. docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:257 continua ⬜ e está desatualizado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F0647 · Etapa 93 do plano: Consolidar duplicatas e scripts

- **Tipo:** Componente
- **O que os docs afirmam:** Escolher atoms/ui e um remove-demos seguro por lote pequeno. Saída esperada: imports migrados e testes verdes. Gate: aprovação nominal de arquivos.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:776-776`
- **O que falta:** Concluir a migração atoms/skeleton → ui/skeleton e registrar formalmente o descarte dos scripts remove-demos.
- **Evidência:** Status 🔶 em STATUS_100_ETAPAS_2026-08-30.md:258. Duplicatas atoms/ui: badge e input consolidados (arquivos atoms ausentes), skeleton ainda duplicado (md5 idêntico, 3 imports). Scripts remove-demos não existem: find -iname '_remove-demo_' → 0; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:92 registra 'scripts remove-demos* não existem mais'; scripts/ contém só codemod-money.mjs e codemod-typography.mjs.| cético: Confirmado: A_planos_execucao.md:92 marca a etapa 93 'P \| scripts remove-demos* não existem mais'. badge/input/card/button de atoms/ foram removidos em 89aacaff8, mas atoms/skeleton.tsx segue idêntico a ui/skeleton.tsx (md5 82127afd...) e tem 3 imports.

### F0650 · Guard de mudanças não salvas plugado em formulários

- **Tipo:** Componente
- **O que os docs afirmam:** useUnsavedChanges deveria proteger forms contra saída com alterações pendentes.
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:126`
- **O que falta:** Ligar useFormGuard(isDirty) nos formulários de cliente e de orçamento; hoje só o diálogo de venda está protegido.
- **Evidência:** ausente: grep -rn useUnsavedChanges src/ → 0 resultados. Equivalente existe: src/hooks/useFormGuard.ts:20-54 (registerDirtySource + beforeunload), src/lib/navigationGuard.ts:5,65, src/components/navigation/NavigationGuard.tsx:86 (AlertDialog 'Alterações não salvas'), montado em src/components/templates/MainLayout.tsx:140 (NavigationGuardBridge). Único consumidor: src/components/sales/CreateSaleDialog.tsx:29,87.| cético: Confirmado: ausente: grep -rn useUnsavedChanges src/ → 0. O equivalente src/hooks/useFormGuard.ts:20,31,48 (registerDirtySource + beforeunload) só tem 1 consumidor: src/components/sales/CreateSaleDialog.tsx:29,87 (montado via src/pages/Vendas.tsx). src/hooks/useFormDraft.ts:113 só salva rascunho no beforeunload, não pede confirmação.

### F0652 · Layouts de página (registro) por perfil

- **Tipo:** Componente
- **O que os docs afirmam:** Layout de registro por perfil; só /dashboard-custom e layout do win-loss por usuário (useUserDashboardLayout).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:28`
- **O que falta:** Layout das telas de detalhe (deal e cliente) configurável por perfil: tabela com role e entidade, hook de leitura e editor. Hoje só existe layout de dashboard por usuário.
- **Evidência:** src/routes/AppRoutes.tsx:258 (/dashboard-custom) + src/hooks/dashboard/useDashboardLayout.ts:194,220 (tabela dashboard_layouts, RLS sim 1 policy em supabase/tables.md:116); src/hooks/win-loss/useUserDashboardLayout.ts:28-60 lê user_winloss_preferences por user_id (tables.md:373, RLS sim 4 policies), usado em src/components/win-loss/DashboardLayoutEditor.tsx e src/pages/WinLossIntelligence.tsx. ausente: grep -rniE 'page_?layout\|layoutByRole\|user_layout_preferences' src/ supabase/migrations/ → 0 resultados; grep role/perfil em useDashboardLayout.ts → 0.| cético: Confirmado: /dashboard-custom em src/routes/AppRoutes.tsx:258 e no menu em sidebarMenuData.ts:157,230,288. A tabela dashboard_layouts (snapshot tables/public/dashboard_layouts.md) tem só as colunas id, salesperson_id, layout_config, created_at e updated_at, sem role. ausente: grep -rlniE 'page_?layouts?\|record_?layout\|layout.*…

### F0655 · Notificações: sino com animate-bounce quando há alertas, badge com animate-pulse, Settings com animate-wiggle-loop quando há config pendente

- **Tipo:** Componente
- **O que os docs afirmam:** Padrão de uso em notificações.
- **Fontes:** `docs/DESIGN_SYSTEM.md:577-596`
- **O que falta:** Aplicar animate-bounce condicional no Bell (DesktopTopBar.tsx:233) e criar wiggle-loop para o ícone Settings quando há config pendente.
- **Evidência:** Badge com animate-pulse: src/components/ui/NotificationBadge.tsx:53 (pulse && count>0), ativado em src/components/organisms/DesktopTopBar.tsx:246 só quando unreadCount > 5. Sino: DesktopTopBar.tsx:233-241 muda apenas cor (text-warning/destructive), sem animate-bounce. ausente: grep -rn 'animate-wiggle-loop\|wiggle-loop' src/ tailwind.config.ts → 0 resultados (tailwind.config.ts:354,491 define só 'wiggle'); grep -rn animate-bounce em DesktopTopBar/notifications → 0.| cético: Confirmado: no Bell, DesktopTopBar.tsx:233-241 só troca a cor; o pulse do badge fica em :246 (unreadCount>5). ausente: grep -rn 'wiggle-loop' src tailwind.config.ts → 0 (tailwind.config.ts:354,491 tem só 'wiggle'). O único animate-bounce perto de um sino está no Badge de src/pages/ArenaCompetitiva.tsx:289, não no sino.

### F0656 · Onboarding e tour do produto

- **Tipo:** Componente
- **O que os docs afirmam:** useOnboarding e useProductTour fornecem onboarding e tour guiado.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1300,1304`
- **O que falta:** Tour guiado do produto para novo usuário (hook + componente montado), removido em 018359428; o 'dispensar' do checklist não persiste (OnboardingChecklist.tsx:14 useState, volta a aparecer a cada carga); docs/DOCUMENTACAO_SISTEMA.md:1299,1303 ainda lista useOnboarding.ts e useProductTour.ts.
- **Evidência:** Hooks citados não existem (ls src/hooks/useOnboarding.ts src/hooks/useProductTour.ts → não existem). useProductTour.ts (131 linhas) apagado no commit 018359428 'Clean up orphan components and hooks' (ancestral de HEAD); useOnboarding.ts + OnboardingWizard.tsx apagados no commit 58526ab8a, cuja mensagem ('Export QuoteDetailDialog') não registra a remoção. O onboarding segue vivo sob outro artefato: src/components/onboarding/OnboardingChecklist.tsx:2,11 usa src/hooks/useOnboardingChecklist.ts:23-42 (consulta real a salespeople, sales, sales_goals), montado em src/pages/Index.tsx:5,189, rota /dashboard (src/routes/AppRoutes.tsx:252). Tour guiado: ausente: grep -rniE 'productTour\|joyride\|shepherd' src → 0. Como metade do item (onboarding) existe integrada e só o tour foi removido, não cabe REMOVIDO_INTENCIONALMENTE para o item inteiro.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Removido de propósito.

### F0658 · Próximo passo: selo visível de "dado de exemplo" onde houver mock

- **Tipo:** Componente
- **O que os docs afirmam:** Planejado: marcar ou remover dado fictício.
- **Fontes:** `docs/estado/ESTADO_ATUAL.md:303-304`
- **O que falta:** Componente de selo reutilizável e aplicação (ou troca por dado real) em useClientVsIndustry.ts:39, RecordingSummaryDrawer.tsx:47 e SentimentTimelineChart.tsx:233.
- **Evidência:** Selos ad hoc existem: src/components/sales/cadence/CadenceTemplateManager.tsx:250-252 ('Exemplo com dados fictícios') e src/components/cadences/MergeTagPicker.tsx:88-89 ('dados de exemplo'); páginas que removeram mock: src/pages/AcompanhamentoPedidos.tsx:141 e src/pages/AssinaturaDigital.tsx:313 ('Nenhum dado de demonstração foi exibido'). Mas segue dado fictício no caminho principal sem selo: src/hooks/bi/useClientVsIndustry.ts:39 (client: 85 fixo) consumido por src/pages/BusinessIntelligencePage.tsx:32,124 (rota em AppRoutes.tsx:722); src/components/conversational/RecordingSummaryDrawer.tsx:47 ('mock timestamp'); src/components/conversational/SentimentTimelineChart.tsx:233 (battleCardId="mock-id"). Plano em docs/estado/ESTADO_ATUAL.md:326-327 (a fonte citava 303-304, linhas erradas). ausente: grep -rniE 'DemoBadge\|SampleDataBadge' src → 0 (nenhum selo reutilizável).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F0661 · Skeletons em todo loading

- **Tipo:** Componente
- **O que os docs afirmam:** Estados de carregamento com skeleton.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:640-640`
- **O que falta:** Trocar o texto/spinner por Skeleton nas páginas sem Skeleton (ex. AIAgents.tsx:52).
- **Evidência:** Skeleton usado em 91 de 168 arquivos em src/pages (grep -rl Skeleton src/pages) e em 276 componentes; src/routes/AppRoutes.tsx:215 Suspense fallback={<SmartSkeleton />}; src/components/skeletons/PageLoadingSkeleton.tsx. Porém 31 páginas têm isLoading/isPending sem Skeleton (ex. src/pages/AIAgents.tsx, AccountBasedEngagement.tsx, AdminTelemetria.tsx, BulkComposer.tsx, CommissionRules.tsx, Competencias.tsx — usam spinner/Loader2 ou nada).| cético: Confirmado: src/pages/AIAgents.tsx:52 mostra o texto 'Carregando…' em isLoading, sem Skeleton (grep -ci skeleton → 0). AccountBasedEngagement.tsx e CommissionRules.tsx também não têm Skeleton (0). AdminTelemetria.tsx:419 delega isLoading ao TelemetryTable.

### F0663 · Tela de falha de inicialização usa role=alert em elemento incompatível

- **Tipo:** Componente
- **O que os docs afirmam:** A tela de falha de inicialização usa role="alert" num elemento incompatível e registra erro no console (achado Lighthouse a11y).
- **Fontes:** `docs/execucao/RECONCILIACAO_GITHUB_SUPABASE_2026-08-31.md:144`
- **O que falta:** Em src/main.tsx:44 usar <main> com um <div role="alert"> interno e repetir o Lighthouse a11y.
- **Evidência:** Defeito persiste: src/main.tsx:44 renderiza <main role="alert" ...> na falha de bootstrap — elemento <main> não aceita role diferente de 'main' (ARIA in HTML; regra axe aria-allowed-role). Comparar com src/components/shared/GlobalErrorBoundary.tsx:52-56, que usa <div role="alert" aria-live="assertive"> (correto). console.error em main.tsx:42.| cético: Confirmado: src/main.tsx:44 <main role="alert"> (role não permitido em <main>); console.error em src/main.tsx:42. A correção não foi aplicada.

### F0725 · UI useOnboardingChecklist: tour interativo passo-a-passo (não só checklist estática)

- **Tipo:** Componente
- **O que os docs afirmam:** Falta tour interativo passo-a-passo (não só checklist estática) para useOnboardingChecklist (UI atual: 1 import).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:69`
- **O que falta:** Componente de tour passo a passo que use os data-tour existentes e seja disparado a partir de OnboardingChecklist.tsx.
- **Evidência:** Checklist estática existe e está integrada: src/hooks/useOnboardingChecklist.ts:16-92 (4 passos lidos de salespeople/sales/sales_goals via useQuery, sem mock); src/components/onboarding/OnboardingChecklist.tsx:2,11 importa o hook; montado em src/pages/Index.tsx:5,189. Tour interativo ausente: package.json sem react-joyride/driver.js/shepherd/react-tour (grep → 0); únicos vestígios são atributos sem consumidor: src/components/dashboard/modules/OverviewModule.tsx:62 data-tour="goals" e CompetitionModule.tsx:36 data-tour="gamification" (grep useTour\|Tour( em src/ → 0). Reivindicação de incompletude (docs/FUNCIONALIDADES_SEM_UI.md:69) confirmada.| cético: Confirmado. Checklist estática integrada (src/hooks/useOnboardingChecklist.ts; src/components/onboarding/OnboardingChecklist.tsx; montada em src/pages/Index.tsx). Tour interativo ausente: grep -rliE 'joyride\|driver\.js\|shepherd\|reactou…

### F0726 · UI useSavedFilters: UI de gerenciamento (renomear/excluir/compartilhar)

- **Tipo:** Componente
- **O que os docs afirmam:** Falta UI de gerenciamento (renomear/excluir/compartilhar) para useSavedFilters (UI atual: 1 import).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:67`
- **O que falta:** Renomear na UI (ligar updateFilter em SavedFiltersBar.tsx); compartilhar exige coluna nova + policy em saved_filters e opção na UI.
- **Evidência:** Hook src/hooks/useSavedFilters.ts:18-134 lê/insere/atualiza/exclui em saved_filters (banco real: tables/public/saved_filters.md — RLS sim, 8 policies auth.uid()=user_id, sem coluna de compartilhamento). UI src/components/filters/SavedFiltersBar.tsx:22 usa só saveFilter e deleteFilter (salvar :27-39, excluir :58-67); montada em src/pages/Vendas.tsx:9,178 (rota /vendas em src/routes/AppRoutes.tsx:264) e src/components/cadences/quote/QuoteCadenceFilters.tsx:9,83 (QuoteCadencesPage.tsx:22). Renomear: updateFilter existe no hook (useSavedFilters.ts:85-111) mas nenhum componente o consome (grep updateFilter em src/components → só funções locais homônimas em ReportFilterBuilder/SDRAdvancedFilters). Compartilhar: ausente em código e no schema (grep compartilh\|share em SavedFiltersBar/useSavedFilters → 0).| cético: Confirmado. Só src/components/filters/SavedFiltersBar.tsx importa useSavedFilter…

### F0727 · Virtualização (react-window) nas 10 listas mais pesadas

- **Tipo:** Componente
- **O que os docs afirmam:** Doc aponta react-window em só 3 sites de uso; kanbans/tabelas renderizam listas inteiras.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:308,313,576`
- **O que falta:** Virtualizar os kanbans (ClientKanban.tsx, boards de pipeline) e as tabelas de maior volume (Clientes, Vendas) até cobrir as 10 listas mais pesadas.
- **Evidência:** react-window ^2.5.3 em package.json:143; único uso: src/components/win-loss/VirtualDealsList.tsx:2 (import { List } from 'react-window'), :148 <List>, consumido por src/components/win-loss/WinLossDealsDrawer.tsx:8,128. Kanbans/tabelas principais sem virtualização: grep -rn 'virtual\|Virtual' em src/components/pipeline/*.tsx e src/components/clients/ClientKanban.tsx → 0; grep -rl react-window\|@tanstack/react-virtual\|react-virtuoso em src/ → 1 arquivo (não 3 nem 10).| cético: Veredito mantido, mas há MAIS virtualização do que o verificador disse ('1 arquivo'): além de src/components/win-loss/VirtualDealsList.tsx (react-window), existe virtualização própria em src/components/ui/virtualized-list.tsx:5-29 (List manual com startIndex/endIndex), usada em src/components/dashboard/modules/OverviewModule.tsx:11,86, src/pages/ConversationalIntelligence.tsx:28,181, src/pages/NPSDashboard.tsx:26,2…

### F4750 · Virtualização em relatórios e leaderboards grandes

- **Tipo:** Componente
- **O que os docs afirmam:** Infra de virtualização existe (virtualized-list, VirtualDealsList) mas relatórios/leaderboards fazem rows.map completo.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:110-112`
- **O que falta:** Aplicar virtualização (VirtualDealsList/virtualized-list ou equivalente) em RankingCompetitivo.tsx, Relatorios.tsx, RelatorioAtividades.tsx e TopProductsRanking.tsx, que hoje renderizam listas inteiras via .map().
- **Evidência:** grep por 'VirtualDealsList\|virtualized-list\|react-window\|react-virtual' em src/pages/RankingCompetitivo.tsx, Relatorios.tsx, RelatorioAtividades.tsx e TopProductsRanking.tsx → 0 resultados. src/pages/TopProductsRanking.tsx:48 usa products.map((product, index) => {...}) sem nenhuma virtualização, confirmando o padrão nas 4 páginas de ranking/relatório citadas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4752 · Agendamento (cron) send-alert-notifications (3 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** send-alert-notifications importa isAuthorizedCronRequest/X-Cron-Secret mas não tem cron.schedule nem entrada na allowlist de trigger_internal_edge_job (mig/20261002010000:27-38). Notificações de alerta nunca são enviadas automaticamente.| send-alert-notifications sem cron. \| Doc: só botão de teste NotificationPreferenceCard.tsx:66; alertas críticos do usuário não disparam.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:162`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:128`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:239-239`
- **O que falta:** Adicionar 'send-alert-notifications' à allowlist ACTIVE em .github/workflows/deploy.yml (ou confirmar deploy manual) para que o cron, que já dispara, de fato acione a edge function em produção.
- **Evidência:** Cron ativo no banco real: cron.md:48 — send-alert-notifications-5min (*/5 * * * *) chama public.trigger_internal_edge_job('send-alert-notifications'); cron-runs.md:367 mostra execuções 'succeeded' (apenas confirma que o INSERT assíncrono em pg_net não lançou exceção). grep por 'send-alert-notifications' em .github/workflows/deploy.yml → 0 resultados — a function NÃO está na allowlist ACTIVE (linha ~144), apesar de existir em supabase/functions/send-alert-notifications/ (confirmado via ls).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4753 · Agendamento (cron) webvitals-regression-alert-daily (2 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Job declarado nas migrations com alvo edge webvitals-regression-alert. Depende de _internal_secrets.| O doc lista `webvitals-regression-alert-daily` entre os 25 jobs pg_cron versionados em migrations (não verificado no banco).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:140`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:5`
- **O que falta:** Adicionar 'webvitals-regression-alert' à allowlist ACTIVE em .github/workflows/deploy.yml para que o alerta diário de regressão de Web Vitals de fato execute em produção.
- **Evidência:** Cron ativo no banco real: cron.md:33 — webvitals-regression-alert-daily (15 11 * * *) chama public.trigger_internal_edge_job('webvitals-regression-alert'); cron-runs.md:236 mostra execuções 'succeeded' (só confirma o enqueue assíncrono via pg_net, não resposta HTTP 200). grep por 'webvitals-regression-alert' em .github/workflows/deploy.yml → 0 resultados — function fora da allowlist ACTIVE, apesar de existir em supabase/functions/webvitals-regression-alert/ (confirmado via ls).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0732 · 148 arquivos mortos removidos

- **Tipo:** Doc/config
- **O que os docs afirmam:** 148 arquivos sem ligação a main.tsx (~19 mil linhas); 264 exports nunca importados.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:296`
- **O que falta:** Remover ou ligar os 4 artefatos residuais e adicionar knip ao CI.
- **Evidência:** Grafo gerado (codigo/componentes.json) aponta 1 componente órfão (src/components/ui/level-up-celebration.tsx, orfao=true) e hooks.json 0 hooks órfãos em src/hooks/ — a maior parte dos exemplos do doc sumiu (grep useDealSummaries\|useCommandPalette\|LevelUpNotification\|ICPIndicator\|PageTransitionProvider em src/ → 0). Residual: src/hooks/orders/useOrderTracking.ts exporta useOrderTrackingDetail sem importador; src/components/race/RivalryBadge.tsx e TrackWeatherOverlay.tsx sem uso JSX. Critério 'knip/ts-prune sem órfãos' não verificável pelo repo: ls knip.json\|.knip* → inexistente; grep knip\|ts-prune em package.json → 0. Nenhum commit registra remoção em massa (git log --grep 'morto\|dead-code' → só docs/testes).| cético: Confirmado. Resíduo: src/hooks/orders/useOrderTracking.ts:96 exporta useOrderTrackingDetail, usado só em useOrderTracking.test.tsx:50,78; src/components/race/index.t…

### F0734 · 43 rotas com ação que chama edge function não publicada

- **Tipo:** Doc/config
- **O que os docs afirmam:** Cruzamento rota × edge function: 43 rotas com ação quebrada por função não publicada (seção 2).
- **Fontes:** `docs/prod-readiness.md:909`
- **O que falta:** Para cada function fora da allowlist: incluir em ACTIVE (teto de 100) ou remover a ação da UI.
- **Evidência:** Cruzamento codigo/rotas.json (170 urls, campo edges) × allowlist ACTIVE de .github/workflows/deploy.yml:144 (100 nomes): 176 pares rota→edge, dos quais 27 rotas chamam 35 edge functions fora da allowlist (ex.: winloss-webhook-replay ×4 rotas, schedule-optimal-send ×3, calculate-committee-coverage ×3, summarize-call-recording, send-time-optimizer, sdr-consecutive-alerts, report-builder-execute, recompute-stage-baselines, push-subscribe, extract-deal-stakeholders, workflow-executor, twilio-click-to-call). Caiu de 43 (docs/prod-readiness.md:909) para 27, mas não é 0.| cético: Amostra confirmada contra .github/workflows/deploy.yml:144: winloss-webhook-replay (fora da allowlist, 4 arquivos chamadores em src), schedule-optimal-send (fora, 1), calculate-committee-coverage (fora, 2), push-subscribe (fora, 1), twilio-click-to-call (fora, 1). Ainda há rotas que chamam functions não publicadas.

### F0736 · Animações de atenção/loading/feedback: bounce-attention, wiggle, wiggle-loop, pop, pulse-glow, spin-slow, ping-slow, pulse-ring, flash-success, flash-error, co…

- **Tipo:** Doc/config
- **O que os docs afirmam:** Keyframes adicionais em tailwind.config.ts.
- **Fontes:** `docs/DESIGN_SYSTEM.md:408-460,508-527,1017-1023`
- **O que falta:** Adicionar bounce-attention, wiggle-loop e subtle-pulse em src/index.css (@theme + @keyframes), e não em tailwind.config.ts, que é ignorado; ou corrigir docs/DESIGN_SYSTEM.md.
- **Evidência:** tailwind.config.ts keyframes/animation presentes: wiggle :354/:491, pop :362/:492, pulse-glow :426/:498, spin-slow :450/:501, ping-slow :458/:502, pulse-ring :216/:477, flash-success :434/:499, flash-error :442/:500, count-up :373/:493, float :330/:488. Ausentes: bounce-attention, wiggle-loop, subtle-pulse → grep em tailwind.config.ts e src/index.css → 0 resultados cada (docs/DESIGN_SYSTEM.md:413-414 documenta animate-bounce-attention inexistente).| cético: Veredito mantido, mas a fonte efetiva é outra. O projeto usa Tailwind v4 (src/index.css:8 @import 'tailwindcss'; postcss.config.js:3 @tailwindcss/postcss; package.json:180 tailwindcss ^4.3.5) sem @config (grep '@config' src → 0), então tailwind.config.ts não é carregado pelo build (só components.json:7 o referencia). As animações valem por src/index.css @theme: --animate-pulse-ring :162, float :173, wiggle :176, pop :177, count-up :1…

### F0737 · Animações de entrada: animate-fade-in, fade-in-up, fade-in-scale, slide-in, slide-in-right, slide-up, slide-down, scale-in, bounce-in

- **Tipo:** Doc/config
- **O que os docs afirmam:** Keyframes em tailwind.config.ts com durações 300-500ms.
- **Fontes:** `docs/DESIGN_SYSTEM.md:338-367,495-507,528-558`
- **O que falta:** Criar slide-in e slide-in-right em src/index.css, ou documentar que os nomes reais são slide-left/slide-right.
- **Evidência:** tailwind.config.ts: fade-in :286/:483, fade-in-scale :312/:486, slide-up :246/:479, slide-down :256/:480, scale-in :302/:485, bounce-in :191/:230/:478. fade-in-up não está em tailwind.config.ts (grep → 0) mas existe em src/index.css:1349 (@utility animate-fade-in-up) e :2671 (@keyframes). slide-in e slide-in-right ausentes: grep em tailwind.config.ts → 0; em src/index.css só race-broadcast-slide-in (:3253).| cético: Veredito mantido. Definições efetivas em src/index.css @theme: fade-in :168, scale-in :170, fade-in-scale :171, slide-up :164, slide-down :165, bounce-in :163; fade-in-up em @keyframes :2671. animate-slide-in e animate-slide-in-right (docs/DESIGN_SYSTEM.md:351,354,502-503) não existem: grep → 0 em src e tailwind.config.ts. Os equivalentes semânticos são --animate-slide-left/--animate-slide-right (index.css:166-167), com outro nome. tailwind.config.ts não é carregado (Tailwin…

### F0738 · Animações de glow em botões: animate-glow-pulse

- **Tipo:** Doc/config
- **O que os docs afirmam:** Glow pulsante para CTAs (2s).
- **Fontes:** `docs/DESIGN_SYSTEM.md:462-472,519`
- **O que falta:** Em src/components/ui/button.tsx:21 e :23, trocar animate-pulse por animate-glow-pulse (ou por um equivalente verde para success). Criar a variante glow-pulse-accent ou retirá-la de docs/DESIGN_SYSTEM.md:469.
- **Evidência:** O keyframe e a animação existem: tailwind.config.ts:338 'glow-pulse' e :489 'glow-pulse 2s ease-in-out infinite'; src/index.css:174 --animate-glow-pulse e :332 @keyframes glow-pulse. Mas nenhum botão usa a animação: grep -rn 'animate-glow-pulse' src → só a definição em src/index.css:174, 0 usos em .tsx. As variantes de botão 'glow-pulse' e 'glow-pulse-success' aplicam o animate-pulse genérico, não o glow (src/components/ui/button.tsx:20-23). A variante 'glow-pulse-accent', documentada em docs/DESIGN_SYSTEM.md:469, não existe (grep 'glow-pulse-accent' src → 0). Há 7 arquivos com variant="glow-pulse".
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0740 · Baseline as unknown: 155 ocorrências em 122 arquivos (de 219/138), cada uma suprimida por site

- **Tipo:** Doc/config
- **O que os docs afirmam:** Após o pacote: 155 ocorrências; todas com eslint-disable-next-line no-restricted-syntax; plano para zerar (leituras Supabase, casts de client, as never em .from(), mocks via vi.mocked + queryResult de src/pages/Index.test.tsx).
- **Fontes:** `docs/TYPE_DEBT.md:35-59`
- **O que falta:** Suprimir ou tipar as ocorrências sem supressão, voltar a ≤155 e criar gate de teto no CI.
- **Evidência:** grep -rn 'as unknown' src/ → 168 ocorrências em 128 arquivos (acima do baseline 155/122 de docs/TYPE_DEBT.md:35-59 → regressão). 34 ocorrências sem 'eslint-disable-next-line no-restricted-syntax' na linha anterior (ex.: src/hooks/useTerritories.ts:64 e :66, src/components/activities/ActivityItemRow.tsx:76, src/hooks/win-loss/useDeadLettersCounts.ts:15); regra em eslint.config:68-73 é 'warn' só para o padrão 'as unknown as T'. Helper queryResult existe em src/pages/Index.test.tsx:26.| cético: Contagens confirmadas: grep -rn 'as unknown' src \| wc -l → 168 em 128 arquivos (acima do baseline 155/122); só 126 linhas têm eslint-disable-next-line imediatamente antes. A regra eslint.config.js:68-73 está como 'warn'.

### F0742 · C11 dead-code (148 arquivos)

- **Tipo:** Doc/config
- **O que os docs afirmam:** LEDGER: A FAZER.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/LEDGER_EXECUCAO_2026-10-14.md:20`
- **O que falta:** Remover os 4 artefatos residuais e adicionar knip ao CI.
- **Evidência:** Mesmo escopo de F0732. codigo/componentes.json: 1 órfão (src/components/ui/level-up-celebration.tsx); hooks.json: 0 órfãos em src/hooks/; exemplos do doc (useDealSummaries, useCommandPalette, LevelUpNotification, ICPIndicator, PageTransitionProvider) já não existem em src/ (grep → 0). Residual exportado sem uso: useOrderTrackingDetail (src/hooks/orders/useOrderTracking.ts), RivalryBadge e TrackWeatherOverlay (src/components/race/index.ts). LEDGER_EXECUCAO_2026-10-14.md:20 segue 'A FAZER' e não há commit de remoção em massa (git log --grep → 0 relevantes); sem knip/ts-prune no repo.| cético: Mesmo resíduo confirmado em F0732: useOrderTracking.ts:96 (só no teste), race/index.ts:32,40 (sem uso) e ui/level-up-celebration.tsx (sem importador). Sem knip no package.json.

### F0743 · Cache React Query staleTime 2min / gcTime 10min

- **Tipo:** Doc/config
- **O que os docs afirmam:** QueryClient configurado com staleTime 2min e gcTime 10min (nota: §42 diz CACHE_TIMES.STALE_TIME 5min — divergência interna).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1438,1512`
- **O que falta:** Alinhar o doc (1 min global / 5 min via CACHE_TIMES) ou App.tsx:36 ao valor desejado.
- **Evidência:** src/App.tsx:33-37 new QueryClient defaultOptions: staleTime 60*1000 (1 minuto, não 2) e gcTime 1000*60*10 (10 min — confere). src/constants/index.ts:8-12 CACHE_TIMES.STALE_TIME = 5 min, GC_TIME = 10 min, usado em 85 sites fora de constants (grep CACHE_TIMES). Vale: default global 1 min; 5 min nas queries que passam CACHE_TIMES. O '2min' de docs/DOCUMENTACAO_SISTEMA.md:1438 não corresponde a nenhum valor.| cético: Confirmado: src/App.tsx:36 staleTime 60*1000 (1 min, não 2), :37 gcTime 10 min; src/constants/index.ts:8-10 CACHE_TIMES STALE_TIME 5 min e GC_TIME 10 min. Nenhum valor é 2 min.

### F0744 · Cast as unknown as: 214 em src/ + 20 em supabase/functions → meta 0

- **Tipo:** Doc/config
- **O que os docs afirmam:** Tipagem contornada; tipar respostas do Supabase corretamente (TYPE_DEBT diz 155 após pacote).
- **Fontes:** `docs/TECH_DEBT.md:14`
- **O que falta:** Reduzir para ≤155 em src e ≤20 em supabase/functions, rumo a 0; promover a regra para 'error'.
- **Evidência:** grep -rn 'as unknown as' src/ → 161 (abaixo dos 214 de docs/TECH_DEBT.md:14, mas acima do teto 155 de TYPE_DEBT); supabase/functions/ → 32 (acima do teto 20; 39 contando 'as unknown' simples). Regra eslint.config:68-73 só 'warn'. Meta 0 não atingida e houve regressão em edge functions.| cético: grep -rn 'as unknown as' src \| wc -l → 161 (teto 155); em supabase/functions → 32 (teto 20). Meta 0 não atingida.

### F0745 · Catálogo DoD por rota (175/175)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 70 NI: 01_FRONTEND_ROTAS de 08-16.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:72`
- **O que falta:** Incluir no catálogo os campos de DoD (estados loading/erro/vazio, testes, evidência) e atualizar de 174 para as 180 rotas atuais.
- **Evidência:** Existe um catálogo por rota, mas ele não é de DoD e está defasado. docs/estado/01_FRONTEND_ROTAS.md:30 abre '## 1. Rotas (174) — tabela completa' (214 linhas começando com '\| `/'). Ele usa um critério mecânico por rota (:17-24: alcançável, camada de leitura, mutação, dado fictício) e tem seções de rotas inalcançáveis (:233), guardas/RBAC (:276) e dados fictícios (:335). A medição é de 2026-08-16, commit d44e3db (:4). Hoje src/routes/AppRoutes.tsx tem 180 path=" (grep -o 'path="'| wc -l → 180). docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:72 marca o item como NI porque o arquivo é antigo.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F0746 · Checklist de acessibilidade (17 itens) validado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Todos os 17 itens em [ ]. SkipLinks montado, FocusTrap em 2 usos, aria-live em 23 arquivos, ~28 <div onClick> em 27 arquivos; axe em tests/a11y/axe-sweep.spec.ts + a11y-sweep.yml.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:167`
- **O que falta:** Marcar os 17 itens com evidência e converter os 25 <div onClick> em <button> ou dar a eles role/tabIndex/onKeyDown.
- **Evidência:** Artefatos existem: docs/accessibility-checklist.md (17 itens, todos '[ ]': grep '\[x\]' → 0; ex. :4-6), SkipLinks importado e montado em src/components/templates/MainLayout.tsx:11,141, tests/a11y/axe-sweep.spec.ts e .github/workflows/a11y-sweep.yml:1 ('A11y Sweep (UI PRs)'). <div onClick> reduzido: 2 ocorrências em linha única (2 arquivos) + ~15 em JSX multilinha (grep aproximado), vs 28 no doc. Nenhum item do checklist marcado com evidência.| cético: docs/accessibility-checklist.md: 17 '[ ]' e 0 '[x]'. SkipLinks importado e montado em src/components/templates/MainLayout.tsx:11,141; tests/a11y/axe-sweep.spec.ts e .github/workflows/a11y-sweep.yml existem. Ainda há 25 '<div ... onClick=' em src (grep multilinha -Pzo).

### F0747 · Chunks grandes no build (vendor-pdf 577 KiB, charts 432 KiB) e PWA precache 683 KiB

- **Tipo:** Doc/config
- **O que os docs afirmam:** Build mostra chunks grandes, avisos de circularidade entre chunks manuais; maiores JS: vendor-pdf 577,5 KiB, vendor 465 KiB, charts 431,9 KiB, core 407,4 KiB, App 249,2 KiB, WinLoss 240,3 KiB; precache PWA ~683 KiB.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:97-97`
- **O que falta:** Dividir o vendor (1002 KB) e o vendor-excel (930 KB) para ficarem abaixo de chunkSizeWarningLimit 800, ou rever o limite. Definir um budget para o precache PWA (hoje 2,2 MiB) e checá-lo em pr-checks.yml.
- **Evidência:** O budget gzip existe e passa no CI: scripts/check-bundle-budget.mjs:17-41 roda em .github/workflows/pr-checks.yml:668 e qa-exhaustive.yml:97; executado agora sobre dist/ → 'Todos os chunks dentro do budget' (TOTAL 2768,3 KB gzip). O problema descrito no item continua e piorou: · dist/assets/vendor-B6XgMiEG.js tem 1002196 B e vendor-excel-BHA6nwWE.js tem 929948 B, acima do chunkSizeWarningLimit: 800 do próprio vite.config.ts:132, e o build ainda emite o aviso de chunk > 800 kB · vendor-pdf tem 569520 B e vendor-charts 487640 B (antes ~432 KiB) · o precache PWA (dist/pwa-sw.js) tem 22 URLs somando 2210 KiB (antes 683 KiB), e o globPatterns de vite.config.ts:24-28 inclui o vendor catch-all · não existe budget de precache: grep -rn 'precache' scripts .github/workflows/pr-checks.yml → 0. Ausência de aviso de circularidade: NÃO VERIFICADO por mim (o build não foi reexecutado; o veredito inici…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0748 · Classe shadow-soft adaptativa light/dark e token --card-shadow multicamada

- **Tipo:** Doc/config
- **O que os docs afirmam:** Sombra suave e --card-shadow de 3 camadas no light mode.
- **Fontes:** `docs/DESIGN_SYSTEM.md:300-302,890-901`
- **O que falta:** Criar o alias --card-shadow (3 camadas) e @utility shadow-soft sobre os tokens existentes, ou corrigir docs/DESIGN_SYSTEM.md:300-302,890-901 para os nomes reais (--shadow-sm/md).
- **Evidência:** Os nomes documentados não existem: grep -rln 'shadow-soft\\|--card-shadow' src tailwind.config.ts → 0. O equivalente funcional existe com outros nomes: tokens de sombra multicamada adaptados a light/dark. Light em src/index.css:1993-2001 (--shadow-sm/md/lg/xl, 2 camadas), dark em :2217-2221, expostos em @theme (src/index.css:132-136). O Card padrão usa esses tokens: src/components/ui/card.tsx:12 'shadow-sm hover:shadow-md'. docs/DESIGN_SYSTEM.md:300-302 e :890-901 documentam shadow-soft e --card-shadow de 3 camadas, que não estão no código.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F0749 · Classes auxiliares card-elevated, card-depth, card-interactive e dark:border-glow

- **Tipo:** Doc/config
- **O que os docs afirmam:** Elevação, profundidade, hover refinado e glow de borda no dark mode (.dark .border-glow::after).
- **Fontes:** `docs/DESIGN_SYSTEM.md:112-123,916-931,1017-1019`
- **O que falta:** Definir @utility card-depth em src/index.css ou remover a variant 'depth' de card.tsx:18.
- **Evidência:** src/index.css:692 @utility card-elevated; :696 @utility card-interactive; border-glow: :557-584 (.dark & .border-glow::after) e :831 @utility border-glow, keyframe :341, token :175. card-depth não definido: grep -rn 'card-depth' src/ tailwind.config.ts → 1 resultado, apenas o uso em src/components/ui/card.tsx:18 (variant depth aplica classe sem CSS correspondente).| cético: Confirmado: src/index.css:692 @utility card-elevated, :696 @utility card-interactive, :561 '& .border-glow::after' (dark) e :831 @utility border-glow. card-depth só aparece em src/components/ui/card.tsx:18 (variant depth), sem nenhuma definição de CSS.

### F0750 · Classes hover-glow(-secondary/-success/-accent/-gold) e glow-primary/glow-secondary/glow-success

- **Tipo:** Doc/config
- **O que os docs afirmam:** Glow no hover e glow estático.
- **Fontes:** `docs/DESIGN_SYSTEM.md:200-230`
- **O que falta:** Criar @utility hover-glow-accent em src/index.css ou remover a classe de docs/DESIGN_SYSTEM.md:213.
- **Evidência:** src/index.css:622 @utility hover-glow; :630 hover-glow-primary; :637 hover-glow-secondary; :644 hover-glow-success; :651 hover-glow-gold; :669 glow-primary; :674 glow-secondary; :678 glow-success (box-shadow via --shadow-glow-_, definidos em :root index.css:2002-2005 e .dark :2222-2225). Ausente: grep -nE 'hover-glow-accent' src/index.css → 0 resultados; grep -rn 'hover-glow-accent' src → 0 (ninguém usa). docs/DESIGN_SYSTEM.md:208 documenta hover-glow-accent.| cético: Confirmado: src/index.css:622 hover-glow, :630 hover-glow-primary, :637 -secondary, :644 -success, :651 -gold, :669 glow-primary, :674 glow-secondary, :678 glow-success. Ausente: grep -rn 'hover-glow-accent' (css/ts/tsx, fora node_modules) → 0 resultados; documentado só em docs/DESIGN_SYSTEM.md:213. tailwind.config.ts não define utilitário equivalente (só boxShadow glow-_ :171-176, e o arquivo nem é carregado: Tailwind v4 …

### F0751 · Classes hover-scale-sm / hover-scale / hover-scale-lg / hover-lift / hover-border-glow

- **Tipo:** Doc/config
- **O que os docs afirmam:** Efeitos de hover (1.02x, 1.05x, 1.10x, lift, borda brilhante).
- **Fontes:** `docs/DESIGN_SYSTEM.md:169-194`
- **O que falta:** Criar @utility hover-border-glow em src/index.css ou apontar docs/DESIGN_SYSTEM.md:193 para border-glow.
- **Evidência:** src/index.css:519 @utility hover-lift (translate-y-1 + shadow-lg + border primary/0.15); :609 hover-scale (scale-105); :614 hover-scale-sm (scale-102); :618 hover-scale-lg (scale-110); :595 hover-lift-sm; :599 hover-lift-lg. Ausente: grep -nE '@utility hover-border-glow' src/index.css → 0 resultados (existe só @utility border-glow em :831, sem variante hover); grep -rn 'hover-border-glow' src → 0. docs/DESIGN_SYSTEM.md:189 documenta hover-border-glow.| cético: Confirmado: src/index.css:519 hover-lift, :609 hover-scale, :614 hover-scale-sm, :618 hover-scale-lg; existe só :831 @utility border-glow. Ausente: grep -rn 'hover-border-glow' (css/ts/tsx) → 0 resultados; documentado em docs/DESIGN_SYSTEM.md:193.

### F0754 · components.json e tailwind.config.ts auditados

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO INICIADO.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:296`
- **O que falta:** Carregar tailwind.config.ts via @config ou removê-lo (ajustando components.json.tailwind.config) e registrar a auditoria em C_estado_runbooks.md:296.
- **Evidência:** Auditoria feita nesta verificação: components.json:1-20 (schema shadcn, style default, tailwind.config 'tailwind.config.ts', css 'src/index.css', cssVariables true, aliases @/components, @/lib/utils, @/hooks) é válido. tailwind.config.ts:4 darkMode ['class'], :44-52 colors hsl(var(--_)) (77 mapeamentos), :171-176 boxShadow glow-_. PORÉM o projeto usa Tailwind v4: package.json:158 @tailwindcss/postcss ^4.3.5, :180 tailwindcss ^4.3.5; postcss.config.js plugin @tailwindcss/postcss; src/index.css:8 @import 'tailwindcss', :12 @custom-variant dark, :25 @theme com --color-_: hsl(var(--_)). grep -rn '@config' src/ → 0 resultados → tailwind.config.ts NÃO é carregado pelo Tailwind v4 (config legada, duplicada em @theme). docs/auditoria/.../C_estado_runbooks.md:296 continua 'NÃO INICIADO'.| cético: Arquivos existem (components.json:1-20 aponta tailwind.config 'tailwind.config.ts'). Tailwind v4 em …

### F0755 · components.json e tailwind.config.ts não auditados

- **Tipo:** Doc/config
- **O que os docs afirmam:** Nenhum lote auditou esses dois arquivos de configuração.
- **Fontes:** `docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:175`
- **O que falta:** Alinhar tailwind.config.ts/components.json ao Tailwind v4 e registrar a auditoria.
- **Evidência:** Arquivos existem: components.json (20 linhas, shadcn default, cssVariables true) e tailwind.config.ts (darkMode class :4, content :5-10, colors hsl(var()) :44+). Inconsistência com o Tailwind em uso: Tailwind v4 (package.json:158,180; postcss.config.js @tailwindcss/postcss; src/index.css:8 @import 'tailwindcss'; :25 @theme) e nenhum '@config' em src/ (grep → 0) → tailwind.config.ts é config v3 morta; a fonte efetiva de tokens/keyframes é src/index.css (@theme :25, @utility :519+). docs/agentes/branches-encerradas-261117.md:194 confirma 'migração para Tailwind v4'.| cético: Mesma evidência de F0754: components.json:7 referencia tailwind.config.ts, mas o build usa Tailwind v4 (package.json:180) sem @config (grep → 0); fonte efetiva é src/index.css:25 @theme. docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:175 segue sem registro de auditoria.

### F0763 · Correção da tela branca do preview

- **Tipo:** Doc/config
- **O que os docs afirmam:** ONDA_0 #1 P: sem registro.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:406`
- **O que falta:** Registrar diagnóstico/correção (main.tsx:36-50) em A_planos_execucao.md:406 e validar o preview renderizando /auth (E2E/axe); remover o '\|\| echo' de qa-exhaustive.yml:117.
- **Evidência:** Correção técnica proposta em docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_1_2026-08-27.md:66 ('captura de exceção e fallback de bootstrap') existe: src/main.tsx:36-50 bootstrapApp().catch → recoverFromStaleAssetError ou render de <main role="alert"> 'Não foi possível iniciar a aplicação'; src/App.tsx:13,94 GlobalErrorBoundary. Causa raiz documentada em docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:22 (build do QA sem envs do Supabase → tela branca) segue aberta: grep -n 'VITE_SUPABASE' .github/workflows/qa-exhaustive.yml → 0 resultados e :117 'lhci autorun ...|\| echo ::warning' (Lighthouse nunca falha). Nenhum registro de correção em docs (A_planos_execucao.md:406 'sem registro de correção do preview'). \| cético: Fallback de bootstrap existe: src/main.tsx:36-50 (catch → recoverFromStaleAssetError ou <main role="alert">). Sem registro da correção: docs/auditoria/funcionalidades-pendentes-202…

### F0767 · Design tokens semânticos HSL sem cores hardcoded

- **Tipo:** Doc/config
- **O que os docs afirmam:** Cores via tokens HSL.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:610-610`
- **O que falta:** Migrar hex residuais para tokens ou corrigir a afirmação da doc.
- **Evidência:** Tokens HSL existem (src/index.css:1880+ e @theme :25+), mas 'sem cores hardcoded' é falso: grep -rnE '#[0-9a-fA-F]{6}\b' src --include=_.tsx --include=_.ts (sem testes) → 268 ocorrências; maiores: src/components/race/raceColors.ts (77), src/components/race/RaceCar.tsx (25), src/components/dashboard/widgets/PipelineFunnelWidget.tsx (14), src/components/auth/AuthFormCard.tsx (11), src/hooks/useSDRMetrics.ts (9). docs/FUNCIONALIDADES_COMPLETAS.md:610 afirma 'sem cores hardcoded'.| cético: grep -rnE '#[0-9a-fA-F]{6}\b' src (_.ts,_.tsx, sem testes) → 268; src/components/race/raceColors.ts → 77, src/components/auth/AuthFormCard.tsx → 11. Contradiz 'sem cores hardcoded' de docs/FUNCIONALIDADES_COMPLETAS.md:610.

### F0779 · Focus visible global ring-2 ring-primary/50 e classe focus-ring-animated (focus-ring-pulse 2s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Focus states aplicados automaticamente; botões com glow, inputs com border-primary/60.
- **Fontes:** `docs/DESIGN_SYSTEM.md:315-330,984-1009`
- **O que falta:** Criar .focus-ring-animated + @keyframes focus-ring-pulse em src/index.css ou remover a seção de docs/DESIGN_SYSTEM.md e alinhar a descrição do focus global.
- **Evidência:** Focus global existe: src/index.css:2325-2329 (`:focus-visible { outline: 2px solid hsl(var(--primary)); outline-offset: 2px }`), inputs 2332-2339 com box-shadow primary/0.25, e `:focus:not(:focus-visible)` 2342. Porém não é `ring-2 ring-primary/50` como docs/DESIGN_SYSTEM.md:315-322 descreve, e `grep -rn 'focus-ring-animated\\|focus-ring-pulse' src/` → 0 resultados (classe e keyframe documentados em DESIGN_SYSTEM.md:326-330 não existem; só `@utility focus-ring` em index.css:1408 e `focus-ring-premium` 1863).| cético: src/index.css:2325-2329 `:focus-visible { outline: 2px solid hsl(var(--primary)); outline-offset: 2px }` (não ring-2 ring-primary/50); `grep -rn 'focus-ring-animated\\|focus-ring-pulse' src` → 0 (classe e keyframe inexistentes).

### F0780 · Fontes Plus Jakarta Sans (body) e Space Grotesk (display) com h1-h4 em font-display automático

- **Tipo:** Doc/config
- **O que os docs afirmam:** h1, h2, h3, h4 e .font-display usam Space Grotesk com font-weight 600 e letter-spacing negativo.
- **Fontes:** `docs/DESIGN_SYSTEM.md:24-44,938-953`
- **O que falta:** Atualizar docs/DESIGN_SYSTEM.md para Inter + Sora, ou trocar fontes no código se a intenção for Plus Jakarta Sans/Space Grotesk.
- **Evidência:** Regra h1-h4 automática existe: src/index.css:2465-2471 (`h1,h2,h3,h4,.font-display { font-family: var(--font-display) }`). Mas `--font-display: Sora, Space Grotesk, ...` (index.css:28 e 1884) — Space Grotesk é apenas fallback; a fonte body é Inter (index.css:27; tailwind.config.ts:23). `grep -c 'Plus Jakarta' src/index.css index.html tailwind.config.ts` → 0 em todos. index.html:66 carrega Space Grotesk, Sora, Inter, JetBrains Mono. docs/DESIGN_SYSTEM.md:24-44 descreve Plus Jakarta Sans + Space Grotesk, divergente do código.| cético: Regra h1-h4 existe (src/index.css:2465-2471 `font-family: var(--font-display)`), mas --font-display = 'Sora, Space Grotesk, ...' (index.css:28) — Space Grotesk só fallback; body = var(--font-sans) Inter (index.css:2427, :26-27; tailwind.config.ts sans 'Inter'). index.html:66 carrega Space Grotesk, Sora, Inter, JetBrains Mono; Plus Jakarta Sans ausente (`grep…

### F0784 · Glass morphism: classes glass e glass-hover (light card/0.9, dark card/0.75)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Light bg-card/80-90 com backdrop-blur; dark bg-card/70-75 com borda branca.
- **Fontes:** `docs/DESIGN_SYSTEM.md:236-247,1048-1063`
- **O que falta:** Definir @utility glass-hover em src/index.css (ou usar glass-card-hover existente em card.tsx:17) e alinhar valores do doc.
- **Evidência:** `@utility glass` existe em src/index.css:758-763 (backdrop-blur-md + hsl(var(--glass-bg)) + --glass-border), com --glass-bg light `0 0% 100% / 0.8` (index.css:1965) e dark `230 20% 10% / 0.85` (index.css:2196); variantes glass-strong (765) e glass-card (771). Porém `glass-hover` não é definida: `grep -n 'glass-hover' src/index.css` → 0 (só glass-panel-hover/glass-card-hover em 2398/2406), e é usada em 1 arquivo .tsx sem efeito. Valores do doc (card/0.9 light, card/0.75 dark, docs/DESIGN_SYSTEM.md:246-247) não batem com 0.8/0.85.| cético: @utility glass em src/index.css:758 com --glass-bg 0.8 light (:1965) e 0.85 dark (:2196), não card/0.9 e card/0.75. `glass-hover` sem definição em nenhum .css (`grep glass-hover` em src/*.css → 0), mas usada em src/components/ui/card.tsx:17 (variant glass: 'glass glass-hover backdrop-blur-md') — classe sem efeito.

### F0785 · Gradientes: gradient-primary/secondary/success/xp, gradient-text, gradient-border

- **Tipo:** Doc/config
- **O que os docs afirmam:** Backgrounds, texto e borda com gradiente.
- **Fontes:** `docs/DESIGN_SYSTEM.md:253-281`
- **O que falta:** Adicionar @utility gradient-primary/secondary/success/xp (ou alias de bg-gradient-*) em src/index.css; hoje 58 usos ficam sem fundo gradiente.
- **Evidência:** Existem `@utility gradient-text` (src/index.css:498-502), gradient-text-secondary/success/gold (504-514), `@utility gradient-border` (1710-1717), `bg-gradient-primary` (1112) e `bg-gradient-success` (1116), e as vars --gradient-primary/secondary/xp (2019-2021, 2238-2241). Porém as classes documentadas `gradient-primary`, `gradient-secondary`, `gradient-success`, `gradient-xp` (docs/DESIGN_SYSTEM.md:253-266) NÃO são definidas: `grep -n 'utility gradient-primary\\|\.gradient-primary\s*{' src --include=*.css` → 0. `gradient-primary` é usada como className em 47 arquivos .tsx (ex. src/components/sales/CreateSaleDialog.tsx:158,416; src/components/admin/MergeConflictsResolver.tsx:174) sem nenhuma regra CSS correspondente — botões ficam sem o fundo gradiente.| cético: Definidas: gradient-text (index.css:498-502), gradient-border (~1710), bg-gradient-primary (:1112), vars --gradient-primary (:2…

### F0787 · Layout `src/components/<dominio>/` com `components/ui` como único diretório compartilhado

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE descreve components organizados por domínio (ai, analytics, bi, cadences, coaching, crm, deal-intelligence, dialer, gamification, race, revenue-intelligence, win-loss, customer-success...) e components/ui como primitivas shadcn.
- **Fontes:** `docs/ARCHITECTURE.md:22-27`
- **O que falta:** Corrigir docs/ARCHITECTURE.md:22-27 (remover crm, listar os 18 SHARED_DIRS).
- **Evidência:** Dos diretórios citados em docs/ARCHITECTURE.md:22-27 existem ai, analytics, bi, cadences, coaching, deal-intelligence, dialer, gamification, race, revenue-intelligence, win-loss, customer-success e ui; `crm/` NÃO existe (`[ -d src/components/crm ]` falso). O doc diz 'components/ui (único diretório compartilhado)' (ARCHITECTURE.md:26), mas scripts/check-domain-boundaries.mjs:33-52 define SHARED_DIRS com 18 pastas compartilhadas (accessibility, atoms, common, debug, effects, errors, filters, icons, keyboard, layout, mobile, molecules, navigation, organisms, shared, skeletons, transitions, ui).| cético: Loop `[ -d src/components/$d ]` sobre os 14 diretórios → só `crm` falta. docs/ARCHITECTURE.md:26 diz 'components/ui (único diretório compartilhado)', mas scripts/check-domain-boundaries.mjs:33-52 define SHARED_DIRS com 18 pastas (accessibility, atoms, common, ..., ui).

### F0789 · Lazy loading e chunks manuais com circularidade

- **Tipo:** Doc/config
- **O que os docs afirmam:** O build usa lazy loading/chunks manuais, mas módulos grandes e chunks circulares permanecem.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:268-268`
- **O que falta:** Isolar exceljs em import() dinâmico e/ou ajustar manualChunks para eliminar o aviso de chunk grande.
- **Evidência:** manualChunks em vite.config.ts:145-...; comentário :150-159 explica a invariante que evita o ciclo vendor/vendor-core. Rodei `npx vite build` (EXIT=0, 6373 módulos): `grep -ci circular` no log → 0 avisos de circularidade. Porém persiste o aviso '(!) Some chunks are larger than 800 kB after minification' (log linha 486) por dist/assets/vendor-excel-*.js = 929.94 kB (gzip 256 kB). A metade 'chunks circulares' da afirmação do doc (AUDITORIA_EXAUSTIVA...:268) não se reproduz; a metade 'módulos grandes' sim.| cético: Sem evidência nova; mantido o build do verificador (vite.config.ts manualChunks, 0 avisos circulares, mas aviso de chunk >800 kB em vendor-excel 930 kB).

### F0794 · Medição inicial: 152 arquivos com acesso direto ao client fora da camada de dados

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-010 (service layer): antes da decisão havia 152 arquivos com supabase.from/rpc fora de hooks/services/lib; 18 migrados, 132 na baseline.
- **Fontes:** `docs/decisions/ADR-010-service-layer.md:9-12`
- **O que falta:** Migrar acessos novos para hooks/services, limpar entradas obsoletas e incluir check:data-layer em .github/workflows/pr-checks.yml.
- **Evidência:** scripts/baselines/data-layer.txt tem 134 linhas = 3 comentários + 131 arquivos (≤132 da ADR-010, docs/decisions/ADR-010-service-layer.md:9-12). Porém `node scripts/check-data-layer.mjs` falha: 6 entradas obsoletas (DemandForecast.tsx, ProductMix.tsx, SalesForecast.tsx, MentionInput.tsx, ActivityChart.tsx não existem mais no HEAD; EliteCadenceAnalytics.tsx já migrado) e '❌ 8 arquivo(s) com acesso direto ao Supabase fora da camada de dados' (ex. src/components/admin/AdminSystemStatus.tsx:57-58, src/components/clients/Client360HealthNbaSection.tsx:27-28, src/components/intelligence/ActivityPulse.tsx:14, src/components/sdr/SDRIntelligenceHighlights.tsx:31, SDRSequenceOrchestrator.tsx:34). O script existe em package.json:37 (`check:data-layer`) mas não roda na CI (`grep data-layer .github/workflows/*.yml` → 0; não está em `npm run ci`, package.json:58).| cético: `wc -l scripts/baselines/data…

### F0796 · Micro-interações: press-effect, press-scale, click-bounce

- **Tipo:** Doc/config
- **O que os docs afirmam:** Efeitos de pressionar e bounce no clique (keyframe click-bounce 0.96→1.02).
- **Fontes:** `docs/DESIGN_SYSTEM.md:474-485,1025-1042`
- **O que falta:** Criar .press-effect, .click-bounce e @keyframes click-bounce em src/index.css ou remover do docs/DESIGN_SYSTEM.md.
- **Evidência:** Só `@utility press-scale` (src/index.css:660-663, active:scale-95) e `press-scale-sm` (665) existem. `grep -n 'press-effect\\|click-bounce' src/index.css` → 0 resultados; `grep -rn 'press-effect\\|click-bounce' src --include=*.tsx` → 0 (sem uso). O doc docs/DESIGN_SYSTEM.md:474-485 e 1025-1042 documenta press-effect, click-bounce e @keyframes click-bounce inexistentes.| cético: Só @utility press-scale (src/index.css:660) e press-scale-sm (:665). `grep -rn 'press-effect\\|click-bounce' src` (css/ts/tsx) → 0: classes e @keyframes click-bounce inexistentes.

### F0797 · Migração para Tailwind v4 (sem bg-gradient-to-br)

- **Tipo:** Doc/config
- **O que os docs afirmam:** A main usa sintaxe Tailwind v4; branches antigas ainda usam bg-gradient-to-br.
- **Fontes:** `docs/agentes/branches-encerradas-261117.md:194-195`
- **O que falta:** Trocar bg-gradient-to-* por bg-linear-to-* nas 9 ocorrências.
- **Evidência:** package.json:180 `tailwindcss ^4.3.5` (v4 confirmado; index.css usa `@utility`). Porém `grep -rn 'bg-gradient-to-br' src` → 7 ocorrências, todas em src/components/pipeline/DealTimeline.tsx:97,99,101,102,106,107,321 (9 ocorrências de bg-gradient-to-* no total; 378 já em `bg-linear-to-br`). A afirmação 'main sem bg-gradient-to-br' (docs/agentes/branches-encerradas-261117.md:194-195) não é exata — a sintaxe legada ainda funciona no v4 como alias, mas permanece.| cético: package.json:180 tailwindcss ^4.3.5; `grep -rn 'bg-gradient-to-' src` → 9 ocorrências: src/components/pipeline/DealTimeline.tsx:97,99,101,102,106,107,276,321 e src/components/gamification/XPHistoryTimeline.tsx:175.

### F0798 · Módulos não alcançados removidos (7 de ~27)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 92 P: removidos useAICopilot, useRevenueIntelligence, useGoals, sessionHelpers, useSessionManagement, lib/bi/mockData, utils/fuzzing.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:91`
- **O que falta:** Corrigir A_planos_execucao.md:91 e registrar decisão para os ~20 módulos restantes.
- **Evidência:** Ausentes (confirmado): src/hooks/useAICopilot.*, src/hooks/useRevenueIntelligence.ts, src/hooks/useGoals.ts, src/lib/bi/mockData.ts, src/utils/fuzzing.ts (`find src -iname '*AICopilot*' -o -iname 'useGoals*' -o -iname 'mockData*' -o -iname 'fuzzing*'` → 0). Porém `sessionHelpers` e `useSessionManagement`, listados como removidos em docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:91, EXISTEM em src/hooks/sessionHelpers.ts e src/hooks/useSessionManagement.ts e são alcançados: src/components/security/SessionManager.tsx:12,54 → montado em src/pages/SecurityDashboard.tsx:30,284. Decisão sobre os ~20 restantes não registrada (nenhum doc posterior).| cético: docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:91 lista 7 removidos incluindo sessionHelpers e useSessionManagement, mas ambos existem: `ls src/hooks/sessionHelpers.ts src/hooks/useSession…

### F0800 · noUncheckedIndexedAccess ligado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc aponta noUncheckedIndexedAccess/exactOptionalPropertyTypes desligados; gap: ligar noUncheckedIndexedAccess.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:386,390`
- **O que falta:** Zerar os 882 erros da baseline (scripts/typecheck-baseline.json) e passar `noUncheckedIndexedAccess: true` para tsconfig.app.json:19; corrigir o comentário de tsconfig.strict.json:1-3 que aponta para script/baseline inexistentes.
- **Evidência:** tsconfig.app.json:19 `"noUncheckedIndexedAccess": false` (config usada por `npm run typecheck`, package.json:32). Flag ligada só em tsconfig.strict.json:8, usada pelo ratchet scripts/check-typecheck-baseline.mjs:31 com baseline scripts/typecheck-baseline.json (`"total": 882` erros, flags noUncheckedIndexedAccess+noUnused*), rodado no CI em .github/workflows/pr-checks.yml:130-134 (reprova só erros novos). node_modules ausente: tsc não executado aqui.| cético: Confirmado: tsconfig.app.json:19 `"noUncheckedIndexedAccess": false` (é o config do `npm run typecheck`, package.json:32). A flag só está ligada em tsconfig.strict.json:8, usada pelo ratchet `typecheck:baseline` (package.json:33 → scripts/check-typecheck-baseline.mjs), rodado no CI em .github/workflows/pr-checks.yml:132-133; a baseline scripts/typecheck-baseline.json tem `"total": 882` e lista noUncheckedIndexedAccess em `flags`. De…

### F0801 · Padrão de camadas Página → Componentes → Hooks → Supabase/Edge

- **Tipo:** Doc/config
- **O que os docs afirmam:** Arquitetura declarada: páginas usam componentes que usam hooks que acessam Supabase Client ou Edge Functions.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:127-131`
- **O que falta:** Migrar para hooks/services os 41 arquivos de components/pages que acessam o Supabase direto (8 novos + o legado listado em scripts/baselines/data-layer.txt).
- **Evidência:** Camada de dados concentra a maioria: 235 chamadas `supabase.from/rpc(` em src/hooks\|services\|lib\|integrations vs 58 chamadas em 41 arquivos de src/components + src/pages (4 páginas de 168: src/pages/admin/AdminComercial.tsx, src/pages/CompetitiveSeasonsAdmin.tsx, src/pages/FollowUpInteligente.tsx, src/pages/RelatoriosExecutivos.tsx). `node scripts/check-data-layer.mjs` → `❌ 8 arquivo(s) com acesso direto ao Supabase fora da camada de dados` (ex.: src/components/admin/AdminSystemStatus.tsx:57-58, src/components/sdr/LeadScoreBreakdown.tsx:63) + 134 linhas de legado em scripts/baselines/data-layer.txt.| cético: Recontagem confirma: 240 chamadas `supabase.from/rpc(` em src/hooks\|services\|lib\|integrations contra 59 em src/components+src/pages, espalhadas por 41 arquivos; 4 páginas chamam direto (src/pages/admin/AdminComercial.tsx, src/pages/CompetitiveSeasonsAdmin.tsx, src/pages/Follow…

### F0802 · Padrão de refatoração abandonada identificado 5× (novo criado, antigo mantido)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Em pipeline/ e tasks/ o antigo está morto; no multi-pipeline (item 8) o antigo é o que roda e o novo está quebrado.
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:146-148`
- **O que falta:** Unificar PipelineBoard.tsx em um caminho só (carregar o pipeline padrão via usePipelines e remover o legado das linhas 87-101) e atualizar docs/estado/02_DOMINIO_CRM_PIPELINE.md:130-148, que ainda cita arquivos já apagados.
- **Evidência:** Pares mortos de pipeline/ e tasks/ listados em docs/estado/02_DOMINIO_CRM_PIPELINE.md:130-148 já não existem: ausentes src/components/pipeline/{SLAIndicator,QuickActions,AIEmailWriter,DealAutoSummary,ExplainableWinProbability}.tsx e src/components/tasks/{TaskCard,TaskListAdvanced}.tsx (ls src/components/pipeline/ e src/components/tasks/). DealTimeline.tsx hoje é importado por src/components/pipeline/DealCard.tsx. deal-intelligence antigos continuam vivos: src/components/deal-intelligence/health/CriticalDealsTable.tsx:18-20,197-200 importa DealHealthCard/DealVelocityCard/StageVelocityCard. Multi-pipeline (item 8) segue coexistindo: src/components/pipeline/PipelineBoard.tsx:57 `DEFAULT_PIPELINE_ID = '00000000-0000-0000-0000-000000000001'` hardcoded, :69 estado inicial, :96-101 `isDefaultPipeline` escolhe o caminho legado `usePipelineDeals()` (:87-93) e o novo `usePipelineDealsByPipeline` …

### F0804 · Protocolo de mocks: estados loading/vazio/indisponível/demo/erro, feature flag e teste de ausência de provedor

- **Tipo:** Doc/config
- **O que os docs afirmam:** Todo valor exibido como real deve ter proveniência; definir estados loading, vazio, indisponível, demo e erro; impedir persistência de valor fabricado; feature flag para integração indisponível; teste que prova que falta de provedor não gera sucesso.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:244-254`
- **O que falta:** Listar as integrações sem provedor; dar a cada uma uma flag em feature_flags, os estados loading/vazio/indisponível/erro e um teste 'sem provedor → sem sucesso' no molde de useDigitalSignatures.test.tsx:55-98.
- **Evidência:** Peças do protocolo existem isoladas: tabela `public.feature_flags` no banco real com RLS (snapshot supabase/tables.md:162; tables/public/feature_flags.md:7 `RLS habilitado| sim`), hook src/hooks/useFeatureFlags.ts:36-45 lê `feature_flags`, admin em src/pages/FeatureFlagsAdmin.tsx montado em src/routes/AppRoutes.tsx:1037-1040 (`/feature-flags`), gate usado em src/components/templates/MainLayout.tsx:23. Teste de ausência de provedor existe para um fluxo: src/hooks/useDigitalSignatures.test.tsx:55-98 (`sem provedor configurado` → rejects, `update` não chamado, toast destrutivo). Não há protocolo transversal: 0 marcadores de estado `demo` em src/components\|pages (grep isDemo\|demoMode\|mockData → 0), nenhum lint/script exigindo estados loading/vazio/indisponível, e 29 arquivos não-teste em src/ ainda usam Math.random (não auditados aqui um a um). \| cético: Não achei evidência nova que con…

### F0808 · PWA instalável com service worker e manifest

- **Tipo:** Doc/config
- **O que os docs afirmam:** Sistema é PWA com prompt de instalação, indicador offline e prompt de atualização; hook usePWA.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1458-1467,1726`
- **O que falta:** Implementar o handler de beforeinstallprompt com botão de instalar e um prompt de atualização (ou tirar InstallPrompt/UpdatePrompt/usePWA de docs/DOCUMENTACAO_SISTEMA.md:1458-1467); corrigir index.html:15 e vite.config.ts:16 para ícones que existam.
- **Evidência:** Núcleo instalável existe (manifest index.html:18 → public/manifest.json:1-24 com display standalone e ícones 192/512; SW registrado em public/register-sw.js:18). Mas os componentes/hook declarados em docs/DOCUMENTACAO_SISTEMA.md:1458-1467 não existem: grep `usePWA\|InstallPrompt\|UpdatePrompt\|OfflineIndicator\|OfflineFallback\|useOnlineStatus\|beforeinstallprompt` em src/ → 0 resultados; `src/hooks/usePWA.ts` foi apagado no commit ed46bc02b `refactor: delete 22 more orphaned hook files` (159 linhas removidas); docs/FUNCIONALIDADES_SEM_UI.md:129 já registrava `usePWA — não exposto em UI`. Atualização é automática por reload (src/lib/swUpdater.ts:178-184), sem prompt. index.html:15 aponta apple-touch-icon para /icons/icon-192x192.png e public/icons/ não existe.| cético: Confirmado: `grep -rnE "usePWA\|InstallPrompt\|UpdatePrompt\|OfflineIndicator\|beforeinstallprompt\|useOnlineStatus" sr…

### F0816 · QueryClient com `gcTime` 15 min

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-002: gcTime de 15 minutos para manter cache na navegação.
- **Fontes:** `docs/decisions/ADR-002-react-query-over-redux.md:18-18`
- **O que falta:** Alinhar src/App.tsx:37 com 15*60*1000 ou corrigir o ADR-002 linha 18 para 10 min.
- **Evidência:** Único QueryClient global em src/App.tsx:33-48; src/App.tsx:37 `gcTime: 1000 * 60 * 10, // 10 minutes` — diverge dos 15 min do ADR (docs/decisions/ADR-002-react-query-over-redux.md:18). Não há src/lib/queryClient.ts.| cético: src/App.tsx:37 `gcTime: 1000 * 60 * 10, // 10 minutes` no único QueryClient global (src/App.tsx:33), contra os 15 min do ADR-002:18.

### F0819 · QueryClient com `staleTime` 3 min

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-002: configuração padrão do React Query com staleTime de 3 minutos.
- **Fontes:** `docs/decisions/ADR-002-react-query-over-redux.md:17-17`
- **O que falta:** Alinhar src/App.tsx:36 com 3*60*1000 ou corrigir o ADR-002 linha 17 para 1 min.
- **Evidência:** src/App.tsx:36 `staleTime: 60 * 1000, // 1 minute` — o ADR declara 3 minutos (docs/decisions/ADR-002-react-query-over-redux.md:17). Único `new QueryClient` em src/ fora de testes é src/App.tsx:33.| cético: src/App.tsx:36 `staleTime: 60 * 1000, // 1 minute`, contra os 3 min do ADR-002:17.

### F0821 · Regra "NUNCA use cores diretas" do Design System

- **Tipo:** Doc/config
- **O que os docs afirmam:** 614 ocorrências de text-white\|bg-black\|text-gray-_\|bg-gray-_ em 159 arquivos.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:168`
- **O que falta:** Migrar as 263 ocorrências para tokens e criar uma regra de lint ou um ratchet com baseline.
- **Evidência:** grep -rhoE '\b(text-white\|bg-black\|text-gray-[0-9]+\|bg-gray-[0-9]+)\b' src/ → 263 ocorrências em 117 arquivos (caiu de 614/159 citados em docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:168, mas não zerou). Nenhum lint impede: grep 'text-gray\|text-white\|cores diretas' em eslint.config.js, scripts/, .github/workflows/ → 0 resultados.| cético: `grep -rhoE '\b(text-white\|bg-black\|text-gray-[0-9]+\|bg-gray-[0-9]+)\b' src/ \| wc -l` → 263 ocorrências em 117 arquivos. `grep -rnE "text-gray\|text-white\|bg-black" eslint.config.js scripts/ .github/workflows/` → 0 resultados: nenhum lint ou ratchet impede regressão.

### F0822 · Regra de camada de dados: `supabase.from()/rpc()` só em hooks/services/lib/integrations

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE (ADR-010): supabase.from()/rpc() só pode ser chamado em src/hooks/, src/services/, src/lib/ e src/integrations/.
- **Fontes:** `docs/ARCHITECTURE.md:52-57`
- **O que falta:** Corrigir os 8 arquivos (mover para hooks ou marcar `// data-layer-ok`), limpar as entradas obsoletas da baseline e adicionar `npm run check:data-layer` em .github/workflows/pr-checks.yml.
- **Evidência:** scripts/check-data-layer.mjs:29-34 restringe a src/hooks\|services\|lib\|integrations, baseline scripts/baselines/data-layer.txt (134 linhas), script package.json:37 `check:data-layer`. Porém `node scripts/check-data-layer.mjs` FALHA hoje: `❌ 8 arquivo(s) com acesso direto ao Supabase fora da camada de dados` (src/components/admin/AdminSystemStatus.tsx:57-58, src/components/clients/Client360HealthNbaSection.tsx:27-28, src/components/intelligence/ActivityPulse.tsx:14, src/components/intelligence/PerformanceTrends.tsx:29, src/components/sales/AIEmailDialog.tsx:55, src/components/sdr/LeadScoreBreakdown.tsx:63, src/components/sdr/SDRIntelligenceHighlights.tsx:31, src/components/sdr/SDRSequenceOrchestrator.tsx:34) + 6 entradas obsoletas na baseline. Não roda em nenhum workflow: grep 'data-layer' em .github/workflows/ → 0 resultados; ausente também do script `ci` (package.json:58). 0 marcador…

### F0824 · Regras do design system: sem cores diretas (text-white/bg-black/text-gray-500), CTAs com variant glow, salvar com glow-success, labels uppercase tracking-wider

- **Tipo:** Doc/config
- **O que os docs afirmam:** 10 regras de uso obrigatório.
- **Fontes:** `docs/DESIGN_SYSTEM.md:845-856`
- **O que falta:** Migrar as cores diretas para tokens com lint anti-regressão e usar variant="glow-success" nos botões de salvar/confirmar.
- **Evidência:** Variantes existem em src/components/ui/button.tsx:19-24 (`glow`, `glow-pulse`, `glow-pulse-success`, `glow-success`) e são usadas: `variant="glow"` 23×, `glow-pulse` 4×, `glow-pulse-success` 3×, `glow-success` apenas 1× em src/**/\*.tsx; `uppercase tracking-wider` 234 ocorrências. Regra 1 (sem cores diretas) não é cumprida: `text-gray-N\|bg-black` 144 ocorrências em src/**/*.tsx (263 incluindo text-white/bg-gray), e não existe lint custom (grep em eslint.config.js/scripts/.github/workflows → 0).| cético: Regra 1 descumprida: 263 ocorrências de cores diretas em src/ (grep acima), sem lint (grep em eslint.config.js/scripts/.github/workflows → 0). `grep -rhoE 'variant="glow-success"' src --include=*.tsx \| wc -l` → 1 uso só; as variantes existem em src/components/ui/button.tsx:19-24.

### F0826 · Rotas declaradas em `App.tsx`/`MainLayout` com `React.lazy` (vs `src/routes/AppRoutes.tsx` em API.md)

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE diz que App.tsx/MainLayout declaram rotas com React.lazy; API.md e AGENTS.md dizem que as rotas estão em src/routes/AppRoutes.tsx.
- **Fontes:** `docs/ARCHITECTURE.md:79-83`
- **O que falta:** Corrigir docs/ARCHITECTURE.md:79 para apontar src/routes/AppRoutes.tsx (Routes) + src/routes/lazyPages.ts (React.lazy).
- **Evidência:** <Routes> real em src/routes/AppRoutes.tsx:216 e :246; páginas lazy em src/routes/lazyPages.ts:1 (import lazy) importadas em AppRoutes.tsx:194; src/App.tsx:17 importa AppRoutes e monta em :112; src/components/templates/MainLayout.tsx:27-65 usa lazy só para widgets de layout (GlobalSearch, Sidebar, MobileNavigation), não declara rotas; src/App.tsx não tem lazy( nem <Routes> (grep 'lazy\|Routes' src/App.tsx → só a linha 17/112). docs/ARCHITECTURE.md:79 afirma 'App.tsx/MainLayout declaram rotas com React.lazy'.| cético: Confirmado. src/App.tsx:17 importa AppRoutes e :112 monta <AppRoutes />; não há lazy( nem <Routes> em App.tsx. <Routes> real em src/routes/AppRoutes.tsx:216 e :246. React.lazy em src/routes/lazyPages.ts:13. src/components/layout/MainLayout.tsx não existe (o arquivo está em src/components/templates/MainLayout.tsx). docs/ARCHITECTURE.md:79 continua dizendo 'App.tsx/MainLayout …

### F0827 · RPCs não tipados com `as never` + comentário explícito

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-010: RPCs sem tipo gerado ficam com `as never` e comentário, nunca cast silencioso; melhoria pendente nos tipos gerados.
- **Fontes:** `docs/decisions/ADR-010-service-layer.md:52-53`
- **O que falta:** Remover os `as never` de RPCs que types.ts já cobre e comentar os casts restantes. Opcional: regra de lint/check que exija comentário.
- **Evidência:** grep 'as never' src/hooks src/services → 64 ocorrências. Sem comentário explícito: src/hooks/admin/usePlatformSLO.ts:32, src/hooks/admin/useWebVitalsP75.ts:24, src/hooks/admin/useConnectionMetrics.ts:74,86, src/hooks/reporting/useScheduledReportRuns.ts:11, src/hooks/email/useCampaignOptOutRates.ts:27-28, src/hooks/email/useCampaignDeliveryStats.ts:19-20, src/hooks/email/useRecoveryRates.ts:43-44,66-67, src/hooks/useCompetitiveRanking.ts:33. RPCs já tipados em src/integrations/supabase/types.ts (fn_admin_platform_slo :24152, transition_sale_status :25130; sync_challenge_progress, claim_daily_challenge_reward, update_client_portfolio_status, transition_commission_status, fn_admin_web_vitals_p75, fn_admin_cron_alert_breakdown — 1 ocorrência cada) continuam com cast em usePipeline.ts:159, useQuotes.ts:229, useMultiplePipelines.ts:154, useDailyChallenges.ts:60,106 etc. scripts/check-data-lay…

### F0829 · Secret de edge VAPID_PRIVATE_KEY

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc lista o secret `VAPID_PRIVATE_KEY` — chave privada VAPID (push) — como configurado nas Edge Functions.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1687-1698`
- **O que falta:** Incluir send-push-notification, e uma função real que a chame, na allowlist em .github/workflows/deploy.yml:144. Continua NÃO VERIFICADO se o secret existe no projeto, porque não tive acesso à listagem de secrets das edge functions.
- **Evidência:** Só uma função lê o secret: supabase/functions/send-push-notification/index.ts:347 (Deno.env.get('VAPID_PRIVATE_KEY')). Se o secret faltar, :348-353 responde 503 vapid_not_configured. A função está fora da allowlist ACTIVE: sed -n 144p .github/workflows/deploy.yml| sed 's/\n/\n/g' \| grep -cE 'push\|vapid\|device' → 0 de 100 linhas. Isso vale também para new-device-alert, que é quem chama a função → 0. No snapshot vault.md, grep -il vapid → 0. O código lê o secret, mas essa função não roda em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não verificável.

### F0830 · Secret de edge VAPID_PUBLIC_KEY

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc lista o secret `VAPID_PUBLIC_KEY` — chave pública VAPID (push) — como configurado nas Edge Functions.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1687-1698`
- **O que falta:** Incluir push-subscribe e send-push-notification na allowlist (deploy.yml:144). Confirmar VAPID_PUBLIC_KEY nos secrets do projeto, o que não dá para verificar sem a listagem.
- **Evidência:** Duas funções leem o secret: supabase/functions/push-subscribe/index.ts:66 e send-push-notification/index.ts:346. Nenhuma está na allowlist ACTIVE (.github/workflows/deploy.yml:144: grep push → 0 de 100). O front chama push-subscribe em src/hooks/usePushNotifications.ts:58. Sem a chave, o hook mostra toast.success('Notificações do navegador ativadas') e marca isSubscribed=true sem assinar o push (usePushNotifications.ts:119-125).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não verificável.

### F0831 · Segredo VAPID_PUBLIC_KEY lido por 1 edge function(s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Web Push. Doc extrai via grep de Deno.env.get; não verifica se o segredo está configurado no projeto.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:125-144`
- **O que falta:** Corrigir a contagem na doc (2 funções), colocar as duas funções na allowlist e confirmar o secret no painel.
- **Evidência:** Doc docs/estado/10_EDGE_FUNCTIONS.md:144 afirma 1 função; grep 'VAPID_PUBLIC_KEY' supabase/functions → 2 funções: supabase/functions/push-subscribe/index.ts:66 e supabase/functions/send-push-notification/index.ts:346. Nenhuma está na allowlist ACTIVE (.github/workflows/deploy.yml:144 → 0 ocorrências), portanto nenhuma executa em produção; chamador do front src/hooks/usePushNotifications.ts:58 invoca 'push-subscribe' e em :121-125 cai no fallback 'Notificações do navegador ativadas' quando não recebe a chave. Existência do secret não verificável (sem MCP de listagem; vault.md sem 'vapid').| cético: Confirmado. grep VAPID_PUBLIC_KEY supabase/functions → 2 funções: push-subscribe/index.ts:66 e send-push-notification/index.ts:346. A doc diz 1. Nenhuma das duas está na allowlist de .github/workflows/deploy.yml:144. O snapshot edge-functions.json confirma env VAPID_PUBLIC_KEY nas duas.

### F0835 · Service Worker para push

- **Tipo:** Doc/config
- **O que os docs afirmam:** SW registra handler de push.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:508-508`
- **O que falta:** Colocar push-subscribe, send-push-notification e um emissor com chamador real na allowlist; configurar as VAPID; ligar new-device-alert a um gatilho real.
- **Evidência:** public/sw.js:11-32 listener 'push' (showNotification) e :34-50 'notificationclick'; registrado em src/hooks/usePushNotifications.ts:40-42 ('/sw.js', scope '/push/'); hook montado via src/components/settings/BrowserPushSettings.tsx (importado em src/pages/Notificacoes.tsx:49) e src/components/security/PushNotificationSettings.tsx (src/pages/Configuracoes.tsx:15). Porém o fio backend está cortado: 'push-subscribe' (usePushNotifications.ts:58) e 'send-push-notification' (chamada só por supabase/functions/new-device-alert/index.ts:253) não estão na allowlist ACTIVE (.github/workflows/deploy.yml:144 → 0 ocorrências para push-subscribe, send-push-notification e new-device-alert); sem chave VAPID o hook cai em toast 'Notificações do navegador ativadas' (usePushNotifications.ts:121-125) sem assinar push real.| cético: Confirmado. public/sw.js tem os listeners push e notificationclick, e usePush…

### F0836 · Sourcemaps hidden no build (build.sourcemap hidden) com retenção local

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc aponta stacks ilegíveis porque o build não emite sourcemaps; ação: build.sourcemap: hidden.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:216,221`
- **O que falta:** Garantir a retenção: token Sentry no build da Vercel ou upload-artifact dos .map no CI, com exclusão do deploy.
- **Evidência:** vite.config.ts:133 `sourcemap: 'hidden'` (implementado). Retenção: vite.config.ts:79-87 só envia maps ao Sentry se SENTRY_AUTH_TOKEN e então apaga ./dist/**/_.map; grep 'SENTRY_AUTH_TOKEN\|sourcemap\|\.map' .github/workflows/_.yml vercel.json → 0; sem .vercelignore (cat → inexistente); nenhum upload-artifact de maps. Logo, sem token os .map vão para dist/ publicado na Vercel e não há cópia retida localmente/CI. Doc: docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:221.| cético: vite.config.ts:133 tem `sourcemap: 'hidden'`. A retenção depende só de SENTRY_AUTH_TOKEN (vite.config.ts:79-87), e esse fluxo apaga ./dist/**/*.map após o upload. Não existe .vercelignore (ls → inexistente) nem passo de CI que guarde os maps. A doc docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:219-221 exige 'sourcemaps retidos fora do deploy'.

### F0837 · Stack frontend: Vite, React 18, TypeScript, Tailwind, shadcn/ui, framer-motion

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE declara a stack frontend Vite, React 18, TypeScript, Tailwind CSS, shadcn/ui e framer-motion.
- **Fontes:** `docs/ARCHITECTURE.md:9-11`
- **O que falta:** Atualizar docs/ARCHITECTURE.md:11 (e AGENTS.md §6) para React 19, Vite 8 e Tailwind 4.
- **Evidência:** package.json:184 vite ^8.3.8, :182 typescript ^5.9.3, :180 tailwindcss ^4.3.5 (+ src/index.css:8 `@import 'tailwindcss'`), :120 framer-motion ^14.13.0, components.json:1-10 (shadcn, tailwind.config.ts); porém package.json:133 react ^19.3.1 e :135 react-dom ^19.3.1, :164 @types/react ^19.3.0 — docs/ARCHITECTURE.md:11 declara 'React 18' (AGENTS.md §6 idem).| cético: package.json tem :133 react ^19.3.1, :135 react-dom ^19.3.1, :164 @types/react ^19.3.0, :184 vite ^8.3.8, :180 tailwindcss ^4.3.5, :120 framer-motion ^14.13.0; components.json e tailwind.config.ts existem. Mas docs/ARCHITECTURE.md:11 declara 'React 18'.

### F0851 · Token especial --busy

- **Tipo:** Doc/config
- **O que os docs afirmam:** Token CSS especial --busy (tempo real / presença / glow / card elevado).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1616-1623`
- **O que falta:** Nenhum componente consome --busy/status-busy. Aplicar o token num indicador de presença real ou removê-lo e documentar.
- **Evidência:** Definido: src/index.css:1941 `--busy: 0 84% 60%` (:root) e src/index.css:2172 (.dark); src/index.css:113 `--color-busy`; utilitário `@utility status-busy` em src/index.css:907-914; tailwind.config.ts:143 `busy`. Uso em componente: ausente — `grep -rnE '(bg\|text\|border\|ring\|fill)-busy\b\|status-busy\|var\(--busy' src --include=*.tsx --include=*.ts` → 0 resultados.| cético: Confirmado: src/index.css:1941 `--busy`, :113 `--color-busy`, :907-914 `@utility status-busy`. `grep -rnE '\b(bg\|text\|border\|ring\|fill\|from\|to\|via\|shadow)-(online\|offline\|busy)\b\|status-(online\|offline\|busy)\|var\(--(online\|offline\|busy)\)' src` devolve só o próprio index.css e badge.tsx:47-48, nenhum consumidor de busy. src/components/arena/ArenaStatusBadge.tsx:33-38 tem um status 'busy', mas usa bg-status-warning e não o token --busy.

### F0854 · Token especial --offline

- **Tipo:** Doc/config
- **O que os docs afirmam:** Token CSS especial --offline (tempo real / presença / glow / card elevado).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1616-1623`
- **O que falta:** A variante Badge `inactive`, a única que usa --offline, não é montada em nenhum lugar. Ligar a um indicador de presença real ou remover.
- **Evidência:** Definido: src/index.css:1940 `--offline: 220 10% 55%` (:root), src/index.css:2171 (.dark); tailwind.config.ts:142 `offline`. Único consumidor é a variante `inactive` em src/components/ui/badge.tsx:48, mas `grep -rnE "variant=\"(active\|inactive)\"\|\? 'active' : 'inactive'" src --include=*.tsx` → 0 usos da variante; `grep -rnE '(bg\|text\|border)-offline' src --include=*.tsx| grep -v badge.tsx` → 0. \| cético: Confirmado: o único consumidor é src/components/ui/badge.tsx:48 (variante `inactive`). Nenhum `variant="inactive"` em src; os mapas de status encontrados, como PortfolioTableRow.tsx:91, usam 'default'/'secondary'. O estado 'offline' de src/components/arena/ArenaStatusBadge.tsx:47-52 usa bg-muted-foreground, não --offline.

### F0855 · Token especial --online

- **Tipo:** Doc/config
- **O que os docs afirmam:** Token CSS especial --online (tempo real / presença / glow / card elevado).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1616-1623`
- **O que falta:** A variante Badge `active`, a única que usa --online, não é usada. Ligar a um indicador de presença ou remover o token e a variante.
- **Evidência:** Definido: src/index.css:1939 `--online: 152 76% 42%` (:root), src/index.css:2170 (.dark); tailwind.config.ts:141 `online`. Único consumidor é a variante `active` em src/components/ui/badge.tsx:47; `grep -rnE "variant=\"(active\|inactive)\"" src --include=*.tsx` → 0 usos; `grep -rnE '(bg\|text\|border)-online' src --include=*.tsx| grep -v badge.tsx` → 0. \| cético: Confirmado: o único consumidor é src/components/ui/badge.tsx:47 (variante `active`), sem nenhum uso de `variant="active"` em src. O status 'online' de ArenaStatusBadge.tsx:19-24 usa bg-status-success, não --online.

### F0857 · Tokens de cor ajustados: --foreground 225 30% 10% / 0 0% 98%, --muted-foreground 220 20% 35% / 225 15% 65%, --border 220 20% 85% / 225 25% 20%, --success 142 7…

- **Tipo:** Doc/config
- **O que os docs afirmam:** Valores light/dark dos tokens após a sessão de melhorias.
- **Fontes:** `docs/DESIGN_SYSTEM.md:1094-1101`
- **O que falta:** Alinhar docs/DESIGN_SYSTEM.md:1094-1101 com os valores atuais de src/index.css.
- **Evidência:** Valores reais divergem dos documentados em docs/DESIGN_SYSTEM.md:1094-1101. Light (:root): src/index.css:1889 `--foreground: 230 25% 12%` (doc 225 30% 10%), :1914 `--muted-foreground: 220 12% 40%` (doc 220 20% 35%), :1925 `--border: 220 15% 88%` (doc 220 20% 85%), :1930 `--success: 152 76% 42%` (doc 142 70% 35%). Dark (.dark): :2123 `--foreground: 0 0% 98%` (confere), :2145 `--muted-foreground: 220 8% 82%` (doc 225 15% 65%), :2156 `--border: 230 15% 22%` (doc 225 25% 20%), :2161 `--success: 152 85% 48%` (doc 142 70% 50%). Só 1 de 8 valores bate.| cético: Confirmado em src/index.css. Light: :1889 `--foreground: 230 25% 12%`, :1914 `--muted-foreground: 220 12% 40%`, :1925 `--border: 220 15% 88%`, :1930 `--success: 152 76% 42%`. Dark: :2123 `0 0% 98%` (confere), :2145 `220 8% 82%`, :2156 `230 15% 22%`, :2161 `152 85% 48%`. Só 1 dos 8 valores bate com docs/DESIGN_SYSTEM.md:1094-1101.

### F0859 · Transições de tema suaves (300ms cubic-bezier) com no-transition e data-no-transition

- **Tipo:** Doc/config
- **O que os docs afirmam:** Transições light/dark de 250→300ms; elementos interativos 150ms; opt-out por classe ou data attribute.
- **Fontes:** `docs/DESIGN_SYSTEM.md:620-632,957-967`
- **O que falta:** Criar `.no-transition, [data-no-transition] { transition: none !important; }` e alinhar doc e código (300/150ms na doc contra 250/200ms no código).
- **Evidência:** Transição global existe: src/index.css:2367-2375 `*, *::before, *::after { transition-property: background-color, border-color, color, fill, stroke, box-shadow, opacity, transform, filter; transition-duration: 250ms; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); }`; interativos em src/index.css:2377-2385 com 200ms (doc diz 150ms); prefers-reduced-motion em src/index.css:2420. Opt-out ausente: `grep -rnE 'no-transition' src/ .` → 0 resultados (nem `.no-transition` nem `[data-no-transition]`). Duração é 250ms, não os 300ms declarados em docs/DESIGN_SYSTEM.md:961.| cético: A transição global existe em src/index.css:2367-2375 (250ms, cubic-bezier(0.4,0,0.2,1)), e os elementos interativos usam 200ms (:2377-2385). O opt-out não existe: `grep -rnE "no-transition\|data-no-transition\|disableTransitionOnChange" src index.html` → 0 resultados.

### F0861 · tsconfig strict e zero any

- **Tipo:** Doc/config
- **O que os docs afirmam:** Ação concreta: habilitar strict e eliminar any.
- **Fontes:** `docs/ENGINEERING_MANIFESTO.md:67`
- **O que falta:** Eliminar os 3 `any` e zerar a baseline de 882 erros, promovendo as flags de tsconfig.strict.json para tsconfig.app.json.
- **Evidência:** strict ativo: tsconfig.app.json:14 `"strict": true`. Mas `any` não é zero: src/global.d.ts:10, src/global.d.ts:19, src/lib/quotePdfExporter.ts:131. Baseline não está em zero: scripts/typecheck-baseline.json:5 `"total": 882` (flags noUncheckedIndexedAccess/noUnusedLocals/noUnusedParameters em tsconfig.strict.json, ver scripts/check-typecheck-baseline.mjs:5-13); package.json:33 `typecheck:baseline`.| cético: strict está ativo (tsconfig.app.json:14). Restam 3 `any` em produção: src/global.d.ts:10, src/global.d.ts:19 e src/lib/quotePdfExporter.ts:131. A baseline não está em zero: scripts/typecheck-baseline.json:5 `"total": 882`, com flags extras em tsconfig.strict.json (:3-4).

### F0862 · vercel.json com rewrites de SPA e headers de segurança (CSP só em meta)

- **Tipo:** Doc/config
- **O que os docs afirmam:** vercel.json inexistente; CSP só em index.html:56.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:174`
- **O que falta:** Mover a CSP completa (default-src/script-src/connect-src/etc.) de index.html:56 para header em vercel.json, para que a diretiva efetivamente aplicada via header (hoje só frame-ancestors) cubra a política toda; ou, alternativamente, corrigir o doc para registrar que apenas frame-ancestors foi movido para header, mantendo o resto em meta. Também falta confirmar via `curl -I` em produção (bloqueado pelo proxy deste ambiente).
- **Evidência:** vercel.json:3-8 tem rewrite SPA `/(.*)` → `/index.html`; vercel.json:13-36 tem X-Content-Type-Options, X-Frame-Options, Referrer-Policy, HSTS e `Content-Security-Policy: frame-ancestors 'self'` (vercel.json:21-24). Isso resolve duas das três lacunas apontadas em docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:174 ("Sem rewrites de SPA e sem headers de segurança"). Mas a terceira lacuna do mesmo item do doc — "a CSP existe só em <meta>" — continua verdadeira: a política completa (default-src, script-src, connect-src, style-src, etc.) só está em index.html:56; o header em vercel.json só carrega `frame-ancestors`, que é justamente a única diretiva que a meta tag não pode aplicar, não a CSP inteira. Resposta HTTP real de produção não verificável deste ambiente (`curl -I` bloqueado pelo proxy).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Parcial.

### F0865 · Zero ciclos de import + dependency-cruiser configurado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc afirma zero ciclos de import (graphify-out/GRAPH_REPORT.md) e dependency-cruiser configurado em package.json:25.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:45`
- **O que falta:** Para zerar de fato: mover o tipo `BISDRData` para um arquivo de tipos próprio (ex. src/hooks/bi/biSDRTypes.ts) e remover a exceção `pathNot` de .dependency-cruiser.cjs:19-22; ou, caminho mais rápido, corrigir a documentação/afirmação para "zero ciclos de import em runtime" (type-only excluído e documentado).
- **Evidência:** package.json:36 `deps:check` e .dependency-cruiser.cjs:15-25 (`no-circular`, severity error) rodam no CI (pr-checks.yml:141) e passam. Mas confirmado em código: src/hooks/bi/useBISDR.ts:10 importa `transformBISDRData` de `@/hooks/bi/useBISDRTransformers`, e useBISDRTransformers.ts:10 importa `type { BISDRData }` de `@/hooks/bi/useBISDR` — um ciclo real de import entre os dois arquivos. A regra só não falha porque (a) `RUNTIME_ONLY_TO` exclui `type-only`/`dynamic-import` (.dependency-cruiser.cjs:8-10) e (b) o próprio arquivo de config tem uma exceção `pathNot` nomeando explicitamente esses dois arquivos (.dependency-cruiser.cjs:19-22, comentário "Type-only cycle (import type BISDRData)"), confirmando que o autor da config sabia do ciclo e o excluiu deliberadamente da checagem. Logo "zero ciclos de import" como afirmação literal e incondicional é falsa; só é verdade com o qualificador "em…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3441 · Edge function send-push-notification (10 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `send-push-notification` na categoria "Multichannel / Push" com auth "JWT do usuário · verify_jwt", método "qualquer", payload "supabaseServiceKey, title, body, icon, tag, data" e resposta "JSON {error, success}".| Doc lista a edge function `send-push-notification` (#24) — enviar push notification. Auth: Service. \| 179 linhas; chamador: edge: new-device-alert:250; verify_jwt true (default); tabelas tocadas (linhas em produção): push_subscriptions(0). Classificação do doc: PARCIAL. \| send-push-notification/index.ts:15-35 faz POST sem assinatura VAPID e sem criptografia; VAPID_PRIVATE_KEY nunca é lida; serviços de push rejeitam. \| Doc classifica como Ó…
- **Fontes:** `docs/API.md:220-220`, `docs/FUNCIONALIDADES_COMPLETAS.md:507-507`, `docs/FUNCIONALIDADES_SISTEMA.md:532-532; docs/FEATURE_SUMMARY.md:79-79`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021`, `docs/estado/10_EDGE_FUNCTIONS.md:448-448`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:143` e mais 6
- **O que falta:** publicar send-push-notification E new-device-alert na allowlist ACTIVE do deploy.yml (ambas fora, ambas 100% inativas em produção mesmo com código pronto)
- **Evidência:** supabase/functions/send-push-notification/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: new-device-alert| cético: supabase/functions/send-push-notification/index.ts existe (451 linhas) e NÃO consta na allowlist ACTIVE de .github/workflows/deploy.yml:45 (lista integral não contém 'send-push-notification'); confirma a não-deploy. Adicionalmente, seu único chamador supabase/functions/new-device-alert/index.ts:251-253 TAMBÉM não consta nessa mesma allowlist (.github/workflows/deploy.yml:45) → cadeia inteira morta em produção, não só a function final. Uma sub-alegação do doc está desatualizada: 'VAPID_PRIVATE_KEY nunca é lida' é falsa hoje — o código lê Deno.env.get('VAPID_PRIVATE_KEY') em send-push-notification/index.ts:347 e implementa assinatura VAPID RFC 8292 completa (comentário em index.ts:15-21, 110, 343-350), ou s…

### F0870 · RPCs de agregação (ranking/portfólio) contra N+1

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Etapa 73 P.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:74`
- **O que falta:** Levar o ranking semanal e os totais de portfólio para RPC/view SQL e definir orçamento de queries por tela.
- **Evidência:** Agregação no banco existe para ranking: view public.competitive_ranking (snapshot views.md:206) e mv_competitive_ranking, consumida em src/hooks/useCompetitiveRanking.ts:33 `.from('competitive_ranking')`; refresh via trigger public.trg_refresh_ranking_on_sale (functions.md). Portfólio: RPCs public.route_unassigned_client_portfolio e update_client_portfolio_status usadas em src/hooks/crm/useClientPortfolio.ts:66,224. Porém agregação no cliente persiste: src/hooks/gamification/useWeeklyRanking.ts:27-49 lê `sales(salesperson_id, amount)` e soma com `.reduce` por vendedor; src/hooks/crm/useClientPortfolio.ts:153 `totalValue = portfolio.reduce(...)` e :199 `from('clients').select('*')`.| cético: A agregação no banco existe: views.md:206 public.competitive_ranking (depende de mv_competitive_ranking, :398) e functions.md:328 route_unassigned_client_portfolio. A agregação no cliente continua: s…

### F0871 · `src/hooks/<dominio>/` com hooks TanStack Query por domínio

- **Tipo:** Hook
- **O que os docs afirmam:** ARCHITECTURE: hooks TanStack Query organizados por domínio em src/hooks/<dominio>/.
- **Fontes:** `docs/ARCHITECTURE.md:28-28`
- **O que falta:** Mover os 143 hooks da raiz para subpastas de domínio ou atualizar o ARCHITECTURE.md para a organização mista.
- **Evidência:** Subpastas por domínio existem: `ls -p src/hooks| grep / \| wc -l` → 46 (crm, admin, reports, bi, pipeline...); hooks nelas usam TanStack Query com queryKey prefixada, ex.: src/hooks/crm/useClientPortfolio.ts:31 `queryKey: ['client_portfolio', salespersonId]`; 6/7 arquivos em src/hooks/crm usam useQuery/useMutation. Mas a convenção não é seguida na maioria: `ls -p src/hooks \| grep -v / \| grep -E '^use' \| grep -v .test.` → 143 hooks soltos na raiz (useCompetitiveRanking.ts, useCadences.ts, useCommissions.ts, useBitrix24.ts...), além de utilitários soltos (circuitBreakerUtils.ts, sessionHelpers.ts). \| cético: `ls -p src/hooks \| grep / \| wc -l` → 46 subpastas (crm, admin, reports, entre outras). `ls -p src/hooks \| grep -v / \| grep -E '^use' \| grep -v '\.test\.' \| wc -l` → 143 hooks soltos na raiz, contra a convenção de docs/ARCHITECTURE.md:28.

### F4756 · Hook useCircuitBreaker (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useCircuitBreaker.ts` — circuit breaker pattern.| useCircuitBreaker: proteção de cascata não exposta; arquivo de lógica pura nunca importado (ou quase).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`, `docs/FUNCIONALIDADES_SEM_UI.md:133`
- **O que falta:** Ativar o circuit breaker numa chamada real (por exemplo circuitBreaker:{enabled:true,name} em src/hooks/sales/useSalesData.ts:54) ou consumir useCircuitBreaker. A outra saída é remover o hook morto.
- **Evidência:** A função do hook (src/hooks/useCircuitBreaker.ts:21) não tem chamador. 'grep -rn "useCircuitBreaker(" src' traz só a definição. Os importadores usam só os reexports: CircuitBreakerDashboard.tsx:10 e useRetryMutation.ts:7 (withCircuitBreaker). O withCircuitBreaker só é acionado com circuitBreaker.enabled (useRetryMutation.ts:179), e o único chamador, useSalesData.ts:54-55, passa apenas retryConfig. O painel está montado (AdminDashboard.tsx:171, Configuracoes.tsx:350), mas nenhum circuito do front é registrado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4760 · Hook useCustomTheme.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useCustomTheme.ts` — tema customizado.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** Aplicar 'theme-config' na inicialização, com um provider ou hook montado em src/App.tsx ou src/components/templates/MainLayout.tsx.
- **Evidência:** src/hooks/useCustomTheme.ts:50-70 aplica --primary, high-contrast e reduce-motion no documentElement só enquanto o hook está montado. O único consumidor é ThemeCustomizer.tsx:49, dentro de TabsContent value="skins" (Configuracoes.tsx:273-274), com a aba padrão sendo 'roles' (Configuracoes.tsx:95). 'grep -rn theme-config src index.html public' só encontra useCustomTheme.ts:38 e :88. Nenhum código aplica a cor de destaque, o alto contraste ou o movimento reduzido ao abrir o app. Só o modo claro/escuro volta, via a chave 'theme' (useCustomTheme.ts:89, lida por useTheme.ts:8).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4761 · Hook useFocusMode.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useFocusMode.ts` — modo foco.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** Compartilhar o estado do modo foco entre o toggle e o lembrete (contexto ou store) para o lembrete Pomodoro disparar.
- **Evidência:** O estado fica num useState local por instância (src/hooks/useFocusMode.ts:28), sem contexto e sem listener de storage ('grep -n "storage\\|addEventListener" useFocusMode.ts' → só o localStorage.getItem). Há duas instâncias independentes: FocusModeToggle (FocusModeToggle.tsx:17, montado em DesktopTopBar.tsx:260) e FocusModeBreakReminder (FocusModeToggle.tsx:119, montado em MainLayout.tsx:211). A instância do lembrete nasce com enabled:false (useFocusMode.ts:36), então o timer de pausa (linhas 80-98) nunca roda nela. As classes de foco funcionam pelo toggle.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4762 · Hook useGlobalKeyboardShortcuts.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useGlobalKeyboardShortcuts.ts` — atalhos globais.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** Registrar os handlers de busca, nova venda e novo cliente. Montar o ThemeProvider do next-themes, ou usar @/hooks/useTheme, para o atalho de tema funcionar.
- **Evidência:** O hook é montado em src/components/keyboard/KeyboardShortcutsProvider.tsx:149-156. As ações de busca, nova venda e novo cliente chamam refs vazias (linhas 47-61), e 'grep -rn "registerSearchHandler\\|registerNewSaleHandler\\|registerNewClientHandler" src' fora do provider → 0. O contexto nem tem consumidor. A ação do Escape está vazia (useGlobalKeyboardShortcuts.ts:41-46). O alternar tema usa useTheme do next-themes (KeyboardShortcutsProvider.tsx:14,40), mas 'grep -rn "<ThemeProvider" src' → 0, e sem provider o next-themes usa setTheme:e=>{} (node_modules/next-themes/dist/index.mjs). Funcionam a sequência G+tecla, Alt+← e '?'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3466 · Hook useInfiniteQuery (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Doc aponta 4 .range( para 1.022 .select( (truncamento silencioso em 1.000 linhas); ação: pagedQuery + useInfiniteQuery nas 20 páginas de maior volume.| T9 P: só 2 lugares.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:306,313,551-557,576`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:330`
- **O que falta:** pagedQuery (src/lib/db/) não existe. useInfiniteQuery está só nas gravações de ligação, não nas ~20 listagens de maior volume. A maioria dos .select( segue sem paginação e corta em 1.000 linhas sem aviso.
- **Evidência:** src/hooks/conversational/useCallRecordings.ts:2,105,113 (useInfiniteQuery + .range, 50 por página), consumido em src/components/conversational/RecordingSummaryDrawer.tsx:9,38. grep -rl useInfiniteQuery src → 1 arquivo. Helper src/lib/supabase/fetchAllRows.ts:21, usado em 10 arquivos. grep -rn '.range(' src → 20 contra 1.034 '.select('. ausente: grep -rl pagedQuery src → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4763 · Hook useLogLoginAttempt (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** NÃO VERIFICADO caso a caso (useLogLoginAttempt, useIndexEntity, useSupplier*).| Definido em `src/hooks/useSecurityMonitoring.ts`; consumido apenas por 1 hook (useIndexEntity por 3; useSupplierMutations 1 + barrel). Vivo somente se o hook-pai for vivo.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:236`, `docs/estado/09_HOOKS_SERVICES.md:239`
- **O que falta:** Remover useLogLoginAttempt e o reexport em useIPBlocking.ts:122, ou usá-lo no fluxo de login.
- **Evidência:** useLogLoginAttempt (src/hooks/useSecurityMonitoring.ts:44) não tem consumidor. 'grep -rn useLogLoginAttempt src supabase' encontra só a definição e o reexport em src/hooks/useIPBlocking.ts:122. useIndexEntity é consumido (useSalesData.ts:52, useClients.ts:48 e :67). O critério 'cada um com consumidor ou removido' falha para useLogLoginAttempt.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4771 · Hook usePushNotifications.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `usePushNotifications.ts` — push notifications.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:963,1229-1235`
- **O que falta:** Incluir push-subscribe (e send-push-notification, para o envio) na allowlist ACTIVE de .github/workflows/deploy.yml:144 e fazer o deploy.
- **Evidência:** src/hooks/usePushNotifications.ts:58, :136 e :187 chamam supabase.functions.invoke('push-subscribe'). A pasta supabase/functions/push-subscribe existe, mas está fora da allowlist ACTIVE em .github/workflows/deploy.yml:144: 'grep -o push' na linha → 0, e send-push-notification também está fora. Os consumidores estão montados (Configuracoes.tsx:291 e Notificacoes.tsx:486), mas em produção a assinatura push falha.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4772 · Hook useQueryPerformance (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useQueryPerformance.ts` — performance de queries.| Definido em `src/hooks/useQueryPerformance.ts`; consumido apenas por 1 hook (useIndexEntity por 3; useSupplierMutations 1 + barrel). Vivo somente se o hook-pai for vivo.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`, `docs/estado/09_HOOKS_SERVICES.md:241`
- **O que falta:** Chamar useQueryPerformance nas queries reais ou criar um observer global do QueryClient que chame addMetric. A outra saída é retirar as métricas de queries do AdminDashboard.
- **Evidência:** useQueryPerformance (src/hooks/useQueryPerformance.ts:165) não tem chamador. 'grep -rn "useQueryPerformance\b" src' fora do arquivo encontra só useAdminStats.ts:6, que importa getQueryMetrics. addMetric (linha 58) só é chamado pelo próprio hook (linha 183). Assim getQueryMetrics, usado em useAdminStats.ts:93, sempre cai no caso vazio com totalQueries:0 (linhas 110-121).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4773 · Hook useRankNotifications (3 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** L244 NI: useRankNotifications.ts:49, admin/useV4Callbacks.ts:31, useKudos.ts:60.| Nomes de canal fixos em useRankNotifications, useV4Callbacks, useWinLossRealtime, useKudos, useSalesBattles, useQuotaAttainment; padrão correto existe em race/useRaceLeaderboard (refcount por seasonId). \| Backend/hook pronto para notificações de mudança de rank; UI atual: 2 imports.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:292`, `docs/auditoria/RELATORIO_FALHAS.md:244-247`, `docs/FUNCIONALIDADES_SEM_UI.md:75`
- **O que falta:** Criar o produtor: trigger ou função SQL ao recalcular o ranking, ou edge na allowlist que insira em rank_change_notifications.
- **Evidência:** O hook lê e assina rank_change_notifications (useRankNotifications.ts:25, 56, 72 e 84; a tabela tem RLS e realtime, tables.md:287) e está montado em ArenaCompetitiva.tsx:161 e RankNotifications.tsx:22. Ninguém produz notificações: 'grep -rn rank_change_notifications supabase/functions' → 0, e 'grep -rl rank_change' em functions/, triggers.md e cron.md do snapshot → 0. notify-ranking-position grava em ranking_notifications (index.ts:125), não nessa tabela. O snapshot mostra 0 linhas (stats.md:312).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4776 · Hook useSecurityAlertNotifications.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useSecurityAlertNotifications.ts` — alertas de segurança.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:988,1237-1249`
- **O que falta:** Adicionar public.security_alert_history à publication supabase_realtime (DDL em produção, precisa do dono) ou trocar por polling.
- **Evidência:** src/hooks/useSecurityAlertNotifications.ts:17-25 assina INSERT em public.security_alert_history via postgres_changes. A tabela não está na publication do realtime (tables/public/security_alert_history.md:10 'realtime (publication)| não'; tables.md:322 coluna realtime='não'). O canal nunca recebe eventos, então o toast e o som de alerta para admin/gestor não disparam.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4779 · Hook useSyncedSetting (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Definido em `src/hooks/useSyncedSetting.ts`; consumido apenas por 1 hook (useIndexEntity por 3; useSupplierMutations 1 + barrel). Vivo somente se o hook-pai for vivo.| Evidência `src/hooks/useSyncedSetting.ts:80`, uso em `src/hooks/win-loss/useAtRiskSettings.ts:95`; vivos.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:249`, `docs/estado/09_HOOKS_SERVICES.md:137-142`
- **O que falta:** useQueryPerformance continua sem consumidor (ver F4772). useSyncedSetting não precisa de nada.
- **Evidência:** O próprio useSyncedSetting está completo: src/hooks/useSyncedSetting.ts:80 usa user_app_settings (RLS sim, tables.md:370). Ele é usado em win-loss/useAtRiskSettings.ts:111, consumido por AtRiskDealsFromPatterns.tsx:49, montado em WinLossIntelligence.tsx:36, com rotas em AppRoutes.tsx:607 e :705. A segunda afirmação (docs/estado/09_HOOKS_SERVICES.md:135-139: usePagination, useQueryPerformance, useRetryMutation e useDebouncedValue consumidos) falha para useQueryPerformance: 'grep -rn "useQueryPerformance<\\|useQueryPerformance\b" src' fora do arquivo encontra só o import de getQueryMetrics em useAdminStats.ts:6. Os outros três têm consumidores (por exemplo PortfolioTable.tsx e useSalesData.ts:54).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4781 · Hook useTheme (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** ADR-002: tema e sidebar gerenciados com useState/useContext.| Doc lista o hook `useTheme.ts` — tema.
- **Fontes:** `docs/decisions/ADR-002-react-query-over-redux.md:33-33`, `docs/DOCUMENTACAO_SISTEMA.md:1274-1322`
- **O que falta:** Unificar o tema num único provider de contexto (ThemeProvider do next-themes ou useTheme via contexto) compartilhado por ThemeToggle, CommandPalette e atalhos.
- **Evidência:** SidebarProvider existe (MainLayout.tsx:129) e package.json não tem zustand, redux ou jotai. Para o tema claro/escuro não há contexto: src/hooks/useTheme.ts:5-27 é um useState por instância, consumido só por ThemeToggle.tsx:4, com duas instâncias independentes (MainLayout.tsx:185 e DesktopTopBar.tsx:268). DashboardThemeContext cuida só do estilo do dashboard ('dashboard-style-theme'). O segundo sistema, next-themes, é usado em CommandPalette.tsx:45, :92 e :379 e em KeyboardShortcutsProvider.tsx:14 sem ThemeProvider montado ('grep -rn "<ThemeProvider" src' → 0), então o alternar tema por esses caminhos é no-op.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4783 · Hook useVoiceNavigation (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Cada Ctrl+Shift+V cria new SpeechRecognition()+start() sem parar a anterior nem cleanup.| Hook de navegação por voz mapeia apenas /dashboard, /vendas, /clientes, /pipeline.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:259-262`, `docs/estado/01_FRONTEND_ROTAS.md:240-240`
- **O que falta:** Guardar a instância num useRef e chamar stop()/abort() antes de recriar e no cleanup do useEffect.
- **Evidência:** O hook tem as 4 rotas, mais voltar, fechar e buscar (src/hooks/useVoiceNavigation.ts:16-43), e está montado em MainLayout.tsx:76. O defeito apontado continua: cada Ctrl+Shift+V cria new SpeechRecognition() e chama start() (useVoiceNavigation.ts:58 e :62), sem useRef e sem stop()/abort() da instância anterior. O cleanup (linha 87) só remove o listener de keydown.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3482 · Keyboard shortcuts globais

- **Tipo:** Hook
- **O que os docs afirmam:** Atalhos de teclado.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:637-637`
- **O que falta:** Os atalhos de nova venda e novo cliente (e a busca pelo provider) não fazem nada. Falta exportar o contexto ou um hook e registrar os handlers no layout. O nome useKeyboardShortcuts não existe (hoje é useGlobalKeyboardShortcuts).
- **Evidência:** src/hooks/useGlobalKeyboardShortcuts.ts é usado em src/components/keyboard/KeyboardShortcutsProvider.tsx:11,149-156, montado em src/App.tsx:16,105-120. A navegação G+tecla e o diálogo 'Atalhos de Teclado' (Provider.tsx:242) funcionam. onSearch, onNewSale e onNewClient chamam refs (Provider.tsx:47-61) que só são preenchidas por registerXHandler, num contexto não exportado (Provider.tsx:32, createContext sem export). grep -rnE 'register(Search\|NewSale\|NewClient)Handler' src fora do Provider → 0 resultados. Ctrl+K funciona por outro caminho: listener próprio em src/components/command/CommandPalette.tsx:116 e src/components/molecules/GlobalSearch.tsx:71.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F0879 · Push notifications Web (VAPID) ponta a ponta

- **Tipo:** Integração externa
- **O que os docs afirmam:** push-subscribe registra inscrição; send-push-notification envia; VAPID_PUBLIC_KEY/PRIVATE_KEY; UI PushNotificationSettings/BrowserPushSettings.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:186,977,1013,1020,1697-1698`
- **O que falta:** Adicionar push-subscribe e send-push-notification à allowlist ACTIVE de .github/workflows/deploy.yml:144; confirmar secrets VAPID (não verificável sem acesso ao painel).
- **Evidência:** Código completo: supabase/functions/push-subscribe/index.ts:66 (VAPID_PUBLIC_KEY), supabase/functions/send-push-notification/index.ts:343-350 (exige VAPID_PUBLIC_KEY/PRIVATE_KEY, assina RFC 8292), public/sw.js:11-32 (handler push), src/hooks/usePushNotifications.ts:58,130,136 (invoke push-subscribe + pushManager.subscribe), UI src/components/settings/BrowserPushSettings.tsx e src/components/security/PushNotificationSettings.tsx montadas em src/pages/Notificacoes.tsx e Configuracoes.tsx; tabela push_subscriptions com RLS (contexto/supabase/tables/public/push_subscriptions.md:7-9, 8 policies). MAS: `grep push-subscribe\|send-push-notification .github/workflows/deploy.yml` → 0 na allowlist ACTIVE (linha 144); docs/prod-readiness.md:372,403 confirmam `OPTIONS → 404 NOT_FOUND (não publicada)`.| cético: Li .github/workflows/deploy.yml:144 (lista ACTIVE completa) — busquei 'push-subscribe' e '…

### F0881 · VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY — Web Push

- **Tipo:** Integração externa
- **O que os docs afirmam:** Chaves VAPID para notificações push.
- **Fontes:** `docs/SECRETS_ROTATION.md:37`
- **O que falta:** Mesmo de F0879: publicar send-push-notification via allowlist e confirmar secrets VAPID.
- **Evidência:** supabase/functions/send-push-notification/index.ts:346-350 lê VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY e aborta com `vapid_not_configured` se ausentes; push-subscribe/index.ts:66 devolve a chave pública; src/hooks/usePushNotifications.ts:130 registra subscription; public/sw.js:11. Porém ambas as functions estão fora da allowlist ACTIVE (.github/workflows/deploy.yml:144 → 0 ocorrências) e docs/prod-readiness.md:372,403 registram 404 em produção.| cético: Mesma allowlist lida em .github/workflows/deploy.yml:144: send-push-notification ausente, confirmando que a function que lê VAPID_PUBLIC_KEY/PRIVATE_KEY não está em produção.

### F0882 · 0 any no código-fonte (308 → 0)

- **Tipo:** Outro
- **O que os docs afirmam:** Onda C erradicou todos os any (308 → 0) com tipagem estrita.
- **Fontes:** `docs/reports/QA_EXHAUSTIVE_2026-07-15.md:13-32`
- **O que falta:** Tipar quotePdfExporter.ts:131 e global.d.ts:10,19 para zerar a contagem.
- **Evidência:** `rg -e ': any\b' -e 'as any\b' -e '<any>' src/ --glob '!types.ts'` → 3 ocorrências: src/lib/quotePdfExporter.ts:131 (`data: any`), src/global.d.ts:10,19 (ambient module jspdf-autotable), todas com `eslint-disable-next-line @typescript-eslint/no-explicit-any` (quotePdfExporter.ts:130, global.d.ts:7,9,16,18).| cético: Rodei eu mesmo: `rg -n -e ': any\b' -e 'as any\b' -e '<any>' src/ --glob '!types.ts' \| grep -v test` → 3 ocorrências (src/global.d.ts:10,19; src/lib/quotePdfExporter.ts:131), todas com eslint-disable, igual ao relatado.

### F0885 · ARCH-02: auditar 70 eslint-disable exhaustive-deps genéricos

- **Tipo:** Outro
- **O que os docs afirmam:** 70 diretivas `eslint-disable-next-line react-hooks/exhaustive-deps` com comentário boilerplate em race/_, security/_, lead-scoring/*; plano de converter para useEffectEvent/useRef ou justificar.
- **Fontes:** `docs/reports/AUDIT_2026-07-13.md:38-57`
- **O que falta:** Converter/justificar individualmente as diretivas restantes com comentário genérico, concentradas em race/*.
- **Evidência:** Contagem atual `rg -c 'react-hooks/exhaustive-deps' src/` = 50 (doc docs/reports/AUDIT_2026-07-13.md:38 dizia 70); 48 ainda com o boilerplate 'dependencias intencionais (comportamento pre-existente verificado)' (ex.: src/components/race/RaceArena.tsx:152,179, src/components/race/PitStopPanel.tsx:52, src/components/lead-scoring/LeadScoringDashboard.tsx:59); race/* = 17, lead-scoring/* = 1, security/* = 1 (KnownDevices.tsx:94 com justificativa específica).| cético: Rodei `rg -c 'react-hooks/exhaustive-deps' src/` e somei a coluna de contagem → total 50 (não 70 como o doc antigo dizia, mas ainda numeroso e concentrado em src/components/race/*), confirmando a reavaliação do verificador.

### F0887 · Hooks sem dados mockados ou hardcoded

- **Tipo:** Outro
- **O que os docs afirmam:** Doc afirma que todos os hooks em src/hooks/ estão conectados a dados reais do Supabase, nenhum usa mock ou hardcode.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:545-547`
- **O que falta:** Substituir o valor fixo 85 por métrica real e remover a derivação fictícia de category.
- **Evidência:** Maioria real (Supabase), mas há dado fictício no caminho principal: src/hooks/bi/useClientVsIndustry.ts:39 `client: 85, // Mock client value for now` (consumido por src/pages/BusinessIntelligencePage.tsx); src/hooks/orders/usePurchaseHistory.ts:76-78 'Mocking some fields' (category derivada do nome do produto; consumido por src/components/purchase-intelligence/ClientPurchaseHistory.tsx). Math.random em src/hooks é só para ids/confetti/jitter (useRetryMutation.ts:47, useLevelUpCelebration.ts:121, useRaceDisplayEvents.ts:24), não dado de negócio.| cético: Li diretamente src/hooks/bi/useClientVsIndustry.ts: linha com `client: 85, // Mock client value for now as we don't have a specific client metric RPC yet`; e src/hooks/orders/usePurchaseHistory.ts: comentário 'Mocking some fields if they don't exist yet' com `category: order.items?.[0]?.product_name?.split(' ')[0] \|\| 'Geral'` — dado fi…

### F0890 · Multi-fuso horário por usuário/conta

- **Tipo:** Outro
- **O que os docs afirmam:** timezone só na config de cadência (CadenceAlertConfig).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:35`
- **O que falta:** Criar coluna/mecanismo de timezone por usuário (não há nem tabela 'profiles' nem coluna dedicada em user_app_settings) e aplicá-lo a datas/agendamentos.
- **Evidência:** timezone só em configs de automação: src/components/sales/cadence/CadenceAlertConfig.tsx:38,59,223 (default 'America/Sao_Paulo'), src/components/sales/cadence/CadenceOutcomeConfig.tsx, src/pages/AdminFilaTarefasAutomaticas.tsx; no banco real a coluna `timezone` existe apenas em auto_task_queue_settings, cadence_alert_templates e cadence_outcome_rules (grep em contexto/supabase/tables/public/*.md); nenhuma coluna timezone em profiles/user_settings.| cético: Verifiquei o snapshot do banco real: não existe tabela `profiles`; a única tabela candidata, user_app_settings, é um key-value genérico (user_id, key, value jsonb) sem coluna timezone dedicada (lido arquivo tables/public/user_app_settings.md completo). timezone só aparece em configs de automação (CadenceAlertConfig.tsx etc.), confirmando que não há timezone por usuário/conta.

### F0893 · Envio centralizado de notificações de alerta (send-alert-notifications)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Edge send-alert-notifications (Service) despacha notificações de alerta (e-mail/push).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1018`
- **O que falta:** Incluir send-alert-notifications na allowlist ACTIVE de deploy.yml:144; sem isso o cron de 5 em 5 min chama uma function inexistente em produção.
- **Evidência:** Código completo: supabase/functions/send-alert-notifications/index.ts:1-20 (Resend, exige RESEND_API_KEY), :337 lê notification_preferences, :374 resend.emails.send, :232 insere em email_logs (tabela existe: contexto/supabase/tables/public/email_logs.md); cron real job 85 `send-alert-notifications-5min` */5 em contexto/supabase/cron.md:48 via trigger_internal_edge_job. MAS a function não está na allowlist ACTIVE (.github/workflows/deploy.yml:144 → 0 ocorrências) e docs/prod-readiness.md:399 registra `OPTIONS → 404 NOT_FOUND (não publicada)`; cron-runs.md:367-372 'succeeded 1 row' é só o enfileiramento pg_net, não o envio. Envia só e-mail, não push.| cético: Li .github/workflows/deploy.yml:144 e busquei 'send-alert-notifications' na lista ACTIVE → ausente, confirmando que a edge function central de notificações de alerta não está deployada em produção, apesar de cron e código completos e…

### F0894 · Migração incremental dos 132 arquivos da baseline da camada de dados

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** ADR-010: 132 arquivos permanecem na baseline; regra: ao tocar arquivo da baseline, migrar a query e removê-lo.
- **Fontes:** `docs/decisions/ADR-010-service-layer.md:67-70`
- **O que falta:** Adicionar check:data-layer ao ci (package.json) e ao gate .github/workflows/pr-checks.yml para tornar a migração incremental obrigatória, não apenas manual.
- **Evidência:** scripts/baselines/data-layer.txt tem 131 entradas (134 linhas), único commit 813f591b1 (2026-11-16) — sem histórico de redução; scripts/check-data-layer.mjs:13-27 implementa baseline + exceção `// data-layer-ok`; package.json:37 `check:data-layer`, porém ausente do script `ci` (package.json:58), de lint-staged (package.json:191) e de .github/workflows/pr-checks.yml (`rg data-layer` → 0).| cético: Confirmei scripts/baselines/data-layer.txt com 134 linhas e package.json:37 com script 'check:data-layer'; rodei `grep -n data-layer .github/workflows/pr-checks.yml` → 0 resultados, confirmando que o gate de CI não aplica a regra do ADR-010.

### F0895 · Mobile push com deep links

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Falta push com deep link para a tela certa.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:121`
- **O que falta:** Publicar send-push-notification e new-device-alert via allowlist; push mobile nativo depende de app nativo inexistente (F0883).
- **Evidência:** Deep link implementado no código: supabase/functions/send-push-notification/index.ts:359,416 (`data: { url: url|\| '/', ...data }`), public/sw.js:34-50 (notificationclick navega para data.url / openWindow), chamador supabase/functions/new-device-alert/index.ts:245,253 (url '/dashboard/seguranca'). Porém send-push-notification e new-device-alert estão fora da allowlist ACTIVE (.github/workflows/deploy.yml:144 → 0) e docs/prod-readiness.md:403 confirma 404 em produção; é Web Push, não push mobile nativo. \| cético: Mesma allowlist de deploy.yml:144: send-push-notification e new-device-alert ausentes, confirmando que o deep link de push (implementado no código) não roda em produção.

### F0897 · Etapa canônica 26/08 nº 62: Persistir onboarding (ownership, etapas, auditoria)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Etapa canônica 62 (plano 26/08, matriz de status 30/08, estado 🔒): ou remover a promessa da rota; reload/multiusuário preserva estado.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:212-212`
- **O que falta:** Ligar OnboardingTracking.tsx a onboarding_journeys/onboarding_steps via hook real com useQuery/useMutation e estados loading/erro/vazio.
- **Evidência:** Rota /onboarding-tracking → src/pages/OnboardingTracking.tsx (src/routes/AppRoutes.tsx:925-926), mas a página (264 linhas) usa só useState/useMemo (imports :1-13); `rg 'localStorage\|supabase\|useQuery\|useMutation' src/pages/OnboardingTracking.tsx` → 0 — estado perdido no reload. Backend existe: tabelas onboarding_journeys/onboarding_steps com RLS (contexto/supabase/policies.md:520-523, tables/public/onboarding_steps.md:7-9), edge onboarding-launcher na allowlist escrevendo onboarding_journeys (index.ts:97,143), mas chamada só por src/components/customer-success/HelpdeskConnectorPanel.tsx:83; `rg onboarding_steps src/` (excl. types.ts) → 0.| cético: Li src/pages/OnboardingTracking.tsx:1-27 diretamente: imports são apenas useState/useCallback/useMemo, Helmet, motion, componentes de UI — nenhum import de supabase, useQuery ou useMutation, confirmando que a tela usa apenas estado local (p…

### F4786 · Rota /configuracoes (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions access-denied-alerts, elevenlabs-tts, elevenlabs-voice, push-subscribe, send-password-reset, webauthn. Status no doc: BLOQUEADO: edge access-denied-alerts, push-subscribe, send-password-reset indisponível| API.md declara a rota `/configuracoes` renderizando o componente Configuracoes com acesso "autenticado". \| Personalização de skin. \| Rota /configuracoes incluída no sweep de acessibilidade autenticado. \| Rota /configuracoes (AppRoutes.tsx:270) renderiza src/pages/Configuracoes.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: me…
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:341-345; docs/FUNCIONALIDADES_SISTEMA.md:499-499`, `docs/DOCUMENTACAO_SISTEMA.md:967-970`, `docs/prod-readiness.md:143`, `docs/API.md:431-431`, `docs/FUNCIONALIDADES_COMPLETAS.md:613-613`, `docs/reports/QA_ONDA_L_FINAL.md:125-125` e mais 2
- **O que falta:** edge function send-password-reset existe no repo mas não está na allowlist ACTIVE de deploy.yml, logo não é deployada em produção; o handler da UI chama uma função inexistente no ambiente real.
- **Evidência:** src/components/security/PasswordResetApproval.tsx:83-84 chama supabase.functions.invoke('send-password-reset', ...). Verificado: grep 'send-password-reset' .github/workflows/deploy.yml → 0 ocorrências; a lista ACTIVE da allowlist (deploy.yml:144) não contém esse nome.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3485 · Rota /dashboard (8 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** API.md declara a rota `/dashboard/*` renderizando o componente NotFound com acesso "autenticado".| API.md declara a rota `/dashboard` renderizando o componente Index com acesso "autenticado". \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions enrich-lead, generate-executive-briefing, nlq-query, notify-ranking-position, revenue-forecast-ai, rotate-daily-challenges. Status no doc: BLOQUEADO: edge nlq-query, rotate-daily-challenges indisponível \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: OK \| Rota /dashboard (AppRoutes.tsx:109) renderiza src/pages/Index.tsx; sem role explícito (só …
- **Fontes:** `docs/API.md:289-289`, `docs/API.md:287-287`, `docs/prod-readiness.md:149`, `docs/prod-readiness.md:152`, `docs/estado/01_FRONTEND_ROTAS.md:46-46`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:203-205` e mais 2
- **O que falta:** Deployar nlq-query e rotate-daily-challenges, ou tirá-las da tela. Hoje as perguntas em linguagem natural e a rotação de desafios do dashboard falham em produção, e o cron 46 chama uma edge que não está deployada.
- **Evidência:** src/routes/AppRoutes.tsx:241 (ProtectedRoute), :249-250 (/ → Navigate /dashboard/visao-geral), :252 (/dashboard → Index), :254 (/dashboard/* → NotFound). src/pages/Index.tsx lê dado real (useDashboardKPIsPeriod, useGoalsDashboard, useSalesChartData, useSalesRealtime). Na allowlist .github/workflows/deploy.yml:144 (100 itens) estão enrich-lead, generate-executive-briefing, notify-ranking-position e revenue-forecast-ai; nlq-query e rotate-daily-challenges não estão (grep -cx → 0). Chamadas: src/hooks/nlq/useNLQ.ts:53 (via DashboardNLQWidget, src/components/dashboard/modules/AnalyticsModule.tsx:1,15) e src/components/gamification/DailyChallengesCard.tsx:58 (CompetitionModule.tsx:6,53). cron.md:35 (job 46) também chama rotate-daily-challenges.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3486 · Rota /dashboard/:section (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** API.md declara a rota `/dashboard/:section` renderizando o componente Index com acesso "autenticado".| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions enrich-lead, generate-executive-briefing, nlq-query, notify-ranking-position, revenue-forecast-ai, rotate-daily-challenges. Status no doc: BLOQUEADO: edge nlq-query, rotate-daily-challenges indisponível \| Menu usa visao-geral, performance, analises, competicao, inteligencia, engajamento; doc não enumerou quais sections o Index.tsx trata. \| Rota /dashboard/:section (AppRoutes.tsx:110) renderiza src/pages/Index.tsx; sem role explícito (só autenticação global). Classificação do doc: IM…
- **Fontes:** `docs/API.md:288-288`, `docs/prod-readiness.md:151`, `docs/estado/01_FRONTEND_ROTAS.md:398-398`, `docs/estado/01_FRONTEND_ROTAS.md:47-47`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:203-205`
- **O que falta:** Deployar nlq-query e rotate-daily-challenges. Sem isso, as seções de análises e competição têm ações que falham em produção.
- **Evidência:** src/routes/AppRoutes.tsx:253 (/dashboard/:section → Index) sob ProtectedRoute (l.241). src/pages/Index.tsx (trecho l.114-148) valida a section por SECTION_MAP e manda o que não existe para Navigate /404. Mesmas edges fora da allowlist em .github/workflows/deploy.yml:144: nlq-query (src/hooks/nlq/useNLQ.ts:53, seção de análises) e rotate-daily-challenges (src/components/gamification/DailyChallengesCard.tsx:58, seção de competição).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4787 · Rota /notificacoes (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Central de notificações com preferências e configurações de som.| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions push-subscribe, sdr-consecutive-alerts, send-alert-notifications. Status no doc: BLOQUEADO: edge push-subscribe, sdr-consecutive-alerts, send-alert-notifications indisponível \| API.md declara a rota `/notificacoes` renderizando o componente Notificacoes com acesso "autenticado". \| Rota /notificacoes é uma das 8 cobertas por tests/e2e/pages-critical-routes.spec.ts. \| Rota /notificacoes (AppRoutes.tsx:269) renderiza src/pages/Notificacoes.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTA…
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:326-327; docs/FUNCIONALIDADES_SISTEMA.md:498-498`, `docs/DOCUMENTACAO_SISTEMA.md:954-957`, `docs/prod-readiness.md:196`, `docs/API.md:430-430`, `docs/testes/suites-ci.md:102-104`, `docs/estado/01_FRONTEND_ROTAS.md:189-189`
- **O que falta:** edge function send-alert-notifications não está na allowlist ACTIVE, não roda em produção; salvar preferência de alerta falha em produção.
- **Evidência:** src/components/notifications/NotificationPreferenceCard.tsx:65-66 chama supabase.functions.invoke('send-alert-notifications', ...). Verificado: grep 'send-alert-notifications' .github/workflows/deploy.yml → 0 ocorrências na allowlist ACTIVE (deploy.yml:144).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0898 · UI usePageAnalytics: dashboard de heatmap de navegação para admin

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta dashboard de heatmap de navegação para admin para usePageAnalytics (UI atual: 2 imports).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:88`
- **O que falta:** Visualização de heatmap/transições de navegação ainda não existe; doc original está desatualizado quanto ao nome do hook.
- **Evidência:** `rg usePageAnalytics src/` → 0 (hook citado no doc não existe mais); tracking real em src/lib/analytics.ts:92 insere em page_analytics (tabela no banco real: contexto/supabase/tables/public/page_analytics.md); existe dashboard de uso src/pages/UsageAnalytics.tsx:3,30 com useUsageAnalytics (src/hooks/admin/useUsageAnalytics.ts:25 lê page_analytics agregado por rota) na rota /usage-analytics (AppRoutes.tsx:1029-1032) — é agregado por rota, não heatmap de navegação.| cético: Rodei `rg -n usePageAnalytics src/` → 0 resultados (hook citado no doc não existe mais); confirmei src/lib/analytics.ts:92 insere em page_analytics; existe dashboard agregado (UsageAnalytics.tsx) mas não um heatmap de navegação/transições entre páginas.

### F0900 · Nenhum dangerouslySetInnerHTML nem service_role no frontend

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** SEC-06 confirma via grep: 0 dangerouslySetInnerHTML e 0 service_role em src/.
- **Fontes:** `docs/reports/BACKEND_DEEP_AUDIT_V2_2026-07-11.md:49-49`
- **O que falta:** Zerar os 4 usos (CSS para index.css/Tailwind; BriefingNarrative com react-markdown) ou corrigir docs/reports/BACKEND_DEEP_AUDIT_V2_2026-07-11.md:49, que afirma 0.
- **Evidência:** rg dangerouslySetInnerHTML src/ → 4 usos reais: src/pages/MetasAtividades.tsx:183 (<style> CSS estático), src/components/ui/chart.tsx:80 (<style> CSS gerado de config), src/components/activities/DailyActivityRanking.tsx:373 (<style> keyframes estático), src/components/executive-briefing/BriefingNarrative.tsx:17 (__html: renderMarkdownSafe(narrative)); +1 comentário em src/components/conversational/CallLibrarySearch.tsx:23. service_role: só nome de coluna gerada (src/integrations/supabase/types.ts:23661,24197), testes (src/test/security/fn-cleanup-webhook-dedupe-privileges.test.ts:2,45,55) e comentários (src/hooks/engagement/useEngagementScore.ts:101, src/hooks/activities/activitiesSoftDelete.guard.test.ts:5) — nenhuma chave service_role no front.| cético: Confirmado: grep dangerouslySetInnerHTML src (sem testes) → src/components/ui/chart.tsx:80, src/components/executive-briefing/Briefin…

### F0901 · 317 ocorrências de .select("*") e consultas ilimitadas

- **Tipo:** Service/lib
- **O que os docs afirmam:** Há 317 ocorrências de .select("*"); consultas ilimitadas de todos os clientes/produtos, atividades sobrepostas e ranking agregado no cliente.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:265-265`
- **O que falta:** Colunas mínimas e paginação (.range + count) em atividades, produtos e ranking; demais select('*') seguem como dívida.
- **Evidência:** rg '.select("_")' em src/\**/_.ts(x) → 336 ocorrências em 212 arquivos (doc dizia 317). Clientes paginado: src/services/clientService.ts:52 .select(CLIENT_LIST_COLUMNS, { count: 'exact' }) e :69 .range(from, to), consumido por src/hooks/crm/useClients.ts:26-33 (useClientsPage). Produtos: src/hooks/useProducts.ts:63-66 .select('_') + .limit(limit). Atividades: src/hooks/activities/useActivities.ts:71-73 .select('_') + .limit(filters?.limit ?? 1000). Ranking: src/hooks/useCompetitiveRanking.ts:32-35 .from('competitive_ranking').select('_') sem limit/range (view agregada no servidor).| cético: Confirmado: src/hooks/activities/useActivities.ts:68-72 .from('activities').select('_')...limit(filters?.limit ?? 1000); src/hooks/useCompetitiveRanking.ts:32-34 .from('competitive_ranking').select('*').order('rank') sem limit/range. Clientes paginados em src/services/clientService.ts (select de colun…

### F0904 · Camada de serviço vestigial: 5 services vs 471 hooks diretos no Supabase

- **Tipo:** Service/lib
- **O que os docs afirmam:** Doc aponta 5 services (~20 KB) e 471 hooks falando direto com Supabase; propõe src/lib/db/ com helpers de query tipados e paginação (ADR-009).
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:50,57`
- **O que falta:** Criar src/lib/db/ com helpers tipados de paginação e migrar hooks quentes, ou registrar em ADR-010 que src/lib/db foi descartado.
- **Evidência:** src/services/ tem 6 services (biService, callFeedbackService, clientService, comboService, knownDeviceService, salesService; 43.390 bytes). src/lib/db/ → ausente (ls: No such file). docs/decisions/ADR-009-session-storage-e-csp.md trata de CSP, não da camada de dados; a decisão real é docs/decisions/ADR-010-service-layer.md (2026-10-01, Aceito): supabase.from/rpc só em hooks/services/lib/integrations, guardado por scripts/check-domain-boundaries.mjs (package.json:38). rg 'lib/db\|paginação' em ADR-010 → 0. 215 de 547 arquivos em src/hooks ainda chamam supabase.from/.rpc/.invoke diretamente.| cético: ls src/lib/db → No such file or directory; src/services/ tem 6 services (biService, callFeedbackService, clientService, comboService, knownDeviceService, salesService); docs/decisions/ADR-009-session-storage-e-csp.md trata de CSP; camada de serviço está em docs/decisions/ADR-010-service-layer…

### F0905 · Etapa 71 do plano: Paginar consultas ilimitadas

- **Tipo:** Service/lib
- **O que os docs afirmam:** Priorizar clientes, produtos, atividades e ranking; selecionar colunas mínimas. Saída esperada: limites e cursor testados. Gate: nenhum DDL inicial.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:748-748`
- **O que falta:** Paginar atividades e ranking com range+count, colunas mínimas em produtos e teste de limites/cursor (ex.: src/services/clientService.test.ts).
- **Evidência:** Clientes: src/services/clientService.ts:52-69 (select colunas mínimas, count exact, range) + src/hooks/crm/useClients.ts:26 useClientsPage. Produtos: src/hooks/useProducts.ts:64-66 select('_') com limit. Atividades: src/hooks/activities/useActivities.ts:71-73 select('_') limit 1000 sem cursor. Ranking: src/hooks/useCompetitiveRanking.ts:34 select('_') sem limite. Testes de cursor/limite: ls src/services/clientService.test.ts → ausente; só comboService/salesService/callFeedbackService têm .test.ts.| cético: src/hooks/activities/useActivities.ts:68-72 select('_') + limit 1000 sem cursor; src/hooks/useCompetitiveRanking.ts:32-34 select('*') sem limite; ls src/services → sem clientService.test.ts (só callFeedbackService/comboService/salesService .test.ts).

### F0906 · Etapa canônica 26/08 nº 92: Validar os 131 módulos, 21 hooks, 2 services e 2 páginas órfãos

- **Tipo:** Service/lib
- **O que os docs afirmam:** Etapa canônica 92 (plano 26/08, matriz de status 30/08, estado ⬜): imports, flags, telemetria, docs, owners; manter/migrar/deprecar por item.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:257-257`
- **O que falta:** Registrar manter/migrar/deprecar por item (ou citar #285 como fechamento da etapa 92 na matriz) e tratar exports mortos remanescentes como useOrderTrackingDetail.
- **Evidência:** deps:check nesta sessão → 0 erros (regra no-orphans), logo nenhum módulo órfão restante no grafo de imports. Mas não há registro de decisão por item: rg -i 'órf' CHANGELOG.md → 0; ls docs/decisions docs/execucao| grep -i orf → 0. A auditoria posterior docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:23,95,101,108 ainda listava ÓRFÃOs; parte foi resolvida (ConversationalIntelligence agora tem rota em src/routes/AppRoutes.tsx:349; EnrollCadenceDialog/CoachingProgressCard importados em src/pages/VendedorDashboard.tsx e src/components/sales/SaleHUDCard.tsx), mas D_frontend.md:23 aponta useOrderTrackingDetail exportado e nunca usado (src/hooks/orders/useOrderTracking.ts:104). \| cético: Reforço: commit 89aacaff8 (PR #285) removeu '128 arquivos de produção inalcançáveis a partir de main.tsx' e ~150 exports mortos, em bloco, sem decisão por item. docs/execucao/STATUS_100_ETAPA…

### F0907 · Etapa canônica 26/08 nº 93: Consolidar duplicatas e scripts (atoms/ui; remove-demos seguro)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Etapa canônica 93 (plano 26/08, matriz de status 30/08, estado 🔶): imports migrados e testes verdes.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:258-258`
- **O que falta:** Apontar os 3 imports de '@/components/atoms/skeleton' para '@/components/ui/skeleton', apagar atoms/skeleton.tsx e atualizar STATUS_100_ETAPAS_2026-08-30.md:258 (remove-demos já removido em a24228771).
- **Evidência:** Duplicata atoms/ui persiste: src/components/atoms/skeleton.tsx e src/components/ui/skeleton.tsx são byte-a-byte idênticos (cat de ambos), com 3 arquivos importando 'atoms/skeleton'; componentes.json .nomes_duplicados = 19. scripts/remove-demos*: ls scripts| grep -i demo → só codemod-_.mjs; rg remove-demos fora de docs/ → 0 (não há nenhum script, nem 'um' consolidado). \| cético: Duplicata atoms/ui persiste: cmp src/components/atoms/skeleton.tsx src/components/ui/skeleton.tsx → idênticos; importado de atoms em src/components/assistant/BriefingHistoryTimeline.tsx, src/components/dashboard/PersonalAssistantSummaryCard.tsx, src/pages/MeuAssistente.tsx. Correção do verificador: remove-demos não 'falta': foi removido de propósito no commit a24228771 ('remove-demos_.ts ×5', deletou scripts/remove-demos{,-cleanup,-final,-v2,-v3}.ts). Outros duplicados atoms (badge,input,button,card,SmartImage) …

### F0910 · i18n

- **Tipo:** Service/lib
- **O que os docs afirmam:** Não iniciado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:171`
- **O que falta:** Consumir t() nos textos (menu sidebarMenuData.ts, páginas), senão a troca de idioma é cosmética.
- **Evidência:** src/contexts/I18nContext.tsx (233 linhas): Locale 'pt-BR'\|'en'\|'es', ~117 chaves, persistência em localStorage (:208,:217); I18nProvider montado em src/App.tsx:107-118; LanguageToggle (src/components/atoms/LanguageToggle.tsx:18) renderizado em src/components/organisms/DesktopTopBar.tsx:16,267; ThemeCustomizer.tsx:40 e CommandPalette.tsx:93 também trocam locale. Porém a função t() nunca é consumida: rg 'const { ... t } = useI18n' em src/ → 0; todos os consumidores pegam só { locale, setLocale }. Trocar idioma não altera nenhuma string na tela.| cético: Confirmado: os únicos consumidores de useI18n fora do contexto são src/components/settings/ThemeCustomizer.tsx:40, src/components/command/CommandPalette.tsx:93 e src/components/atoms/LanguageToggle.tsx:18, todos com { locale, setLocale }; grep -rnE "\bt\(['\"](nav|dashboard|action|common)\." src → 0. O toggle não muda nenhum texto.

### F0911 · i18n (framework e extração de strings)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Nenhum framework i18n (i18next, react-intl, lingui = 0).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:36`
- **O que falta:** Framework (ou locales/*.json formal), extração de strings e uso de t() nos componentes.
- **Evidência:** rg 'i18next\|react-intl\|lingui\|react-i18next\|formatjs' package.json → 0 (nenhum framework). Existe só o contexto caseiro src/contexts/I18nContext.tsx com dicionário inline de ~117 chaves em 3 idiomas, sem extração de strings e com t() não usado por nenhum componente (rg → 0 consumidores de t).| cético: grep i18next\|react-intl\|lingui em package.json → 0; só o contexto caseiro src/contexts/I18nContext.tsx, cuja t() não tem consumidor (grep → 0).

### F0912 · jspdf/react-markdown via import dinâmico fora do entry

- **Tipo:** Service/lib
- **O que os docs afirmam:** Doc aponta vendor-pdf (169 KB gz) e vendor-markdown pré-carregados via modulepreload; ação: await import() nos exporters.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:307,313,551-557`
- **O que falta:** Trocar o import estático por await import('jspdf') e await import('jspdf-autotable') dentro das funções de exportação em src/components/activities/exportUtils.ts, src/components/customer-success/CustomerSuccess360Hub.tsx, src/hooks/dashboard/useBIDossierExport.ts e src/lib/bi/dossierPdfGenerator.ts. Rodar npm run build e confirmar que dist/index.html não tem modulepreload de vendor-pdf nem de vendor-markdown.
- **Evidência:** Parte dos exporters já usa import dinâmico: src/lib/pdfExporter.ts:1-2 (só import type) e :10-11 (await import('jspdf') e await import('jspdf-autotable')), além de src/lib/salesReportPdf.ts:4 e src/lib/reports/salesReportPdf.ts:4 (import type). vite.config.ts:134-141 tira vendor-(pdf\|markdown) do modulepreload. Ainda há imports estáticos de jspdf em exporters: src/components/activities/exportUtils.ts:1-2 (importado por src/components/activities/ActivityList.tsx:56, página Atividades em lazyPages.ts:47), src/components/customer-success/CustomerSuccess360Hub.tsx:6-7, src/hooks/dashboard/useBIDossierExport.ts:2-3 e src/lib/bi/dossierPdfGenerator.ts:1-2. Com isso, abrir essas rotas baixa o vendor-pdf mesmo sem exportar nada. react-markdown também segue estático em src/pages/MeuAssistente.tsx:4, src/components/nlq/NLQAnswerCard.tsx:2, src/components/assistant/BriefingHistoryTimeline.tsx:2, …
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0913 · Multi-language UI (hoje só pt-BR)

- **Tipo:** Service/lib
- **O que os docs afirmam:** UI só em pt-BR; falta i18n.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:160`
- **O que falta:** Ligar t() aos textos e mover os dicionários para locales/<lang>.json.
- **Evidência:** Dicionário com 3 idiomas em src/contexts/I18nContext.tsx (pt-BR, en, es; chaves 'nav._', 'dashboard._', 'action._', 'common._'), provider em src/App.tsx:107 e toggle em src/components/organisms/DesktopTopBar.tsx:267. Não há pasta locales/ (find src -iname '_locale_' → 0) e nenhum componente consome t() (rg → 0), logo a UI segue 100% pt-BR hardcoded.| cético: Dicionário de 3 idiomas em src/contexts/I18nContext.tsx sem nenhum consumidor de t() (ver F0910); não existe pasta locales/.

### F0915 · Offline-first robusto com resolução de conflitos

- **Tipo:** Service/lib
- **O que os docs afirmam:** Falta offline-first com sync conflict resolution.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:115`
- **O que falta:** Fila persistente de mutations (IndexedDB/persistQueryClient/background-sync) e resolução de conflito no servidor (updated_at/version).
- **Evidência:** Só cache de leitura: vite.config.ts:12-40 VitePWA (filename pwa-sw.js, precache do shell, navigateFallback index.html, runtimeCaching NetworkFirst para *.supabase.co com maxAgeSeconds 300); src/App.tsx:47 networkMode: 'offlineFirst'; src/components/atoms/SystemHealthBadge.tsx:20-23 só detecta online/offline. Nenhuma fila de mutations nem conflito: rg 'indexedDB\|idb\|localforage\|dexie' src/ → 0; rg 'backgroundSync\|BackgroundSync' vite.config.ts → 0; rg 'persistQueryClient\|onlineManager\|syncQueue\|offlineQueue\|pendingMutations' src/ → 0.| cético: grep -rliE 'offlineQueue\|indexedDB\|persistQueryClient\|onlineManager\|resumePausedMutations' src → 0. src/App.tsx:47 networkMode 'offlineFirst' só em queries; mutations (src/App.tsx:49+) têm só retry, sem persistência nem política de conflito. Só há cache PWA de leitura (vite.config.ts VitePWA).

### F3488 · Sanitização de inputs e prevenção XSS

- **Tipo:** Service/lib
- **O que os docs afirmam:** Todos os inputs são sanitizados; prevenção XSS e SQL injection.
- **Fontes:** `docs/SECURITY.md:50-54`
- **O que falta:** As 120 edge functions da allowlist escrevem no banco sem validar a entrada. A afirmação 'todos os inputs sanitizados' só vale para as functions novas.
- **Evidência:** scripts/lint-input-validation.ts existe mas nenhum import encontrado (grep)| cético: A pré-checagem errou o motivo: scripts/lint-input-validation.ts É executado no CI (.github/workflows/edge-functions-input-validation.yml:54, 'deno run --frozen --allow-read scripts/lint-input-validation.ts'). Os usos de dangerouslySetInnerHTML estão OK: CSS estático em DailyActivityRanking.tsx:373 e MetasAtividades.tsx:183, chart.tsx:80 do shadcn, e BriefingNarrative.tsx:17 passa por renderMarkdownSafe. Mas a regra 'todos os inputs validados' é falsa: o lint isenta 120 functions legadas (scripts/input-validation-lint-allowlist.txt, 120 linhas úteis; lint-input-validation.ts:10-11). Zod é importado em só 1 index.ts de edge (grep → 1 de 171).

### F3489 · scripts/codemod-typography.mjs (codemod one-shot) sem chamador

- **Tipo:** Service/lib
- **O que os docs afirmam:** Codemod de tipografia sem invocador.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:301`
- **O que falta:** É um codemod de uso único, sem chamador automático, só para execução manual. Decisão do dono: manter como ferramenta manual ou apagar (é candidato a remoção).
- **Evidência:** scripts/codemod-typography.mjs existe mas nenhum import encontrado (grep)| cético: scripts/codemod-typography.mjs existe e tem teste (scripts/codemod-typography.test.mjs, na suíte de scripts/automation.config.json:9). O próprio config confirma que não há chamador: automation.config.json:321-326 'Legado sem chamador literal no inventário; execução manual controlada… O dispatcher não executa esta operação.' Não aparece em package.json (grep codemod package.json → 0).

### F3491 · Service/lib config (3 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** A.13 P: só shell offline (vite.config.ts:17-30).| Doc afirma vite manualChunks com 17 buckets, PWA com precache seletivo e chunked-in.ts contra estouro de URL do PostgREST. \| Backlog: SDR registra atividades offline com sincronização posterior (prioridade média).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:455`, `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:302`, `docs/auditoria_enterprise_v5.md:71`
- **O que falta:** Falta a fila offline do SDR: guardar as atividades sem rede (IndexedDB) e sincronizar ao reconectar. Hoje o modo offline é só o app abrindo e um cache de leitura.
- **Evidência:** vite.config.ts:145 (manualChunks); vite.config.ts:12-36 (VitePWA com globPatterns na l.24, navigateFallback na l.32, NetworkFirst na l.36); SW registrado por index.html:100 → public/register-sw.js:18. chunked-in existe em supabase/functions/_shared/chunked-in.ts e src/lib/supabase/chunkedIn.ts. ausente: grep -rliE 'indexedDB\|idb-keyval\|offlineQueue' src → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4798 · Service/lib index (38 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Repo define WON_SALE_STATUSES = [completed, won, closed] na linha 68; é a referência correta de status ganho que views/RPCs/edge functions não seguem.| Apenas 4 barrels em src/hooks. \| Doc declara a constante `ACTIVITY_TYPE` com valores: call, email, meeting, task, note (nota: §9 lista whatsapp/linkedin — divergência). \| Doc declara a constante `CACHE_TIMES` com valores: STALE_TIME: 5min, GC_TIME: 10min, REFETCH_INTERVAL: 30min. \| Doc declara a constante `DEAL_STATUS` com valores: draft, open, won, lost, cancelled. \| Doc declara a constante `ERROR_MESSAGES` com valores: mensagens de erro padronizadas em PT-BR. \| Doc declara a constante `PAGINATION` com valores: DEFAULT_PAGE_SIZE: 20, M…
- **Fontes:** `docs/estado/04_DOMINIO_ANALYTICS_BI.md:16-34`, `docs/estado/09_HOOKS_SERVICES.md:436-440`, `docs/DOCUMENTACAO_SISTEMA.md:1506-1519`, `docs/DOCUMENTACAO_SISTEMA.md:1473-1496`, `docs/auditoria/RELATORIO_FALHAS.md:558-560`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:172-176` e mais 6
- **O que falta:** RATE_LIMITS e TIMEOUTS citadas pelo doc não existem (só os comentários de seção vazios); VALIDATION como objeto de limites (MAX_STRING_LENGTH/MAX_ARRAY_SIZE) também não existe — existe apenas ERROR_MESSAGES.VALIDATION, uma mensagem de erro, sem relação com os valores citados.
- **Evidência:** src/constants/index.ts lido por completo: linha 14 '// ===== RATE LIMITING =====' e linha 15 '// ===== VALIDAÇÃO =====' são apenas comentários-cabeçalho vazios, sem nenhuma const depois; linha 120 '// ===== TIMEOUTS =====' idem, sem export const TIMEOUTS. grep 'RATE_LIMITS\\|MAX_STRING_LENGTH\\|MAX_ARRAY_SIZE' src/constants/index.ts → 0 resultados. A única ocorrência de 'VALIDATION' é ERROR_MESSAGES.VALIDATION (linha 129), string de mensagem de erro, não objeto de limites. WON_SALE_STATUSES (linha 69), CACHE_TIMES (8), PAGINATION (20), DEAL_STATUS (28) e ACTIVITY_TYPE (112) existem de fato.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4801 · src/services vestigial: 6 arquivos

- **Tipo:** Service/lib
- **O que os docs afirmam:** biService.ts, clientService.ts, comboService.ts, goalsService.ts, salesService.ts, salesService.test.ts — 99% do acesso a dados mora em hooks.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:18,31-33`
- **O que falta:** goalsService.ts, um dos 5 arquivos de serviço citados pelo doc, não existe no repositório; os outros 4 (biService, clientService, comboService, salesService) existem.
- **Evidência:** ls src/services/ confirma 9 arquivos: biService.ts, callFeedbackService.(test.)ts, clientService.ts, comboService.(test.)ts, knownDeviceService.ts, salesService.(test.)ts — nenhum goalsService. grep -rl 'goalsService' src/ → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0922 · Supabase Realtime para atualizações em tempo real

- **Tipo:** Service/lib
- **O que os docs afirmam:** Uso de Supabase Realtime para atualizações em tempo real.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:457-457`
- **O que falta:** Para cada tabela assinada fora da publicação (daily_metrics, security_alert_history, ai_agent_actions, scheduled_sends, lead_score_trends, email_bulk_jobs e as demais apontadas pelo cético), decidir entre duas saídas: (a) migration com ALTER PUBLICATION supabase_realtime ADD TABLE, já com RLS conferida, ou (b) remover a assinatura morta do hook ou componente.
- **Evidência:** O núcleo funciona: as assinaturas postgres_changes em src/ batem com tabelas que estão na publicação supabase_realtime do banco real. Exemplos: activities (realtime.md:14), sales (realtime.md:69, assinada em src/hooks/dashboard/useDashboardKPIs.ts:61) e notifications (realtime.md:49). Outras tabelas assinadas, porém, não estão na publicação: daily_metrics (src/hooks/dashboard/useDashboardKPIs.ts:66), security_alert_history (src/hooks/useSecurityAlertNotifications.ts:22-24), ai_agent_actions, scheduled_sends, lead_score_trends e email_bulk_jobs. Confirmei com grep que nenhuma delas aparece em realtime.md, embora existam em tables.md. security_alert_history entrou na publicação em supabase/migrations/20251214123050_948154a3-9f8b-411e-9140-318f92bddb7f.sql:3 e saiu em supabase/migrations/20260402110955_63a1a5c4-4145-43a6-a810-93c6e580e74e.sql:2 (DROP TABLE), o que mata o canal de alertas d…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4803 · Tipo utilitário RechartsFormatter em src/types/recharts.ts

- **Tipo:** Service/lib
- **O que os docs afirmam:** Plano cita tipo `RechartsFormatter` "já existente" em src/types/recharts.ts para substituir `formatter: any` nos gráficos Recharts.
- **Fontes:** `docs/reports/AUDIT_2026-07-13.md:55-55`
- **O que falta:** o tipo RechartsFormatter citado pelo doc não existe em nenhum arquivo do repositório; o arquivo real só cobre tipos de tooltip, não um formatter genérico.
- **Evidência:** src/types/recharts.ts lido por completo: exporta apenas RechartsTooltipPayloadEntry e RechartsTooltipProps (linhas 3-13). grep -rn 'RechartsFormatter' src/ → 0 resultados em todo o repositório.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4805 · Tabela public.follow_up_notifications criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:182-182`
- **O que falta:** tabela existe no banco real com RLS, mas nenhum código (hook, componente, edge function ativa, trigger) lê ou grava follow_up_notifications — a única menção fora de tipos gerados é um comentário descritivo numa função que nem é deployada; fluxo não está integrado ponta a ponta.
- **Evidência:** grep -rl 'follow_up_notifications' src/ supabase/ → apenas src/integrations/supabase/types.ts (tipo gerado), migrations históricas, supabase/schema.sql e o comentário descritivo em supabase/functions/admin-conversion-trail/index.ts:8 (confirmado lendo o arquivo: é texto de comentário, não código .from()/.insert()/.select()). Snapshot real do banco (tables/public/follow_up_notifications.md) confirma a tabela existe com RLS habilitado (1 policy 'Users can manage their own notifications'). admin-conversion-trail não está na allowlist ACTIVE (grep → 0 ocorrências em deploy.yml).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4808 · Tabela push_subscriptions (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Uma das 110/432 tabelas de public sem `.from()` em src/ (comm -13). Pode ser escrita só por edge function/trigger; não prova código morto.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| Push depende de push_subscriptions (subscription do usuário), VAPID keys nos secrets e Service Worker registrado. \| Tabela push_subscriptions de integração/webhook com 0 linha(s) na medição: nenhum dispositivo inscrito em push.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:321-336`, `docs/estado/11_DADOS_BANCO.md:196-196`, `docs/RUNBOOK.md:141-144`, `docs/estado/13_INTEGRACOES.md:43`
- **O que falta:** UI e hook de push notification chamam a edge function correta (push-subscribe), mas ela está fora da allowlist ACTIVE de deploy.yml e não roda em produção; a inscrição push falha em produção.
- **Evidência:** src/hooks/usePushNotifications.ts:58,136,187 chama supabase.functions.invoke('push-subscribe', ...). Verificado: grep 'push-subscribe' .github/workflows/deploy.yml → 0 ocorrências na allowlist ACTIVE (deploy.yml:144); mesmo resultado para 'send-push-notification' e 'new-device-alert'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0923 · a11y sweep em 175 rotas

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 85 P: tests/a11y/routes.ts cobre 10 rotas; ignora color-contrast e svg-img-alt.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:84`
- **O que falta:** Ampliar A11Y_ROUTES a partir de AppRoutes.tsx/rotas.json, injetar sessão autenticada no CI e reduzir as regras ignoradas.
- **Evidência:** tests/a11y/routes.ts: grep -c 'path:' → 12 rotas (/auth, /404, /, /pipeline, /clientes ...), com ignoreRules ['color-contrast','svg-img-alt'] por rota (ex.: linhas 43-52); src/routes/AppRoutes.tsx tem 180 ocorrências de path=. Cobertura ≈ 12/175.| cético: tests/a11y/routes.ts: grep -c 'path:' → 12 rotas, só 2 com requiresAuth: false. tests/a11y/axe-sweep.spec.ts:5,85-86 pula as rotas com auth quando LOVABLE_BROWSER_AUTH_STATUS !== 'injected', e nenhum workflow define essa variável (grep em .github/workflows → 0). Na prática o CI varre 2 rotas de ~175.

### F0924 · a11y sweep: npm run a11y:sweep com playwright.a11y.config.ts e tests/a11y/

- **Tipo:** Teste
- **O que os docs afirmam:** Sweep axe-core em PRs de UI e no QA semanal.
- **Fontes:** `docs/testes/suites-ci.md:96-98; AGENTS.md §8`
- **O que falta:** No CI (a11y-sweep.yml e qa-exhaustive.yml), injetar uma sessão autenticada de um usuário de teste (LOVABLE_BROWSER_AUTH_STATUS=injected e LOVABLE_BROWSER_SUPABASE_SESSION_JSON, ou um storageState) e buildar contra um Supabase real ou de staging, para que as 8 rotas protegidas de tests/a11y/routes.ts deixem de ser puladas.
- **Evidência:** A infraestrutura existe e roda o axe-core: playwright.a11y.config.ts, tests/a11y/axe-sweep.spec.ts:2 (AxeBuilder), package.json a11y:sweep e a11y:report, além de .github/workflows/a11y-sweep.yml e qa-exhaustive.yml. Mas tests/a11y/axe-sweep.spec.ts:5 define AUTH_INJECTED = process.env.LOVABLE_BROWSER_AUTH_STATUS === 'injected', e :85-89 faz test.skip quando a rota é requiresAuth e não há sessão injetada. tests/a11y/routes.ts tem 10 rotas, 8 delas com requiresAuth: true (linhas 43, 52, 59, 66, 73, 80, 87 e 94) e só 2 com false (linhas 25 e 34). O grep por LOVABLE_BROWSER_AUTH_STATUS ou storageState em .github/workflows e em playwright.a11y.config.ts não retorna nada, e .github/workflows/a11y-sweep.yml:46-51 builda com VITE_SUPABASE_URL placeholder. Resultado: nos PRs e no QA semanal, o axe avalia só as 2 rotas públicas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0925 · Acessibilidade pública local parcial (2 aprovados, 8 autenticados pulados)

- **Tipo:** Teste
- **O que os docs afirmam:** Acessibilidade pública local: 2 aprovados e 8 autenticados pulados; a11y:sweep.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:87-87`
- **O que falta:** Injetar a sessão Supabase no CI (LOVABLE_BROWSER_SUPABASE_SESSION_JSON/STORAGE_KEY + LOVABLE_BROWSER_AUTH_STATUS=injected) em a11y-sweep.yml e qa-exhaustive.yml, ou reaproveitar o login E2E_TEST_EMAIL/PASSWORD já usado em quote-to-sale-e2e.yml, para as 8 rotas autenticadas serem avaliadas.
- **Evidência:** tests/a11y/routes.ts:21-37 (2 rotas públicas) e :39-97 (8 rotas requiresAuth:true); tests/a11y/axe-sweep.spec.ts:5 e :85-91 pula toda rota autenticada quando LOVABLE_BROWSER_AUTH_STATUS !== 'injected'; ausente: grep -rn LOVABLE_BROWSER_AUTH_STATUS .github/workflows → 0 resultados (nenhum workflow injeta sessão). .github/workflows/a11y-sweep.yml:57-70 e qa-exhaustive.yml:120-133 rodam o sweep sem sessão → só as 2 públicas são avaliadas. Afirmação do doc confirmada.| cético: Confirmado. tests/a11y/routes.ts:21-37 (2 públicas) e :39-97 (8 com requiresAuth:true); tests/a11y/axe-sweep.spec.ts:5 lê LOVABLE_BROWSER_AUTH_STATUS e :85-91 pula toda rota autenticada sem sessão; ausente: grep -rn 'LOVABLE_BROWSER_AUTH_STATUS' .github/ → 0 resultados; .github/workflows/a11y-sweep.yml:57-70 roda o sweep sem env de sessão. Não existe outro teste axe: grep -rln 'AxeBuilder\|axe-core\|toHaveNoViolations…

### F0926 · ARIA labels

- **Tipo:** Teste
- **O que os docs afirmam:** Rotulagem acessível.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:638-638`
- **O que falta:** Sweep nas rotas autenticadas, nomear os botões só com ícone que estão sem rótulo, e de preferência adicionar eslint-plugin-jsx-a11y para barrar novos casos.
- **Evidência:** Sweep axe existe e bloqueia serious/critical (tests/a11y/axe-sweep.spec.ts:106-120,146) via npm run a11y:sweep (package.json:40), mas só em 2 rotas públicas (routes.ts:21-37; autenticadas puladas em axe-sweep.spec.ts:85-91). Heurística: grep -rn 'size="icon"' src → 209 botões icon-only; apenas ~132 têm aria-label/sr-only/title nas 3 linhas seguintes (grep -A3 ...| grep -c 'aria-label\|sr-only\|title=') → ~77 sem rótulo acessível evidente. \| cético: Confirmado. O gate axe serious/critical existe (tests/a11y/axe-sweep.spec.ts:118-120,146), mas só avalia de fato as 2 rotas públicas (:85-91 pula as autenticadas). Não há lint de a11y estático: grep -n 'jsx-a11y' package.json eslint.config.js → 0 resultados, então botões só com ícone e sem aria-label não são barrados em lugar nenhum.

### F0927 · axe estrito ao selector-âncora (não aprovar DOM vazio)

- **Tipo:** Teste
- **O que os docs afirmam:** Doc: axe atual engole falha do seletor-âncora e pode aprovar DOM vazio.
- **Fontes:** `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_1_2026-08-27.md:34,66`
- **O que falta:** Remover o fallback `body` em tests/a11y/routes.ts:35 e incluir no spec uma asserção de que `#root > *` está visível antes de rodar o axe.
- **Evidência:** tests/a11y/axe-sweep.spec.ts:101 `await expect(page.locator(route.waitFor).first()).toBeVisible({timeout:15_000})` é asserção estrita (falha do seletor derruba o teste, não é engolida). Porém tests/a11y/routes.ts:35 usa waitFor 'main, [role="main"], body' — `body` é sempre visível, então a rota not-found aprova DOM vazio (#root sem conteúdo). Não há asserção explícita de #root não vazio (grep -n '#root' tests/a11y → 0 resultados).| cético: Confirmado. tests/a11y/axe-sweep.spec.ts:101 faz asserção estrita do waitFor, porém tests/a11y/routes.ts:35 usa 'main, [role="main"], body' na rota not-found, e `body` está sempre visível, então essa rota aprova com #root vazio. ausente: grep -n '#root' tests/a11y → 0. Na rota /auth (routes.ts:26, 'form, [role="main"], main') o teste falharia com DOM vazio, ou seja, a cobertura é só parcial.

### F3496 · Cobertura de componente para AuthFormCard/campo de senha

- **Tipo:** Teste
- **O que os docs afirmam:** Doc: não há teste de componente para AuthFormCard/password-input.
- **Fontes:** `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_1_2026-08-27.md:55`
- **O que falta:** Criar src/components/auth/AuthFormCard.test.tsx (Vitest + Testing Library) cobrindo o toggle de visibilidade da senha (type password/text e aria-label 'Mostrar senha'/'Ocultar senha'), o envio do login, o modal de recuperação e os estados de erro e loading; opcionalmente teste do hook src/hooks/auth/useAuthForm.ts. Hoje só existe cobertura indireta por E2E.
- **Evidência:** Teste de componente (Vitest) ausente: ls src/components/auth/_.test._ e src/hooks/auth/_.test._ → nenhum arquivo; grep -rln 'AuthFormCard' src tests e2e → só src/components/auth/AuthFormCard.tsx e src/pages/Auth.tsx; src/components/ui não tem password-input. Há cobertura indireta por E2E Playwright: tests/e2e/auth-navigation.spec.ts:74-79 abre /auth, preenche 'Senha de Acesso' (rótulo em AuthFormCard.tsx:276) e clica 'ACESSAR CIRCUITO'; tests/e2e/auth-navigation.spec.ts:201 usa o placeholder 'Email cadastrado' do modal de recuperação (AuthFormCard.tsx:295); tests/e2e/mobile-auth-smoke.spec.ts:79 preenche o campo de senha. Esses specs rodam no gate: .github/workflows/pr-checks.yml:460 (job e2e) e :558 (npx playwright test). O toggle mostrar/ocultar senha (AuthFormCard.tsx:319-329) não é exercitado: grep -rln 'showPwd\|Mostrar senha\|Ocultar senha' tests e2e → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F0929 · Etapa 72 do plano: Corrigir filtros .in de alta cardinalidade

- **Tipo:** Teste
- **O que os docs afirmam:** Substituir quatro violações por join/RPC/batching seguro. Saída esperada: testes unitários verdes e carga limite. Gate: possível RPC.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:749-749`
- **O que falta:** Teste de carga limite (milhares de ids passando por chunkedIn, sem erro 414) em scripts/load/ ou em vitest.
- **Evidência:** Batching seguro implementado: src/lib/supabase/chunkedIn.ts:28 `export async function chunkedIn` com 64 usos em src (grep -rn chunkedIn src| grep -v .test → 64). Guard estático src/lib/supabase/all-in-calls.test.ts:1-60 reprova qualquer .in() em coluna de alta cardinalidade fora do chunkedIn; executado agora: `npx vitest run src/lib/supabase/all-in-calls.test.ts` → 1 passed; roda em .github/workflows/qa-exhaustive.yml:90-91 e no `npm test` do pr-checks. Teste unitário chunkedIn.test.ts existe. Saída 'carga limite' da etapa: scripts/load/k6-smoke.js não exercita .in em massa (grep -n 'chunked\|.in(' scripts/load/k6-smoke.js → 0). \| cético: Confirmado. src/lib/supabase/chunkedIn.ts existe com 64 usos fora de testes (grep -rn chunkedIn src \| grep -v .test → 64); guard src/lib/supabase/all-in-calls.test.ts. O teste unitário src/lib/supabase/chunkedIn.test.ts usa no máximo 300 ids (:20 com…

### F0930 · Etapa 85 do plano: Expandir acessibilidade

- **Tipo:** Teste
- **O que os docs afirmam:** Cobrir 174 rotas por amostragem de estados, remover suppressions justificadas e nomear 82 botões. Saída esperada: axe/teclado/reader gates. Gate: nenhum.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:765-765`
- **O que falta:** Ampliar routes.ts, injetar sessão no CI, remover as supressões corrigindo tokens e SVG, nomear os botões só com ícone e adicionar teste de navegação por teclado.
- **Evidência:** Sweep cobre 10 rotas (tests/a11y/routes.ts:20-98) de 161 páginas (ls src/pages/*.tsx → 161), e as 8 autenticadas são puladas no CI (axe-sweep.spec.ts:85-91). Supressões continuam em todas as rotas (routes.ts:29,36,47,54,61,68,75,82,89,96 — 'region', 'color-contrast', 'svg-img-alt'). Botões icon-only: 209 ocorrências de size="icon" em src, ~77 sem aria-label/sr-only/title próximo (heurística grep). Nenhum gate de teclado/leitor de tela: grep -rn 'keyboard\|screen.reader\|toHaveAccessibleName' tests/a11y → 0.| cético: Confirmado. Só 10 rotas em tests/a11y/routes.ts:20-98, e as 8 autenticadas são puladas (axe-sweep.spec.ts:85-91). Supressões color-contrast e svg-img-alt mantidas (routes.ts:47,54,61,68,75,82,89,96). Não há gate de teclado nem de leitor de tela: os únicos specs a11y são tests/a11y/axe-sweep.spec.ts e routes.ts; nenhum jsx-a11y no eslint.config.js.

### F0931 · Etapa canônica 26/08 nº 85: Expandir acessibilidade (175 rotas; nomear 82 botões)

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa canônica 85 (plano 26/08, matriz de status 30/08, estado ⬜): remover supressões justificadas; gates de axe/teclado/leitor de tela.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:245-245`
- **O que falta:** Idem F0930.
- **Evidência:** Mesmo estado de F0930: gate axe só em 2 rotas públicas no CI (tests/a11y/routes.ts:21-37; axe-sweep.spec.ts:85-91), supressões por rota mantidas (routes.ts:47,54,75,82), ~77 botões size="icon" sem rótulo evidente (heurística grep em src). Estado ⬜ do doc confirmado.| cético: Mesmo estado de F0930: gate efetivo só nas 2 rotas públicas (routes.ts:21-37; axe-sweep.spec.ts:85-91), longe das 175 rotas; supressões por rota mantidas (routes.ts:47,54,75,82); nenhum lint jsx-a11y que garanta botões nomeados (grep jsx-a11y package.json eslint.config.js → 0).

### F0932 · Handoff P084: Acessibilidade autenticada nas 175 rotas

- **Tipo:** Teste
- **O que os docs afirmam:** Fila canônica do handoff (onda 9): Acessibilidade autenticada nas 175 rotas. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:400-400`
- **O que falta:** Sessão injetada no CI e routes.ts estendido às rotas críticas de src/routes/AppRoutes.tsx.
- **Evidência:** Infra pronta: tests/a11y/axe-sweep.spec.ts:18-45 restaura sessão Supabase (cookies+localStorage) e routes.ts:39-97 declara 8 rotas autenticadas; mas nenhum workflow injeta a sessão (grep -rn LOVABLE_BROWSER_AUTH_STATUS .github/workflows → 0), logo o sweep autenticado nunca executa (skip em axe-sweep.spec.ts:85-91). 8 rotas ≠ 175 rotas de src/routes/AppRoutes.tsx.| cético: Confirmado. A restauração de sessão existe (axe-sweep.spec.ts:18-45), mas nenhum workflow a ativa (grep -rn LOVABLE_BROWSER_AUTH_STATUS .github/ → 0). O workflow passa (gh run list --workflow a11y-sweep.yml: runs 46173902061 e 46172043672 com success), porém só porque as autenticadas ficam em skip. São 8 rotas, não 175.

### F0933 · Plano 30/08 etapa 84 (P084): Acessibilidade autenticada nas 175 rotas

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 84 do plano de 100 etapas (auditoria 30/08; = P084 do handoff): Violações priorizadas por impacto, com regressão automática nas rotas críticas.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:754-754`
- **O que falta:** Executar o sweep autenticado no CI e cobrir as rotas críticas.
- **Evidência:** Violações já são priorizadas por impacto (axe-sweep.spec.ts:118-120 filtra serious/critical; :122-138 anexa JSON por rota) e há regressão automática em PR de UI (.github/workflows/a11y-sweep.yml:9-17,57-70) — mas só nas 2 rotas públicas; as autenticadas são puladas (axe-sweep.spec.ts:85-91) por falta de sessão no CI (grep LOVABLE_BROWSER_AUTH_STATUS .github/workflows → 0).| cético: Idem F0932: violações priorizadas por impacto (axe-sweep.spec.ts:118-120, anexo JSON em :122-138), mas o sweep autenticado nunca executa no CI (grep LOVABLE_BROWSER_AUTH_STATUS .github/ → 0; skip em :85-91).

### F0939 · [SDR] Notificações — central (IMPLEMENTADO_PARCIAL)

- **Tipo:** Trigger
- **O que os docs afirmam:** Notificações — central. UI: src/components/notifications/NotificationCenter.tsx:234. Hook: useNotifications.ts:46,93,127,143. Edge/Tabela: notifications. Linhas no banco: 6 (todas system/system). Quem dispara: trigger/edge diversos. O que falta: Funciona, mas nenhuma notificação do domínio SDR; última há 12 dias
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:302-302`
- **O que falta:** Trocar o insert em MQLQualificationForm.tsx:102 por rpc('send_notification') e tratar o erro; colocar sdr-consecutive-alerts na allowlist de deploy.yml:144 ou remover o cron job 82.
- **Evidência:** UI montada: src/components/notifications/NotificationCenter.tsx:230-239 usa useNotifications/useMarkNotificationRead etc.; montado em NotificationPopover.tsx:18 e src/pages/Notificacoes.tsx:169. Hook lê dado real: src/hooks/useNotifications.ts:55 .from('notifications'), :75 realtime channel, :119 rpc mark_all_notifications_read, :179 rpc send_notification. Banco: tables/public/notifications.md (RLS sim, 7 policies, realtime sim); functions.md:283 e :333 (RPCs existem, send_notification SECURITY DEFINER). Lacuna SDR confirmada com causa: único emissor do domínio SDR é src/components/sdr/MQLQualificationForm.tsx:102-112, que insere com user_id = auth_user_id do closer; a policy INSERT `notifications_insert_own_or_admin` exige WITH CHECK `(user_id = auth.uid()) OR is_admin_or_manager(auth.uid())` (notifications.md:106) e SDR tem app_role 'salesperson' → insert rejeitado silenciosamente (se…

### F0940 · Budgets de performance (bundle, lighthouse)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Etapa 89 P: scripts/check-bundle-budget.mjs, .lighthouserc.json, job lighthouse.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:88`
- **O que falta:** Budgets de queries e memória com gate; incluir bundle-size no ci-gate.
- **Evidência:** Bundle: scripts/check-bundle-budget.mjs:18-42 budgets por chunk, enforce em .github/workflows/pr-checks.yml:636-668 (job bundle-size) e qa-exhaustive.yml:96-97. Lighthouse: .lighthouserc.json:9-21 asserts perf/a11y/LCP/CLS; job pr-checks.yml:598-634. Nenhum dos dois está no ci-gate (pr-checks.yml:704-711 needs só lint-and-typecheck,test,build,instrucoes-agentes); lighthouse é não-bloqueante em qa-exhaustive.yml:117 (`\|\| echo ::warning`). Budgets de queries/memória: ausente (grep -rn -i 'memory budget\|query budget\|maxQueries' scripts .github → 0).| cético: Bundle: scripts/check-bundle-budget.mjs:18-42, aplicado em .github/workflows/pr-checks.yml:668. Lighthouse: .lighthouserc.json:9-21, rodando em pr-checks.yml:598-634 (run 46173901990: jobs 'Bundle Size Check' e 'Lighthouse Performance Audit' com success). Nenhum dos dois entra no ci-gate (pr-checks.yml:711). Budgets de queries/memó…

### F0942 · Etapa 89 do plano: Definir budgets de performance

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Chunks, LCP/INP/CLS, queries, memória e PWA; quebrar módulos/chunks apenas por hotspot medido. Saída esperada: gate de regressão. Gate: nenhum.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:769-769`
- **O que falta:** Assert de INP (ou TBT como error), budgets de queries e memória, e tornar lighthouse/bundle-size obrigatórios no ci-gate.
- **Evidência:** Chunks: scripts/check-bundle-budget.mjs:18-42 + pr-checks.yml:668 (gate por PR). LCP/CLS: .lighthouserc.json:16,20 (error). INP: ausente (grep -n 'interaction-to-next-paint\|inp' .lighthouserc.json → 0). Queries/memória/PWA: ausente (grep -rn -i 'pwa\|workbox\|vite-plugin-pwa' vite.config.ts package.json → 0; sem budget de queries/memória). Gate de regressão: lighthouse fora do ci-gate (pr-checks.yml:711) e não-bloqueante no semanal (qa-exhaustive.yml:117).| cético: Confirmado. Os chunks têm budget (check-bundle-budget.mjs:18-42), e LCP/CLS são error em .lighthouserc.json:16 e :20. INP ausente (grep -n 'interaction-to-next-paint\|inp' .lighthouserc.json → 0); TBT existe só como warn (:19). Lighthouse e bundle-size estão fora do ci-gate (pr-checks.yml:711), e o comentário em :728 diz 'lighthouse fica de fora'.

### F0943 · graphify:contracts e tsc tipado sem casts as unknown as

- **Tipo:** Workflow CI
- **O que os docs afirmam:** P059 P: casts contornam (FollowUpTerritoryRules.tsx:29).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:156`
- **O que falta:** Rodar graphify:contracts no CI, regenerar types.ts e remover os casts; promover a regra a error com ratchet.
- **Evidência:** Script existe: package.json:52 `graphify:contracts` → scripts/graphify/static-contracts.mjs (mapeia .from/.rpc/.functions.invoke, :22-28), mas não roda em nenhum workflow (grep -rn 'graphify:contracts\|static-contracts' .github/workflows → 0) e exige `--out` (execução: 'Coleta estática recusada: Informe --out'). Casts: grep -rn 'as unknown as' src → 161 ocorrências; eslint.config.js:68-74 só 'warn' para o padrão; src/components/settings/FollowUpTerritoryRules.tsx:28-29 mantém `supabase as unknown as SupabaseClient` com eslint-disable (doc confirmado).| cético: Confirmado. package.json:52 define graphify:contracts, mas ele só é referenciado em scripts/graphify/static-contracts.test.mjs e scripts/automation.config.json; ausente: grep -rn 'graphify:contracts\|static-contracts' .github/workflows → 0. Casts: grep -rn 'as unknown as' src → 161 (152 fora de testes). eslint.config.js:68-74 deix…

### F0945 · react-hooks/exhaustive-deps como error

- **Tipo:** Workflow CI
- **O que os docs afirmam:** L317 P: eslint.config.js:35 warn; 51 disables.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:269`
- **O que falta:** Promover a regra a 'error' e zerar os 50 disables.
- **Evidência:** eslint.config.js:44 `'react-hooks/exhaustive-deps': 'warn'` (ainda warn; a linha citada pelo doc era :35, hoje :44). Disables: grep -rn 'eslint-disable.*exhaustive-deps' src| wc -l → 50 (ex.: src/components/race/RaceArena.tsx:152,179; src/components/reporting/ReportPreview.tsx:52). Lint roda com --max-warnings 0 (package.json:27), então warnings bloqueiam, mas os 50 disables mascaram as violações. \| cético: Confirmado. eslint.config.js:44 `'react-hooks/exhaustive-deps': 'warn'`; grep -rn 'eslint-disable.*exhaustive-deps' src \| wc -l → 50.

### F0946 · tsconfig strict sem ratchet (noUncheckedIndexedAccess)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** L311 P: tsconfig.app.json:14 strict; noUncheckedIndexedAccess false; tsconfig.strict.json ratchet.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:268`
- **O que falta:** Zerar a baseline (882 → 0), mover as flags para tsconfig.app.json e remover tsconfig.strict.json.
- **Evidência:** tsconfig.app.json:14 `strict: true` e :19 `noUncheckedIndexedAccess: false`; tsconfig.strict.json:6-11 liga noUncheckedIndexedAccess/noUnusedLocals/noUnusedParameters como ratchet; scripts/typecheck-baseline.json total 882 erros (geradoEm 2026-10-01); scripts/check-typecheck-baseline.mjs:28-57 reprova só erros novos; roda em .github/workflows/pr-checks.yml:133 (`npm run typecheck:baseline`). Ratchet não zerado.| cético: Confirmado. tsconfig.app.json:14 tem strict:true, mas :19 noUncheckedIndexedAccess:false e :15-16 noUnused* false. tsconfig.strict.json liga as 3 flags como ratchet; scripts/typecheck-baseline.json registra total 882; roda em pr-checks.yml:133. Detalhe: o comentário de tsconfig.strict.json cita scripts/check-typecheck-strict.mjs e typecheck-strict-baseline.json, mas os nomes reais são check-typecheck-baseline.mjs e typecheck-baseline.json.
