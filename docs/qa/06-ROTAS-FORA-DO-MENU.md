# Varredura das rotas fora do menu — decisão por rota

Etapa **113** de [`04-PLANO.md`](./04-PLANO.md) · achado **A-76** · onda 4 · severidade Média.

> **Nota de método.** O plano fala em "24 rotas". A varredura de hoje encontra **55 rotas sem item de
> menu** e `inventario/estado/rotas.json` registra `urls_fora_do_menu: 43`. Os três números medem coisas
> diferentes: o inventário conta URLs declaradas, não portas de entrada. Depois de cruzar cada rota com
> os links reais em `src/` (sidebar, Acesso Rápido e links internos de tela), **apenas 1 rota está de fato
> inalcançável**. As demais ou são alcançadas por link dentro de outra tela, ou são intencionalmente
> anônimas (login, erro, link compartilhado).

## O que foi medido, e como

Fonte: `inventario/estado/rotas.json` (gerado por `scripts/inventario/gerar-rotas.mjs` a partir de
`src/routes/AppRoutes.tsx`, `src/routes/lazyPages.ts` e `sidebarMenuData.ts`).

Para cada rota sem item de menu, procurei o caminho em:

1. `src/components/layout/sidebar/sidebarMenuData.ts` (menu lateral);
2. `src/components/admin/AdminQuickLinks.tsx` (Acesso Rápido do admin);
3. todo `src/`, fora de `src/pages` e `src/routes`, para achar `navigate()`, `<Link to>` e `onClick`.

"Órfã" aqui significa **sem nenhuma dessas três portas** — não "sem item de menu". Um link dentro de
outra tela conta: o usuário chega lá clicando.

### Um erro que quase entrou no relatório

O primeiro cruzamento foi feito por busca de substring, e por isso `/` aparecia como "está no menu"
(porque `'/'` é substring de `/dashboard`). Também apareceram falsos positivos onde o caminho só era
**comparado** (`location.pathname === '/analytics/abc'`) e não **navegado**. Cruzei de novo por segmento
exato e li a linha de cada ocorrência. Um relatório que lista 24 rotas órfãs por substring teria mandado
alguém "consertar" telas que funcionam.

## Decisão por rota

### A. Alcançadas por link dentro de outra tela — **nada a fazer**

O usuário chega nelas clicando. Dar item de menu seria poluir o menu com tela de detalhe.

| Rota                          | Chega por                               |
| ----------------------------- | --------------------------------------- |
| `/acompanhamento-pedidos/:id` | lista de acompanhamento                 |
| `/engagement/abm/:accountId`  | lista de contas ABM                     |
| `/meus-pedidos/:id`           | `/meus-pedidos`                         |
| `/vendas/:id`                 | lista de vendas                         |
| `/vendedor/:id`               | ranking e feed de vitórias              |
| `/relatorios-custom/:id`      | `CustomReportWidget.tsx:80`             |
| `/contas/:id`                 | rota de compatibilidade, só redireciona |

### B. Telas de detalhe de um painel — **nada a fazer**

São a vista aprofundada de um número que já está no painel-pai. O padrão do produto é "clico no número,
vejo o detalhe", não "o detalhe vira item de menu".

| Rota                                     | Painel-pai que linka                                     |
| ---------------------------------------- | -------------------------------------------------------- |
| `/admin/alertas-churn/historico`         | `AdminAlertasChurn.tsx:206`                              |
| `/analytics/abc`                         | `ABCAnalysis.tsx:107`                                    |
| `/analytics/closing-time`                | `ClosingTimeChart.tsx:112`                               |
| `/analytics/deal-velocity`               | `DealVelocityChart.tsx:125`                              |
| `/analytics/evolution`                   | `EvolutionChart.tsx:72`                                  |
| `/analytics/objections`                  | `ObjectionsLibrary.tsx:229`                              |
| `/follow-up/audit`                       | `FollowUpHeader.tsx:50`                                  |
| `/conversational-intelligence/gravacoes` | `ConversationalIntelligenceHub.tsx:125`                  |
| `/race-arena/garage`                     | `RaceArenaHeader.tsx:131`                                |
| `/race-arena/tv`                         | menu próprio                                             |
| `/relatorios-custom`                     | `CustomReportWidget.tsx:37` ("Abrir builder")            |
| `/revenue-intelligence`                  | `CommandPalette.tsx:192` e `IntelligenceCockpit.tsx:292` |
| `/docs`                                  | `EmptyStateGuide.tsx:84`                                 |

### C. Variantes de tela que dependem do papel de quem entra — **nada a fazer**

`/race-arena/closer` e `/race-arena/sdr` renderizam o **mesmo** `RaceArenaView` com `roleType`
diferente (`RaceArenaCloser.tsx:3`, `RaceArenaSDR.tsx:3`). A pista certa já aparece em `/race-arena`,
que está no menu em três papéis (`sidebarMenuData.ts:88,102,110`). Criar item de menu para elas daria ao
vendedor um link para a pista que não é a dele.

### D. Deliberadamente anônimas — **nunca pôr no menu**

| Rota                              | Por quê                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/` e `/dashboard`                | redirecionam para a seção inicial do usuário                                                                                                                                                                                                                                                                                                              |
| `/auth`, `/reset-password`        | fora da área logada                                                                                                                                                                                                                                                                                                                                       |
| `/acesso-negado`                  | tela de recusa                                                                                                                                                                                                                                                                                                                                            |
| `*` (`NotFound`)                  | fallback                                                                                                                                                                                                                                                                                                                                                  |
| `/embed/report/:token`            | relatório enviado a terceiro por link; público de propósito                                                                                                                                                                                                                                                                                               |
| `/race-arena/spectator/:seasonId` | plateia por link                                                                                                                                                                                                                                                                                                                                          |
| `/meus-pedidos`                   | entrada por link de e-mail/pedido                                                                                                                                                                                                                                                                                                                         |
| `/bitrix24`                       | **fora do ecossistema**: decisão do dono, o Bitrix24 não faz parte dos sistemas e é **trocado pelos outros sistemas da Promo** (confirmado em 17/12/2026, quando também saiu do planejamento — ver `PENDENCIAS.md`). A rota só sobrevive por compatibilidade com links antigos; não deve ganhar entrada, e o link que a chamava saiu de `Bitrix24Tab.tsx` |

### E. A única órfã de verdade — **dar entrada no Acesso Rápido**

| Rota                     | Componente                         | Acesso         | Decisão          |
| ------------------------ | ---------------------------------- | -------------- | ---------------- |
| `/admin/regras-comissao` | `CommissionRules.tsx` (391 linhas) | admin / gestor | **Dar entrada.** |

`CommissionRules` é a tela de **regras** de comissão — percentual por categoria, vendedor e faixa de
valor, com CRUD completo (`handleSave`/`confirmDelete`, upsert e delete ligados). Ela **não** é
duplicata de `/admin/comissoes`, que está no menu (`sidebarMenuData.ts:412`) e trata das comissões já
**geradas** a partir dessas regras.

Ou seja: existe a tabela de quem recebe quanto, mas a tela que define **o quanto** não tem porta de
entrada. Quem precisa mudar um percentual não tem como chegar lá sem digitar a URL — e a próxima
auditoria reencontraria este item, que é exatamente o que esta etapa existe para evitar.

Tratamento seguido nesta entrega: entrada em `AdminQuickLinks.tsx`, ao lado de "Comissões (Admin)", que
é o vizinho natural.

### F. Encontradas e resolvidas durante esta varredura

| Rota                                                                                                                                                                                                                                                                         | O que era                                                  | Resolvido em |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------ |
| `/admin/webhook-allowed-domains`                                                                                                                                                                                                                                             | não existia; allowlist de webhook vazia e sem tela (A-119) | PR #1086     |
| `/admin/webhook-timeline`, `/admin/webhook-alert-*`, `/admin/platform-slo`, `/admin/quote-conversions`, `/admin/design-inbound`, `/admin/web-vitals`, `/admin/conexoes`, `/admin/v4-callbacks`, `/admin/analise-credito`, `/admin/comercial`, `/admin/webhooks-dead-letters` | já no Acesso Rápido (o inventário não lê esse arquivo)     | —            |

## Conclusão

- **55** rotas sem item de menu; **1** inalcançável.
- Nenhuma remoção. Remover rota "porque não está no menu" destruiria link vivo — `/embed/report/:token`
  e `/meus-pedidos/:id` são compartilhados fora do sistema.
- Próxima varredura: incluir `AdminQuickLinks.tsx` no gerador do inventário. Hoje ele só lê a sidebar, e
  é por isso que 12 rotas aparecem como "fora do menu" sem estarem órfãs. Sem esse ajuste, toda auditoria
  futura redescobre os mesmos 12 falsos positivos.

### Cumprido em 12/12/2026 — o gerador agora lê o Acesso Rápido

`scripts/inventario/gerar-rotas.mjs` passou a tratar `src/components/admin/AdminQuickLinks.tsx` como porta
de entrada (`lerAtalhos`, `ARQ_ATALHOS`). Cada URL do inventário ganhou `atalhos: [{ rotulo }]`, e
`fora_do_menu` deixou de contar rota alcançável pelo Acesso Rápido:

| Medida                                | Antes | Depois |
| ------------------------------------- | ----- | ------ |
| `resumo.urls_fora_do_menu`            | 21    | **18** |
| `resumo.urls_com_atalho` (chave nova) | —     | 27     |
| `resumo.problemas`                    | 0     | 0      |

As 3 que saíram da lista (`/admin/analise-credito`, `/admin/design-inbound`, `/admin/platform-slo`) já
estavam ligadas pelo Acesso Rápido e só apareciam ali porque o gerador não lia esse arquivo. As 18
restantes não têm menu **nem** atalho — são alcançáveis por link dentro de outra tela ou são telas de
fluxo (`/auth`, `/reset-password`, `/acesso-negado`, `/dashboard`, `/docs`).

Também entrou a checagem `atalho_sem_rota` em `problemas`: atalho do Acesso Rápido apontando para `<Route>`
inexistente agora quebra a varredura. Resultado no repo: **0** — os 27 atalhos apontam para rota real.

E a causa de a promessa acima não ter sobrevivido virou guarda: `npm run check:rotas`
(`gerar-rotas.mjs --check`) roda no job de guardas do `pr-checks.yml`, então `rotas.json` commitado não
pode divergir do código. Provado nos dois sentidos: com o arquivo alterado o passo sai `exit 1`
(_"rotas.json desatualizado"_); restaurado, `exit 0` (_"em dia"_).
