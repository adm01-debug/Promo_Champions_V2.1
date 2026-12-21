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
| Alcançáveis a partir de `src/main.tsx`    | 2250 (corrigido em 17/12/2026 — ver nota)                                   |
| Testes e stories                          | 497                                                                         |
| **Órfãos de arquivo (com export)**        | **7**                                                                       |
| — categoria A (feature perdida)           | 0 — os 2 do Bitrix24 viraram C em 17/12/2026 (ver decisão abaixo)           |
| — categoria C (sistema que saiu)          | 0 — os 2 do Bitrix24 foram **apagados** em 21/12/2026 (ver decisão abaixo)  |
| — categoria D (intencional)               | 5 (utilitários de teste em `src/test/`)                                     |
| Exports sem nenhum consumidor de produção | 283, dos quais 168 só são usados por teste                                  |
| — componentes `.tsx` nessa lista          | 8 (4 são subcomponentes usados dentro do próprio arquivo)                   |
| — hooks nessa lista                       | 14 (12 são variante de um export irmão que está vivo)                       |

> **Correção de 17/12/2026.** A primeira versão desta tabela dizia 2256 alcançáveis, e os números não
> fechavam: 2256 + 497 + 7 = 2760, três a mais que o total. O scanner contava o tamanho inteiro do
> grafo, que inclui 3 arquivos fora de `src/` (`supabase/functions/_shared/business-date.ts`,
> `motivos-de-perda.ts`, `winloss-contract.ts`) e 3 arquivos que não são `.ts`/`.tsx`
> (`src/config/role-permissions.json`, `src/index.css`, `src/styles/winloss-print.css`). Contando só
> `.ts`/`.tsx` dentro de `src/`, a partição fecha: **2250 alcançáveis + 497 testes + 10 inalcançáveis
> não-teste = 2757**. Dos 10, sete têm `export` de módulo (os órfãos da tabela abaixo) e três não:
> `src/test/setup.ts` e `src/vite-env.d.ts` não têm nenhum `export`, e `src/global.d.ts` só tem
> `export` dentro de blocos `declare module`, que não é export do arquivo.

O número de órfãos de arquivo é baixo porque o gate `no-orphans` do `.dependency-cruiser.cjs:28` já
bloqueia esse caso no CI. Ele **não** pega três situações, que são onde os achados moram:

1. arquivo importado por `lazyPages.ts` cujo export lazy nunca entra num `<Route>`;
2. export individual sem consumidor dentro de um arquivo que, no conjunto, é importado;
3. **a maior delas:** a ferramenta só acusa módulo com zero arestas nos **dois** sentidos. Qualquer
   arquivo com zero importadores que importe qualquer coisa passa limpo — e essa é a forma normal de
   um componente ou hook morto.

### Órfãos de arquivo — tabela completa

| Arquivo                                       | Cat. | Evidência                                                                                                                                                                                                                                                                                                | Destino                                      |
| --------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| ~~`src/pages/Bitrix24.tsx`~~ (apagado 21/12/2026) | C  | importado só por `src/routes/lazyPages.ts:284`; nenhum `<Route>` renderizava `Bitrix24`; `/bitrix24` e `/bitrix24/*` eram `Navigate` para `/admin/conexoes`; o link "Abrir página completa do Bitrix24" em `src/components/admin/connections/Bitrix24Tab.tsx:96` voltava para a própria tela de Conexões | **BLOQUEADO** — ver "Decisão do dono" abaixo |
| ~~`src/components/bitrix/BitrixSyncHistory.tsx`~~ (apagado 21/12/2026) | C | ilha: importado só por `src/pages/Bitrix24.tsx:28`                                                                                                                                                                                                                                                       | **BLOQUEADO** — mesmo item                   |
| `src/test/consoleGuard.ts`                    | D    | importado por 13 `*.test.*` e por `src/test/setup.ts`                                                                                                                                                                                                                                                    | relatório                                    |
| `src/test/factories.ts`                       | D    | importado por 5 `*.test.*`                                                                                                                                                                                                                                                                               | relatório                                    |
| `src/test/g3Render.tsx`                       | D    | importado por 14 `*.test.*`                                                                                                                                                                                                                                                                              | relatório                                    |
| `src/test/g3SupabaseFake.ts`                  | D    | importado por 14 `*.test.*`                                                                                                                                                                                                                                                                              | relatório                                    |
| `src/test/supabaseTabelasMock.ts`             | D    | importado por 7 `*.test.*`                                                                                                                                                                                                                                                                               | relatório                                    |

### Exports sem consumidor que valem registro

| Export                                                                                                        | Cat. | Evidência                                                                                                                                                                              | Destino                            |
| ------------------------------------------------------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `useAlcadaDesconto.ts#useAvaliarDescontoVendedor` (`:286`)                                                    | A    | `grep -rn useAvaliarDescontoVendedor src/` só devolvia a declaração; a RPC `comercial_desconto_avaliar_vendedor` existe (`supabase/schema.sql:15459`, migration `20261230170000:1049`) | **PR #1569 aberta** — não mergeada |
| `useCommissionRate.ts#useCommissionRates` (`:41`)                                                             | B    | variante em lote; a viva é `useCommissionRate` em `src/pages/VendedorDashboard.tsx:243`                                                                                                | relatório                          |
| `useOrderTracking.ts#useOrderTrackingDetail` (`:96`)                                                          | B    | as telas de detalhe usam `useOrder`/`useOrderNps` (`src/pages/OrderDetailPage.tsx:8`, `src/pages/AcompanhamentoPedidoDetalhe.tsx:13-14`)                                               | relatório                          |
| `useDealProbability.ts#useDealProbability`                                                                    | B    | `src/components/pipeline/PipelineBoard.tsx:30` usa o plural `useDealProbabilities`                                                                                                     | relatório                          |
| `useEmailEngagementScore.ts#useEmailEngagementScore`                                                          | B    | as telas usam `useEmailEngagementLeaderboard` e `useEmailEngagementScoreHistory` (`EngagementScoreTrendCard.tsx:25-30`)                                                                | relatório                          |
| `useLeadRouting.ts#useLeadRouting` (`:67`)                                                                    | B    | `AutoRouteDialog.tsx:22-27` usa os outros 4 exports do mesmo arquivo                                                                                                                   | relatório                          |
| `XPHistoryTimeline.tsx#XPHistoryCompact` (`:210`)                                                             | C    | **resolvido em 2026-12-18**: ligado na barra lateral do Perfil Gamer (`src/pages/GamifiedProfilePage.tsx`), com teste em `GamifiedProfilePage.test.tsx`                                | ligado na UI                       |
| `ABCMatrixShift.tsx#ABCMatrixShift`, `AtRiskDealsFromPatterns.tsx#AtRiskPatternsCatalog` e `#AtRiskDealsList` | D    | subcomponentes usados dentro do próprio arquivo (`ABCMatrixShift.tsx:165`, `AtRiskDealsFromPatterns.tsx:578` e `:597`)                                                                 | relatório                          |
| `src/components/ui/toggle.tsx#Toggle`                                                                         | D    | primitivo do shadcn/ui                                                                                                                                                                 | relatório                          |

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
- `src/pages/Bitrix24.tsx`, `src/components/bitrix/BitrixSyncHistory.tsx`, `src/hooks/useBitrix24.ts`,
  `src/components/admin/connections/Bitrix24Tab.tsx` e as edge functions `bitrix24-oauth`/`bitrix24-sync`
  **foram apagados em 21/12/2026** (categoria C — sistema que saiu do ecossistema).
- O Bitrix24 saiu dos documentos de planejamento vivo (`PENDENCIAS.md`, `pendencias/_ordem.md`,
  `pendencias/backlog-verificado.md`, `RUNBOOK.md`, `GAPS_CLASSE_MUNDIAL.md`,
  `agentes/mapa-do-sistema.md`, `FAQ_TROUBLESHOOTING.md`, `runbooks/bitrix24.md`).
- Fica aberto, e virou o item nº 1 de `PENDENCIAS.md`: o `bitrix24-sync` era o **único** escritor
  automático de `icp_data` (`index.ts:407`, `:460`) e a única edge function com `insert`/`upsert` em
  `sales` vinda de fora. Nenhum documento do repositório nomeia o sistema que assume isso.

### Revisão adversarial de 17/12/2026 — o que a varredura tinha deixado passar

Depois de fechar a varredura, 13 auditores foram postos para tentar derrubar cada afirmação deste
documento. Cada achado abaixo foi reconferido por comando próprio antes de entrar aqui.

**1. Quatro órfãos fora de `src/`, que o escopo da varredura não cobria.** Em
`supabase/functions/_shared/promo-tarefas/`: `api.ts`, `inbox.ts` e `banco.ts` não têm nenhum
importador em `supabase/`, `src/` ou `scripts/`; `chaveNegocio.ts` é citado só pelo próprio teste e
por um **comentário** de migration (`20270101000000_promo_eventos_receptor.sql:84`), o que não é uso.

**2. Painel vivo no papel, morto na prática: `CircuitBreakerDashboard`.** Ele é montado em duas
páginas roteadas (`src/pages/AdminDashboard.tsx:175` e `src/pages/Configuracoes.tsx:396`), mas o
registro de circuitos em memória só é alimentado por `withCircuitBreaker`, chamado num único ponto:
`src/hooks/useRetryMutation.ts:180`, dentro de `if (circuitBreaker?.enabled && circuitBreaker.name)`.
Nenhum chamador em `src/` passa `circuitBreaker` para `useRetryMutation` — `grep -rn circuitBreaker src`
fora dos próprios arquivos do subsistema não devolve nada. A seção de circuitos ativos, portanto, só
pode mostrar o estado vazio. Ligar isso é decisão de arquitetura, não lacuna de fiação.

**3. Este tipo de caso é o ponto cego nº 3 do `no-orphans`** descrito acima: `useCircuitBreaker.ts`
tem zero importadores de produção, mas importa `circuitBreakerUtils`, então a ferramenta não o acusa.

### NÃO VERIFICADO

- **Consulta ao vivo no banco oficial.** `POST api.supabase.com/v1/projects/usyxfpqlsspldubptrdl/database/query`
  e o gateway MCP responderam `401 Invalid access token` nesta sessão. Toda conferência de tabela, RPC,
  grant e RLS foi feita em `supabase/schema.sql` e nas migrations versionadas, não por query.
- **Commit/PR de origem de cada órfão.** O clone desta sessão é raso: `.git/shallow` corta em
  `30d2228`, então `git log` por arquivo não alcança a criação. (Correção de 17/12/2026: a primeira
  versão disse "profundidade 50, `git log --oneline | wc -l` = 50"; a contagem real é 57 no HEAD e 53
  em `origin/main`, e quem define o corte é o `.git/shallow`, não o número de commits.)
- **`cadastros-nav-items`**, citado como o padrão do problema, **não existe neste repositório**
  (`find src -iname "*nav*item*"` devolve um único arquivo, `src/components/navigation/NavItem.tsx`,
  que é consumido. Correção de 17/12/2026: a primeira versão listou também
  `src/components/layout/sidebar/sidebarMenuData.ts`, que não casa com esse padrão de busca — é
  consumido, mas não saiu desse `find`.)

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
