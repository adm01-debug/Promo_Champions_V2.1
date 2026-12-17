# 🧩 Funcionalidades com Backend/Hook prontos mas SEM UI Completa

> Análise original gerada em **2026-04-16** cruzando `src/hooks/` com imports reais em `src/pages/` e `src/components/`.
> **Status revalidado em 2026-11-28** contra a `main` (`4f2fc32d8`): a seção "Backlog real" é a fonte
> atual; o restante do documento de abril ficou obsoleto e foi substituído pelos resultados da revarredura.

---

## ✅ Itens do documento original já entregues

| Item                                                                 | Situação verificada                                                                                                                                                                                                        |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/competencias` (`useCompetencyData`)                                | `src/pages/Competencias.tsx` roteada em `AppRoutes.tsx`                                                                                                                                                                    |
| Win/Loss dedicado (`useWinLossAnalysis`)                             | `src/pages/WinLossAnalysisPage.tsx` roteada                                                                                                                                                                                |
| Tempo de fechamento (`useClosingTime`)                               | `src/pages/ClosingTimePage.tsx` roteada                                                                                                                                                                                    |
| ROI (`useROIDashboard`)                                              | `src/pages/ROIDashboard.tsx` roteada                                                                                                                                                                                       |
| Galeria de badges (`useCollectibleBadges`)                           | `src/pages/BadgesGalleryPage.tsx` roteada                                                                                                                                                                                  |
| Perfil gamificado (`useGamifiedProfile`)                             | `src/pages/GamifiedProfilePage.tsx` roteada                                                                                                                                                                                |
| Territórios (`useTerritories`)                                       | `src/pages/Territorios.tsx` roteada                                                                                                                                                                                        |
| Hub de insights conversacionais                                      | `/conversational-intelligence/insights` (PR #768)                                                                                                                                                                          |
| Hubs CS 360, Enablement, Pricing, Territory Optimization, Race Arena | Roteados em `AppRoutes.tsx`                                                                                                                                                                                                |
| Relatórios de Funil e Cohort                                         | Estavam **aninhados** em `/relatorios` (só no `Outlet` de quem visita o índice); promovidos a rotas próprias `/relatorios/funil` e `/relatorios/cohort`, que é o que o menu e o `canonical` da própria página já apontavam |

## ✅ Hooks do documento que não existem no repositório

`useAICopilot`, `usePageAnalytics`, `usePWA`, `useAnnounce`, `useUnsavedChanges`,
`useCursorPagination`, `useOptimisticMutation`, `useGoals`, `useSalesAssistantHelpers`,
`usePrefetchRoute`. Nunca foram commitados: são **construção nova**, não recuperação de trabalho perdido.

## 🔴 Backlog real remanescente

| Item                           | O que falta                                                                                                                                                                                               | Onde                                                  |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Centro de preferências de push | **Resolvido** (#770): `PushPreferencesCard` (categorias + horário de silêncio) e filtro no envio via `_shared/push-preferences.ts`                                                                        | `src/hooks/usePushPreferences.ts`                     |
| Onboarding de passkey no login | **Resolvido** (#771): `PasskeyOnboardingPrompt` na home, só para quem ainda não tem credencial                                                                                                            | `src/components/security/PasskeyOnboardingPrompt.tsx` |
| Playground da `ranking-api`    | **Resolvido** (#773): tela `/admin/ranking-api` lista as 11 rotas, executa a chamada com o token real e mostra status, duração e o JSON de resposta; o catálogo é travado por teste contra o handler Deno | `src/pages/admin/AdminRankingApiPlaygroundPage.tsx`   |

> Edições/registros anteriores do documento (tabelas por hook, tiers e "Top 10 prioridades") foram
> substituídos por esta versão porque descreviam estado de abril que não corresponde à `main` atual.

---

## 🔁 Revarredura de 2026-12-17 — módulos de `src/` que existem e nada consome

Base: `origin/main` em `3582ae8`. Método e números abaixo são reproduzíveis; onde a medição não foi
possível, está escrito **NÃO VERIFICADO** com o motivo.

### Como foi medido

Grafo de imports a partir da entrada real (`index.html:105` → `src/main.tsx`), resolvendo:

- alias `@/*` → `src/*` (`tsconfig.app.json:22`, `vite.config.ts:138`);
- `import()` dinâmico e `React.lazy`;
- **barrels por símbolo**: `export { X } from './x'` e `export * from './x'` só tornam `./x`
  alcançável se algum arquivo vivo importar **aquele nome**. São 10 barrels em `src/`
  (`find src -name "index.ts*"`), todos consumidos;
- **`lazyPages.ts` tratado como barrel**: `export const X = lazyWithPrefetch(() => import('@/pages/X'))`
  não conta como uso da página — a página só é alcançável se `X` aparecer em algum `<Route>`.
  Esse último ponto é o que destrava o achado principal.

Órfão = arquivo de `src/` com `export` e inalcançável a partir da entrada, incluindo ilhas (órfão
importado só por órfão) e arquivo usado só por teste/story. Testes, `*.stories.*`, `__tests__/` e
`__mocks__/` não são entrada.

### Números

| Medida                                    | Valor                                                                       |
| ----------------------------------------- | --------------------------------------------------------------------------- |
| Arquivos `.ts`/`.tsx` em `src/`           | 2757 (2755 fora os `.d.ts`)                                                 |
| Alcançáveis a partir de `src/main.tsx`    | 2256                                                                        |
| Testes e stories                          | 497                                                                         |
| **Órfãos de arquivo (com export)**        | **7**                                                                       |
| — categoria A (feature perdida)           | 0 — os 2 do Bitrix24 viraram C em 17/12/2026 (ver decisão abaixo)           |
| — categoria C (sistema que saiu)          | 2 (`src/pages/Bitrix24.tsx`, `src/components/bitrix/BitrixSyncHistory.tsx`) |
| — categoria D (intencional)               | 5 (utilitários de teste em `src/test/`)                                     |
| Exports sem nenhum consumidor de produção | 283, dos quais 168 só são usados por teste                                  |
| — componentes `.tsx` nessa lista          | 8 (4 são subcomponentes usados dentro do próprio arquivo)                   |
| — hooks nessa lista                       | 14 (12 são variante de um export irmão que está vivo)                       |

O número de órfãos de arquivo é baixo porque o gate `no-orphans` do `.dependency-cruiser.cjs:28` já
bloqueia esse caso no CI. Ele **não** pega duas situações, que são onde os achados moram:

1. arquivo importado por `lazyPages.ts` cujo export lazy nunca entra num `<Route>`;
2. export individual sem consumidor dentro de um arquivo que, no conjunto, é importado.

### Órfãos de arquivo — tabela completa

| Arquivo                                       | Cat. | Evidência                                                                                                                                                                                                                                                                                                | Destino                                      |
| --------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `src/pages/Bitrix24.tsx`                      | C    | importado só por `src/routes/lazyPages.ts:284`; nenhum `<Route>` renderizava `Bitrix24`; `/bitrix24` e `/bitrix24/*` eram `Navigate` para `/admin/conexoes`; o link "Abrir página completa do Bitrix24" em `src/components/admin/connections/Bitrix24Tab.tsx:96` voltava para a própria tela de Conexões | **BLOQUEADO** — ver "Decisão do dono" abaixo |
| `src/components/bitrix/BitrixSyncHistory.tsx` | C    | ilha: importado só por `src/pages/Bitrix24.tsx:28`                                                                                                                                                                                                                                                       | **BLOQUEADO** — mesmo item                   |
| `src/test/consoleGuard.ts`                    | D    | importado por 13 `*.test.*` e por `src/test/setup.ts`                                                                                                                                                                                                                                                    | relatório                                    |
| `src/test/factories.ts`                       | D    | importado por 5 `*.test.*`                                                                                                                                                                                                                                                                               | relatório                                    |
| `src/test/g3Render.tsx`                       | D    | importado por 14 `*.test.*`                                                                                                                                                                                                                                                                              | relatório                                    |
| `src/test/g3SupabaseFake.ts`                  | D    | importado por 14 `*.test.*`                                                                                                                                                                                                                                                                              | relatório                                    |
| `src/test/supabaseTabelasMock.ts`             | D    | importado por 7 `*.test.*`                                                                                                                                                                                                                                                                               | relatório                                    |

### Exports sem consumidor que valem registro

| Export                                                                                                        | Cat. | Evidência                                                                                                                                                                              | Destino               |
| ------------------------------------------------------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `useAlcadaDesconto.ts#useAvaliarDescontoVendedor` (`:286`)                                                    | A    | `grep -rn useAvaliarDescontoVendedor src/` só devolvia a declaração; a RPC `comercial_desconto_avaliar_vendedor` existe (`supabase/schema.sql:15459`, migration `20261230170000:1049`) | **LIGADO** — PR #1569 |
| `useCommissionRate.ts#useCommissionRates` (`:41`)                                                             | B    | variante em lote; a viva é `useCommissionRate` em `src/pages/VendedorDashboard.tsx:243`                                                                                                | relatório             |
| `useOrderTracking.ts#useOrderTrackingDetail` (`:96`)                                                          | B    | as telas de detalhe usam `useOrder`/`useOrderNps` (`src/pages/OrderDetailPage.tsx:8`, `src/pages/AcompanhamentoPedidoDetalhe.tsx:13-14`)                                               | relatório             |
| `useDealProbability.ts#useDealProbability`                                                                    | B    | `src/components/pipeline/PipelineBoard.tsx:30` usa o plural `useDealProbabilities`                                                                                                     | relatório             |
| `useEmailEngagementScore.ts#useEmailEngagementScore`                                                          | B    | as telas usam `useEmailEngagementLeaderboard` e `useEmailEngagementScoreHistory` (`EngagementScoreTrendCard.tsx:25-30`)                                                                | relatório             |
| `useLeadRouting.ts#useLeadRouting` (`:67`)                                                                    | B    | `AutoRouteDialog.tsx:22-27` usa os outros 4 exports do mesmo arquivo                                                                                                                   | relatório             |
| `XPHistoryTimeline.tsx#XPHistoryCompact` (`:210`)                                                             | C    | nenhuma referência em `src/`, nem em teste                                                                                                                                             | relatório             |
| `ABCMatrixShift.tsx#ABCMatrixShift`, `AtRiskDealsFromPatterns.tsx#AtRiskPatternsCatalog` e `#AtRiskDealsList` | D    | subcomponentes usados dentro do próprio arquivo (`ABCMatrixShift.tsx:165`, `AtRiskDealsFromPatterns.tsx:578` e `:597`)                                                                 | relatório             |
| `src/components/ui/toggle.tsx#Toggle`                                                                         | D    | primitivo do shadcn/ui                                                                                                                                                                 | relatório             |

Nenhum item B, C ou D foi deletado, renomeado ou refatorado.

### Rotas registradas sem link que leve a elas

`inventario/estado/rotas.json` marca 33 URLs sem item de menu e sem atalho. Cruzando cada uma com
`navigate()`/`<Link to>` em todo `src/` (fora de `AppRoutes.tsx`, `routeAccess.ts` e testes), sobram 4
sem nenhuma porta — **todas intencionais**, o que confirma a conclusão de
[`qa/06-ROTAS-FORA-DO-MENU.md`](./qa/06-ROTAS-FORA-DO-MENU.md):

| Rota                             | Por quê não tem link                                                          |
| -------------------------------- | ----------------------------------------------------------------------------- |
| `/reset-password`                | o link chega pelo e-mail do Supabase Auth                                     |
| `/embed/report/:token`           | relatório enviado a terceiro por link                                         |
| `/relatorios-custom/link/:token` | mesmo caso, por token                                                         |
| `/contas/:id`                    | `LegacyAccountRedirect` (`AppRoutes.tsx:1272`), compatibilidade de URL antiga |

`/admin/regras-comissao`, apontada como "a única órfã de verdade" naquele documento, **já foi
resolvida**: tem entrada no Acesso Rápido (`src/components/admin/AdminQuickLinks.tsx:42`).

### Decisão do dono sobre o Bitrix24 — RESOLVIDA em 17/12/2026

[`qa/06-ROTAS-FORA-DO-MENU.md:88`](./qa/06-ROTAS-FORA-DO-MENU.md) registrava: _"`/bitrix24` — **fora do
ecossistema**: decisão do dono, o Bitrix24 não faz parte dos sistemas. A rota só sobrevive por
compatibilidade com links antigos; não deve ganhar entrada"_.

O dono confirmou e completou a decisão: **o Bitrix24 é trocado pelos outros sistemas da Promo e sai do
planejamento.** Consequências aplicadas:

- A PR #1568, que religava `/bitrix24` à tela completa, foi **fechada sem merge** — ia na direção
  oposta.
- O link "Abrir página completa do Bitrix24" **deixou de existir** em
  `src/components/admin/connections/Bitrix24Tab.tsx`: era ele que criava a contradição, porque levava de
  volta para a própria tela de Conexões.
- `src/pages/Bitrix24.tsx` e `src/components/bitrix/BitrixSyncHistory.tsx` **mudam de categoria A para
  C**: não são feature perdida, são código de um sistema que saiu. Continuam no repositório; apagá-los é
  decisão separada do dono (AGENTS.md §5.8).
- O Bitrix24 saiu dos documentos de planejamento vivo (`PENDENCIAS.md`, `pendencias/_ordem.md`,
  `pendencias/backlog-verificado.md`, `RUNBOOK.md`, `GAPS_CLASSE_MUNDIAL.md`,
  `agentes/mapa-do-sistema.md`, `FAQ_TROUBLESHOOTING.md`, `runbooks/bitrix24.md`).
- Fica aberto, e virou o item nº 1 de `PENDENCIAS.md`: o `bitrix24-sync` era o **único** escritor
  automático de `icp_data` (`index.ts:407`, `:460`) e a única edge function com `insert`/`upsert` em
  `sales` vinda de fora. Nenhum documento do repositório nomeia o sistema que assume isso.

### NÃO VERIFICADO

- **Consulta ao vivo no banco oficial.** `POST api.supabase.com/v1/projects/usyxfpqlsspldubptrdl/database/query`
  e o gateway MCP responderam `401 Invalid access token` nesta sessão. Toda conferência de tabela, RPC,
  grant e RLS foi feita em `supabase/schema.sql` e nas migrations versionadas, não por query.
- **Commit/PR de origem de cada órfão.** O clone desta sessão tem profundidade 50
  (`git log --oneline | wc -l` = 50), então `git log` por arquivo não alcança a criação.
- **`cadastros-nav-items`**, citado como o padrão do problema, **não existe neste repositório**
  (`find src -iname "*nav*item*"` devolve só `src/components/navigation/NavItem.tsx` e
  `src/components/layout/sidebar/sidebarMenuData.ts`, ambos consumidos).

---

## 🗄️ Varredura de 2026-12-17 — capacidades do **banco** que nenhuma tela consome

A revarredura acima cobriu `src/`. Esta cobre o outro lado: tabela, view, RPC e edge function que
existem no backend e não chegam a nenhuma tela. Base: `origin/main` em `6501e41`, fonte
`supabase/schema.sql` (437 tabelas, 38 views+matview, 471 funções em `public`).

### Como foi medido

Para cada objeto do banco, procurar consumidor **pelo caminho real do dado**, não só pelo nome:

1. citação direta em `src/` (fora de `src/integrations/supabase/types.ts`, que é gerado e cita tudo);
2. leitura por **edge function que o front invoca** — um agregador como `customer-success-360`
   entrega dezenas de tabelas sem que o nome delas apareça no front;
3. leitura por **função ou view do banco** que o front usa por RPC.

Pular o passo 2 ou o 3 produz falso positivo em série: `support_tickets`, `qbr_schedule` e
`expansion_opportunities` parecem órfãs e têm aba própria na CS 360; `admin-conversion-trail` parece
sem tela e a `AdminQuoteConversionsPage` já chama a mesma RPC `fn_admin_conversion_trail` direto.

### Números

| Camada                                        | Total | Sem consumidor direto | **Lacuna real de tela**                                                                                                              |
| --------------------------------------------- | ----- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Views e matviews                              | 38    | 0                     | **0**                                                                                                                                |
| RPCs com `GRANT EXECUTE ... TO authenticated` | 337   | 59                    | **0** — as 59 são função de trigger (`tg_*`, `handle_*`, `set_updated_at`, `bloquear_*`, `recusar_*`), não funcionalidade de usuário |
| Tabelas de `public`                           | 437   | 38                    | **3**                                                                                                                                |
| Edge functions                                | 190   | 35                    | **0** — as 35 são cron, webhook de entrada ou dispatcher                                                                             |

### As 3 lacunas reais e onde foram resolvidas

| Tabela                             | O que estava invisível                                                                                                                                                                                           | PR                                |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `calendario_feriado`               | Base de dias não úteis de `eh_dia_util`, `dias_uteis_somar/subtrair/entre`, `prazo_politica_avaliar` e `pedido_prazo_registrar`. Só o seed da migration `20261230140000` cadastrava feriado, e ele acaba em 2027 | #1573 (**aberta**: tem migration) |
| `comercial_excecao_historico`      | Trilha append-only gravada pelo trigger `trg_comercial_excecao_historico`; a policy de SELECT já liberava a leitura e nenhuma tela lia                                                                           | #1575                             |
| `winloss_webhook_dispatch_metrics` | Detector de falha silenciosa do broadcast (`broadcast_no_subscribers`); o comentário do dispatcher diz que persiste a métrica "so admins can alert on it without scraping logs"                                  | #1576                             |

### Tabelas sem consumidor direto que **não** são lacuna

Infraestrutura por projeto, sem tela por desenho: `ai_narrative_cache`, `geocode_cache`,
`edge_job_locks`, `webhook_inbound_dedupe`, `webauthn_challenges`, `sms_verification_codes`,
`integration_secret_refs`, `outbox_entregas`, `report_embed_rate`, `maintenance_log`,
`evento_inbox`, `evento_publicacao_falha`, `committee_extraction_runs`, `daily_challenge_rotations`,
`product_usage_summary`, `push_subscriptions`, `csp_violation_reports`, `error_log_alerts`,
`data_retention_policies`, `approval_decisions`, `follow_up_notifications`, `quote_items`,
`supplier_order_items`, `sequence_step_assignments`, `sequence_step_executions`,
`comercial_alcada_desconto_historico`, `account_activities`, `person_intelligence`,
`competitors_pricing`, `coaching_skill_benchmarks`, `pipeline_inspection_snapshots`,
`semantic_index`, `sales_territories`, `sales_outbox`, `buying_signals`, `expansion_opportunities`,
`csat_ces_surveys`, `support_tickets`, `qbr_schedule`.
Cada uma chega à UI por agregador, por RPC ou é interna — nenhuma foi deletada, renomeada ou
refatorada.

### Achados registrados, não consertados (AGENTS.md §2.6)

1. **Exceção de frete não tem fila em tela nenhuma.** `useExcecoes` aceita `'frete' | 'prazo'` e só
   `src/pages/PoliticaPrazo.tsx:194` a chama, com `'prazo'`. Exceção com `tipo = 'frete'` é gravada e
   fica sem decisor.
2. **59 funções de trigger são `EXECUTE`-áveis por `authenticated`.** A PR #1566 fechou essa família
   para `anon`; para `authenticated` continua aberta. São funções de gatilho, não API.
3. **`scripts/check-data-layer.mjs` sai com código 1 no próprio `main`** (confirmado com `git stash`),
   com 8 entradas obsoletas de baseline e violações em arquivos antigos.

### NÃO VERIFICADO

**Nenhuma consulta ao banco oficial foi feita nesta sessão.** `POST
api.supabase.com/v1/projects/usyxfpqlsspldubptrdl/database/query` e **todas** as tools do gateway MCP
responderam `401 Invalid access token` (o gateway é proxy da Management API e o token dele venceu);
`supabase_functions_list` responde `"Listing requires sbp_... token"`. Consequências:

- a identidade do banco **não** foi confirmada pela query das 5 tabelas do AGENTS.md §7;
- os números acima descrevem `supabase/schema.sql`, que é retrato do banco mas não é o banco;
- `supabase/schema.sql` da PR #1573 foi editado à mão, porque `npm run schema:regen` exige
  `SUPABASE_ACCESS_TOKEN`;
- a contagem de 190 edge functions no repo diverge das **176** que o AGENTS.md §7 registra como
  medidas em 2026-12-02; qual das duas corresponde ao que está deployado **não foi verificado**.
