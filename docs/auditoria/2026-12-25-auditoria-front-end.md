# Auditoria front-end — 2026-12-25

Varredura de `src/`, `index.html`, `vite.config.ts`, `vercel.json` e da superfície de Edge
Functions. Todo achado aponta `arquivo:linha` lido nesta sessão; o que não foi medido está
marcado como **NÃO VERIFICADO**, com o motivo.

Nada abaixo foi corrigido: esta auditoria é diagnóstico. A única mudança de código da
sessão está na PR dos contratos de entrada (formato único de erro 422 e censo de validação
dos endpoints abertos).

---

## 1. Críticos — número errado na tela, sem aviso

### 1.1 Comissão volta a mostrar o dobro em qualquer falha da RPC

`src/hooks/sales/useSalespeople.ts:132` · `src/hooks/dashboard/useGoalsDashboard.ts:95` ·
`src/hooks/bi/useBICloser.ts:183` · `src/services/biService.ts:321`

As quatro chamadas são `const { data: taxasDoBanco } = await supabase.rpc(...)`, sem
`error`. O fallback `taxaPorVendedor.get(sp.id) ?? Number(sp.commission_rate)` não
distingue "não há regra ativa" (null legítimo) de "a RPC falhou": erro → `data` null →
volta para `salespeople.commission_rate`.

É o bug que os comentários dessas mesmas linhas dizem ter sido corrigido (Etapa 042 /
A-122: "o vendedor via o dobro do que recebia"). Ele volta sozinho em qualquer falha
transitória.

```ts
const { data: taxasDoBanco, error: erroTaxas } = await supabase.rpc(
  'fn_commission_rates_for_salespeople',
  { p_ids: idsDosVendedores }
);
if (erroTaxas) throw erroTaxas; // null = sem regra; erro != sem regra
```

### 1.2 Falha de leitura vira "R$ 0" no BI e nas metas

`src/hooks/useVendasMacro.ts:54` · `src/hooks/bi/useBICloser.ts:177` ·
`src/hooks/useMicroGoals.ts:48-50` — **57 ocorrências** do padrão
`const x = xRes.data || []` sem `if (error) throw`, em 10+ hooks (`useBISDR`,
`useTrendsData`, `useSelfBenchmark`, `useWeightedForecast`, `useSDRMetrics`,
`useCompetencyData`, `sales/useSalesInsights:90`, `useProgressiveGoals:67`).
`grep -n error` em `useBICloser.ts` e `useVendasMacro.ts` retorna zero linhas.

A query resolve como sucesso mesmo quando o Postgres ou o RLS recusa. `isError` nunca fica
`true`, então nenhum consumidor consegue reagir: BI, metas e macro de vendas mostram zero
como se o mês estivesse vazio.

O helper já existe no repo e só não foi propagado — `src/utils/bi-helpers.ts:45`, aplicado
em `useWeeklyComparison.ts:147` e `biService.ts:84`:

```ts
import { primeiroErroDeConsulta } from '@/utils/bi-helpers';
const erro = primeiroErroDeConsulta([salesRes, salespeopleRes]);
if (erro) throw erro;
```

### 1.3 Funil esconde negócios em silêncio a partir de mil

`src/hooks/usePipeline.ts:118-128` — `.select('*').is('deleted_at', null)` sem `.limit()`,
sem `.range()` e sem o helper `fetchAllRows` (`src/lib/supabase/fetchAllRows.ts:1-12`, que
existe exatamente para isso). O PostgREST corta a resposta em ~1000 linhas sem erro.
Renderizado card a card em `src/components/pipeline/PipelineColumn.tsx:172`, sem janela
virtual (só 2 de 2.844 arquivos de `src/` usam `react-window`).

Passando de mil negócios o quadro fica incompleto sem nenhum aviso — decisão comercial em
cima de funil que não mostra tudo.

---

## 2. Altos — "não tem nada" quando na verdade quebrou

| Tela                    | Onde                                                                                                | O que acontece                                                                                                  |
| ----------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Vendas                  | `src/pages/Vendas.tsx:83,91,246-256`                                                                | só lê `data`/`isLoading`; erro cai no mesmo ramo do catálogo vazio e o cabeçalho ainda anuncia "0 DEALS ATIVOS" |
| Relatório de vendas     | `src/pages/SalesReportPage.tsx:35,111`                                                              | `isLoading \|\| !data` mantém o esqueleto para sempre quando a query falha: carrega "eternamente"               |
| Funil (kanban)          | `src/components/pipeline/PipelineBoard.tsx:70,79` · `src/pages/Pipeline.tsx:17`                     | sete colunas vazias; o hook faz `throw` certo em `usePipeline.ts:128`, mas ninguém lê `isError`                 |
| Conversões de orçamento | `src/pages/admin/AdminQuoteConversionsPage.tsx:369`                                                 | trata `isLoading` (:352) e não `isError`; tabela só com cabeçalho                                               |
| Geral                   | **408** destructurings `const { data } = useXxx()` em `.tsx` sem nenhuma menção a `error`/`isError` | falha de rede/RLS indistinguível de "não há registros" em quase todo o app                                      |

O antipadrão está documentado no próprio `src/App.tsx:38-46` e corrigido em
`src/pages/Index.tsx:160` e `src/components/activities/ActivityStats.tsx:20` — o padrão
existe, só não foi aplicado.

### 2.1 ErrorBoundary trava o app inteiro depois de um erro

`src/routes/AppRoutes.tsx:272` + `src/components/errors/ErrorBoundary.tsx:34-47` (sem
`componentDidUpdate` nem `resetKeys`). O boundary é montado fora do `<Routes>` e guarda
`hasError: true` em estado próprio; a navegação não o remonta. Depois de um crash em uma
tela, clicar em qualquer item do menu continua mostrando "algo deu errado" — só recarregar
resolve.

```tsx
componentDidUpdate(prev: Props): void {
  if (this.state.hasError && prev.resetKey !== this.props.resetKey) {
    this.setState({ hasError: false, error: null, errorInfo: null });
  }
}
// AppRoutes.tsx:272
<ErrorBoundary resetKey={pathname}>
```

### 2.2 Rota sem guarda entrega painéis de webhook a qualquer autenticado

`src/routes/AppRoutes.tsx:772-775` — `/win-loss-intelligence` não tem wrapper de papel,
enquanto `/webhooks` é `<Manager>` (`:574-581`) e `/admin/webhooks-dead-letters` é
`<Admin>` (`:1220-1227`). A aba renderiza `WebhookSubscriptionsPanel` (cria e remove
assinaturas: `src/components/win-loss/WebhookSubscriptionsPanel.tsx:127,182`) e
`WebhookDeadLetterPanel` (replay e arquivamento: `:71,272`).

### 2.3 Gestor nunca encontra "Alçada de desconto" no menu

`src/routes/routeAccess.ts:11-12` tem `'/admin'` em `adminOnlyRoutes` e `requiredRoleFor`
casa por prefixo (`:128-139`). Como `/admin/alcada-desconto` não tem entrada própria,
resolve para `'admin'` e `filterItemsByAccess` remove o item
(`src/components/layout/sidebar/sidebarMenuData.ts:114`) — mas a rota autoriza gestor
(`AppRoutes.tsx:1180-1187`, `<ComercialApprover>`). O teste de paridade não pega porque
`guardedRoutes()` só classifica `</Admin>` e `</Manager>`
(`src/routes/routeAccess.test.ts:46-47`). Correção: `'/admin/alcada-desconto'` em
`managerOnlyRoutes` (prefixo mais longo vence).

### 2.4 URL do banco em `href` sem validar esquema

7 âncoras com URL crua: `src/components/competitive/FeatureComparison.tsx:141`
(`battleCard.file_url`), `src/pages/AccountDetail.tsx:80`,
`src/pages/AccountBasedSelling.tsx:588`,
`src/components/conversational/BattleCardSuggestion.tsx:71`,
`CallTriggerSuggestions.tsx:75`, `src/components/sdr/RecentProspects.tsx:308`,
`src/pages/AssinaturaDigital.tsx:376`. A escrita é campo de texto livre sem validação:
`src/components/enablement/SalesEnablementHub.tsx:351-354`.

React não bloqueia `javascript:` em `href` (só avisa em dev). O helper já existe —
`isSafeExternalHttpUrl` em `src/lib/safeNavigation.ts:30` — e só é usado em
`src/components/navigation/PreloadLink.tsx:103`. Quem grava `file_url`/`website` (admin,
import, enriquecimento) deixa um link armado; quem clicar executa script na própria sessão.

### 2.5 Acessibilidade: 358 campos e 37 botões sem nome

| Achado                                 | Total                                        | Exemplos                                                                                                                     |
| -------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `Input`/`Textarea` sem label associado | **358** (452 de 721 `<Label>` sem `htmlFor`) | `src/components/auth/AuthFormCard.tsx:161` (código MFA), `race/StartSeasonDialog.tsx:105`, `admin/connections/McpTab.tsx:51` |
| Botão só de ícone sem nome             | **37**                                       | `src/pages/Clientes.tsx:242` (`Trash2` = excluir cliente), `src/pages/CommissionRules.tsx:201,209`                           |
| `Switch` sem nome                      | **58**                                       | `admin/connections/ConnectionsOverviewTable.tsx:142` (liga/desliga integração), `pages/FeatureFlagsAdmin.tsx:267`            |
| `DialogContent` sem título             | 2                                            | `src/components/ui/command.tsx:28-31` (a busca global ⌘K), `purchase-intelligence/ClientPurchaseHistory.tsx:367`             |

Quem usa leitor de tela abre o atalho principal de navegação e ouve só "dialog"; na lista
de clientes ouve "botão" quatro vezes por linha, e um deles apaga o cliente.

**NÃO VERIFICADO:** `npm run a11y:sweep` não rodou nesta sessão. Os 10 testes falharam
antes do axe: `browserType.launch: Executable doesn't exist at /opt/pw-browsers/chromium_headless_shell-1259/...`,
e `npx playwright install chromium` foi recusado pela rede (`cdn.playwright.dev:443 — HTTP 403`).
Além disso 8 das 10 rotas de `tests/a11y/routes.ts` são `requiresAuth: true` e seriam
puladas sem `LOVABLE_BROWSER_AUTH_STATUS=injected`: o piso de `a11y-baseline.json` cobre só
`auth-login: 0` e `not-found: 0` (medido em 2026-12-07). **É por isso que nenhum dos
achados acima aparece em CI.**

---

## 3. Performance — medido no build, não estimado

`npx vite build` → exit 0, `✓ built in 5.09s`, aviso `Some chunks are larger than 800 kB`.
Tamanhos gzip medidos com `gzip -9 -c <arquivo> | wc -c`.

### 3.1 42,5% do chunk eager é dependência de rota lazy

`vite.config.ts:315` (`return 'vendor'`) + regras de `:234-248`. As regras casam só o nome
da lib-raiz, então a dependência transitiva cai no catch-all eager.
`dist/assets/vendor-7HtchuMo.js` = 1.018.993 B / **325.844 B gzip**, único JS com
`modulepreload` no `index.html`. Dos 2.241 KB, **953 KB só servem a rotas lazy**:

- cadeia do jspdf 502 KB (`canvg` 138,2 + `core-js` 125,2 + `pako` 90,7 + `dompurify` 68,5 + `svg-pathdata` 23,7 + `fast-png` 22,4 + `fflate` 11,5 + `stackblur-canvas` 9,4 + `rgbcolor` 7,1)
- runtime do framer-motion 271 KB (`motion-dom` 266,1 + `motion-utils` 5,3 — enquanto `vendor-motion` tem 51 KB)
- cadeia do recharts 130 KB (`es-toolkit` 41,0 + `@reduxjs/toolkit` 27,2 + `decimal.js-light` 24,8 + `immer` 20,1 + `reselect` 5,7 + `eventemitter3` 5,4 + `react-redux` 5,2)
- `qrcode` 50 KB

Confirmado por string no arquivo real: `Canvg`, `DOMPurify`, `invalid distance too far back`
(pako), `__core-js_shared__`, `Minified Redux error`. ≈138 KB comprimidos baixados e
analisados antes do primeiro pixel, em toda primeira visita, e repetidos no precache do SW.

A correção casa a cadeia em vez do nome-raiz, respeitando o invariante documentado em
`vite.config.ts:220-228` (não separar React/Radix do `vendor`, que já quebrou o boot).

### 3.2 Arena de corrida no caminho crítico de quem abre o login

`dist/assets/App-Dyvzfwpk.js` = 472.934 B / 127.560 B gzip; `/src/components/race` responde
por 376,5 KB de 775 KB e `/src/hooks/race` por 50,5 KB — **55,1%**. Sete rotas lazy
compartilham os mesmos componentes (`src/routes/lazyPages.ts:239-251`), então o bundler
içou o comum para o ancestral comum, que é o `App` — carregado por `import('./App')` em
`src/main.tsx:23` em toda navegação inicial, inclusive `/auth`. `manualChunks` devolve
`undefined` para tudo fora de `node_modules` (`vite.config.ts:219`), então nada segura
isso. Correção: 2 linhas.

### 3.3 Funil paga 144 KB gzip de recharts por um sparkline decorativo

`src/components/pipeline/DealCard.tsx:43` importa `Sparkline` estaticamente →
`src/components/pipeline/Sparkline.tsx:1` importa `LineChart, Line, ResponsiveContainer` de
recharts. `dist/assets/Pipeline-CqOdexda.js` traz `vendor-charts-PrE6iw8J.js` como import
estático: 555.874 B / **144.211 B gzip**. A tela mais usada do CRM espera por uma
biblioteca inteira de gráficos para desenhar três linhas de alguns pixels.

### 3.4 CSS de 682 KB bloqueante com três `@import` remotos em série

`dist/assets/index-B6JoEEYk.css` = 681.857 B / 66.951 B gzip. `src/index.css:1-6` tem três
`@import url('https://fonts.googleapis.com/...')` que **sobrevivem no CSS compilado**
(`head -c 700` no arquivo de saída começa com eles), e `index.html:75` já pede as mesmas
quatro famílias num `<link>`. Um `@import` remoto só é descoberto depois do download dos
682 KB: são três folhas bloqueantes em série, não em paralelo. Correção: apagar as 6
primeiras linhas de `src/index.css`.

### 3.5 Outros, medidos

- `public/icon-192.png` é **512×512 com 140.807 B** (`file` + `stat`), declarado como `192x192` em `vite.config.ts:75` e em `public/manifest.json`, e usado como `apple-touch-icon` em `index.html:24`. Precache do SW: `22 entries (1977.34 KiB)`.
- Dois manifests em `dist/`: `public/manifest.json` ("Circuito de Vencedores", `#0ea5e9`) é o referenciado; o gerado `manifest.webmanifest` ("Promo Champions", `#0f172a`, `lang: "en"`) não é referenciado por ninguém; e `index.html:30` declara `theme-color: #7c3aed`. Três nomes, três cores, idioma errado.
- `src/App.tsx:23` importa `PerformanceMonitor` estaticamente (15,6 KB no chunk `App`) e o portão `DevOnly` é de runtime. O padrão certo está duas linhas adiante do mesmo problema: `src/components/templates/MainLayout.tsx:60-62` usa `lazy()`.
- `src/routes/AppRoutes.tsx:273` usa `<Suspense fallback={null}>` no boundary interno, que é o que atende cada troca de rota; o `SmartSkeleton` do boundary externo (`:244`) só aparece no primeiro carregamento. Em rede lenta a tela some ao clicar no menu.
- Há uma foto pessoal de 253 KB em `public/avatars/` sem nenhuma referência em `src/`, publicada mesmo assim no domínio de produção. Tratada fora deste relatório por ser dado pessoal.
- `public/sw.js` (1,8 KB) é copiado para `dist/` mas ninguém o registra (`public/register-sw.js:18` registra `/pwa-sw.js`) — um navegador com registro antigo ainda pode acordá-lo.
- `index.html:8` e `:17` repetem `<meta name="app-version">`.

---

## 4. Responsividade

- `src/components/sales/SaleHUDCard.tsx:73,103,132` (`min-w-[300px]`, `250px`, `180px`) dentro de card com `overflow-hidden` (`:67`), em página com `p-6` sem redução mobile (`src/pages/Vendas.tsx:116`). A 375px sobram 287px de conteúdo: nome e ID do cliente são cortados, não rolam.
- Popover com largura fixa acima da viewport: `src/components/bi/ClientSelector.tsx:46` (`w-[400px]`), `predictive/PredictiveIntelligenceDashboard.tsx:346` (`420px`), `engagement/BulkComposer/BulkDraftRow.tsx:84` (`420px`); o primitivo não tem teto (`src/components/ui/popover.tsx:20`).
- 6 `TabsList` com 4+ colunas sem prefixo responsivo: `src/pages/SecurityDashboard.tsx:276`, `admin/task-console/TaskConsoleHub.tsx:30`, `predictive/PredictiveIntelligenceDashboard.tsx:183`. `TabsTrigger` tem `whitespace-nowrap` (`src/components/ui/tabs.tsx:30`): a 360px cada rótulo tem ~42px e vaza por cima do vizinho, sem scroll.

Verificado e limpo: `src/components/ui/table.tsx:7` já envolve toda `<Table>` em
`overflow-auto`, e os heatmaps largos têm contêiner com scroll horizontal.

---

## 5. Segurança no front

- **CSP só reporta.** `vercel.json:22` e `:71` usam `Content-Security-Policy-Report-Only`; a que bloqueia é a `<meta>` de `index.html:89`, e `<meta>` ignora `frame-ancestors`. O bloco `"source": "/embed/(.*)"` (`vercel.json:56`) não tem `X-Frame-Options` nem CSP própria, e `/embed/report/:token` é rota pública sem auth (`src/routes/AppRoutes.tsx:251`). Relatório com token vazado pode ser enquadrado em site de terceiros.
- `window.open` com valor cru do banco e sem `noopener`: `src/components/cadences/TodaysCadenceTasks.tsx:475` (`client_linkedin`), `:459`; 4 dos 11 `window.open` de `src/` sem `noopener` (reverse tabnabbing).
- `prompt()` nativo para gravar cargos de feature flag: `src/pages/FeatureFlagsAdmin.tsx:239`, sem validar contra os cargos existentes — grava cargo inexistente e tira o acesso de todo mundo à flag, em silêncio.
- Escrita liberada só por checagem de papel no front: `src/components/competitive/PrizeWheel.tsx:140` (`isAdmin &&`) → `GerenciarPremios.tsx:115,118,124`. **O par no backend (RLS) não foi verificado** — os vizinhos documentam a policy em comentário (`enablement/SalesEnablementHub.tsx:418`, `semantic/ReindexEntityButton.tsx:16-17`), aqui não há.

Verificado e limpo: nenhum token escrito à mão em `localStorage` (só o `storage: localStorage`
padrão do `supabase-js` em `src/integrations/supabase/client.ts:11`); nenhum `eval`/
`new Function`/`innerHTML =`/`document.write` em `src/`; o único `postMessage`
(`src/lib/swUpdater.ts:119`) é de saída para o service worker e não há listener de
`message`; os 3 `dangerouslySetInnerHTML` (`ui/chart.tsx:80`,
`activities/DailyActivityRanking.tsx:373`, `pages/MetasAtividades.tsx:159`) só injetam CSS
estático; nenhum segredo literal em `src/` além da publishable key, pública por design
(`src/integrations/supabase/env.ts:12`).

---

## 6. Custo de banco e requisição

- `select('*')` sem `limit` em tabela que cresce: **10 ocorrências** — `usePipeline.ts:119`, `useReportData.ts:47`, `useMultiplePipelines.ts:94`, `useLeadSourceAnalysis.ts:73`, `notifications/useAlerts.ts:36`, `activities/useActivities.ts:120,125`, `crm/useClientPortfolio.ts:199`, `services/clientService.ts:50`, `useLeadRouting.ts:136`.
- `useActivityStats` baixa a tabela `activities` inteira **duas vezes só para contar** (`activities/useActivities.ts:118-131`), e três componentes montam o hook ao mesmo tempo (`ActivityStats.tsx:20`, `ActivityEffectiveness.tsx:14`, `ActivityChannelEffectiveness.tsx:10`). A contagem deveria ser `select('id', { count: 'exact', head: true })`.
- Polling de 60 s em hook montado em toda rota: `useUnreadNotificationsCount.ts:95` e `cadences/useTodaysQuoteCadenceTasks.ts:69`, ambos na `DesktopTopBar.tsx:77-78`. **59 hooks** com `refetchInterval` ≤ 120 s, 34 deles em ≤ 60 s. ≈4 requisições por minuto por usuário logado, 24/7, só para o badge.
- N+1 real em 8 casos de 21 ocorrências de `map(async)`: `useLeadRouting.ts:126-139` (2 queries por vendedor), `security/useAdminSeguranca.ts:312-315` (1 RPC por usuário), `conversational/useCompetitorsRegistry.ts:76-81`.
- `useMutation` que grava e não invalida nada: 9 arquivos, entre eles `admin/useJsonbPiiScan.ts:119-121` (anonimização de PII — o admin roda e as telas seguem mostrando o dado antigo) e `race/useRacePreferencesSync.ts:47-54`.
- Bônus: `useAutoAwardBonuses.ts:46` chama `award_bonus_if_eligible` sem destructuring nenhum e marca `dispatched.current.add(key)` **antes** (`:43`) — RPC falha, erro é descartado, chave fica no `Set` e a tentativa não se repete.
- Perda em massa faz um `UPDATE` por deal, sequencial: `useRegistrarPerda.ts:59-76`.

**NÃO VERIFICADO:** o tamanho real das tabelas `sales` e `activities`, que daria a dimensão
exata desses custos. Os dois canais de SQL falharam nesta sessão — o gateway MCP e
`POST https://api.supabase.com/v1/projects/usyxfpqlsspldubptrdl/database/query` responderam
`Invalid access token` (401). Não foi possível nem rodar a query de identidade do banco que
o AGENTS.md §7 exige. Todos os números acima vêm de código e de build, não do banco.

---

## 7. Edge Functions — censo da validação de entrada

Medido função por função, em `index.ts`, e registrado em
`supabase/functions/_shared/contract-registry.ts` (`VALIDACAO_FORA_DO_REGISTRO`) com
`arquivo:linha`:

| Estado                  | Qtd | O que significa                                                       |
| ----------------------- | --- | --------------------------------------------------------------------- |
| contrato declarado      | 20  | entrada de parceiro, com schema Zod e versão (`CONTRATOS_DE_ENTRADA`) |
| `recusa_400`            | 43  | corpo errado é recusado com 4xx e campo apontado                      |
| `recusa_fora_do_padrao` | 4   | recusa existe mas sai como 500 ou 200                                 |
| `sem_recusa`            | 9   | nenhum caminho recusa o corpo: todo campo cai em default              |

**Recusa fora do padrão:** `broadcast-sale-notification/index.ts:74`,
`send-alert-notifications/index.ts:455` e `extract-coaching-actions/index.ts:58` recusam por
`throw`, que o catch geral transforma em **500** — o emissor não distingue "conserte o
payload" de "o servidor quebrou". `behavioral-analysis/index.ts:80` responde **200**
`{error, skipped:true}` para texto curto: o chamador não distingue sucesso de recusa.

**Sem recusa:** `analyze-stage-conversion:172`, `analyze-win-loss:194`,
`auto-enroll-cadence:76`, `create-stagnant-tasks:89`, `detect-winloss-at-risk:44`,
`email-engagement-scorer:79`, `engagement-score-recompute:66`,
`generate-executive-briefing:123`, `predictive-intelligence:104`. Em `analyze-win-loss` o
corpo inválido vira `{}` em silêncio e `title`/`description` entram no prompt da IA com
`?? ''`.

**Correção parcial já feita** (PR dos contratos): os 7 handlers que validam com
`validateWebhookPayload` passaram a recusar no mesmo envelope 422, e dois gates novos
impedem que endpoint aberto novo que lê corpo entre sem ser medido.

Outros defeitos medidos na mesma varredura, ainda abertos:

- `stress-test-contracts` está quebrado: `targetContract='v1'`/`'v2'` estoura TypeError porque `WebhookContracts.v1/v2` são sub-registros, não schemas; o catch de `_shared/webhook-validator.ts:125-133` engole e devolve 500 "Internal validation error".
- `receive-catalog-sync_test.ts` afirma que `sale_price: "39.90"` (texto) e `stock_quantity: 12.7` são válidos para `toRow`, mas o `validateNumber` do handler recusa os dois — esse corpo daria 400 em produção e nenhum teste pega.
- `external-db-bridge` não tem nenhum arquivo de teste; `filters/data/limit/offset/countMode` entram sem validação e o texto cru do erro do Postgres volta para quem chamou.
- `helpdesk-sync` responde 200 `ok:true` com 0 registros para provider desconhecido, em vez de recusar.
- `twilio-call-status` devolve `400 "Missing CallSid"` em texto puro, sem CORS nem envelope, e `parseInt`/`parseFloat` viram `NaN` e seguem para o update no banco.
- `whatsapp-inbound-webhook` e `push-subscribe` não têm arquivo de teste; `inbound-email-webhook`, `log-web-vitals` e `email-unsubscribe` têm testes que só fazem grep no código-fonte, sem exercitar payload.
- `mfa-sms-code/index.ts:52-61` valida `acao` e `codigo` e nunca os usa depois: validação sem efeito.
- `export-winloss-pdf/index.ts:166` valida `filters.salespersonIds`, `segments` e `sources` e **nunca os aplica à query**; e `filters.period` só é validado quando chega como number — `"7"` cai no default 90 sem recusar.

---

## 8. Riscos

1. **Número errado sem sinal** (1.1, 1.2, 2): o sistema é a fonte de verdade comercial e, hoje, falha de leitura e "não há dado" são a mesma tela. Comissão dobrada e BI zerado chegam ao usuário como se fossem o número certo.
2. **Funil incompleto a partir de mil negócios** (1.3): silencioso, e piora com o crescimento da base — quanto mais a empresa vende, menos confiável fica o quadro.
3. **Acessibilidade fora de qualquer piso de CI** (2.5): o gate existe, cobre 2 rotas e nunca mediu as 8 autenticadas. Os 358 campos sem rótulo não reprovam nada.
4. **Superfície de embed sem `frame-ancestors` aplicado** (5): dado de receita de cliente pode ser enquadrado fora do contexto da empresa.
5. **Custo de banco que não depende de uso** (6): ≈4 requisições por minuto por usuário logado, 24/7, independentemente de alguém estar trabalhando.
