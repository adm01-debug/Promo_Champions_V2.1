# AUDITORIA DE DESIGN — Promo Champions V2.1

> Rodada de **refinamento**, não de redesenho. Estrutura de tela, fluxo, menu, identidade e biblioteca de UI ficam como estão.
> Branch: `claude/chore-auditoria-design-261223-0250` · Commit base: `42c1021` · Data: 2026-12-23.
> Deploy auditado: `https://champions.gift.app.br` (Vercel, projeto `promo-champions-v2-1`).

---

## 0. Como esta auditoria foi feita (e o que ela não viu)

**O que foi visto renderizado de verdade:** apenas `/auth`. O sistema exige login em todas as demais rotas, e o `Management API` do Supabase respondeu `401 Invalid access token` nesta sessão — não havia credencial de teste no ambiente (`E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD` são segredos de CI, ausentes aqui). Verificado: `/reset-password`, `/acesso-negado` e uma rota inexistente **todas redirecionam para `/auth`** quando deslogado, então nem a tela de erro 404 é alcançável de fora.

**Consequência honesta:** todo achado de tela interna nasce de leitura de código, com evidência `arquivo:linha`. Esses achados levam a marca **NÃO VERIFICADO VISUALMENTE** na seção própria. Os achados de `/auth` são medidos no navegador, em 375×812, 1366×768 e 1920×1080.

**O que foi medido no navegador (Chromium headless, deviceScaleFactor 1):**

| Largura | `/auth` altura do documento | Rolagem horizontal | Maior texto |
|---|---|---|---|
| 375×812 | 876 px | não | 48 px |
| 1366×768 | **818 px (estoura 50 px a dobra)** | não | 60 px |
| 1920×1080 | 1080 px | não | 60 px |


---

## Resumo para o dono

O sistema **não precisa ser redesenhado** — ele precisa ser apertado. A biblioteca de design já está escrita dentro do próprio código (259 variáveis de cor, 18 papéis de texto, 9 níveis de camada, 5 espaçamentos nomeados). O problema é que **quase ninguém a chama**: 10 dos 18 papéis de texto têm zero uso, os 9 níveis de camada têm zero uso, os 5 espaçamentos nomeados têm zero uso. Cada tela foi resolvendo o tamanho e a cor na mão, e o resultado é um sistema que parece oito sistemas.

Isso tem um preço diário concreto: **44 das 46 telas percorridas reprovam** no piso de qualidade, e no notebook de 1366 × 768 — o aparelho que a equipe usa o dia inteiro — o cabeçalho, o título e os filtros comem **de 34% a 44% da altura** antes do primeiro dado aparecer. Em `/vendas` são 336 px perdidos de 768.

### Nota por dimensão

| Dimensão | Nota | O número que sustenta |
|---|---|---|
| Tamanho e proporção do texto | **4** | 23 tamanhos distintos; 3.022 usos abaixo do piso de 12 px, em 662 dos 1.780 arquivos; 73 textos ≥ 36 px em tela de trabalho; o maior é 192 px |
| Fontes | **3** | 4 famílias e 18 pesos carregados em todas as 196 rotas; `font-black` é o peso mais usado do sistema (1.401) |
| Cor | **6** | 87,6% das decisões de cor já usam token; sobram 2.954 usos de paleta crua e 1.265 de um alias duplicado |
| Contraste | **5** | 8 de 14 pares de borda/ícone reprovam 3:1 no tema claro; `secondary-foreground` sobre `secondary` dá 2,31:1 |
| Espaçamento | **7** | 88,3% já na escala; 2.389 usos fora, sendo 2.039 em meio-passo (2, 6, 10, 14 px) |
| Forma (raio, sombra, camada, movimento) | **4** | 8 raios + 11 sombras + 18 níveis de camada soltos; 87% das animações fora da faixa de 150–250 ms |
| Layout e espaços vazios | **3** | 170 de 238 páginas sem largura máxima — o texto estica de ponta a ponta em 1920; 25 larguras de container diferentes |
| Quebras de design | **3** | 44 de 46 telas reprovadas; 93 grades de 3+ colunas que, em 375 px, dão menos de 120 px por coluna |
| Componentes | **7** | 91,7% dos usos já passam pelo componente compartilhado; mas 32% dos botões sobrescrevem cor, altura ou padding, em 13 alturas distintas |
| Estados e retorno | **5** | só 97 de 268 telas que desabilitam o botão durante a ação mostram que está processando |
| Acessibilidade | **5** | 614 de 940 campos sem rótulo acessível; 62 de 420 botões só-ícone sem nome; 84 alvos clicáveis ≤ 24 px; **zero** campos marcados como obrigatórios para leitor de tela |
| Ícones | **5** | 19 tamanhos distintos em 4.831 ícones; 1.736 abaixo de 16 px; o mesmo ícone aparece em até 11 tamanhos |
| Textos e formatos pt-BR | **5** | 52,4% dos pontos de formatação já em pt-BR; o resto mistura inglês na interface e formata data e moeda na mão |
| Controles e formulários | **6** | 78,5% dentro do padrão; 155 campos com fonte abaixo de 16 px, que fazem o iPhone dar zoom ao tocar |

### Os 10 piores problemas

1. **Letra miúda demais para trabalhar.** 3.022 textos abaixo de 12 px — `text-[10px]` sozinho tem 1.973 usos. Está em 37% dos arquivos do sistema, inclusive dentro de tabela.
2. **O dado útil não cabe na tela.** Em 1366 × 768, `/vendas` perde 336 px (43,8%) antes da primeira linha; `/orcamentos` 288 px; `/clientes` 285 px. Com linha de tabela de 53 px, sobram menos de 8 linhas.
3. **O conteúdo estica sem limite.** 170 de 238 páginas não têm largura máxima: no monitor de 1920 a linha de texto atravessa a tela inteira.
4. **O design system existe e ninguém usa.** 10 papéis de texto, 9 níveis de camada, 6 durações, 7 curvas e 5 espaçamentos nomeados: todos declarados, todos com zero uso. O `.text-overline` tem **1 uso contra 888 cópias feitas à mão**.
5. **Quatro famílias de fonte em todas as rotas.** Space Grotesk, Sora, Inter e JetBrains Mono — 18 arquivos de peso baixados em toda navegação, para um sistema de trabalho.
6. **Formulário que leitor de tela não lê.** 614 de 940 campos sem rótulo ligado; **zero** campos expõem obrigatoriedade; 62 botões só-ícone sem nome.
7. **Números gigantes onde deveria haver lista.** 73 textos de 36 px ou mais em tela de trabalho, até 192 px; o número do painel do Closer usa 96 px já no notebook.
8. **Cor fora do padrão em 2.954 lugares**, mais 1.265 usos de um apelido duplicado (`status-*`) que aponta para o mesmo token — duas formas de dizer a mesma coisa.
9. **Sem retorno depois da ação.** Só 36% das telas que travam o botão durante uma ação mostram que algo está acontecendo; erro de leitura em `/sdr` cai numa tela de boas-vindas, ou seja, **a falha se parece com sucesso**.
10. **Celular espremido.** 93 grades de 3 ou mais colunas no tamanho base dão menos de 120 px por coluna em 375 px; 155 campos abaixo de 16 px fazem o iPhone dar zoom ao toque.

### O que a equipe vai perceber depois das 150 etapas

- **Enxerga mais sem rolar.** Com o cabeçalho enxuto e a linha de tabela em 44 px, uma lista passa de menos de 8 para cerca de 12 linhas visíveis no notebook.
- **Lê sem forçar a vista.** Nada abaixo de 12 px; nada estourando o card.
- **Para de reaprender a cada tela.** Botão, campo, cartão e título com o mesmo tamanho em todas as 196 rotas.
- **Sabe que a ação funcionou.** Carregando, vazio, erro e confirmação em todo lugar — e erro nunca mais se parecendo com sucesso.
- **Usa no celular sem apertar.** Uma coluna, campo de 16 px, alvo de 44 px.
- **Não volta atrás.** As 4 etapas da onda 10 barram no lint cor crua, tamanho fora da escala e espaçamento fora da grade.

---

## 1. O que importa neste sistema (Fase 0)

### 1.1 Para que serve e quem usa

CRM de vendas da **Promo Brindes**, com camada de gamificação ("Circuito de Vencedores"). Vende brindes promocionais: o ciclo é *prospectar → qualificar → orçar → aprovar desconto → fechar venda → acompanhar pedido → comissionar*.

**Perfis no banco** (`app_role`, `src/integrations/supabase/types.ts`): `admin`, `manager`, `salesperson`, `coordenador_comercial`.

**Modos de visão da interface** (`ViewMode`, `src/components/layout/sidebar/sidebarMenuData.ts:84`): `sdr`, `closer`, `gestao`. O menu muda inteiro conforme o modo — são, na prática, três sistemas sobre a mesma base.

**Tamanho real:** 196 rotas declaradas (`src/routes/AppRoutes.tsx`), 1.780 arquivos `.tsx`, 238 páginas, 1.426 componentes.

### 1.2 Tarefas frequentes por perfil

**SDR — prospecção (menu `sdrMainItems`, linhas 86-95)**

| # | Tarefa | Caminho |
|---|---|---|
| 1 | Ver o que fazer hoje | `/sdr` (painel) → cartão de tarefa → `/atividades` |
| 2 | Trabalhar a cadência | `/cadencias` → `/sequences` → envio |
| 3 | Ligar em série | `/engagement/dialer` → registrar em `/atividades` |
| 4 | Qualificar e mover lead | `/pipeline` (kanban) → arrastar card → `/contas/:id` |
| 5 | Cadastrar / atualizar cliente | `/clientes` (lista) → `/contas/:id` (detalhe) |
| 6 | Agendar reunião | `/agenda` → `/calendario` |
| 7 | Conferir posição | `/ranking` → `/arena` → `/race-arena` |

**Closer — fechamento (menu `closerMainItems`, linhas 97-109)**

| # | Tarefa | Caminho |
|---|---|---|
| 1 | Ver pipeline do dia | `/closer` (painel) → `/pipeline` |
| 2 | **Montar orçamento** | `/pipeline` → `/orcamentos` (860 linhas, a maior página do sistema) |
| 3 | Cobrar resposta do orçamento | `/cadencias-orcamentos` |
| 4 | Pedir desconto acima da alçada | `/aprovacoes` → `/admin/alcada-desconto` |
| 5 | **Fechar a venda** | `/orcamentos` → `/vendas` → `/vendas/:id` |
| 6 | Acompanhar o pedido | `/acompanhamento-pedidos` → `/acompanhamento-pedidos/:id` |
| 7 | Conferir comissão | `/comissoes` |

**Gestão — supervisão (menu `gestaoMainItems`, linhas 111-120)**

| # | Tarefa | Caminho |
|---|---|---|
| 1 | Números do dia | `/dashboard/visao-geral` → `/dashboard/performance` |
| 2 | Cobrar vendedor | `/vendedores` (lista) → `/vendedor/:id` (detalhe) |
| 3 | Ajustar meta | `/metas` → `/metas-atividades` |
| 4 | Aprovar desconto | `/aprovacoes` |
| 5 | Previsão de receita | `/forecast` → `/revenue-forecast` → `/revenue-forecast-v2` |
| 6 | Relatório para a diretoria | `/relatorios` → `/relatorios-executivos` |
| 7 | Configurar regra | `/admin/*` (41 rotas administrativas) |

### 1.3 Onde é usado

- **Notebook de escritório, 1366×768** — o aparelho principal de SDR, closer e gestão, usado o dia inteiro, de forma contínua. É a largura que manda nesta auditoria.
- **Monitor grande, 1920×1080** — gestão e `/race-arena/tv` (painel de TV da equipe).
- **Celular, 375×812** — vendedor na rua: `/agenda`, `/clientes`, `/atividades`, `/pipeline`. Uso eventual, mas em momento crítico (dentro do cliente).

### 1.4 Tipo de cada tela-chave

| Tipo | Rotas representativas |
|---|---|
| Lista / tabela | `/clientes`, `/orcamentos`, `/vendas`, `/produtos`, `/vendedores`, `/estoque`, `/fornecedores`, `/tarefas` |
| Kanban | `/pipeline`, `/kanban-clientes` |
| Formulário | `/orcamentos` (criação), `/metas`, `/politica-frete`, `/politica-prazo`, `/admin/regras-de-preco` |
| Detalhe | `/contas/:id`, `/vendas/:id`, `/vendedor/:id`, `/acompanhamento-pedidos/:id` |
| Painel | `/sdr`, `/closer`, `/dashboard/*`, `/bi-sdr`, `/bi-closer`, `/bi-gestor`, `/analytics/*` |
| Conversa / atendimento | `/multichannel`, `/conversational-intelligence`, `/engagement/dialer` |
| Catálogo | `/produtos`, `/portfolio`, `/comparador-precos` |
| Financeiro | `/comissoes`, `/forecast`, `/revenue-forecast`, `/roi`, `/evolucao-precos` |
| Configuração | 41 rotas em `/admin/*`, `/configuracoes`, `/feature-flags`, `/webhooks` |
| Vitrine | `/auth`, `/reset-password`, `/acesso-negado`, `/embed/report/:token` |
| Espetáculo (tela cheia) | `/race-arena`, `/race-arena/tv`, `/arena`, `/victory-feed` |

### 1.5 Referências de proporção (não de cópia)

| Produto | O que serve de referência | Fonte |
|---|---|---|
| Atlassian Design System | Escala de terça menor ancorada em 16 px: **48 / 40 / 32 / 28 / 24 / 20 / 16 / 14 / 12**; piso de 12 px por acessibilidade; título nunca acima de 2× o corpo; **dentro de componente, hierarquia por peso, não por tamanho** | [Product typefaces and scale](https://atlassian.design/foundations/typography/product-typefaces-and-scale) · [Applying typography](https://atlassian.design/foundations/typography/applying-typography) |
| IBM Carbon | Altura de linha de tabela em degraus fixos: **24 / 32 / 40 / 48 px**, com a paginação na mesma altura da linha | [Data table style](https://carbondesignsystem.com/components/data-table/style) |
| Elastic EUI | Linha de tabela com **mínimo de 34 px** para caber uma linha de texto sem corte | [Data grid style & display](https://eui.elastic.co/docs/components/tabular-content/data-grid/style-and-display) |
| MUI Data Grid | Altura de linha padrão de **52 px** — o teto confortável; acima disso a tabela perde densidade | [Row height](https://v6.mui.com/x/react-data-grid/row-height/) |

Leitura: a escala-alvo deste sistema (corpo 14, apoio 12, seção 16-18, página 20-24) é exatamente a faixa de trabalho do Atlassian. A densidade-alvo de tabela fica entre 40 e 48 px por linha — Carbon `md`/`lg` — o que, em 1366×768, exige que cabeçalho + título + filtros não passem de ~300 px para sobrarem as 8 linhas do piso de qualidade.

### 1.6 Reconhecimento técnico

| Item | Situação |
|---|---|
| Stack | Vite + React 18 + TypeScript + Tailwind + shadcn/ui + TanStack Query + React Router |
| Tokens | `tailwind.config.ts` (506 linhas) e `src/index.css` (3.379 linhas) |
| Fontes | 4 famílias carregadas de uma vez em `index.html:75`: **Space Grotesk** (4 pesos), **Sora** (5), **Inter** (5), **JetBrains Mono** (4) = **18 arquivos de peso**. `display=swap` presente, `preconnect` presente |
| Rotas | `src/routes/AppRoutes.tsx` (1.307 linhas, 196 caminhos) |
| Casca | `src/components/templates/MainLayout.tsx` |
| Menu | `src/components/layout/sidebar/sidebarMenuData.ts` (20 KB) |
| Grafo de código | `graphify-out/` presente (manifest de 1 MB, gerado em 2026-12-23) |


---

## 2. Inventário em números (Fase 1)

> Varredura de 10 temas em subagentes paralelos sobre `src/` (1.780 arquivos `.tsx`). Cada número foi contado por script; cada achado tem `arquivo:linha` verificado.

### 2.1 Linha de base por dimensão

| Dimensão | Já dentro do padrão | Achados |
|---|---|---|
| src/ do Promo_Champions_V2.1 | 70,7% (7 | 16 |
| Cor e contraste (src/index.css + tailwind.config.ts + src/ | 87,6% (20806 de 23760 decisoes de cor ja usam token semantico) | 24 |
| Espacamento e forma (padding/margin/gap, padding de card e | 88,3% (18 | 22 |
| Layout, responsivo, espacos vazios e quebras | 28,6% (68 de 238 arquivos em src/pages definem alguma largura maxima de conteudo com 'max-w-* mx-auto'; os out | 22 |
| TEMA 5 | 91,7% (4837 de 5277 usos de primitivas ja passam pelo componente de src/components/ui) | 21 |
| Estados e retorno ao usuario (hover/focus/active/disabled, | 52% (50 de 96 celulas da matriz 24 primitivas interativas de src/components/ui x 4 estados hover/foco/active/d | 20 |
| Acessibilidade | 51% (606 de 1182 controles medidos ja tem nome acessivel programatico: 205 de 242 <Button size=\"icon\"> + 401 | 16 |
| Textos de interface e formatos pt | 52,4% (497 de 948 pontos de formatacao ja em pt-BR) | 20 |
| Icones (biblioteca, emoji como icone, escala de tamanho, e | 57 | 20 |
| Controles e formularios (botoes, campos, labels, erros, ma | 78,5% (1922 de 2447 usos de Button/Input/Textarea/SelectTrigger) | 15 |


### Escala e proporção do texto (tipografia) — src/ do Promo_Champions_V2.1

| Medida | Valor | Detalhe |
|---|---|---|
| Declarações de tamanho de fonte em src/ | **10.582** | 6.341 classes text-<escala> Tailwind (inclui variantes com breakpoint) + 2.851 valores arbitrários text-[Npx/rem] + 240 fontSize inline + 1.150 usos dos tokens semânticos de src/index.css |
| Valores de tamanho distintos em uso | **23 px distintos** | Da escala Tailwind: 12,14,16,18,20,24,30,36,48,60,72,96. Arbitrários adicionais: 6,7,8,9,10,11,12.8,13,15,120,192 |
| Texto <= 12px (piso de apoio) | **6.138 usos = 58,0% de todo o texto dimensionado** | text-xs 3.053 + arbitrários <=12px 2.844 + fontSize inline <=12 235 + text-caption 5 + text-overline 1 |
| Texto ABAIXO do piso de 12px | **3.022 usos em 662 arquivos .tsx (37% dos 1.780)** | text-[11px] 304, text-[10px] 1.973, text-[9px] 404, text-[8px] 139, text-[7px] 13, text-[6px] 3 = 2.836; fontSize inline 7/8/9/10/11 = 185; text-overline (10px) = 1 |
| Texto >= 36px (acima do teto de tela de trabalho) | **75 usos, 73 deles em tela de trabalho** | text-4xl 30, text-5xl 22, text-6xl 12, text-7xl 6, text-8xl 3, text-[120px] 1, text-[12rem] 1. Só 2 em vitrine: AuthBrandPanel.tsx:54 (/auth) e EmbeddedReportView.tsx:52 (/embed/report/:token) |
| Texto >= 30px (acima do teto de 28px para título de página) | **193 usos** | text-3xl 111 + text-display 4 + text-metric-lg 3 + os 75 acima de 36px |
| Tokens tipográficos definidos vs usados | **18 definidos em src/index.css:2490-2570, 8 usados, 10 com zero uso** | Sem uso: text-display-xl, text-display-2xl, text-card-title, text-metric-sm, text-body, text-body-lg, text-label-sm, text-caption-sm, text-mono, text-mono-sm |
| Concentração do token de seção | **text-section-title = 880 usos; text-page-title = 154** | Os dois tokens respondem por 1.034 dos 1.150 usos semânticos (90%); os outros 6 usados somam 116 |
| fontSize no tailwind.config.ts | **0 (nenhuma escala declarada)** | tailwind.config.ts tem 506 linhas e estende fontFamily, colors, spacing, borderRadius, boxShadow — nunca fontSize. Nenhuma variável --text-* em src/index.css (3.379 linhas) |
| Títulos h1 | **192 no total; 150 com text-page-title (24px), 42 fora do token** | Fora do token: text-2xl 17, text-3xl 7, text-xl 4, text-6xl 4, text-5xl 4, text-lg 2, text-8xl 2, text-7xl 1, text-4xl 1, sem classe de tamanho 2 |
| h1 acima do teto de 28px | **19 ocorrências** | 7x text-3xl (30px), 1x text-4xl (36), 4x text-5xl (48), 4x text-6xl (60), 1x text-7xl (72), 2x text-8xl (96) |
| Páginas com título >= 2x o corpo (>=28px) | **18 de 238 páginas em src/pages/** | 12 páginas com máximo 30px, 1 com 36px, 2 com 48px, 2 com 96px, 1 com 120px. Razão máxima do sistema: 192px / 14px = 13,7x (RaceCountdown.tsx:50) |
| Números de destaque (KPI) acima de 32px | **28 ocorrências em 17 componentes de métrica** | StatCard, CloserStatCard, PricingKpiCard, podiumConfig, gauges e cards de cenário. Em paralelo text-metric-lg (30px, o token para isso) tem 3 usos e text-metric-sm 0 |
| Padrão overline ad-hoc (10px + uppercase) | **888 ocorrências em 306 arquivos** | 559 delas também com tracking-wid*. O token text-overline (src/index.css:2558) codifica exatamente esse conjunto e tem 1 uso. Variante de 9px + uppercase: mais 219 |
| Pesos de fonte distintos | **6 pesos, 4.785 usos** | font-black 1.401, font-bold 1.348, font-medium 1.346, font-semibold 603, font-normal 85, font-extrabold 2 — o peso mais pesado é o mais usado do sistema |
| Alturas de linha distintas | **7 valores, 321 usos** | leading-relaxed 148, leading-none 92, leading-tight 50, leading-snug 28, leading-[1.05] 1, leading-[0.9] 1, leading-[0.8] 1 |
| Tracking distinto | **16 valores, 1.611 usos; 10 deles arbitrários (189 usos)** | Nomeados: widest 756, tighter 310, wider 256, tight 116, wide 81, normal 3. Arbitrários: [0.2em] 104, [0.3em] 46, [0.18em] 10, [0.15em] 10, [0.4em] 7, [0.25em] 6, [0.22em] 6, [0.5em] 3, [0.14em] 3, [0.16em] 2, [0.08em] 1 — nenhum  |
| Texto sub-12px dentro de tabela | **44 ocorrências em TableCell/TableHead** | grep de <TableCell/TableHead ... text-[6..11px] |
| Rotas e arquivos auditados | **196 rotas em src/routes/AppRoutes.tsx, 1.780 .tsx em src/, 238 páginas em src/pages/** | Vitrine confirmada em AppRoutes.tsx:248 (/reset-password), :251 (/embed/report/:token), :1294 (/acesso-negado). NotFound está em path="*" (AppRoutes.tsx:1295) dentro do shell autenticado, logo é tela de trabalho |

**Linha de base:** 70,7% (7.485 de 10.582 usos de tamanho em src/ estão dentro do piso). Cálculo: faixa 12–24px = 7.367 (text-xs 3.053 + text-sm 2.330 + text-base 145 + text-lg 229 + text-xl 153 + text-2xl 247 + arbitrários 12–18px 13 + fontSize inline 12–18 55 + tokens semânticos na faixa 1.142) mais 118 usos entre 25 e 32px que são número de destaque legítimo (text-3xl 111 + text-metric-lg 3 + text-display 4). Fora do padrão: 3.022 abaixo de 12px (28,6%) e 75 acima de 32px (0,7%).


### TEMA 2 — Cor e contraste (src/index.css + tailwind.config.ts + src/**/*.tsx|ts)

| Medida | Valor | Detalhe |
|---|---|---|
| Tokens CSS declarados em src/index.css | **259 distintos** | grep -oE '^\s*--[a-z0-9-]+:' src/index.css / sort -u / wc -l = 259. Blocos: :root (src/index.css:1880-2118), .dark (2120-2293), .cyber-mode (2295-2305), .standard-mode (2307-2316) |
| Cores expostas como utilitario Tailwind (@theme) | **65 entradas --color-*** | src/index.css:25-478 (@theme). Tailwind v4 (package.json: tailwindcss ^4.3.5), @import 'tailwindcss' em src/index.css:8 |
| Usos de utilitario de cor com TOKEN semantico | **20806** | grep -roE '\b(bg/text/border/ring/from/to/via/fill/stroke/divide/outline/shadow)-(background/foreground/card/primary/secondary/muted/accent/destructive/success/warning/info/border/input/ring/sidebar*/xp/coins/streak/rank-*/status- |
| Usos de paleta CRUA do Tailwind em tela | **1828** | 22 familias. Por utilitario: text 762, bg 547, border 274, from 102, to 91, via 20, shadow 10, ring 10, stroke 7, fill 4, decoration 1 |
| Familias de cor crua mais usadas | **emerald 522, amber 411, blue 165, rose 122, orange 90** | depois: green 82, purple 65, red 64, yellow 58, violet 49, indigo 46, slate 43, cyan 39, sky 28, gray 26, pink 8, fuchsia 6, zinc 2, teal 2 |
| Literais de cor em src/**/*.tsx/ts | **1126 (413 hex, 347 rgba, 366 hsl numerico)** | grep -roE '#[0-9a-fA-F]{3,8}\b/rgba?\(/hsla?\(' src = 2402, dos quais 1273 sao hsl(var(--token)) (legitimos). 127 valores hex distintos, em 77 arquivos |
| Hex mais repetidos | **#0a0a0a 26x, #fff 21x, #ffffff 17x, #8b5cf6 15x, #3b82f6 15x** | grep -rhoE '#[0-9a-fA-F]{3,8}\b' src / tr A-F a-f / sort / uniq -c / sort -rn |
| Pares texto/fundo semanticos reprovados em WCAG | **7 de 14 no tema claro, 6 de 14 no escuro** | script /tmp/claude-0/s/464369833477/scratchpad/contrast.mjs (HSL->sRGB->luminancia relativa->razao WCAG 2.x) |
| Pares borda/icone reprovados (min 3:1) | **claro 8 de 14, escuro 3 de 14** | border/background, border/card, input/background reprovam nos dois temas; chart-2/3/4 reprovam so no claro |
| Tokens orfaos (declarados, nunca lidos por var() nem pelo @theme) | **~60 reais** | escalas --z-* (9), --blur-* (4), --duration-* (6), --ease-* (7), --radius-{sm,md,lg,xl,2xl,full} (6), --elevated, --elevated-hover, --spacing, --tracking-normal, --font-serif, --gradient-warning, --gradient-xp, --info-foreground.  |
| Usos da familia alias status-* que duplica success/warning/destructive/accent | **1265** | status-success 569, status-warning 395, status-error 187, status-info 114. @theme src/index.css:106-110 mapeia cada um para o mesmo var() do token original |
| Arquivos com ponto/indicador de status colorido sem rotulo acessivel | **40 arquivos** | arquivos com 'rounded-full' + bg de cor de estado e sem aria-label, title=, sr-only ou role="status" em todo o arquivo |
| Paleta crua travada em um unico tema | **67 usos** | 22 bg-<cor>-{50,100,200} e 45 text-<cor>-{700,800,900,950} sem nenhuma variante dark: na linha. Total de variantes dark:<util>-<cor>-<n> no repo inteiro: 30 |
| Cobertura de tokens do tema .cyber-mode | **9 de 65** | src/index.css:2295-2305 sobrescreve background, foreground, card, card-foreground, border, primary, ring, muted, muted-foreground. Ativo via src/contexts/DashboardThemeContext.tsx:48 |

**Linha de base:** 87,6% (20806 de 23760 decisoes de cor ja usam token semantico). Calculo: 20806 usos de utilitario com token + 1828 usos de paleta crua + 1126 literais hex/rgba/hsl-numerico = 23760 decisoes totais; 20806/23760 = 87,6%. Desconsiderando o alias redundante status-* (1265 usos), a base "canonica" cai para 82,3% (19541/23760).


### TEMA 3 — Espacamento e forma (padding/margin/gap, padding de card e de pagina, raios, sombras, bordas, opacidade, z-index, movimento) em /home/user/Promo_Champions_V2.1, medido em 2.289 arquivos .ts/.tsx de src/ fora de testes.

| Medida | Valor | Detalhe |
|---|---|---|
| Espacamento — ocorrencias totais | **20.430** | 20.421 classes p/px/py/pt/pb/pl/pr/m/mx/my/mt/mb/ml/mr/gap/gap-x/gap-y/space-x/space-y com valor de escala + 9 arbitrarias ([2px], [15px], [env(...)], [calc(...)]) |
| Espacamento — valores distintos | **24** | 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 32, px, auto — em 212 combinacoes prefixo+valor distintas |
| Espacamento fora da escala curta (4/8/12/16/24/32/48/64px) | **2.389 de 20.421 (11,7%)** | sub-grade <4px: 2.039 (0.5=561, 1.5=1.256, 2.5=208, 3.5=9, px=5); na grade de 4px mas fora da escala curta: 350 (5=188, 10=87, 9=26, 20=23, 7=15, 14=4, 24=4, 11=2, 32=1) |
| Top valores sub-grade | **gap-1.5=447, mt-0.5=221, space-y-1.5=187, p-1.5=167, px-1.5=162** | os 5 tokens sub-grade mais frequentes somam 1.184 das 2.039 ocorrencias |
| Padding de CardContent — tokens distintos | **36** | 367 ocorrencias de padding uniforme (p-*): p-4=148, p-6=59, p-0=49, p-8=37, p-3=35, p-12=16, p-5=13, p-7=3, p-2=2, p-10=2, p-16=2, p-3.5=1 |
| Padding de CardContent fora de 16–24px | **147 de 367 (40%)** | p-0, p-2, p-3, p-3.5, p-7, p-8, p-10, p-12, p-16 — 9 dos 12 valores de padding uniforme |
| Padding de CardHeader — tokens distintos | **21** | pb-2=261, pb-3=122, pb-4=28, pb-6=19, pb-1=3, pb-8=2, pb-0=2 — quatro valores para a mesma funcao (folga entre titulo e corpo) |
| Shell de pagina — combinacoes distintas | **25** | 151 paginas analisadas (de 167): 49 sem padding na raiz, 9 tokens de padding distintos (p-4=46, p-6=33, py-6=18, px-4=10, py-8=2, p-8=1, px-3=1, py-4=1, py-10=1), 6 larguras max-w distintas |
| Paginas com container + padding horizontal no mesmo elemento | **53** | @utility container ja aplica padding-inline: 2rem (src/index.css:14-22); essas paginas somam p-*/px-* por cima |
| Raios — niveis efetivos | **8 + full** | rounded(4px, built-in)=257, rounded-sm(6px)=44, rounded-md(8px)=397, rounded-lg(14px)=991, rounded-xl(16px)=794, rounded-2xl(24px)=277, rounded-3xl(26px)=64, rounded-none=11, rounded-full=881 — 3.716 usos de raio uniforme + 36 uso |
| Raios arbitrarios | **9 valores / 20 ocorrencias** | rounded-[2px]=4, [2.5rem]=4, [3px]=3, [1.5rem]=3, [4px]=2, t-[1px]=1, t-[10px]=1, [3rem]=1, [inherit]=1 |
| Sombras de elevacao | **11 niveis / 1.289 ocorrencias** | shadow-lg=277, shadow-sm=170, shadow-2xl=148, shadow-md=121, shadow-xl=72, shadow-inner=68, shadow-glow-*=15+, shadow-none=13, shadow-elegant=4 (inexistente), shadow-elevated=1; mais 50 boxShadow literais em JS e 6 shadow-[...] ar |
| Bordas — cores distintas | **73 base / 204 pares cor+alfa** | 4.461 ocorrencias; border-border=1.590, border-primary=943, border-white=501, border-destructive=277; 274 usos de paleta crua Tailwind (emerald-500=87, amber-500=56, blue-500=20...) |
| Bordas — larguras distintas | **8** | 0, 2, 4, 10, 16 (+ direcionais l-2, l-4, b-2, t-2, r-2): border-2=137, border-l-4=31, border-l-2=30, border-0=28, border-b-2=15, border-4=14 |
| Opacidade — degraus de alfa em cores (/NN) | **21 degraus / 10.264 usos** | /20=1.870, /10=1.807, /30=1.540, /40=1.441, /5=1.261, /50=1.110, /60=325, /15=277, /80=251, /70=122, /90=118, /95=59, /25=32, /3=21, /2=14, /8=5, /4=4, /85=2, /6=2, /12=2, /75=1 |
| Opacidade — classes opacity-* | **21 valores / 800 usos** | inclui 6 arbitrarios (21 usos): [0.015], [0.03], [0.04], [0.05], [0.07], [0.15] |
| z-index — valores numericos distintos | **19 + 3 arbitrarios** | z-10=260, z-20=35, z-50=31, z-0=9, z-40=7, z-100=7, z-9999=6, z-30=6, z-60=3, z-9998=1, z-70=1, z-55=1, z-9=1, z-8=1, z-6=1, z-5=1, z-[-1]=2, z-[70]=1, z-[100]=1; mais 32 zIndex inline (9999=25, 10000=5, 30, 10, 0) |
| z-index — escala nomeada em uso | **0 de 9 tokens** | --z-dropdown/sticky/fixed/modal-backdrop/modal/popover/tooltip/notification/top definidos em src/index.css:2095-2103, zero referencias em src/ e zero no proprio index.css |
| Duracoes de transicao | **6 valores / 499 usos** | duration-300=204, duration-500=140, duration-200=63, duration-700=58, duration-1000=33, duration-150=1 |
| Duracoes fora de 150–250ms | **435 de 499 (87%)** | 300/500/700/1000ms; apenas duration-200 (63) e duration-150 (1) ficam na faixa |
| Curvas de easing em classes | **4** | ease-in-out=20, ease-out=19, ease-linear=4, ease-spring=1 — contra 7 tokens --ease-* definidos em src/index.css:2085-2091 |
| Animacoes e reduced-motion | **1.140 usos de animate-* / 0 usos de motion-reduce:** | coberto por reset global em @media (prefers-reduced-motion: reduce) — declarado duas vezes identico (src/index.css:2414 e 2683) + 3 blocos especificos; 14 usos de motion-safe: |
| Tokens de spacing nomeados em uso | **0 de 5** | --spacing-card/card-sm/card-lg/section/section-lg definidos em tailwind.config.ts:158-164 e src/index.css:126-130; zero usos de p-card/gap-section/etc em src/ |

**Linha de base:** 88,3% (18.032 de 20.421 usos de padding/margin/gap na escala curta 4/8/12/16/24/32/48/64px — valores 0, 1, 2, 3, 4, 6, 8, 12, 16 e auto). Os 11,7% restantes (2.389) se concentram em cinco tokens sub-grade: gap-1.5, mt-0.5, space-y-1.5, p-1.5, px-1.5 somam 1.184.


### TEMA 4 — Layout, responsivo, espacos vazios e quebras

| Medida | Valor | Detalhe |
|---|---|---|
| Breakpoints usados (prefixos em src) | **5** | sm 455, md 731, lg 594, xl 31, 2xl 9 — total 1820 usos; xl+2xl = 2,2% do total |
| Breakpoints customizados | **0** | tailwind.config.ts nao tem theme.screens e nao e carregado (sem @config); src/index.css nao define --breakpoint-*; valem os padroes v4: sm 640, md 768, lg 1024, xl 1280, 2xl 1536 |
| Breakpoints de container declarados | **1** | only 2xl:1400px em tailwind.config.ts:16-18 (morto) e @utility container em src/index.css:14-23 (padding-inline 2rem, max-width 1400px a partir de 1400px, usado 90x) |
| Valores distintos de max-w em src/pages | **25** | 150 ocorrencias; md 22, [1600px] 18, 7xl 17, 5xl 15, 6xl 14, 2xl 12, [1400px] 8, 4xl 7, 3xl 6, xl 5, xs 4, [200px] 4, sm 3, [500px] 3, e mais 11 valores |
| Larguras de container distintas (max-w-* mx-auto) | **10** | [1600px] 18, 7xl/1280px 13, 5xl/1024px 10, [1400px] 8, 6xl/1152px 8, 4xl 4, md 2, 3xl 2, 2xl 1, xl 1 |
| Paginas sem largura maxima | **170 de 238** | 68 de 238 arquivos tem container; 170 esticam. MainLayout.tsx:200 entrega <div className="flex-1"> sem max-w e PageTransition.tsx:224 so aplica w-full min-h-full |
| Paginas com gutter lateral zero | **23** | primeiro div apos <PageTransition> sem p-/px-/py-/pt-, de 122 paginas com PageTransition; inclui /orcamentos, /pipeline, /tarefas, /territorios, /notificacoes, /webhooks |
| Sistemas de gutter concorrentes | **4** | p-6 lg:p-8 em 65 arquivos, p-4 md:p-6 lg:p-8 em 26, container (padding-inline 2rem fixo) em 84, zero padding em 23 |
| min-h-screen em paginas | **38** | 38 ocorrencias em 32 arquivos; 26 sao paginas internas dentro do MainLayout, que ja e min-h-screen (MainLayout.tsx:146) sob um topo fixo de 56px (DesktopTopBar.tsx:99) — garante 56px de rolagem em tela vazia |
| h-screen em paginas | **0** | h-screen puro nao existe em src/pages (0 ocorrencias); max-h-screen aparece 2x (toast.tsx:17, WinLossDealsDrawer.tsx:88) |
| ScrollArea com altura fixa em px | **90 de 126** | 19 valores distintos: h-[400px] 21x, h-[300px] 13x, h-[280px] 10x, h-[600px] 8x, h-[500px] 8x, etc. Apenas 24 usam max-h |
| ScrollArea de 500px ou mais | **18** | de 500px a 640px, nao cabem nos 432-483px que sobram de 768px depois do cabecalho da pagina |
| Alturas fixas h-[Npx] | **249 / 34 distintos** | 249 ocorrencias, 34 valores distintos; apenas 57 ficam ao lado de ResponsiveContainer/ChartContainer, onde a altura fixa e necessaria |
| overflow-x-auto / scroll | **62** | o wrapper de ui/table.tsx:7 ja da overflow-auto; 31 tabelas HTML cruas, das quais 3 sem container de rolagem horizontal; w-screen: 1 (WinLossDealsDrawer.tsx:88); min-w acima de 375px grandes: min-w-[800px] e min-w-[700px], ambos d |
| TableCell no app | **595** | so 36 (6%) tem truncate ou line-clamp nas 4 linhas seguintes; table-fixed nao existe em lugar nenhum do repo (0 ocorrencias), entao a largura de coluna e definida pelo conteudo |
| CardTitle no app | **860** | 4 com truncate/line-clamp nas 3 linhas seguintes; 461 truncate e 319 min-w-0 no app inteiro |
| Grids com 3+ colunas no breakpoint base | **93** | grid-cols-3 65x, grid-cols-4 12x, grid-cols-5 6x, grid-cols-7 4x, grid-cols-12 4x, grid-cols-6 2x — abaixo de 120px por coluna em 375px |
| Valores distintos de gap em grids | **12** | 892 grids com gap; gap-4 357, gap-3 232, gap-6 170 = 83% do total; os 21 grids sem gap sao todos TabsList (intencional) |
| Espacamento fora da escala | **5 de 6158** | so 5 ocorrencias de espacamento arbitrario em px no app inteiro (gap-[2px]) contra 6158 usos de gap na escala — espacamento e a parte mais consistente do sistema |
| Niveis de z-index distintos | **18** | z-10 268, z-20 36, z-50 31, z-40 7, z-100 7, z-9999 6, z-30 6, z-60 4, alem de z-9998, z-70, z-[70], z-100, z-[100], z-55, z-9, z-8, z-6, z-5 |
| Tags <img> no app | **8** | 7 reais (1 e payload de teste de XSS); 6 com object-cover, 0 com atributo width/height, 0 com aspect-* |
| TabsList no app | **94** | nenhum com overflow-x, 1 com ScrollArea (Configuracoes.tsx:130), 7 com 5+ abas sem quebra nem rolagem (ate 8 abas em SDRDashboard.tsx:331) |
| Altura consumida antes do 1o dado em 1366x768 | **260-336px de 768** | /vendas 336px (43,8%), /orcamentos 288px (37,5%), /clientes 285px (37,1%), /produtos 260px (33,9%), /pipeline 132px (17,2%); linha de tabela real = 53px (TableHead h-12 + TableCell p-4 + borda), restando 7 a 8 linhas visiveis |
| Largura da sidebar: esqueleto vs real | **288px vs 256px** | MainLayout.tsx:118 usa w-72 (288px) no fallback e ui/sidebar.tsx:22 usa 16rem (256px): o conteudo desloca 32px quando o chunk lazy resolve |
| Classes utilitarias usadas sem definicao | **34** | 15 usos de shadow-glow-accent/gold/xp/sm + 19 usos de animate-shake/fire-pulse/pulse-subtle/bounce-subtle/float-up/pulse-gentle/tada, nenhum com token correspondente no @theme de src/index.css nem no plugin tailwindcss-animate |

**Linha de base:** 28,6% (68 de 238 arquivos em src/pages definem alguma largura maxima de conteudo com 'max-w-* mx-auto'; os outros 170 esticam ate a borda da janela porque nem o MainLayout nem o PageTransition impoem largura)


### TEMA 5 - Componentes: duplicatas e divergencias (src/components/ui shadcn vs reimplementacoes proprias)

| Medida | Valor | Detalhe |
|---|---|---|
| Componentes em src/components/ui/ | **45** | 45 arquivos .tsx em src/components/ui: alert, alert-dialog, animated-counter, avatar, badge, breadcrumb, button, calendar, card, chart, checkbox, collapsible, command, dialog, drawer, dropdown-menu, form, gamified-toast, input, la |
| Arquivos .tsx auditados | **1780** | 1780 .tsx em src/ (238 em src/pages, 1426 em src/components) |
| Botao: componente vs cru estilizado | **1598 vs 39** | 1598 <Button> vs 39 <button> cru com className de estilo (de 177 <button> nativos no total, fora de ui/) |
| <Button> com override de cor/altura/padding | **511 de 1598 (32,0%)** | 511 dos 1598 usos passam className com bg-, h- ou px-/py- junto da variant; tipos: so h- (223), bg-+h- (119), h-+px/py (70), so bg- (46), bg-+h-+px/py (33), so px/py (13), bg-+px/py (7) |
| Alturas distintas de botao | **12 em override + 4 no cva** | 12 valores em className de <Button> (h-4, h-5, h-6, h-7, h-8, h-9, h-10, h-11, h-12, h-14, h-24, h-auto; h-7 com 143 e h-8 com 135 lideram) contra 4 no cva de button.tsx:28-33 (h-10, h-9, h-11, h-8) |
| Card: componente vs casca manual | **1557 vs 180** | 1557 <Card> vs 180 divs com rounded-(lg/xl/2xl) + border + p-4..8 + bg- |
| Tabela: crua vs ui/table | **31 crus / 234 vs 69 linhas** | 31 <table> crus em 29 arquivos (contra 91 arquivos que importam ui/table); 234 <TableRow> vs 69 <tr> crus |
| Paddings distintos em celula de tabela crua | **18 valores** | p-2 (69), py-3 (50), py-2 (43), px-2 (38), p-3 (29), px-4 (28), p-4 (18), py-1.5 (12), px-3 (12), py-2.5 (11), px-1 (7), py-1 (4), py-0.5 (2), p-1.5 (2), p-1 (2), p-0 (2), px-0.5 (1), p-0.5 (1) - contra h-12 px-4 (th) e p-4 (td) e |
| style inline (total / estatico / dinamico) | **632 / 295 / 337** | 632 style={{ em src/; 295 estaticos e 337 dinamicos. Props mais usadas: animationDelay (148), width (89), background (87), color (58), backgroundColor (53), filter (52), fontFamily (34), animation (27), left (24), height (24). Top |
| Cores hex literais em style inline | **9** | 9 style inline com cor hexadecimal literal: CyberArenaBackground.tsx:109,119; AuthBackground.tsx:41,56,73; BriefingHistoryTimeline.tsx:170; WinLossPrintLayout.tsx:27,47 |
| !important (css + tsx) | **73 (67 css + 6 css + 0 tsx)** | 67 em src/index.css (quase todos display: none/block em @media print, a partir da linha 1538) + 6 em src/styles/winloss-print.css (linhas 8, 9, 18...). Zero em arquivos .tsx |
| Arquivos .tsx acima de 500 linhas | **58 (8 acima de 800)** | 58 arquivos acima de 500 linhas (excluindo .test.tsx), dos quais 8 acima de 800. Maiores: TrackScenery 1397, RaceCar 939, Orcamentos 860, AccountBasedSelling 856, AutomationBuilder 850, Estoque 846, AdminComercial 824, Speedometer |
| Paginas que reimplementam o cabecalho | **136 de 190 (70 com acao)** | 190 paginas em src/pages; 151 com <h1> proprio; 136 repetem h1 + subtitulo; 70 repetem h1 + subtitulo + acao na mesma faixa. Nao existe PageHeader generico - apenas MobilePageHeader (usado por MainLayout.tsx:170) e 11 cabecalhos d |
| Componentes de cabecalho de dominio | **12 (1306 linhas)** | 12 arquivos *Header*.tsx em src/components (BICloserHeader, Client360Header, DashboardHeader, FollowUpHeader, LeadScoringHeader, MobilePageHeader, PulseScoreHeader, PricingHeader, RaceArenaHeader, SalesReportHeader, VendedorHeader |
| Implementacoes de StatCard/KPI card | **7 (1258 linhas)** | StatCard (dashboard, 311l, valor text-2xl/sm:text-4xl, hero ate text-7xl), StatCard (vendedor, 117l, text-2xl / hero text-4xl..6xl), SDRStatCard (165l, text-2xl), CloserStatCard (178l, text-2xl/3xl), CompactStatCard (80l, text-xl) |
| Variants de Badge declaradas vs usadas | **26 declaradas / 18 mortas** | 26 declaradas em src/components/ui/badge.tsx:9-...; apenas 9 aparecem em uso (outline 612, secondary 206, destructive 63, default 18, warning 10, live 2, success 2, info 2); 18 nunca usadas: active, bronze, cancelled, completed, g |
| Variants de Card declaradas vs usadas | **15 declaradas / 4 mortas** | 15 declaradas em src/components/ui/card.tsx:10-34; 1452 dos 1557 <Card> (93,3%) nao passam variant; nunca usadas explicitamente: depth, floating, ghost, glow (alem de default, que e implicita). Usadas: elevated 57, modern 20, glas |
| <Badge> com cor crua no className | **43 de 1225** | 43 <Badge> passam cor crua de paleta (bg-red-500, text-emerald-600 etc) no className. Top: Estoque.tsx (4: linhas 68,73,634,803), DealCard.tsx (3: 441,451,492), AdminComissoes.tsx (2: 460,473), CommissionRules.tsx (2: 155,170), IC |
| Spinner manual em <Button> vs prop loading | **174 vs 17 (8,9% conforme)** | button.tsx:47-48 declara loading e loadingText; apenas 17 usos passam loading={...}, enquanto 174 blocos <Button>...</Button> contem animate-spin na mao |
| Spinners e tamanhos distintos | **258 / 13 tamanhos** | 258 ocorrencias de animate-spin fora de components/ui, sem componente Spinner em ui/; 13 alturas distintas: h-4 (93), h-3 (22), h-3.5 (21), h-8 (14), h-6 (7), h-5 (5), h-12 (2), h-10 (2), h-24 (1), h-20 (1), h-16 (1), h-2 (1), h-1 |
| Progresso: componente vs trilho manual | **97 vs 51** | 97 <Progress> contra 51 divs com h-N + rounded-full + bg-(muted/secondary/gray/slate). Top: BITopClientsSection (3), NextGoalPanel (2), MyTelemetryPanel (2), PurchasePredictionCard (2), PurchaseHeatmapGrid (2) |
| title= nativo vs <Tooltip> | **62 vs 249** | 62 elementos HTML com title= fora de components/ui, contra 249 <Tooltip>. Top: RiskCompareModal (4: 157,163,304,310), ScenarioForecastAuditPanel (4: 88,232,255,307), MetasAtividades (3: 63,257,350), SalespersonWinLossTable (3: 148 |
| Campos de formulario crus | **30 crus vs 938 componentes** | 18 <input>, 12 <select>/<textarea> (fora de testes) contra 536 <Input>, 304 <Select>, 98 <Textarea> |
| Modais/overlays proprios vs <Dialog> | **9 vs 164** | 9 overlays com fixed inset-0 + z-index que substituem Dialog/Sheet: ExecutiveSummaryReport:48, DailyBriefingModal:109, VictoryLapOverlay:38, MonthlyChampionOverlay:59, StreakMilestoneOverlay:52, LevelUpOverlay:52, VictoryOverlay:7 |
| Valores distintos de z-index | **18 (12 fora da escala)** | 18 valores: z-10 (268), z-20 (36), z-50 (31), z-0 (9), z-40 (7), z-100 (7), z-9999 (6), z-30 (6), z-60 (4), z-[70] (1), z-[100] (1), z-9998 (1), z-9 (1), z-8 (1), z-70 (1), z-6 (1), z-55 (1), z-5 (1). tailwind.config.ts nao declar |
| EmptyState: variantes vs generico orfao | **11 arquivos / 0 import direto do generico** | 11 arquivos *Empty*.tsx; src/components/shared/EmptyState.tsx (263 linhas, API generica type/title/description/icon/action) tem 0 import direto de pagina - so EmptyStateProducts.tsx:3 o usa, e esse so e usado em Produtos.tsx:342 |
| Tamanhos distintos do numero de destaque | **4 na base + ate text-7xl no hero** | text-xl (CompactStatCard:58), text-2xl (SDRStatCard:115, BIMetricCard:182, vendedor/StatCard:92), text-3xl (CloserStatCard:123), text-4xl (PricingKpiCard:104, dashboard/StatCard:175 em sm:), chegando a text-5xl/6xl/7xl no modo her |
| Tokens de spacing de componente usados | **0 de 5** | tailwind.config.ts:158-164 e src/index.css:126-130 declaram card, card-sm, card-lg, section, section-lg; grep por (p/px/py/gap/m/mb/mt/space-y)-(card/section) em src/**/*.tsx retorna 0 |

**Linha de base:** 91,7% (4837 de 5277 usos de primitivas ja passam pelo componente de src/components/ui). Calculo - conformes: 1598 <Button> + 1557 <Card> + 536 <Input> + 304 <Select> + 249 <Tooltip> + 234 <TableRow> + 164 <Dialog> + 98 <Textarea> + 97 <Progress> = 4837. Reimplementacoes manuais: 180 card shells (rounded+border+p-4..8+bg-) + 69 <tr> crus + 62 title= nativos + 51 trilhos de progresso + 39 <button> crus estilizados + 18 <input> crus + 12 <select>/<textarea> crus + 9 overlays fixed inset-0 = 440.


### Tema 6 — Estados e retorno ao usuario (hover/focus/active/disabled, loading, vazio, erro, sucesso, confirmacao destrutiva)

| Medida | Valor | Detalhe |
|---|---|---|
| Primitivas interativas em src/components/ui/ | **24 de 45 arquivos** | button, input, textarea, select, checkbox, switch, radio-group, slider, tabs, toggle, toggle-group, dropdown-menu, command, dialog, sheet, drawer, alert-dialog, popover, pagination, calendar, collapsible, breadcrumb, table, sideba |
| Matriz componente x estado preenchida | **50 de 96 celulas (52%)** | foco 18/24 (75%), hover 12/24 (50%), disabled 19/24 (79%), active/pressed 1/24 (4%) |
| Primitivas sem nenhum estado de foco proprio | **6 de 24** | command.tsx, drawer.tsx, popover.tsx, collapsible.tsx, breadcrumb.tsx, table.tsx — grep -c focus em cada = 0 |
| Estado pressed (active:) no app inteiro | **26 ocorrencias / 7 variantes** | active:scale-95 (12), active:cursor-grabbing (6), active:text-sidebar-accent-foreground (2), active:scale-90 (2), active:bg-sidebar-accent (2), active:opacity-70 (1), active:scale- (1). Os 199 matches de 'active:' no grep cru sao  |
| Definicoes globais concorrentes de foco em src/index.css | **3** | linha 1408 @utility focus-ring (box-shadow triplo), linha 2325 :focus-visible (outline 2px solid primary), linha 2572 :focus-visible + button:focus-visible (box-shadow glow). A utility focus-ring e usada 1 vez |
| Variantes distintas de focus-visible: no app | **17** | ring-2 (43), outline-none (32), ring-ring (23), ring-offset-2 (18), ring-primary (13), ring-offset-background (4), ring-0 (3), ring-primary/40, ring-sidebar-ring, ring-ring/30, ring-primary/30, ring-primary/20, ring-offset-1, ring |
| outline-none / focus:outline-none em src/ | **87 / 13** | 39 linhas com outline-none sem 'ring' na mesma linha; 31 delas em src/components/ui/ |
| Arquivos .tsx com <button> nativo sem focus-visible local | **108** | 178 ocorrencias de <button; dependem exclusivamente da regra global de index.css |
| Chamadas de dados | **427 arquivos com useQuery(** | 94 em .tsx (componentes/paginas) e 333 em src/hooks/*.ts; 210 ocorrencias de supabase.from |
| Tratamento de erro em componentes .tsx com useQuery | **23 de 94 (24%)** | 22 usam isError; QueryErrorState (componente pronto, src/components/QueryErrorState.tsx) e usado em 20 lugares |
| Hooks que expoem isError | **12 de 333** | grep -rln isError src/hooks --include=*.ts |
| Loading: Skeleton vs texto vs artesanal | **798 <Skeleton> / 113 'Carregando' / 45 artesanais** | 45 linhas com animate-pulse+bg-muted no mesmo className em vez de <Skeleton>; 398 animate-pulse no total; 26 alturas h-N distintas de Skeleton |
| Paginas com isLoading mas sem Skeleton/spinner | **28 de 129** | paginas nao-test em src/pages que declaram isLoading/isPending e nao tem <Skeleton, animate-spin nem Loader2 |
| Sinal acessivel de carregamento | **aria-busy 40, role=status 18, aria-live 54** | 401 dos 413 arquivos que renderizam <Skeleton nao tem nenhum dos tres |
| Estado vazio | **262 de 829 componentes com .map sem tratamento de vazio** | em src/pages: 22 de 124. EmptyState compartilhado usado 7 vezes; 10 componentes de empty state paralelos; 536 strings 'Nenhum...' distintas |
| Confirmacao destrutiva | **8 deletes sem AlertDialog/confirm** | 90 ocorrencias de .delete() em .tsx; 43 arquivos usam AlertDialog; 1 unico window.confirm (CreateSaleDialog.tsx:174) |
| Toast de sucesso em escrita | **5 arquivos de escrita supabase sem toast.success** | 38 arquivos .tsx com insert/upsert/update/delete reais; 623 toast.success e 796 toast.error/destructive no app |
| Mutations sem feedback nenhum | **34 de 223 hooks com useMutation** | hooks em src/hooks/*.ts sem qualquer referencia a toast; em .tsx, 5 sem onError e 4 sem onSuccess |
| Botao em acao | **97 de 268 arquivos (36%)** | 268 arquivos com disabled={...isPending/isLoading/isSubmitting/loading}; so 97 tem Loader2/animate-spin junto |

**Linha de base:** 52% (50 de 96 celulas da matriz 24 primitivas interativas de src/components/ui x 4 estados hover/foco/active/disabled, contando heranca via buttonVariants e toggleVariants). Por estado: disabled 79% (19/24), foco 75% (18/24), hover 50% (12/24), pressed 4% (1/24).


### TEMA 7 — Acessibilidade

| Medida | Valor | Detalhe |
|---|---|---|
| Baseline ja medido (a11y-baseline.json) | **2 rotas de 11 declaradas / 196 do app** | a11y-baseline.json:4-7 registra auth-login: 0 e not-found: 0, medidas em 2026-12-07; tests/a11y/routes.ts:20-96 declara 11 rotas (2 publicas + 9 autenticadas); src/routes/AppRoutes.tsx tem 196 ocorrencias de path= |
| (a) <img> sem alt | **0 de 8** | 8 <img> no src, todos com alt (6 dinamico, 1 alt="" decorativo em src/pages/admin/AdminDesignInboundPage.tsx:75). A unica ocorrencia sem alt e um payload de teste XSS: src/components/executive-briefing/BriefingNarrative.test.tsx:2 |
| (b) Botao so-icone sem nome acessivel | **62 de 420** | 37 de 242 <Button size="icon"> e 25 de 178 <button> nativo so-icone, sem aria-label/title/sr-only. Parte dos 37 esta dentro de TooltipTrigger, que gera aria-describedby e nao nome acessivel |
| (c) Campo Input/Textarea/SelectTrigger sem label | **614 de 940 sem htmlFor/aria-label** | 940 campos no total; 75 dentro de <FormControl> (shadcn liga id automaticamente), 311 com <Label> visivel ao lado mas sem htmlFor, 228 sem rotulo algum |
| (c) <Label> sem htmlFor | **425 de 718** | <Label> total 718, com htmlFor 293; 425 sem htmlFor |
| (d) div/span/Card clicavel sem teclado | **23 de 27** | 27 elementos nao interativos (Card, div, span, TableRow, li) com onClick; 23 sem role, tabIndex, onKeyDown/onKeyUp/onKeyPress |
| (e) outline-none sem ring substituto | **39 de 85** | 85 ocorrencias de outline-none no src (13 focus:outline-none, 32 focus-visible:outline-none, resto solto); 39 sem ring na mesma classe, das quais 17 em <TabsContent>, focavel por teclado no Radix |
| (f) Paginas sem h1 em toda a arvore | **18 de 190** | 190 paginas em src/pages; 151 tem h1 proprio, 5 comecam em h2/h3, 34 nao tem heading no arquivo — destas 34, 21 recebem h1 de componente filho e 13 nao (11 comecam em h2/h3/h5, 2 sem heading nenhum) |
| (f) Paginas que pulam nivel de titulo | **28 de 190** | 28 paginas saltam h1 -> h3 direto, sem h2 intermediario |
| (g) Interativos com altura <= 24px | **84** | h-6 (24px): 68, h-5 (20px): 11, h-4 (16px): 4, h-2 (8px): 1 em <Button>/<button>/<Link>/<a> |
| (h) prefers-reduced-motion global | **existe, 5 blocos em src/index.css (2 duplicados)** | src/index.css:2414 e src/index.css:2683 tem blocos globais `*, *::before, *::after` duplicados (md5 identico do conteudo), mais 3 blocos especificos da Race Arena (2775, 3204, 3294). src/App.tsx:125 usa MotionConfig reducedMotion= |
| (h) Animacoes fora da cobertura CSS | **26 arquivos JS/canvas sem guarda** | 1140 classes animate-* no src (animate-pulse 388, animate-spin 251, animate-fade-in 164, animate-in 64, animate-shimmer 52) cobertas pela regra CSS global; 11 arquivos com canvas-confetti e 15 com requestAnimationFrame nao consult |
| (i) aria-live / role=status | **132 ocorrencias** | 54 aria-live + 78 role="status"/role="alert" no src; Radix Toast (src/components/ui/toast.tsx:14 ToastViewport) e sonner (src/App.tsx:131) tem regiao live propria |
| (j) <html lang> | **presente e correto** | index.html:2 <html lang="pt-BR"> |
| Skip links e landmarks | **5 skip links, 3 alvos ausentes** | src/components/accessibility/SkipLinks.tsx:15-19 define 5 destinos; renderizado em src/components/templates/MainLayout.tsx:141; alvos #main-content (MainLayout.tsx:160) e #main-navigation (MainLayout.tsx:114, 150) existem, mas #na |
| Dialog sem DialogTitle | **2 de 152** | 152 arquivos com <DialogContent>; 2 sem DialogTitle |

**Linha de base:** 51% (606 de 1182 controles medidos ja tem nome acessivel programatico: 205 de 242 <Button size=\"icon\"> + 401 de 940 campos Input/Textarea/SelectTrigger com htmlFor correspondente, aria-label ou FormControl do shadcn)


### TEMA 8 — Textos de interface e formatos pt-BR

| Medida | Valor | Detalhe |
|---|---|---|
| Caixa alta inline | **1882 ocorrencias / 442 arquivos** | 1882 ocorrencias de `uppercase` em 442 dos 1780 arquivos .tsx; 1072 linhas combinam uppercase com tracking-wide/wider/widest |
| Token .text-overline: usos x copias manuais | **1 uso do token / 433 copias manuais** | src/index.css:2558 define .text-overline (text-[10px] font-semibold uppercase tracking-widest text-muted-foreground); unico uso em src/components/goals/SalespersonGoalCard.tsx:164, contra 433 linhas que repetem a combinacao a mao |
| Distribuicao de tracking | **6 valores, 1522 ocorrencias** | tracking-widest 756, tracking-tighter 310, tracking-wider 256, tracking-tight 116, tracking-wide 81, tracking-normal 3 |
| Caixa alta em titulo de pagina | **20 de 192 h1** | 20 de 192 h1 usam uppercase; 8 usam `uppercase italic` (4 deles com codinome em ingles); 112 CardTitle/DialogTitle e 52 TabsTrigger tambem usam uppercase |
| Percentual montado a mao | **341 ocorrencias / 151 arquivos** | 297 com toFixed(n)+'%' (193 com 1 casa, 90 com 0, 14 com 2) e 44 com Math.round; apenas 2 convertem o ponto em virgula; nenhum usa Intl style:'percent' |
| Formatadores locais de percentual | **10 definicoes** | formatPct/formatPercent definidos 10 vezes em arquivos diferentes, com casas decimais e sinal divergentes; src/lib/money.ts (57 linhas) nao expoe percentual |
| Moeda: util canonico x contornos | **204 arquivos no padrao / 27 helpers locais / 42 linhas inline** | src/lib/money.ts e importado por 204 arquivos; mesmo assim ha 27 helpers locais de moeda e 42 linhas que montam R$ com template string + toFixed em 26 arquivos |
| Abreviacao de milhar | **59 em ingles / 5 em pt-BR** | 59 usos de sufixo `k` contra 5 de `mil`, enquanto formatBRLCompact (que imprime R$ 300 mil) e usado 40 vezes |
| Chamadas Intl sem locale | **42 de 210 sem locale** | 160 chamadas de toLocaleString, 119 com 'pt-BR', 38 sem argumento nenhum; 41 toLocaleDateString, 39 com 'pt-BR'; 9 toLocaleTimeString, 3 sem locale |
| date-fns sem locale ptBR | **4 chamadas com mes em ingles** | 441 chamadas de format, 331 com { locale: ptBR }; 4 chamadas com token de mes (MMM/MMMM) sem locale, que imprimem mes em ingles no eixo dos graficos de BI |
| Ingles no menu lateral | **45 de 231 titulos (19,5%)** | 231 titulos em src/components/layout/sidebar/sidebarMenuData.ts, 45 com palavra em ingles; 28 termos distintos (neural 6, scoring 5, dashboard 5, lead 4, tracking 3, intelligence 3, insights 3, forecast 3, follow-up 3) |
| Ingles em titulo de pagina | **33 de 107 (30,8%)** | 107 titulos h1 distintos, 33 com termo em ingles (Logistics Command, System Core, Comms Intel, Audit Trail, Cohort Heatmap, Ideal Customer Profile, Win/Loss Analysis, Usage Analytics, Territory Optimization, Feature Flags...) |
| Rotulos divergentes por rota | **25 rotas divergentes / 3 fontes de rotulo** | sidebarMenuData (232 titulos / 165 URLs), DesktopTopBar (30 entradas), Breadcrumbs (58 entradas); 4 divergencias sidebar x topbar e 21 sidebar x breadcrumbs |
| Negocio: Deal x Negocio x Oportunidade | **Deal 65 / Negocio 3 / Oportunidade 3** | Deal/Deals 41 em texto JSX + 24 em props de rotulo; Negocio/Negocios 1 em texto + 2 em props; Oportunidade/Oportunidades 3 em texto. Os tres convivem no modulo pipeline |
| Cliente x Conta x Empresa | **Cliente 32 / Conta 5 / Empresa 8** | Cliente 22 em texto + 10 em rotulo; Conta usado como entidade de cliente apenas em AccountBasedSelling; Empresa 6, sempre como campo do cliente. Cotacao aparece 10 vezes, todas em comentario de codigo, nenhuma na UI |
| Title Case x caixa de frase | **53,2% Title Case / 46,8% frase** | 240 rotulos de duas palavras em Title Case contra 211 em caixa de frase; entre os titulos de pagina com preposicao, 34 em Title Case e 7 em caixa de frase |
| Placeholder sem rotulo | **45 campos / 53 arquivos** | 518 placeholders em 254 arquivos; 53 arquivos (72 placeholders) nao tem Label, FormLabel, aria-label nem htmlFor; descontando buscas, 45 sao campos de dado sem rotulo |
| Erro cru do banco na interface | **154 pontos** | 63 toasts com description: error.message e 91 usos de mensagemDeErro, que devolve a mensagem crua do Postgres (em ingles) para a tela |
| Mensagens de erro genericas | **5 genuinamente genericas de 451** | 19 variantes de 'Erro ao carregar X' (todas nomeando o recurso), 380 de 'Erro ao <verbo>', 1 'Algo deu errado', 51 com 'Tente novamente'; so 5 usam 'Tente novamente.' isolado como unica descricao |
| Emoji em titulo de pagina | **9 de 107** | 9 dos 107 titulos h1 comecam com emoji (📊 📈 📡 🔥 🛡️ ⏰ 🏆); os outros 98 nao |

**Linha de base:** 52,4% (497 de 948 pontos de formatacao ja em pt-BR). Calculo por tipo de chamada, excluindo testes: date-fns format com { locale: ptBR } 331 de 441; toLocaleString('pt-BR') 119 de 160; toLocaleDateString('pt-BR') 39 de 41; toLocaleTimeString com locale 6 de 9; percentual com separador decimal pt-BR 2 de 297. O percentual e o unico grupo praticamente todo fora do padrao (0,7%).


### Tema 9 — Icones (biblioteca, emoji como icone, escala de tamanho, espessura, vocabulario)

| Medida | Valor | Detalhe |
|---|---|---|
| Bibliotecas de icone importadas em src/ | **1 (lucide-react)** | lucide-react ^1.92.0 em package.json; zero import de react-icons, @radix-ui/react-icons, heroicons, phosphor, tabler ou react-feather em src/ |
| Arquivos que importam lucide-react | **1158 de 1780 .tsx** | 1158 arquivos com import de lucide-react; 5078 especificadores importados no total |
| Nomes distintos importados de lucide-react | **323** | 87 nomes usados 1x, 44 usados 2x; top: TrendingUp(230), AlertTriangle(204), Sparkles(183), Zap(173), Target(161), Clock(152), Trophy(133), Users(119), CheckCircle2(116), Loader2(113) |
| Tags de icone renderizadas em src/ | **4831** | 4831 tags <Icone> encontradas; 4821 aplicacoes de classe de tamanho; 13 tags sem nenhuma classe de tamanho |
| Valores distintos de tamanho de icone | **19** | h-4:1989, h-3:1043, h-3.5:585, h-5:480, h-6:168, h-12:147, h-8:125, h-10:107, h-2.5:99, h-7:31, h-24:16, h-16:13, h-2:7, h-20:3, h-32:2, h-1.5:2, h-40:2, h-48:1, h-9:1 |
| Icones abaixo de 16px | **1736 (36,0%)** | h-3 (12px) 1043, h-3.5 (14px) 585, h-2.5 (10px) 99, h-2 (8px) 7, h-1.5 (6px) 2 — em 619 arquivos |
| Icones na faixa 16-20px | **2469 (51,2%)** | h-4 (16px) 1989 + h-5 (20px) 480 |
| Icones acima de 36px | **291 (6,0%)** | h-10:107, h-12:147, h-16:13, h-20:3, h-24:16, h-32:2, h-40:2, h-48:1; destes, 28 sao marca d'agua decorativa (absolute + opacity-5/10/20) |
| Icones em meio passo (fora da grade de 4px) | **684** | h-3.5 (585), h-2.5 (99), h-1.5 (2), em 334 arquivos |
| Icones dentro de <Button> e seus tamanhos | **1238 em 6 tamanhos** | h-4:744, h-3.5:236, h-3:232, h-5:18, h-8:6, h-2.5:2; buttonVariants nao define nenhuma regra [&_svg] (0 ocorrencias de '[&_svg]' em todo src/) |
| Maior numero de tamanhos aplicados ao mesmo icone | **11** | AlertTriangle 11 tamanhos, TrendingUp 10, Loader2 7 |
| Icones de estado vazio e tamanhos usados | **102 em 4 tamanhos** | h-12:54, h-10:33, h-8:14, h-16:1; o utilitario empty-state-icon (src/index.css:1011) tem 1 consumidor |
| Caixas de icone montadas a mao | **141 em 112 arquivos** | 15 tamanhos de caixa e 5 raios (rounded-full:48, rounded-xl:39, rounded-lg:36, rounded-2xl:15, rounded-md:3); a familia icon-container (src/index.css:1162-1185) tem 1 consumidor |
| Valores distintos de strokeWidth | **4 valores, 9 ocorrencias** | 2.5 (4x), 2.4 (3x), 3 (1x), 2 (1x) — todas em src/components/race/ |
| Convencoes de dimensionamento coexistindo | **3** | h-N w-N em 4634 tags, size-N em 170, width/height numerico em 3 (src/components/race/RankBadge.tsx), prop size={N} em 0 |
| Emoji pictografico fora de comentario | **646 em 220 arquivos** | 372 em arquivos .tsx, 274 em .ts; 219 delas preenchem campos chamados icon/emoji/badge/medal/symbol em 40 arquivos; top: 🔥:58, 🏆:44, 🎯:31, 🎉:29, ⚡:27, 🚀:23, 👑:20 |
| Tamanhos de icone ao lado de titulo de secao | **7** | h-4:344, h-5:142, h-8:10, h-6:6, h-7:1, h-10:1, h-12:1 (text-section-title = text-lg, 18px, src/index.css:2508) |
| Tamanhos de icone ao lado de titulo de pagina | **5** | h-6:13, h-7:9, h-8:7, h-5:1, h-10:1 (text-page-title = text-2xl, 24px, src/index.css:2503) |
| Icones interativos abaixo de 16px | **3** | src/components/pipeline/DealCard.tsx:349 (10px), src/components/assistant/DealContextSelector.tsx:110 (14px), src/components/analytics/ObjectionsLibrary.tsx:364 (12px) |
| Tokens de icone definidos e efetivamente usados | **7 definidos, 2 consumidos** | icon-container* (6 utilitarios em src/index.css:1162-1185) usado 1x em src/pages/MetasAtividades.tsx:533; empty-state-icon usado 1x em src/pages/MetasAtividades.tsx:565; tailwind.config.ts nao define nenhum token de icone |

**Linha de base:** 57.7% (2.784 de 4.821 aplicacoes de tamanho ja caem em um dos quatro degraus propostos: h-4=1989, h-5=480, h-6=168, h-12=147; os 2.037 restantes usam os outros 15 valores). Pela faixa de 16-20px para icone que acompanha texto, a aderencia e 51.2% (2.469 de 4.821)


### TEMA 10 — Controles e formularios (botoes, campos, labels, erros, mascaras, layout de form)

| Medida | Valor | Detalhe |
|---|---|---|
| Alturas de botao definidas na variante (button.tsx) | **4 valores** | src/components/ui/button.tsx:31-36 — default h-10, sm h-9, lg h-11, icon h-10, icon-sm h-8 |
| Alturas h-* aplicadas em <Button> via className | **496 ocorrencias / 13 valores distintos** | 299 nao-quadradas (override real de altura, 11 valores: h-5 h-6 h-7 h-8 h-9 h-10 h-11 h-12 h-14 h-24 h-auto) + 197 quadradas h==w (botao de icone) |
| Valores de altura de botao no total (variante + aplicado) | **13 distintos** | h-4 h-5 h-6 h-7 h-8 h-9 h-10 h-11 h-12 h-14 h-24 h-auto (+ h-2) |
| Alturas h-* aplicadas em campos (Input/SelectTrigger/Textarea) | **227 ocorrencias / 11 valores distintos** | h-1 h-3 h-4 h-6 h-7 h-8(102) h-9(72) h-10(18) h-11 h-12 h-20; padrao do componente e h-10 (input.tsx:16, select.tsx:18) e min-h-[80px] (textarea.tsx:13) |
| Campos com fonte abaixo de 16px (zoom no iOS) | **155 ocorrencias** | SelectTrigger text-xs 50, Input text-xs 47, Textarea text-xs 15, Input text-sm 19, Textarea text-sm 10, SelectTrigger text-sm 6, input nativo 7, textarea nativo 1 — mais o padrao text-sm ja embutido em input.tsx:16 |
| Campos com fonte arbitraria abaixo de 12px | **20 ocorrencias** | text-[10px] 16, text-[9px] 3, text-[11px] 1 |
| Botoes com fonte abaixo do piso de 12px | **119 ocorrencias** | text-[10px] 88, text-[11px] 19, text-[9px] 10, text-[8px] 2 — a variante ja entrega text-sm (button.tsx:7) |
| Campo e botao com alturas diferentes na mesma linha flex | **4 casos** | todos h-10 (campo, padrao) vs h-9 (Button size=sm) |
| Paginas com 2+ acao primaria (Button sem variant) visiveis | **34 de 190 paginas** | +43 componentes; 390 Button sem variant de 1582 Button no total |
| <Input> sem Label/aria-label no mesmo bloco | **109 de 508 (21,5%)** | janela de 13 linhas antes da tag, aceitando <Label>, <FormLabel>, <label>, aria-label e aria-labelledby |
| Marca de campo obrigatorio | **aria-required: 0 / asterisco em Label: 52 em 28 arquivos / atributo required: 11 em 5 arqu** | nenhum campo do app expoe obrigatoriedade a tecnologia assistiva |
| Mascaras pt-BR (CNPJ/CPF/CEP/telefone/moeda) | **0 bibliotecas, 0 mascaras de entrada** | package.json nao tem mask/imask/cleave/pattern-format; so validacao pos-digitacao em src/lib/validators/brDocuments.ts e formatacao de saida formatBRL (738 usos) |
| Formularios em multiplas colunas | **16 arquivos / 30 ocorrencias** | grid-cols-2 23, grid-cols-4 4, grid-cols-3 2, grid-cols-7 1 — dentro de <form>...</form> |
| Formularios react-hook-form/zod sem FormMessage | **1 de 18** | 17 arquivos com useForm renderizam FormMessage; src/pages/Orcamentos.tsx nao |
| Elementos nativos de formulario fora de src/components/ui/ | **<button> 171, <input> 18, <select> 12** | ignoram inteiramente a escala de alturas e fontes do design system |

**Linha de base:** 78,5% (1922 de 2447 usos de Button/Input/Textarea/SelectTrigger). Calculo: contei toda tag JSX Button, Input, Textarea e SelectTrigger em src/**/*.tsx (exceto .test.) = 2447 (Button 1582, Input 490, SelectTrigger 283, Textarea 92); considerei dentro do padrao a tag que NAO sobrescreve altura (h-* nao-quadrado) nem usa fonte arbitraria text-[Npx] = 1922 (Button 1264, Input 378, SelectTrigger 191, Textarea 89). Os 525 restantes (21,5%) saem da escala por altura ou por fonte.

---

## 3. Espaços vazios e quebras, por tela e largura

> Levantado por leitura de código (nenhuma tela interna pôde ser renderizada). Largura marcada é aquela em que o defeito aparece.

| Tela / componente | Defeito | 375 | 1366 | 1920 | Evidência |
|---|---|---|---|---|---|
| Pipeline.tsx | quebra-de-design — Remover o cartao de saude duplicado do pipeline |  | ● |  | `src/pages/Pipeline.tsx:59` |
| Pipeline.tsx | espaco-vazio — Reduzir a altura gasta antes do primeiro card do funil |  | ● |  | `src/components/pipeline/PipelineBoard.tsx:290` |
| PipelineColumn.tsx | fora-de-proporcao — Estreitar a coluna do funil para caber mais etapas em 1366 | ● | ● |  | `src/components/pipeline/PipelineColumn.tsx:80` |
| PipelineBoard.tsx | quebra-de-design — Fazer a grade de colunas seguir o numero real de etapas | ● |  | ● | `src/components/pipeline/PipelineBoard.tsx:358` |
| DealCard.tsx | quebra-de-design — Parar de cobrir o nome do cliente com a camada de acoes rapida | ● |  |  | `src/components/pipeline/DealCard.tsx:222` |
| DealCard.tsx | quebra-de-design — Unificar os quatro avisos de risco empilhados no mesmo card |  | ● |  | `src/components/pipeline/DealCard.tsx:405` |
| PipelineBoard.tsx | quebra-de-design — Tirar o esqueleto de carregamento de dentro da fileira de colu |  | ● |  | `src/components/pipeline/PipelineBoard.tsx:359` |
| KanbanClientes.tsx | quebra-de-design — Corrigir a classe quebrada do titulo do Kanban de Clientes |  | ● |  | `src/pages/KanbanClientes.tsx:46` |
| ClientKanban.tsx | fora-de-proporcao — Empilhar as colunas do Kanban de Clientes no celular | ● |  |  | `src/components/clients/ClientKanban.tsx:100` |
| ClientKanban.tsx | espaco-vazio — Acertar a altura das colunas do Kanban de Clientes |  | ● |  | `src/components/clients/ClientKanban.tsx:138` |
| PipelineBoard.tsx | fora-de-proporcao — Padronizar a escala de botao das barras do funil |  | ● |  | `src/components/pipeline/PipelineBoard.tsx:321` |
| Tarefas.tsx | quebra-de-design — Padronizar o container de pagina das 7 telas |  |  | ● | `src/pages/Tarefas.tsx:29` |
| Clientes.tsx | fora-de-proporcao — Tirar min-h-screen das paginas dentro da casca |  | ● |  | `src/pages/Clientes.tsx:135` |
| SaleHUDCard.tsx | quebra-de-design — Aplicar tabular-nums em todo valor monetario e numerico |  | ● |  | `src/components/sales/SaleHUDCard.tsx:137` |
| Estoque.tsx | quebra-de-design — Alinhar numero a direita nas tabelas |  | ● |  | `src/pages/Estoque.tsx:825` |
| Produtos.tsx | quebra-de-design — Aumentar a reserva de espaco dos botoes no card de produto |  | ● |  | `src/pages/Produtos.tsx:265` |
| Produtos.tsx | fora-de-proporcao — Truncar o nome do produto no card |  | ● |  | `src/pages/Produtos.tsx:280` |
| Estoque.tsx | quebra-de-design — Trocar as duas tabelas cruas de Estoque pelo componente de tab |  | ● |  | `src/pages/Estoque.tsx:454` |
| Estoque.tsx | fora-de-proporcao — Reduzir a altura da linha do inventario para caber 8 linhas na |  | ● |  | `src/pages/Estoque.tsx:481` |
| Vendedores.tsx | espaco-vazio — Subir o ranking completo para a dobra em Vendedores |  | ● |  | `src/pages/Vendedores.tsx:120` |
| Fornecedores.tsx | quebra-de-design — Corrigir as classes conflitantes dos titulos de KPI em Fornece |  | ● |  | `src/pages/Fornecedores.tsx:245` |
| Fornecedores.tsx | quebra-de-design — Pôr o cadastro de fornecedor em uma coluna com mascara pt-BR | ● |  |  | `src/pages/Fornecedores.tsx:144` |
| AccountDetail.tsx | fora-de-proporcao — Mostrar o nome da conta como titulo de pagina, em h1 e 24px |  | ● |  | `src/pages/AccountDetail.tsx:67` |
| StatCard.tsx | fora-de-proporcao — Reduzir o numero heroi do painel do vendedor de 60px para o te |  | ● |  | `src/components/vendedor/StatCard.tsx:92` |
| StatCard.tsx | quebra-de-design — Aplicar tabular-nums nos numeros que entram animados |  | ● |  | `src/components/vendedor/StatCard.tsx:91` |
| VendedorDashboard.tsx | fora-de-proporcao — Subir os quatro KPIs do vendedor para logo abaixo do cabecalho |  | ● |  | `src/pages/VendedorDashboard.tsx:264` |
| VendedorHeader.tsx | quebra-de-design — Remover a variante de breakpoint vazia no titulo do vendedor |  | ● |  | `src/components/vendedor/VendedorHeader.tsx:56` |
| VendedorBottomRow.tsx | quebra-de-design — Alinhar os valores das listas do rodape do vendedor com tabula |  | ● |  | `src/components/vendedor/VendedorBottomRow.tsx:45` |
| AcompanhamentoPedidoDetalhe.ts | espaco-vazio — Juntar os dois cards de excecao comercial em um so |  | ● |  | `src/components/orders/PedirExcecaoComercial.tsx:109` |
| PedirExcecaoComercial.tsx | quebra-de-design — Igualar o tamanho dos titulos de card na tela do pedido |  | ● |  | `src/components/orders/PedirExcecaoComercial.tsx:111` |
| AcompanhamentoPedidoDetalhe.ts | espaco-vazio — Padronizar a largura maxima de conteudo nas telas do cluster |  |  | ● | `src/pages/AcompanhamentoPedidoDetalhe.tsx:34` |
| AccountDetail.tsx | fora-de-proporcao — Reduzir para 20px o icone ao lado do nome da conta |  | ● |  | `src/pages/AccountDetail.tsx:68` |
| Comissoes.tsx | fora-de-proporcao — Subir para 12px os textos de apoio abaixo do piso |  | ● |  | `src/pages/Comissoes.tsx:97` |
| MetasAtividades.tsx | fora-de-proporcao — Reduzir os titulos e numeros gigantes de /metas-atividades e d |  | ● |  | `src/pages/MetasAtividades.tsx:255` |
| MetasAtividades.tsx | espaco-vazio — Encurtar o cabecalho de /metas-atividades para o dado aparecer |  | ● |  | `src/pages/MetasAtividades.tsx:246` |
| Comissoes.tsx | quebra-de-design — Aplicar tabular-nums em todos os valores monetarios do cluster |  | ● |  | `src/pages/Comissoes.tsx:105` |
| AlcadaDesconto.tsx | quebra-de-design — Alinhar valores monetarios a direita nas listas financeiras |  | ● |  | `src/pages/admin/AlcadaDesconto.tsx:95` |
| ROIDashboard.tsx | quebra-de-design — Corrigir a classe quebrada do titulo de /roi |  | ● |  | `src/pages/ROIDashboard.tsx:134` |
| Comissoes.tsx | quebra-de-design — Resolver o conflito de tamanho nos rotulos de KPI de comissoes |  | ● |  | `src/pages/Comissoes.tsx:216` |
| ActivityLogForm.tsx:418 | fora-de-proporcao — Subir os campos do formulário de atividade para 16px no celula | ● | ● |  | `src/components/activities/ActivityLogForm.tsx:418` |
| ActivityLogForm.tsx:364 | quebra-de-design — Quebrar a grade de 7 tipos de atividade quando o cartão é estr | ● | ● |  | `src/components/activities/ActivityLogForm.tsx:364` |
| Cadencias.tsx:126 | espaco-vazio — Padronizar o respiro lateral das seis telas do cluster |  |  | ● | `src/pages/Tarefas.tsx:29` |
| Agenda.tsx:365 | espaco-vazio — Aproveitar a largura do monitor de 1920 na Agenda |  |  | ● | `src/pages/Agenda.tsx:365` |
| Agenda.tsx:86-91 | fora-de-proporcao — Reduzir o peso visual das colunas Concluídos e Cancelados na A | ● |  |  | `src/pages/Agenda.tsx:402` |
| dialog.tsx:37 | quebra-de-design — Dar rolagem ao diálogo Novo evento da Agenda | ● | ● | ● | `src/pages/Agenda.tsx:143` |
| Cadencias.tsx:145-153 | quebra-de-design — Deixar o cabeçalho de Cadências quebrar linha em 1366 |  | ● |  | `src/pages/Cadencias.tsx:145` |
| Cadencias.tsx:211-396 | espaco-vazio — Subir a lista Suas Cadências para perto do topo da aba Monitor |  | ● | ● | `src/pages/Cadencias.tsx:264` |
| TaskQueue.tsx:209-304 | quebra-de-design — Deixar a barra de filtros de Tarefas quebrar linha | ● |  |  | `src/components/tasks/TaskQueue.tsx:210` |
| FollowUpLeadCard.tsx:86-203 | quebra-de-design — Empilhar as ações do cartão de lead no celular | ● |  |  | `src/components/follow-up/FollowUpLeadCard.tsx:205` |
| Calendario.tsx:16 | quebra-de-design — Dar largura mínima às células do calendário no celular | ● |  | ● | `src/components/calendar/ActivityCalendar.tsx:253` |
| ActivityStats.tsx:113 | fora-de-proporcao — Igualar o tamanho dos números de KPI entre os painéis do clust | ● | ● |  | `src/components/activities/ActivityStats.tsx:143` |
| NavItem.tsx | fora-de-proporcao — Subir o rotulo do item de menu de 13px para 14px |  | ● |  | `src/components/navigation/NavItem.tsx:93` |
| AppSidebar.tsx | espaco-vazio — Recuperar altura util da sidebar reduzindo o cromo fixo |  | ● |  | `src/components/organisms/AppSidebar.tsx:228-232 (cab` |
| NavGroup.tsx | fora-de-proporcao — Subir os rotulos de grupo do menu de 10px para 12px |  | ● |  | `src/components/navigation/NavGroup.tsx:38 (text-[10p` |
| AppSidebar.tsx | fora-de-proporcao — Eliminar os textos abaixo de 12px da casca |  | ● |  | `src/components/organisms/AppSidebar.tsx:249 (text-[8` |
| AppSidebar.tsx | quebra-de-design — Fazer caber o rotulo dos tres botoes de modo de visao |  | ● |  | `src/components/organisms/AppSidebar.tsx:273 (text-[1` |
| AppSidebar.tsx | quebra-de-design — Fazer o bloco de marca caber na sidebar recolhida |  | ● |  | `src/components/organisms/AppSidebar.tsx:228 (px-4 pt` |
| components (novo componente co | quebra-de-design — Criar um cabecalho de pagina compartilhado | ● |  |  | `busca por *PageHeader*/*PageTitle* em src/ retorna s` |
| dialog.tsx | quebra-de-design — Limitar a altura dos modais a viewport |  | ● |  | `src/components/ui/dialog.tsx:37 (grid w-full max-w-l` |
| CloserStatCard.tsx | fora-de-proporcao — Reduzir o numero de destaque ao teto de 32px |  | ● | ● | `src/components/closer/CloserStatCard.tsx:123` |
|  | quebra-de-design — Parar de sobrescrever o tamanho do titulo de secao |  | ● |  | `src/components/sdr/ProspectingFunnel.tsx:42` |
| SchedulingRateGauge.tsx | quebra-de-design — Trocar os fundos pretos fixos por token de tema |  | ● |  | `src/components/sdr/SchedulingRateGauge.tsx:75` |
| CloserDashboard.tsx | espaco-vazio — Fechar o buraco da fileira de pendencias do Closer |  | ● |  | `src/pages/CloserDashboard.tsx:185` |
| BIGestor.tsx | quebra-de-design — Caber o valor em reais nos KPIs de 6 colunas do BI |  | ● |  | `src/pages/BIGestor.tsx:233` |
| StatCard.tsx | quebra-de-design — Remover o selo de confianca fixo e invisivel do card heroi |  | ● |  | `src/components/dashboard/StatCard.tsx:204` |
| SDRDashboard.tsx | espaco-vazio — Reduzir a caixa vazia do Power Dialer e corrigir a data com ma |  | ● |  | `src/pages/SDRDashboard.tsx:477` |
| Orcamentos.tsx | quebra-de-design — Trocar o fundo dos ícones dos cartões de resumo |  | ● |  | `src/pages/Orcamentos.tsx:734` |
| Orcamentos.tsx | quebra-de-design — Dar rolagem ao diálogo Novo CPQ |  | ● | ● | `src/pages/Orcamentos.tsx:368` |
| Orcamentos.tsx | quebra-de-design — Empilhar o formulário em uma coluna no celular | ● |  |  | `src/pages/Orcamentos.tsx:380` |
| Orcamentos.tsx | quebra-de-design — Deixar visíveis as bolinhas de cor dos filtros de situação |  | ● |  | `src/pages/Orcamentos.tsx:778` |
| Orcamentos.tsx | quebra-de-design — Remover a classe de animação que não existe |  | ● |  | `src/pages/Orcamentos.tsx:730` |
| Orcamentos.tsx | fora-de-proporcao — Tornar a lista de propostas responsiva e caber mais linhas |  | ● |  | `src/pages/Orcamentos.tsx:836` |
| QuoteCadencesPage.tsx | espaco-vazio — Subir a lista de cadências para dentro da primeira tela |  | ● |  | `src/pages/QuoteCadencesPage.tsx:209` |
| QuoteCard.tsx | quebra-de-design — Permitir que a linha de ações quebre em telas estreitas | ● | ● | ● | `src/components/quotes/QuoteCard.tsx:163` |
| Orcamentos.tsx | fora-de-proporcao — Alinhar o campo de desconto com os demais campos |  | ● |  | `src/pages/Orcamentos.tsx:606` |
| QuoteCadenceFilters.tsx | fora-de-proporcao — Padronizar o tamanho dos rótulos de campo |  | ● |  | `src/components/cadences/quote/QuoteCadenceFilters.ts` |
| Orcamentos.tsx | espaco-vazio — Dar o padding de página a /orcamentos |  | ● |  | `src/pages/Orcamentos.tsx:343` |

**77 defeitos de vazio, quebra ou proporção localizados em tela.**

---

## 4. Na cadeira do usuário (Fase 2) — 46 telas percorridas

> Percurso feito pelo código, tela a tela, respondendo em cada passo: (1) a pessoa sabe o que fazer aqui? (2) enxerga onde clicar sem procurar? (3) entende que aquele controle faz o que ela quer? (4) depois de agir, vê que deu certo?


### D — PIPELINE E KANBAN

| Rota | Tipo | O que a pessoa procura primeiro | Ação principal | Maior texto | Altura perdida antes do 1º dado (1366) | Veredito |
|---|---|---|---|---|---|---|
| `/pipeline` | kanban | Quais negocios estao parados ou perto de fechar, e em que etap | Arrastar o card de negocio para a proxima etapa | 24px — text-page-title = text-2xl (src/index.c | ~720px estimados a partir do codigo em 1366x | **reprovada** |
| `/kanban-clientes` | kanban | Quais clientes da carteira estao em risco ou inativos e quanto | Arrastar o cliente para outro estagio de relacionamento | 20px — text-xl sobrescrevendo text-page-title  | ~190px estimados em 1366x768: barra superior | **reprovada** |

**Heurísticas de Nielsen que falham neste cluster:** Falham 6 das 10 neste cluster, com evidencia. (1) Visibilidade do estado do sistema: a falha ao mover cliente nao produz nenhum retorno — useUpdateKanbanStatus sem onError (src/hooks/crm/useClientKanban.ts:42-66) e toast so de sucesso (ClientKanban.tsx:80); a lista sem isError (ClientKanban.tsx:51) mostra 'Estagio Vazio' (:216) tanto para carteira vazia quanto para erro. No /pipeline a heuristica e atendida: ha toast de sucesso, de conflito e de erro (usePipeline.ts:225-237). (2) Correspondencia com o mundo real: identificador tecnico no lugar do nome da etapa no aviso (useMultiplePipelines.ts:174) e ingles em tela pt-BR — 'Create Task for' (KanbanClientes.tsx:68), 'Pipeline Health: Healthy' (PipelineHealthScore.tsx:42), 'Coverage Ratio' (:60), 'Target: 3.0x' (:73), 'Stages' (DealTimeline.tsx:72). (4) Consistencia e padroes: tres paddings de pagina diferentes para telas irmas — /pipeline


### CLUSTER B — Listas e tabelas do CRM (/clientes, /vendas, /produtos, /vendedores, /estoque, /fornecedores, /tarefas)

| Rota | Tipo | O que a pessoa procura primeiro | Ação principal | Maior texto | Altura perdida antes do 1º dado (1366) | Veredito |
|---|---|---|---|---|---|---|
| `/clientes` | catalogo (grade de car | achar um cliente pelo nome e ver o LTV dele | abrir Visao 360 / editar (4 botoes icone no canto do card, | 24px — .text-page-title = text-2xl (src/index. | ~277px: 56px barra fixa (DesktopTopBar.tsx:9 | **reprovada** |
| `/vendas` | lista (cards HUD de 1  | quanto vale o negocio e em que status ele esta | agir no negocio: e-mail IA, WhatsApp, cadencia, registrar  | 24px — text-2xl do Volume Bruto (src/component | ~395px: 56 barra + 24 p-6 + ~77 cabecalho +  | **reprovada** |
| `/produtos` | catalogo (grade de ate | preco e estoque do produto | editar produto / ver historico de estoque (Produtos.tsx:23 | 24px — .text-page-title (Produtos.tsx:159); ma | ~244px: 56 barra + 24 p-6 + ~44 cabecalho (P | **reprovada** |
| `/vendedores` | lista/ranking (grade d | minha posicao no ranking e quanto falta para a meta | abrir o painel do vendedor (Link para /vendedor/:id, Vende | 24px — .text-page-title (Vendedores.tsx:86); n | ~1240px: 56 barra + 24 p-6 + ~44 cabecalho + | **reprovada** |
| `/estoque` | tabela (2 tabelas HTML | qual item esta abaixo do minimo e vai faltar | lancar movimentacao de estoque (Estoque.tsx:196-300) | 30px — text-3xl nos 4 KPIs (Estoque.tsx:314, 3 | ~492px: 56 barra + 24 p-6 (Estoque.tsx:173)  | **reprovada** |
| `/fornecedores` | tabela (SupplierTable) | prazo de pagamento e lead time do fornecedor | cadastrar fornecedor (Fornecedores.tsx:122-239) | 24px — .text-metric = text-2xl (src/index.css: | ~428px: 56 barra + 24 p-6 (Fornecedores.tsx: | **reprovada** |
| `/tarefas` | kanban/lista (TaskQueu | qual a proxima tarefa que precisa ser feita hoje | concluir/reagendar tarefa dentro do TaskQueue | 24px — .text-page-title (Tarefas.tsx:42) | ~366px: 56 barra + 0 (a pagina nao tem paddi | **reprovada** |

**Heurísticas de Nielsen que falham neste cluster:** Falham 6 das 10 neste cluster, com evidencia: 1. Visibilidade do estado do sistema — FALHA. O botao 'Filtros' nao mostra filtro ativo nenhum com o popover fechado (src/components/shared/FilterPopover.tsx:40), em 3 telas; em /fornecedores o dialogo fecha antes do resultado da gravacao (Fornecedores.tsx:62) e nao ha mensagem de sucesso nem de erro; 4 listas nao dizem quantos registros existem por nao terem paginacao (Estoque.tsx:470, 788; SupplierTable.tsx:77; Vendedores.tsx:211). 2. Correspondencia entre o sistema e o mundo real — FALHA (a mais grave). /estoque esta em ingles militarizado: 'Logistics Command', 'Deploy Movement', 'Target Unit', 'Operational Briefing', 'Intake (+)' / 'Release (-)' (Estoque.tsx:183, 198, 214, 281, 249, 255) — 31 rotulos distintos, 59 ocorrencias. O vendedor de brindes nao tem como saber se 'Release' tira ou poe produto. Somam-se selos que nao descrevem nada 


### CLUSTER E — TELAS DE DETALHE

| Rota | Tipo | O que a pessoa procura primeiro | Ação principal | Maior texto | Altura perdida antes do 1º dado (1366) | Veredito |
|---|---|---|---|---|---|---|
| `/contas/:id` | detalhe | Quem e esta conta e o quanto ela esta coberta: nome, tier/scor | Nenhuma — a tela e so leitura; nao ha editar conta, adicio | 18px — nome da conta em text-section-title, sr | ~225px em 1366x768 (barra superior 56 + py-6 | **reprovada** |
| `/vendas/:id` | detalhe (inexistente — | Os dados da venda apontada pelo link: cliente, valor, status | Nenhuma — `<Navigate to="/vendas" replace />` descarta o i | nao se aplica — a rota so redireciona (src/rou | nao se aplica — a tela nao existe; vale a al | **reprovada** |
| `/vendedor/:id` | painel | Quanto ja vendeu no mes, quanto falta para a meta e quanto vai | Abrir o assistente pessoal e trabalhar as tarefas atribuid | 60px — valor heroi em lg:text-6xl, src/compone | ~284px ate o percentual da meta e ~1000px at | **reprovada** |
| `/acompanhamento-pedidos/:id` | detalhe | Em que etapa o pedido esta e quando foi o ultimo movimento | Pedir excecao comercial de prazo ou de frete | 24px — h1 'Pedido #...' em text-2xl, src/pages | ~320px em 1366x768 (barra superior 56 + py-6 | **reprovada** |

**Heurísticas de Nielsen que falham neste cluster:** Falham 6 das 10 neste cluster. (1) Visibilidade do estado do sistema: /contas/:id fica em esqueleto permanente quando a consulta falha ou o id nao existe, porque o unico ramo de saida e `if (isLoading || !account)` (src/pages/AccountDetail.tsx:34) e o hook lanca em erro (src/hooks/engagement/useAccountEngagement.ts:38) — a pessoa nunca sabe se ainda esta carregando. (2) Correspondencia com o mundo real: a trilha de navegacao mostra o UUID da entidade como item mais destacado nas quatro rotas (src/components/navigation/Breadcrumbs.tsx:125 e 231-237), comeca em 'Home' (linha 120) e exibe slugs crus como 'Acompanhamento-pedidos' e 'Abm' por falta de rotulo (linhas 40-98); o detalhe da conta ainda titula o bloco principal de 'Buying Committee' (src/components/engagement/Account/BuyingCommitteeCard.tsx:43). (3) Controle e liberdade do usuario: voltar do detalhe do pedido devolve a lista com a


### F — Aprovação e Financeiro (/aprovacoes, /comissoes, /metas, /metas-atividades, /forecast, /revenue-forecast, /roi, /admin/alcada-desconto)

| Rota | Tipo | O que a pessoa procura primeiro | Ação principal | Maior texto | Altura perdida antes do 1º dado (1366) | Veredito |
|---|---|---|---|---|---|---|
| `/aprovacoes` | lista/cartoes + formul | quantos pedidos estao pendentes e, em cada um, de quem e, de q | Aprovar ou Rejeitar o pedido pendente (linhas 673-696) | 24px (text-2xl) — src/pages/ApprovalWorkflowsP | ~256px ate o primeiro numero (56 topbar h-14 | **reprovada** |
| `/comissoes` | lista/cartoes com abas | quanto vou receber e o que ja esta pago | filtrar por status nas abas (linhas 232-264) — tela de con | 24px (text-2xl, linha 222) | ~286px ate o primeiro KPI (56 + 24 py-6 + ~7 | **reprovada** |
| `/metas` | painel | quanto falta para bater a meta do mes | Configurar metas (linha 96) / Resync (linha 102) | 24px (text-2xl, linhas 137/156/175/194) | ~190px ate o primeiro KPI (56 + 24 p-6 + ~86 | **reprovada** |
| `/metas-atividades` | painel + ranking | quem esta abaixo da meta de atividades hoje | Registrar Atividade (linhas 287-297) | 96px (text-8xl a partir de 640px de largura) — | ~402px ate o primeiro numero dos cards de re | **reprovada** |
| `/forecast` | painel | quanto o pipeline deve fechar no mes e se bate a meta | consulta; leitura dos cenarios e dos estagios | 24px (text-page-title, linha 126) com valores  | ~264px ate o primeiro numero (56 + 32 lg:p-8 | **reprovada** |
| `/revenue-forecast` | painel | projecao de receita do horizonte e o gap contra a meta | trocar horizonte 30/60/90 (linhas 130-143) e gravar Snapsh | 48px (text-5xl) — src/components/forecast/Scen | ~250px ate o primeiro numero (56 + 24 py-6 + | **reprovada** |
| `/roi` | painel + ranking | qual vendedor da retorno e qual esta no prejuizo | trocar periodo 1/3/6/12 meses (linhas 161-174) | 30px (text-3xl, linhas 199/232/257/282) | ~190px ate o primeiro KPI (56 + 32 lg:p-8 +  | aprovada |
| `/admin/alcada-desconto` | configuracao + fila de | quais pedidos de desconto estao na fila e qual a margem de cad | Aprovar / Recusar o pedido da fila (linhas 151-163) | 24px (text-2xl, linha 465) | ~200px ate o conteudo da aba (56 + 24 p-6 +  | **reprovada** |

**Heurísticas de Nielsen que falham neste cluster:** Falham 6 das 10 neste cluster, todas com evidencia lida no codigo. 1. Visibilidade do estado do sistema — a mais ferida. /forecast devolve area em branco quando nao ha dado (src/components/analytics/WeightedForecastDashboard.tsx:115); /revenue-forecast fica preso no esqueleto no erro (src/components/forecast/RevenueForecastHub.tsx:68); o botao de snapshot grava sem confirmar nada (RevenueForecastHub.tsx:183); /metas mostra R$ 0 quando a leitura falha (src/pages/Metas.tsx:138). Dez queries do cluster expoem erro em apenas tres telas (/comissoes via QueryErrorState em Comissoes.tsx:57, /roi em ROIDashboard.tsx:80). 2. Correspondencia entre o sistema e o mundo real — titulos em ingles e apelidos no lugar do nome do negocio: 'Strategic Command' para Metas (Metas.tsx:73), 'Revenue Intelligence'/'Neural Forecast Hub' (RevenueForecastHub.tsx:120 e sidebarMenuData.ts:315), 'Target OK'/'GAP' (Sce


### G — Rotina diária (/agenda, /atividades, /calendario, /tarefas, /cadencias, /follow-up + ActivityLogForm)

| Rota | Tipo | O que a pessoa procura primeiro | Ação principal | Maior texto | Altura perdida antes do 1º dado (1366) | Veredito |
|---|---|---|---|---|---|---|
| `/agenda` | lista/tabela (quatro l | O que está pendente para hoje e a que horas | Novo evento; concluir um evento pendente | 24px — text-page-title (text-2xl) em src/pages | ~190px (barra superior sticky h-14 = 56 + py | **reprovada** |
| `/atividades` | formulário + lista (re | Quantos contatos já registrei hoje e qual registrar agora | Registrar Atividade | 24px — text-page-title em src/pages/Atividades | ~404px (56 barra + 24 padding + 54 título +  | **reprovada** |
| `/calendario` | painel/calendário mens | Em que dia está cada tarefa e o que cai hoje | Arrastar uma tarefa para outro dia (reagendar) | 24px — text-2xl nos três números de KPI, em sr | ~216px em 1366 (56 barra + 32 p-4/lg:p-8 + ~ | **reprovada** |
| `/tarefas` | kanban/lista (três col | Quais tarefas são de hoje e quais estão atrasadas | Concluir tarefa; gerar tarefas de follow-up | 24px — text-page-title em src/pages/Tarefas.ts | ~262px (56 barra + 0 padding da página + 78  | **reprovada** |
| `/cadencias` | painel + lista (seis a | Quais tarefas de cadência caem hoje e quais cadências estão at | Nova Cadência; concluir/pular tarefa do dia | 24px — text-page-title em src/pages/Cadencias. | ~298px até o primeiro número de KPI (56 + 24 | **reprovada** |
| `/follow-up` | lista de cartões com p | Quais leads estão esfriando e quanto valor está em risco | Criar tarefa de follow-up; enviar WhatsApp | 24px — text-page-title em src/components/follo | ~300px até o primeiro cartão de lead (56 bar | **reprovada** |

**Heurísticas de Nielsen que falham neste cluster:** 1. Visibilidade do estado do sistema — FALHA. useCreateActivity não tem onSuccess com mensagem nem onError próprio (src/hooks/activities/useActivities.ts:447), e o onError global ignora 401/403 (src/App.tsx:97-100), que é o código da RLS citada no próprio componente (src/components/activities/ActivityLogForm.tsx:139-140): registrar atividade, a ação principal de /atividades, não confirma nem acusa falha. Os cartões-filtro de temperatura em src/components/follow-up/FollowUpStatsGrid.tsx:162-165 também não indicam qual está ativo. 2. Correspondência com o mundo real — FALHA. Atalhos de desfecho imprimem o valor interno em inglês: '+connected', '+no', '+scheduled' (src/components/activities/ActivityLogForm.tsx:500); a aba 'Templates SINGU' (src/pages/Cadencias.tsx:191) usa nome de produto externo. 4. Consistência e padrões — FALHA, a mais recorrente do cluster. Quatro receitas de padding de


### H — Casca e navegação (MainLayout, sidebar, top bar, breadcrumb, command palette, casca mobile) — vale para as 196 rotas de src/routes/AppRoutes.tsx

| Rota | Tipo | O que a pessoa procura primeiro | Ação principal | Maior texto | Altura perdida antes do 1º dado (1366) | Veredito |
|---|---|---|---|---|---|---|
| `todas as 196 rotas (casca desktop, sidebar expandida)` | casca/navegacao | onde estou e para onde ir (nome da pagina + item ativo do menu | navegar para outra tela pelo menu lateral | 16px — 'PROMO CHAMPIONS' text-base em AppSideb | estimativa de codigo: 57px so de casca (Desk | **reprovada** |
| `todas as 196 rotas (casca desktop, sidebar recolhida 48px)` | casca/navegacao | qual icone corresponde a tela que quero | navegar por icone, reabrir a sidebar | nenhum texto visivel (rotulos escondidos em Na | 57px de top bar; a sidebar recolhida nao con | **reprovada** |
| `73 rotas de nivel 2+ e 93 rotas de nivel 1 sem chip (barra de titulo/breadcrumb)` | casca/navegacao | o nome desta pagina e o caminho de volta | voltar um nivel | 14px — text-sm no <nav> (Breadcrumbs.tsx:172); | ocupa a faixa de 56px da top bar, nao soma a | **reprovada** |
| `global — Command Palette (Cmd+K)` | catalogo/busca | achar a tela certa digitando o nome | abrir o destino digitado | 14px — text-sm no input (command.tsx:49) e nos | dialogo de 512px de largura (max-w-lg herdad | **reprovada** |
| `todas as 196 rotas em 375x812 (casca mobile)` | casca/navegacao | nome da tela atual e como voltar | voltar / trocar de secao pela barra inferior | 18px — text-lg no h1 (MobilePageHeader.tsx:66) | 56px de cabecalho (MobilePageHeader.tsx:50)  | **reprovada** |
| `global — painel de notificacoes (sino da top bar)` | lista | o que exige acao agora | abrir a notificacao / marcar como lida | 14px — CardTitle text-sm (NotificationCenter.t | popover de 420px de largura (NotificationPop | **reprovada** |

**Heurísticas de Nielsen que falham neste cluster:** Falham 7 das 10 heuristicas, todas com evidencia medida nesta sessao. 1. Visibilidade do status do sistema — FALHA, a mais grave do cluster. (a) 93 das 122 rotas de nivel 1 nao tem chip de titulo na top bar, porque PAGE_TITLES so cobre 30 chaves (DesktopTopBar.tsx:38-69,124). (b) 162 das 196 rotas caem no fallback { title: 'PROMO CHAMPIONS' } (useMobileNavigation.ts:73), o que faz a aba do navegador virar 'PROMO CHAMPIONS | Promo Champions' (MainLayout.tsx:105-106), o h1 mobile exibir a marca no lugar do nome da tela (MobilePageHeader.tsx:66) e o leitor de tela anunciar 'Você está em PROMO CHAMPIONS' a cada rota (MainLayout.tsx:96). (c) O item ativo do menu existe e tem marca (NavItem.tsx:54-66), mas seu rotulo fica em 3,56:1 de contraste contra o proprio fundo ativo, abaixo dos 11,9:1 dos itens inativos — o estado atual e o mais apagado da lista. (d) Dois itens da paleta nao fazem nada 


### A — Paineis de entrada (/sdr, /closer, /dashboard/:section, /bi-vendedor, /bi-gestor)

| Rota | Tipo | O que a pessoa procura primeiro | Ação principal | Maior texto | Altura perdida antes do 1º dado (1366) | Veredito |
|---|---|---|---|---|---|---|
| `/sdr` | painel | Quantos leads tenho hoje e quais exigem acao agora (quentes /  | Iniciar a fila do Power Dialer e ligar para o proximo lead | 36px (text-4xl) — src/components/sdr/Schedulin | ~550px estimados a partir do codigo: barra f | **reprovada** |
| `/closer` | painel | Quanto ja faturei no mes e o que esta parado em proposta/negoc | Abrir a pendencia (orcamento aguardando) e dar o proximo p | 96px (text-8xl em md+, ou seja ja no notebook  | ~164px estimados: barra fixa 56px + p-6 24px | **reprovada** |
| `/dashboard/visao-geral` | painel | Faturamento do periodo e progresso da meta | Trocar o periodo e descer para o grafico de vendas / progr | 60px em 1366px (lg:text-6xl) e 72px em 1920px  | ~670px estimados: barra fixa 56px + faixa de | **reprovada** |
| `/dashboard/performance` | painel | Quanto falta para a meta de faturamento, vendas, conversao e t | Filtrar por vendedor/periodo e abrir o detalhamento de um  | 30px (text-3xl) no numero do medidor — src/com | ~1000px estimados: os ~670px de preambulo de | **reprovada** |
| `/dashboard/inteligencia` | painel | Quais alertas e zonas de risco exigem decisao | Abrir a aba certa (cockpit / skills / zonas / performance  | 60px herdado do heroi de KPI (StatCard.tsx:175 | ~740px estimados: ~670px do preambulo de Ind | **reprovada** |
| `/dashboard/engajamento` | painel | Como esta o humor/engajamento do time hoje | Responder o pulso do dia ou o quiz | 60px herdado do heroi de KPI (StatCard.tsx:175 | ~700px estimados: ~670px do preambulo de Ind | **reprovada** |
| `/bi-vendedor` | painel | Minha comissao do mes e quanto falta para a meta | Ler o progresso da meta e conferir faturamento/comissao | 36px (text-display = text-3xl md:text-4xl, def | ~290px estimados: barra fixa 56px + p-6 24px | **reprovada** |
| `/bi-gestor` | painel | Faturamento do time contra a meta e quem esta abaixo | Identificar negocios estagnados / vendedores abaixo da met | 36px (text-display) — src/pages/BIGestor.tsx:1 | ~210px estimados: barra fixa 56px + p-6 24px | **reprovada** |

**Heurísticas de Nielsen que falham neste cluster:** Seis das dez heuristicas falham neste cluster, com evidencia: 1. Visibilidade do estado do sistema — FALHA. Top SDRs (src/components/sdr/TopSDRsRanking.tsx:21) e Prospects Recentes (src/components/sdr/RecentProspects.tsx:56) desestruturam so `data` do useQuery e reservam area fixa de 280px/320px: enquanto carrega, o bloco e um retangulo vazio sem esqueleto e sem erro. O /sdr nao le isError (src/pages/SDRDashboard.tsx:83), entao falha de leitura nao vira estado nenhum. 2. Correspondencia entre o sistema e o mundo real — FALHA, a mais grave. 33 strings de interface em ingles tecnico em telas de um CRM brasileiro: 'Export HUD'/'Compiling...' (src/components/dashboard/DashboardHeader.tsx:182), 'Session Established' (DashboardHeader.tsx:99), 'Performance HUD' (src/components/dashboard/FuturisticSpeedometerDashboard.tsx:308), 'SUPREME PERFORMANCE'/'CRITICAL FAILURE' (src/components/sdr/Schedul


### C — Orçamento, o coração do Closer

| Rota | Tipo | O que a pessoa procura primeiro | Ação principal | Maior texto | Altura perdida antes do 1º dado (1366) | Veredito |
|---|---|---|---|---|---|---|
| `/orcamentos` | lista/tabela | Quais propostas minhas estão vencendo ou esperando resposta do | Abrir o detalhe de uma proposta enviada / criar um orçamen | 30px (text-3xl, 'Valor Final da Proposta' no d | ~292px em 1366x768: barra superior 56 + cabe | **reprovada** |
| `/orcamentos (diálogo Novo CPQ)` | formulario | Quanto vai ficar a proposta e se o desconto cabe na minha alça | Gerar o orçamento | 30px (text-3xl) no valor final — src/pages/Orc | Na aba de itens, estimado ~720px de conteúdo | **reprovada** |
| `/orcamentos (diálogo de detalhe)` | detalhe | Situação, validade e total da proposta, e os itens que o clien | Gerar/abrir o PDF e converter em venda | 18px (text-section-title no DialogTitle) — src | Diálogo com max-h-[90vh] e rolagem própria ( | **reprovada** |
| `/cadencias-orcamentos` | painel | Quais follow-ups de orçamento estão atrasados ou vencem hoje,  | Abrir a gaveta de um follow-up e concluir a tarefa do dia | 30px (font-display text-3xl nos números das mé | ~824px em 1366x768: barra superior 56 + padd | **reprovada** |
| `/orcamentos (diálogo Registrar aprovação)` | formulario | Quais e-mails do cliente já estão anexados neste orçamento e s | Anexar a prova e confirmar que aquele e-mail é a aprovação | 18px (DialogTitle padrão, text-lg) — src/compo | Diálogo com max-h-[85vh] e rolagem própria ( | aprovada |

**Heurísticas de Nielsen que falham neste cluster:** "Visibilidade do estado do sistema — falha em duas frentes medidas: o selo de situação da cadência imprime o valor cru do banco em inglês ('active', 'pending', 'skipped') em 3 pontos (QuoteCadenceCard.tsx:141, QuoteCadenceDetailDrawer.tsx:196 e 326), e o destaque de urgência dos orçamentos vencendo depende de `animate-pulse-subtle` (Orcamentos.tsx:730), classe que não existe nem em src/index.css nem em tailwind.config.ts, então o sistema não sinaliza o estado que pretendia sinalizar. Correspondência entre o sistema e o mundo real — 10 trechos de jargão de engenharia na tela que o Closer usa o dia todo: 'Quote-to-Cash (CPQ)' no H1 (Orcamentos.tsx:355), 'CPQ Engine', 'bundles', 'One-time', 'MRR', 'Subtotal Configurador', 'CPQ READY'; e 'Enrolados' como tradução literal de total_enrolled em QuoteCadenceComparison.tsx:66. O mesmo objeto é chamado de Orçamento no menu, Proposta no estado vazi


**Resultado do percurso: 44 de 46 telas reprovadas** pelo piso de qualidade.


---

## 5. Cobertura

- **Rotas declaradas:** 196 em `src/routes/AppRoutes.tsx`. Arquivo de página resolvido para **193**; 3 não resolvem porque são redirecionamentos (`LegacyAccountRedirect`) ou carregam de outro módulo.
- **Auditadas por varredura de código (Fase 1):** 100% — os 10 temas do inventário rodaram sobre `src/` inteiro (1.780 `.tsx`), sem recorte de rota.
- **Percorridas tela a tela (Fase 2):** 46 telas, cobrindo as 21 rotas das tarefas frequentes dos três perfis mais a casca que vale para as 196.
- **Vistas renderizadas:** 1 rota (`/auth`), em 375 / 1366 / 1920.
- **Componentes compartilhados auditados:** `src/components/ui/` inteiro (Tema 5 e Tema 6), mais `MainLayout`, `sidebar`, `CommandPalette`, `DealCard`, `StatCard`, `CloserStatCard`, `Speedometer`, `ActivityLogForm`, `table`, `button`, `input`, `dialog`.

### 5.1 Rotas por arquivo de página

<details><summary>Abrir a lista das 196 rotas</summary>

| Rota | Arquivo | Linhas |
|---|---|---|
| `*` | src/pages/NotFound.tsx | 64 |
| `/` | src/pages/Index.tsx | 507 |
| `/*` | src/pages/Index.tsx | 507 |
| `/abm` | src/pages/AccountBasedSelling.tsx | 856 |
| `/acesso-negado` | src/pages/AccessDenied.tsx | 85 |
| `/acompanhamento-pedidos` | src/pages/AcompanhamentoPedidos.tsx | 204 |
| `/acompanhamento-pedidos/:id` | src/pages/AcompanhamentoPedidoDetalhe.tsx | 188 |
| `/admin` | src/pages/AdminDashboard.tsx | 227 |
| `/admin/alcada-desconto` | src/pages/admin/AlcadaDesconto.tsx | 513 |
| `/admin/alertas-churn` | src/pages/AdminAlertasChurn.tsx | 573 |
| `/admin/alertas-churn/historico` | src/pages/AdminHistoricoAlertasChurn.tsx | 469 |
| `/admin/analise-credito` | src/pages/admin/AdminCreditAnalysisPage.tsx | 338 |
| `/admin/apostas` | src/pages/admin/AdminApostasPage.tsx | 196 |
| `/admin/calendario-feriados` | src/pages/admin/AdminCalendarioFeriadosPage.tsx | 386 |
| `/admin/coaching-config` | src/pages/admin/AdminCoachingConfigPage.tsx | 45 |
| `/admin/comercial` | src/pages/admin/AdminComercial.tsx | 824 |
| `/admin/comissoes` | src/pages/AdminComissoes.tsx | 521 |
| `/admin/conexoes` | src/pages/admin/AdminConexoesPage.tsx | 134 |
| `/admin/design-inbound` | src/pages/admin/AdminDesignInboundPage.tsx | 127 |
| `/admin/experimentos` | src/pages/admin/AdminExperimentosPage.tsx | 447 |
| `/admin/fila-tarefas-automaticas` | src/pages/AdminFilaTarefasAutomaticas.tsx | 225 |
| `/admin/platform-slo` | src/pages/admin/AdminPlatformSLOPage.tsx | 278 |
| `/admin/premiacoes` | src/pages/AdminPremiacoes.tsx | 496 |
| `/admin/premiacoes/auditoria` | src/pages/AdminAuditoriaPremiacoes.tsx | 617 |
| `/admin/quote-conversions` | src/pages/admin/AdminQuoteConversionsPage.tsx | 420 |
| `/admin/quote-sync-inbound` | src/pages/admin/AdminQuoteSyncInboundPage.tsx | 348 |
| `/admin/race-arena` | src/pages/admin/RaceArenaAdmin.tsx | 94 |
| `/admin/ranking-api` | src/pages/admin/AdminRankingApiPlaygroundPage.tsx | 356 |
| `/admin/regras-comissao` | src/pages/CommissionRules.tsx | 391 |
| `/admin/regras-de-preco` | src/pages/admin/AdminRegrasDePrecoPage.tsx | 572 |
| `/admin/regras-inatividade` | src/pages/AdminRegrasInatividade.tsx | 232 |
| `/admin/saude-operacional` | src/pages/admin/AdminSaudeOperacionalPage.tsx | 88 |
| `/admin/saude-secrets` | src/pages/AdminSaudeSecrets.tsx | 148 |
| `/admin/seguranca` | src/pages/admin/AdminSegurancaPage.tsx | 74 |
| `/admin/solicitacoes-titular` | src/pages/AdminSolicitacoesTitular.tsx | 507 |
| `/admin/supressao-emails` | src/pages/AdminSupressaoEmails.tsx | 406 |
| `/admin/tarefas` | src/pages/AdminTasksPage.tsx | 20 |
| `/admin/telemetria` | src/pages/AdminTelemetria.tsx | 425 |
| `/admin/v4-callbacks` | src/pages/admin/AdminV4CallbacksPage.tsx | 662 |
| `/admin/web-vitals` | src/pages/admin/AdminWebVitalsPage.tsx | 232 |
| `/admin/webhooks-alert-history` | src/pages/admin/WebhookAlertHistoryPage.tsx | 406 |
| `/admin/webhooks-alert-settings` | src/pages/admin/WebhookAlertSettingsPage.tsx | 309 |
| `/admin/webhooks-dead-letters` | src/pages/admin/WebhooksDeadLettersAdmin.tsx | 252 |
| `/admin/webhooks-timeline` | src/pages/admin/WebhookTimelinePage.tsx | 278 |
| `/agenda` | src/pages/Agenda.tsx | 426 |
| `/agentes` | src/pages/AIAgents.tsx | 126 |
| `/analytics` | src/pages/Analytics.tsx | 230 |
| `/analytics/abc` | src/pages/ABCAnalysisPage.tsx | 38 |
| `/analytics/closing-time` | src/pages/ClosingTimePage.tsx | 150 |
| `/analytics/deal-velocity` | src/pages/DealVelocityPage.tsx | 153 |
| `/analytics/emails` | src/pages/EmailAnalyticsPage.tsx | 110 |
| `/analytics/evolution` | src/pages/EvolutionCurvesPage.tsx | 117 |
| `/analytics/objections` | src/pages/ObjectionsLibraryPage.tsx | 177 |
| `/analytics/win-loss` | src/pages/WinLossAnalysisPage.tsx | 222 |
| `/aprovacoes` | src/pages/ApprovalWorkflowsPage.tsx | 785 |
| `/arena` | src/pages/ArenaCompetitiva.tsx | 385 |
| `/assinatura-digital` | src/pages/AssinaturaDigital.tsx | 582 |
| `/assistente` | src/pages/Assistente.tsx | 39 |
| `/atividades` | src/pages/Atividades.tsx | 147 |
| `/audit-logs` | src/pages/AuditLogsPage.tsx | 306 |
| `/auth` | src/pages/Auth.tsx | 32 |
| `/automacao-inteligente` | src/pages/AutomacaoInteligente.tsx | 13 |
| `/automacoes` | src/pages/Automacoes.tsx | 20 |
| `/benchmarking` | src/pages/HistoricalBenchmark.tsx | 284 |
| `/bi-closer` | src/pages/BICloser.tsx | 547 |
| `/bi-gestor` | src/pages/BIGestor.tsx | 551 |
| `/bi-sdr` | src/pages/BISDR.tsx | 368 |
| `/bi-vendedor` | src/pages/BIVendedor.tsx | 429 |
| `/busca` | src/pages/SemanticSearch.tsx | 48 |
| `/busca-inteligente` | src/pages/SmartSearch.tsx | 230 |
| `/cadencias` | src/pages/Cadencias.tsx | 618 |
| `/cadencias-orcamentos` | src/pages/QuoteCadencesPage.tsx | 347 |
| `/calendario` | src/pages/Calendario.tsx | 22 |
| `/clientes` | src/pages/Clientes.tsx | 476 |
| `/closer` | src/pages/CloserDashboard.tsx | 235 |
| `/coaching-inteligente` | src/pages/CoachingInteligente.tsx | 13 |
| `/comissoes` | src/pages/Comissoes.tsx | 305 |
| `/comparador-precos` | src/pages/ComparadorPrecos.tsx | 340 |
| `/competencias` | src/pages/Competencias.tsx | 239 |
| `/competitive-seasons` | src/pages/CompetitiveSeasonsAdmin.tsx | 306 |
| `/configuracoes` | src/pages/Configuracoes.tsx | 417 |
| `/contas/:id` | — | — |
| `/conversational-intelligence` | src/pages/ConversationalIntelligence.tsx | 438 |
| `/conversational-intelligence/gravacoes` | — | — |
| `/conversational-intelligence/insights` | src/pages/ConversationalIntelligenceHub.tsx | 21 |
| `/customer-success` | src/pages/CustomerSuccessHub.tsx | 13 |
| `/customer-success-360` | src/pages/CustomerSuccess360.tsx | 13 |
| `/dashboard` | src/pages/Index.tsx | 507 |
| `/dashboard-custom` | src/pages/DashboardCustom.tsx | 20 |
| `/dashboard/*` | src/pages/NotFound.tsx | 64 |
| `/dashboard/:section` | src/pages/Index.tsx | 507 |
| `/deal-intelligence` | src/pages/DealIntelligence.tsx | 144 |
| `/deals-esquecidos` | src/pages/DealsEsquecidos.tsx | 21 |
| `/deduplicacao` | src/pages/Deduplication.tsx | 197 |
| `/desafios` | src/pages/DesafiosSemanais.tsx | 245 |
| `/desafios-diarios` | src/pages/HistoricoDesafiosDiarios.tsx | 349 |
| `/docs` | src/pages/Docs.tsx | 221 |
| `/email-tracking` | src/pages/EmailTracking.tsx | 20 |
| `/embed/report/:token` | src/pages/EmbedReportPage.tsx | 69 |
| `/engagement/abm` | src/pages/AccountBasedEngagement.tsx | 98 |
| `/engagement/abm/:accountId` | src/pages/AccountDetail.tsx | 131 |
| `/engagement/bulk-composer` | src/pages/BulkComposer.tsx | 134 |
| `/engagement/dialer` | src/pages/PowerDialer.tsx | 223 |
| `/engagement/email-scoring` | src/pages/EmailEngagementScoring.tsx | 97 |
| `/engagement/send-time` | src/pages/SendTimeOptimization.tsx | 149 |
| `/estoque` | src/pages/Estoque.tsx | 846 |
| `/evolucao-precos` | src/pages/PriceEvolution.tsx | 349 |
| `/feature-flags` | src/pages/FeatureFlagsAdmin.tsx | 346 |
| `/ferramentas/bi` | src/pages/BusinessIntelligencePage.tsx | 157 |
| `/follow-up` | src/pages/FollowUpInteligente.tsx | 634 |
| `/follow-up/audit` | src/pages/FollowUpAudit.tsx | 372 |
| `/fonte-leads` | src/pages/FonteLeads.tsx | 209 |
| `/forecast` | src/pages/ForecastPonderado.tsx | 20 |
| `/fornecedores` | src/pages/Fornecedores.tsx | 362 |
| `/funil` | src/pages/FunnelAnalysis.tsx | 431 |
| `/gamificacao/badges` | src/pages/BadgesGalleryPage.tsx | 86 |
| `/gatilhos-inatividade` | src/pages/InactivityTriggers.tsx | 302 |
| `/health-score` | src/pages/ClientHealthScore.tsx | 621 |
| `/icp` | src/pages/ICP.tsx | 396 |
| `/importar-exportar` | src/pages/ImportExport.tsx | 515 |
| `/inteligencia` | src/pages/Intelligence.tsx | 22 |
| `/inteligencia-compras` | src/pages/PurchaseIntelligence.tsx | 10 |
| `/inteligencia-preditiva` | src/pages/InteligenciaPreditiva.tsx | 10 |
| `/kanban-clientes` | src/pages/KanbanClientes.tsx | 82 |
| `/lead-routing` | src/pages/LeadRoutingPage.tsx | 313 |
| `/lead-scoring` | src/pages/LeadScoring.tsx | 17 |
| `/mapa-clientes` | src/pages/MapaClientes.tsx | 26 |
| `/metas` | src/pages/Metas.tsx | 260 |
| `/metas-atividades` | src/pages/MetasAtividades.tsx | 622 |
| `/metricas-categoria` | src/pages/CategoryMetrics.tsx | 231 |
| `/meu-assistente` | src/pages/MeuAssistente.tsx | 236 |
| `/meus-pedidos` | src/pages/OrderDetailPage.tsx | 129 |
| `/meus-pedidos/:id` | src/pages/OrderDetailPage.tsx | 129 |
| `/minhas-premiacoes` | src/pages/MinhasPremiacoes.tsx | 406 |
| `/momentos-criticos` | src/pages/MomentosCriticos.tsx | 374 |
| `/multichannel` | src/pages/Multichannel.tsx | 25 |
| `/notificacoes` | src/pages/Notificacoes.tsx | 545 |
| `/nps` | src/pages/NPSDashboard.tsx | 369 |
| `/onboarding-tracking` | src/pages/OnboardingTracking.tsx | 265 |
| `/orcamentos` | src/pages/Orcamentos.tsx | 860 |
| `/perfil-gamer` | src/pages/GamifiedProfilePage.tsx | 308 |
| `/perguntar` | src/pages/AskAnything.tsx | 105 |
| `/pipeline` | src/pages/Pipeline.tsx | 160 |
| `/playbooks` | src/pages/Playbooks.tsx | 30 |
| `/politica-frete` | src/pages/PoliticaFrete.tsx | 549 |
| `/politica-prazo` | src/pages/PoliticaPrazo.tsx | 509 |
| `/portfolio` | src/pages/Portfolio.tsx | 284 |
| `/previsao-demanda` | src/pages/PrevisaoDemanda.tsx | 24 |
| `/pricing-intelligence` | src/pages/PricingIntelligenceHub.tsx | 22 |
| `/produtos` | src/pages/Produtos.tsx | 385 |
| `/race-arena` | src/pages/RaceArenaHub.tsx | 284 |
| `/race-arena/career` | src/pages/RaceArenaCareer.tsx | 46 |
| `/race-arena/closer` | src/pages/RaceArenaCloser.tsx | 4 |
| `/race-arena/garage` | src/pages/RaceArenaGarage.tsx | 211 |
| `/race-arena/sdr` | src/pages/RaceArenaSDR.tsx | 4 |
| `/race-arena/spectator/:seasonId` | src/pages/RaceSpectator.tsx | 168 |
| `/race-arena/tv` | src/pages/RaceArenaTV.tsx | 162 |
| `/ranking` | src/pages/RankingCompetitivo.tsx | 384 |
| `/relatorio-atividades` | src/pages/RelatorioAtividades.tsx | 266 |
| `/relatorios` | src/pages/Relatorios.tsx | 331 |
| `/relatorios-agendados` | src/pages/ScheduledReports.tsx | 179 |
| `/relatorios-custom` | src/pages/CustomReports.tsx | 225 |
| `/relatorios-custom/:id` | src/pages/CustomReports.tsx | 225 |
| `/relatorios-custom/link/:token` | src/pages/EmbeddedReportByTokenPage.tsx | 111 |
| `/relatorios-email` | src/pages/RelatoriosEmail.tsx | 28 |
| `/relatorios-executivos` | src/pages/RelatoriosExecutivos.tsx | 509 |
| `/relatorios/cohort` | src/pages/CohortReportPage.tsx | 47 |
| `/relatorios/funil` | src/pages/FunnelReportPage.tsx | 45 |
| `/relatorios/vendas` | src/pages/SalesReportPage.tsx | 164 |
| `/reset-password` | src/pages/ResetPassword.tsx | 169 |
| `/revenue-forecast` | src/pages/RevenueForecast.tsx | 22 |
| `/revenue-forecast-v2` | src/pages/RevenueForecastV2.tsx | 354 |
| `/revenue-intelligence` | src/pages/RevenueIntelligence.tsx | 22 |
| `/revops` | src/pages/RevOpsHub.tsx | 19 |
| `/roi` | src/pages/ROIDashboard.tsx | 451 |
| `/sales-enablement` | src/pages/SalesEnablementHub.tsx | 22 |
| `/sdr` | src/pages/SDRDashboard.tsx | 602 |
| `/seguranca` | src/pages/SecurityDashboard.tsx | 301 |
| `/sequences` | src/pages/SequencesPage.tsx | 285 |
| `/sla-tracking` | src/pages/SLATrackingPage.tsx | 413 |
| `/tarefas` | src/pages/Tarefas.tsx | 74 |
| `/team-activity` | src/pages/TeamActivityFeed.tsx | 220 |
| `/territorios` | src/pages/Territorios.tsx | 32 |
| `/territory-optimization` | src/pages/TerritoryOptimizationHub.tsx | 22 |
| `/times` | src/pages/Times.tsx | 191 |
| `/top-produtos` | src/pages/TopProductsRanking.tsx | 108 |
| `/usage-analytics` | src/pages/UsageAnalytics.tsx | 240 |
| `/vendas` | src/pages/Vendas.tsx | 266 |
| `/vendas/:id` | — | — |
| `/vendedor/:id` | src/pages/VendedorDashboard.tsx | 318 |
| `/vendedores` | src/pages/Vendedores.tsx | 281 |
| `/victory-feed` | src/pages/VictoryFeedPage.tsx | 308 |
| `/webhooks` | src/pages/WebhooksPage.tsx | 495 |
| `/win-loss-intelligence` | src/pages/WinLossIntelligence.tsx | 558 |
| `/workflow-builder` | src/pages/AutomationBuilder.tsx | 850 |
| `/workflows` | src/pages/WorkflowsPage.tsx | 467 |

</details>

---

## 6. Fora de escopo

Bugs e problemas reais encontrados durante a auditoria que **não são de design** (regra de negócio, banco, RLS, edge function, infra, teste). Não viraram etapa. 70 itens.

- tests/a11y/routes.ts declara 11 rotas mas 9 exigem auth e so rodam quando LOVABLE_BROWSER_AUTH_STATUS=injected — sem credencial no CI o sweep efetivo cai para 2 rotas; e configuracao de CI/segredo, nao design.
- src/pages/RaceArenaSDR.tsx:2 e src/pages/RaceArenaCloser.tsx:2 nao renderizam heading nenhum em toda a arvore de componentes — pode ser pagina incompleta (funcionalidade), nao so hierarquia de titulo.
- src/hooks/orders/useOrderTracking.ts:76 e :99 e src/hooks/useEmailTracking.ts:58 usam queryKey 'order-tracking-list', 'order-tracking-detail' e 'email-tracking-stats' — aparecem em busca por 'tracking-' mas são chaves do TanStack Query, não classes CSS. Nenhum problema, só ruído de grep para quem auditar depois.
- tailwind.config.ts declara theme.extend.spacing com card/card-sm/card-lg/section/section-lg apontando para var(--spacing-*) (linhas 158-164) — a grade de 4px de espaçamento não foi medida neste tema (escopo era texto).
- Nenhuma rota de vitrine declarada em src/routes/AppRoutes.tsx para /auth: o arquivo tem /reset-password (:248), /embed/report/:token (:251) e /acesso-negado (:1294), mas não localizei a linha de /auth — possível rota em outro arquivo de rotas ou com outro path; não é bug de design, mas vale checar se AuthBrandPanel (text-5xl xl:text-6xl) é realmente alcançado por rota de vitrine antes de isentá-lo.
- tailwind.config.ts (506 linhas) nao e carregado em nenhum momento: Tailwind v4 (package.json: tailwindcss ^4.3.5) com @import 'tailwindcss' em src/index.css:8 e sem diretiva @config. Isso vai alem de cor: toda a configuracao de fontFamily, borderRadius, spacing, boxShadow, transitionDuration, keyframes e animation declarada ali e inerte, e as animacoes so funcionam porque o @theme de src/index.css:25-478 as redeclara.
- src/index.css carrega tres familias de fonte do Google Fonts por @import em runtime (src/index.css:1, 3, 5), o que bloqueia a renderizacao inicial e envia o dominio do usuario para fonts.googleapis.com a cada carga. E questao de performance e de terceiros, nao de design de cor.
- O tema .cyber-mode e aplicado em producao por src/contexts/DashboardThemeContext.tsx:48 mas nunca foi definido por inteiro; qualquer tela de dashboard nesse modo mistura duas paletas. Decidir se o modo deve existir e decisao de produto, nao de token.
- src/components/goals/GoalDistributionChart.tsx:194 — o comentario no codigo registra que a legenda do grafico so tinha onMouseEnter e ficava inacessivel por toque e teclado; foi corrigido com onFocus, mas o mesmo padrao (hover como unico gatilho de destaque) pode existir em outros graficos Recharts e e questao de interacao, nao de design visual.
- src/components/ui/collapsible.tsx — e re-export puro do Radix sem nenhuma classe; alem do foco ausente, nao recebe os tokens do projeto, o que e decisao de arquitetura do design system.
- src/hooks (333 arquivos com useQuery e so 12 expondo isError) — a mudanca de assinatura dos hooks afeta a camada de dados e os testes, nao so a camada visual.
- src/components/admin/connections/IntegrationsHealthCard.tsx:79 e src/pages/{Analytics,Relatorios,FunnelAnalysis,SalesReportPage}.tsx — aparecem nas buscas de 'lista sem estado vazio' mas fazem .map sobre arrays estaticos (abas, periodos, Array.from para skeleton); sao falsos positivos da heuristica, nao bugs.
- src/index.css:126-130 declara --spacing-card: var(--spacing-card) e mais quatro tokens em auto-referencia dentro de @theme; alem de ser inconsistencia de design, e uma declaracao CSS ciclica que so nao quebra porque o bloco :root de src/index.css:1986-1990 redeclara os mesmos nomes com valores literais — se esse segundo bloco for removido, as utilities p-card/gap-section passam a nao resolver.
- tailwind.config.ts (506 linhas) nao e carregado pelo build (Tailwind v4 com @import 'tailwindcss' e sem @config em src/index.css): e configuracao morta que pode enganar qualquer agente ou pessoa que a edite esperando efeito.
- src/hooks/gamification/useLevelUpCelebration.ts:112,122,134 injeta zIndex: 10000 em elementos de confete criados em runtime, acima de qualquer overlay da aplicacao — e codigo de comportamento, nao classe de estilo.
- src/lib/mensagemDeErro.ts:6 devolve a mensagem crua do PostgrestError por design documentado; mudar isso afeta o que o dono ve em diagnostico de banco, nao so o texto da tela — decisao de produto, nao de design.
- src/components/layout/sidebar/sidebarMenuData.ts tem 232 titulos para 165 URLs distintas: ha rotas repetidas em mais de um perfil (ex.: /lead-scoring aparece em SDR, Closer e Gestao). Renomear em massa mexe em controle de acesso por papel, fora do escopo visual.
- src/pages/AccountBasedSelling.tsx usa 'conta' como entidade separada de 'cliente' no modelo de dados (tabela propria com tier, receita anual, stakeholders); unificar o nome na UI pode exigir decisao de negocio sobre se sao a mesma coisa.
- src/index.css:126-130 define --spacing-card/-card-sm/-card-lg/-section/-section-lg como var() de si mesmas dentro do bloco @theme; o valor concreto so aparece em outro bloco (src/index.css:1986-1990). Em Tailwind v4 isso depende inteiramente da ordem da cascata para resolver - e um defeito de CSS, nao de escolha visual.
- src/components/intelligence/ExecutiveSummaryReport.tsx:48 monta um modal (fixed inset-0 + backdrop + onClose no clique) sem role=dialog, sem aria-modal, sem trava de foco e sem handler de Escape: e um defeito de acessibilidade/teclado, nao de aparencia.
- src/components/race/DailyBriefingModal.tsx:115 declara role="dialog" mas sem aria-modal nem fechamento por Escape - mesma classe de defeito de acessibilidade.
- 2277 ocorrencias de text-[10px] e text-[11px] em src/ ficam abaixo do piso de 12px para texto de apoio; e um tema de tipografia, auditado em outro eixo, e so foi citado aqui como evidencia dentro de src/components/pipeline/PipelineBoard.tsx:183.
- src/components/ui/button.tsx:72-80 — o Button dispara navigator.vibrate(10) em TODO clique, inclusive desktop; e comportamento de dispositivo embutido no componente base, nao decisao visual
- src/components/ui/input.tsx:27 — o Input dispara triggerHaptic('light') em cada onFocus, o que vibra o aparelho ao tabular por um formulario inteiro
- src/components/ui/button.tsx:25-28 — as variantes glow-pulse e glow-pulse-success usam animate-pulse sem respeitar prefers-reduced-motion (o resto do repo usa o prefixo motion-safe:, ex. AuthFormCard.tsx:179)
- src/components/ui/input.tsx:23 e src/components/ui/form.tsx:117 aplicam animate-shake em estado de erro, mas a animacao nao existe no tema: o feedback de validacao de formulario nao acontece em nenhum campo do app. Reportado como achado visual, mas o efeito pratico e de usabilidade de formulario.
- tailwind.config.ts (506 linhas) nao e carregado pelo Tailwind v4 por falta de @config; alem do impacto visual, e configuracao morta que qualquer agente futuro vai editar sem efeito. Risco de build/tooling, nao so de design.
- src/components/dashboard/StatCard.tsx:175 usa text-2xl sm:text-4xl md:text-5xl lg:text-6xl 2xl:text-7xl (ate 72px) numa tela de trabalho; e tema de tipografia, nao de layout, e nao gera estouro porque ha truncate na mesma classe.
- src/components/race/admin/escuderias.test.ts:23 e src/components/race/admin/EscuderiasAdmin.test.tsx:43,119,162 fixam emoji como dado de teste: se os campos emoji virarem componentes lucide, esses testes quebram e precisam ser atualizados junto (risco de regressao, nao de design)
- src/components/race/raceColors.ts:67,87 guardam emoji de bandeira e tom de pele como dado de escuderia exibido ao usuario: trocar por icone lucide muda o significado do dado, nao so a aparencia, e exige decisao de negocio do dono
- Legend iconSize={8} e iconSize={10} em src/components/admin/telemetry/TelemetryCharts.tsx:170,255, src/components/bi/BIVendasMacro.tsx:243 e src/components/sdr/SDRActivityTrend.tsx:374,519 sao marcadores de legenda do Recharts, nao icones de interface; ficam sob o tema de graficos
- useUpdateKanbanStatus chama a RPC update_client_portfolio_status com dois `as never` (src/hooks/crm/useClientKanban.ts:52-59), burlando a tipagem gerada: se a assinatura da RPC mudar, o erro so aparece em producao.
- ClientKanban.tsx:191 le entry.clients.name sem optional chaining no evento de criar tarefa, enquanto todo o resto do card usa entry.clients?.name (:166,:179,:200): cliente sem registro em clients derruba o clique.
- Nenhuma consulta do board tem limite nem paginacao (sem limit()/range() em src/hooks/usePipeline.ts e src/hooks/useMultiplePipelines.ts) e cada DealCard monta tres consultas proprias (DealCard.tsx:104-106), entao uma etapa com centenas de negocios dispara centenas de requisicoes.
- PipelineBoard.tsx:118-123 dispara calculateScores.mutate(allDealIds) dentro de useEffect a cada mudanca de allDealIds, com a regra exhaustive-deps desligada.
- SLACountdown.tsx:12-23 tem os prazos de SLA fixos no codigo (2/5/7/10 dias) por id de etapa legada; pipeline personalizado cai sempre no default de 10 dias.
- src/pages/Fornecedores.tsx:220 — `parseInt(e.target.value)` no campo Lead Time gera NaN quando o campo e esvaziado e esse NaN vai para o payload de createSupplier. Defeito de dado, nao visual.
- src/pages/Fornecedores.tsx:306 — `suppliers as never[]` burla a tipagem na fronteira pagina/tabela; o SupplierTable declara a interface Supplier (SupplierTable.tsx:21-32) mas recebe never[]. Qualidade de codigo, nao camada visual.
- src/pages/Estoque.tsx:693 — a porcentagem de 'Repletion Status' usa `(item.currentStock / 100) * 100`, ou seja, divide por 100 fixo em vez do estoque maximo do item: o numero exibido nao e a porcentagem real. Regra de calculo, nao visual.
- src/pages/Produtos.tsx:343-347 — o estado vazio dispara a acao via `document.querySelector('[data-create-product]')?.click()`, acoplando-se ao DOM em vez de a um handler. Arquitetura de componente, nao acabamento visual.
- src/pages/Produtos.tsx:64 — `useProducts()` carrega o catalogo inteiro e pagina no cliente (usePagination, Produtos.tsx:129), enquanto /clientes e /vendas paginam no servidor (useClientsPage, useSalesPage). Desempenho e camada de dados.
- src/pages/Clientes.tsx:380 e 364 — se a intencao for manter uma classificacao de cliente, a faixa precisa vir do banco; a definicao da regra (o que e 'Elite') e decisao de negocio, nao de refinamento visual.
- src/pages/VendedorDashboard.tsx:75-95 — o painel do vendedor faz tres consultas `select('*')` na tabela `sales` sem paginacao nem recorte de colunas, incluindo uma sem filtro de periodo (linha 91). Desempenho e camada de dados, fora do escopo visual.
- src/hooks/orders/useOrder.ts — `useOrder` le apenas a tabela `orders` com `select('*')`, que nao traz o nome do cliente, obrigando o detalhe a disparar uma segunda consulta so para isso (src/pages/AcompanhamentoPedidoDetalhe.tsx:28-31). Modelagem de dados.
- src/routes/AppRoutes.tsx:1270 — nao existe tela de detalhe de venda; criar uma e funcionalidade nova, nao refinamento. O achado registrado trata apenas do aviso ao usuario no redirecionamento.
- src/pages/VendedorDashboard.tsx:123-131 — a decisao de acesso ao painel (`decidirAcessoPainelVendedor`) acontece no cliente; se a regra tambem vale no banco e questao de RLS, fora do escopo.
- Contadores de /aprovacoes somam sobre a lista ja filtrada pelo status (src/pages/ApprovalWorkflowsPage.tsx:125 e :485): alem do rotulo errado na tela, a correcao exige uma segunda consulta agregada ou mudar o filtro da query — decisao de dado, nao so de layout.
- approval_requests e lida com select('*') sem join no solicitante (src/hooks/admin/useApprovalWorkflows.ts:52-60): exibir o nome de quem pediu depende de trazer o vinculo com salespeople_public, que e trabalho de consulta/RLS.
- public.performance_impact_factors nao tem nenhum produtor (nenhuma edge function, job ou gatilho grava nela), conforme o comentario em src/components/analytics/WeightedForecastDashboard.tsx:44-52 — o card de fatores de impacto vive vazio por falta de dado, nao por acabamento visual.
- O botao de snapshot do forecast faz INSERT direto em forecast_snapshots a partir do cliente (src/components/forecast/RevenueForecastHub.tsx:164-178), sem RPC; se isso deveria passar por funcao com validacao e regra de periodo e decisao de arquitetura/banco.
- O custo do ROI inclui comissao com taxa de cadastro quando a regra vigente nao e lida (src/pages/ROIDashboard.tsx:149-158): a tela ja avisa, mas a origem do numero e regra de negocio.
- src/pages/Cadencias.tsx:84 — a página dispara supabase.functions.invoke('process-cadence-tasks') a cada montagem, sem debounce; abrir/fechar a tela várias vezes no dia reprocessa a fila. É edge function/regra de negócio, fora do escopo visual.
- src/pages/FollowUpInteligente.tsx:170-200 — createBulkTasks insere N tarefas e em seguida percorre insertedTasks chamando logAction.mutateAsync uma por uma (N+1 escritas). Desempenho de banco, fora do escopo visual.
- src/components/tasks/TaskQueue.tsx:297 — o diálogo de reagendamento recebe sempre tasks[0]; a parte de rótulo virou achado, mas a escolha do registro alvo é lógica de aplicação.
- src/hooks/activities/useActivities.ts:468 — o comentário em useUpdateActivity registra que a RLS bloqueia UPDATE em silêncio (0 linhas, sem erro). O mesmo risco existe no INSERT e é tratamento de RLS, não camada visual.
- src/App.tsx:97-100 — o onError global de mutações ignora 401/403, que é exatamente o código devolvido pela RLS; qualquer mutação barrada por permissão falha em silêncio em todo o sistema. Decisão de arquitetura de erro, fora do escopo.
- Item ativo do menu por igualdade estrita de rota: NavItem.tsx:43 usa location.pathname === url, enquanto AppSidebar.tsx:181-182 usa startsWith para decidir se o GRUPO abre. Em rota de detalhe (11 rotas com parametro, ex.: /clientes/:id) o grupo abre mas nenhum item fica marcado. A correcao e de logica de casamento de rota, nao de pixel.
- Dropdown do breadcrumb oferecendo destinos aleatorios: getSiblings (Breadcrumbs.tsx:130-135) filtra routeLabels apenas excluindo o segmento atual e corta em 8, sem relacao com o nivel do caminho. Corrigir exige um mapa de hierarquia de rotas, nao ajuste visual.
- Pulso infinito por framer-motion no item ativo do menu (NavItem.tsx:100-106, animate opacity repeat Infinity) nao e coberto pela regra CSS de prefers-reduced-motion (index.css:2414), que so neutraliza animacao CSS. O hook useReducedMotion existe no repo (usado em AuthBackground.tsx:9, race/*) mas nao e consumido na casca. Classifiquei como fora porque a correcao e em como a animacao e declarada, nao em tamanho ou espacamento.
- aria-label passado a MobileBottomNav em MobileNavigation.tsx:70 e descartado: o componente desestrutura apenas { items, className } (MobileComponents.tsx:114) e usa um aria-label fixo interno. Defeito de contrato de props.
- SidebarContent ja tem overflow-auto (ui/sidebar.tsx:395) e AppSidebar.tsx:309 aninha um ScrollArea dentro dele: dois contêineres de rolagem sobrepostos. Nao reportei como achado porque com flex-1 + min-h-0 o rolador interno prevalece e nao consegui comprovar sintoma visual por leitura de codigo.
- Nenhuma tela interna pode ser renderizada nesta sessao (exige login, sem credencial). Todas as medidas de pixel acima sao ESTIMATIVAS a partir de classes Tailwind e tokens CSS lidos no codigo, nao de captura de tela. Os contrastes (3,56:1 do item ativo, 1,7:1 do separador de breadcrumb, 5,0:1 do rotulo de grupo) foram calculados por WCAG a partir dos tokens de src/index.css:2122, 2135, 2145 e 2265, no tema escuro, que e o padrao (fallback 'dark' em useTheme.ts:6,11).
- useSDRMetrics.ts:83 lanca `new Error('No SDRs found')` quando nao ha SDR ativo cadastrado: condicao de negocio tratada como excecao, o que mistura 'nao existe SDR' com 'falhou a consulta'. Regra de negocio/hook, nao camada visual.
- TopSDRsRanking.tsx:31-35 e RecentProspects.tsx buscam `sales` com `.in('salesperson_id', sdrIds)` e dependem do teto de 1000 linhas do PostgREST; o proprio codigo documenta a suposicao em comentario. Risco de dado, nao de pixel.
- OverviewModule.tsx:26-35 gera 1000 registros ficticios em memoria a cada montagem do modulo (useMemo sem dependencia de dado real): alem do problema visual que virou achado, ha custo de render desnecessario na tela de entrada. Performance, fora do escopo visual.
- DashboardThemeContext.tsx:28 fixa 'cyber' como tema padrao com o comentario 'Default to cyber based on previous requests'. A escolha do tema padrao e decisao de produto/identidade, nao refinamento visual.
- useQuotes.ts:107 limita a consulta a 500 linhas e a página não pagina nem mostra 'exibindo X de Y': acima de 500 orçamentos a lista trunca em silêncio. É regra de consulta/dados, não camada visual.
- AvaliacaoDaAlcadaDoDesconto.tsx:115-121 documenta que a RPC comercial_desconto_avaliar não consulta approval_requests, então com aprovação já concedida o aviso 'o envio abre um pedido' continua aparecendo e é falso. Conserto exige DDL na RPC.
- QuoteDetailDialog.tsx:73 só avalia a alçada quando o orçamento está em rascunho porque o gatilho do banco libera rascunho; fora dele o aviso some. É consequência do gatilho, não da tela.
- QuoteCard.tsx:68-70 invoca send-quote-to-client com os dois canais fixos ['email','whatsapp'] sem o vendedor escolher. Comportamento de edge function/integração.

---

## 7. Não verificado

### 7.1 Não verificado visualmente

**195 das 196 rotas.** Só `/auth` pôde ser aberta. O sistema exige login em tudo o mais, e nesta sessão:
- `E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD` são segredos de CI e não estavam no ambiente;
- a Management API do Supabase respondeu `401 Invalid access token`, tanto por `curl` quanto pelo conector MCP, o que fechou a via de gerar um link de acesso;
- `/reset-password`, `/acesso-negado` e uma rota inexistente **redirecionam para `/auth`** quando deslogado — medido no navegador.

Consequência: toda medida de pixel das telas internas é **estimativa a partir do código** (soma de alturas de classe e de padding declarados), não leitura de tela renderizada. Onde a etapa depende de ver o resultado, o aceite foi escrito como verificação observável para quem tiver sessão.

### 7.2 Não verificado pelo inventário

- Contraste de cor real (axe color-contrast) — nao executei o sweep: exige build + preview rodando e, para 9 das 11 rotas, auth injetada. As 8 rotas autenticadas do sweep tambem ignoram essa regra, entao nao ha medida nem no baseline.
- Ordem de foco real (tab order) e armadilhas de foco em modais — exige navegador; so inspecionei markup estatico.
- Se os 3 destinos de skip link ausentes (#nav-item-dashboard, #nav-item-pipeline, #search) sao gerados dinamicamente em runtime; grep estatico no src nao os encontrou.
- Se os 311 campos com <Label> visivel ao lado sem htmlFor acabam associados por algum wrapper em runtime; conferi apenas o par htmlFor/id no mesmo arquivo.
- Nome acessivel anunciado para os botoes so-icone dentro de TooltipTrigger — o Radix usa aria-describedby, mas nao confirmei em leitor de tela real.
- Rendering real: todas as medidas vêm de leitura estática do código (grep -n). Não abri o app nem o deploy da Vercel, então não confirmei o tamanho computado final — um text-[10px] pode ser sobrescrito por CSS mais específico em src/index.css que eu não rastreei por cascata.
- Classificação trabalho/vitrine de /race-arena/tv (src/routes/AppRoutes.tsx:253-262, fullscreen sem MainLayout) e dos overlays de gamificação (LevelUpOverlay, StreakMilestoneOverlay, MonthlyChampionOverlay): a tarefa lista só 4 rotas de vitrine, e nenhuma dessas está lá, mas são superfícies de exibição e não de trabalho — contei como tela de trabalho.
- Os 84 arquivos de src/pages/ sem nenhuma classe text-<escala> e sem h1: presumi que delegam o cabeçalho a um componente, mas não rastreei cada um até o componente que renderiza o título.
- Se os 880 usos de text-section-title são de fato títulos de seção: contei a ocorrência da classe, não o elemento em que ela aparece.
- Impacto visual de subir 2.836 textos de 10px para 12px: pode quebrar layout em grades e badges apertados; não medi overflow.
- Nao renderizei nenhuma tela: todos os numeros de contraste vem do calculo WCAG sobre as variaveis HSL declaradas em src/index.css, nao de pixels medidos no navegador. Onde o componente aplica opacidade (padrao /15 do Badge, /10 e /20 do StatCard), o contraste real difere do par solido calculado e tende a ser pior para o texto.
- Nao avaliei o efeito das classes de opacidade sobre o contraste (ex.: bg-success/15 text-success do Badge): a razao real depende da composicao alfa sobre o fundo concreto de cada tela, que varia por rota.
- Nao verifiquei se as 1828 ocorrencias de paleta crua estao todas em classes efetivamente renderizadas; algumas podem estar em strings de mapas de configuracao nunca atingidos, o que a contagem por grep nao distingue.
- A deteccao de 'estado so por cor' foi feita por ausencia de aria-label/title/sr-only/role="status" no arquivo inteiro, nao por analise do JSX ao redor de cada ponto; pode haver falsos positivos onde o rotulo vem de um componente pai, e falsos negativos onde o arquivo tem rotulo em outro elemento.
- Nao executei npm run build para confirmar que a remocao de tailwind.config.ts nao quebra nada; a conclusao de que ele e inerte vem de Tailwind v4 + ausencia de @config em src/index.css.
- Nao auditei supabase/, tests/, docs/ nem inventario/, conforme as exclusoes da tarefa; nao sei se ha cor literal nesses caminhos.
- Se o anel de foco global de src/index.css:2572 realmente sobrescreve o de src/index.css:2325 em runtime — a ordem efetiva depende das camadas @layer do Tailwind v4 e nao foi conferida em navegador.
- Se os 108 arquivos com <button> nativo ficam de fato sem foco visivel, ou se a regra global button:focus-visible de src/index.css:2580 cobre todos — nao houve verificacao visual nem screenshot.
- Se os 171 botoes com disabled dinamico sem spinner tem alguma outra indicacao de progresso (troca de rotulo, barra, overlay) — so foi medida a ausencia de Loader2/animate-spin no mesmo arquivo.
- Se os 34 hooks com useMutation sem toast recebem onError/onSuccess dos componentes que os chamam — a cadeia de chamadas nao foi rastreada hook a hook.
- Quantas das 262 listas sem tratamento de vazio recebem dados que nunca vem vazios na pratica (regra de negocio) — a contagem e estatica.
- Qual declaracao vence de fato no CSS compilado para --radius-sm/md/2xl (@theme em src/index.css:116-121 vs :root em 2112-2117): a conclusao vem da ordem de layers do Tailwind v4 (theme antes de base), nao de inspecao do bundle gerado — nao rodei o build.
- Se, no CSS final, padding-inline: 2rem da utility container (src/index.css:14-22) sobrescreve ou e sobrescrito por p-4/px-4 nas 53 paginas afetadas: isso depende da ordem de sort das utilities e nao foi medido no bundle.
- Nenhuma medicao visual ou de runtime foi feita (sem screenshot, sem navegador, sem deploy na Vercel): todos os numeros vem de analise estatica do codigo-fonte.
- Classes montadas dinamicamente por concatenacao de strings (template literals com variaveis) nao entram nas contagens — so classes literais foram medidas.
- Nao foi medido se as 1.140 animacoes animate-* via framer-motion (380 arquivos importam framer-motion) respeitam reduced-motion: apenas 10 arquivos usam useReducedMotion, mas o reset global de src/index.css:2414 pode nao alcancar animacoes controladas por JS.
- Nao verifiquei o texto renderizado em runtime (Vercel/navegador): todas as contagens vem de grep no codigo-fonte. Um rotulo pode nunca aparecer se a rota estiver desligada por papel ou feature flag.
- Nao medi se os 433 blocos `uppercase tracking-widest text-[10px]` sao visualmente identicos ao token .text-overline em todos os casos: nao comparei a cor de texto aplicada em cada um (o token forca text-muted-foreground).
- Nao consegui mapear automaticamente rota -> arquivo de pagina em src/routes/AppRoutes.tsx, entao a divergencia entre titulo de pagina (h1) e titulo de menu foi conferida a mao em 8 telas com `uppercase italic`; pode haver mais casos entre as 196 rotas.
- Nao avaliei se as 442 ocorrencias de caixa alta ferem contraste ou legibilidade a 10px na pratica — isso depende da fonte e do tema aplicado, que nao inspecionei.
- A contagem de 441 chamadas de `format(` inclui tickFormatter e Intl.format alem de date-fns, entao a linha de base de data esta ligeiramente subestimada.
- Nao rodei a aplicacao nem tirei screenshot: tudo aqui vem de leitura estatica do codigo. Nao verifiquei como cada divergencia aparece renderizada, nem conferi a build na Vercel.
- Nao medi quantos dos 180 card shells manuais sao de fato substituiveis por <Card> sem mudar o layout (alguns podem ser containers internos legitimos, nao cards); o numero e o teto, nao o alvo exato.
- Dos 31 <table> crus, classifiquei ~21 como tabela de dados e ~10 como heatmap/matriz por leitura do nome do arquivo e da classe; nao inspecionei o corpo de cada um para confirmar a classificacao.
- Nao conferi se os 73 !important sao realmente dispensaveis - a maioria esta em @media print, onde a especificidade do reset de impressao pode exigi-los.
- Nao verifiquei se os 337 style inline classificados como dinamicos sao mesmo inevitaveis; a heuristica foi presenca de template literal, ternario ou variavel no valor.
- A escala @theme de src/index.css:126-130 define --spacing-card: var(--spacing-card) (auto-referencia) e o valor concreto esta em src/index.css:1986; nao testei na build se a cascata resolve ou se o token fica invalido - de todo modo nenhum componente usa as utilitarias correspondentes.
- Se as 34 paginas com 2+ Button default realmente mostram essas acoes ao mesmo tempo: a contagem e estatica por arquivo e nao avalia render condicional, dialog fechado nem aba inativa — o numero e teto, nao renderizacao simultanea confirmada
- Comportamento real de zoom do iOS Safari nos campos: medido so pela classe de fonte no codigo (nenhum campo chega a 16px), sem teste em dispositivo
- Se os 109 Input sem Label tem rotulo vindo de outro mecanismo (FormField/FormLabel em componente pai ou id casado com Label fora da janela de 13 linhas que varri)
- Os 171 <button> nativos: contei as ocorrencias mas nao classifiquei quais sao botao de acao (deveriam virar Button) e quais sao area clicavel de card ou item de lista
- Contraste, cor de foco e estados de erro/loading/vazio dos controles — fora do escopo deste tema
- Se as 4 linhas flex desalinhadas sao visualmente perceptiveis no layout final (items-center pode mascarar os 4px de diferenca)
- Cards de altura desigual (item f): nao confirmei o problema. Grids CSS ja usam align-items:stretch por padrao e so encontrei 2 ocorrencias de items-start em grid (src/components/ui/chart.tsx:189 e src/pages/Analytics.tsx:164, esta ultima intencional, com lg:col-span-3). O desalinhamento real so apareceria se o conteudo interno do card nao fosse flex-col, o que nao consegui medir por grep.
- Grids desbalanceados (item c): meu detector apontou 58 candidatos, mas ao conferir 7 deles por leitura (CompetitionModule.tsx:35, OverviewModule.tsx:75, IntelligenceCockpit.tsx:176, UsageAnalytics.tsx:61, Metas.tsx:124, FonteLeads.tsx:64, SDRDashboard.tsx:306) todos estavam balanceados por col-span ou por filhos multilinha que a heuristica de indentacao nao contou. Nao reporto o achado por falta de evidencia.
- truncate sem min-w-0: 181 blocos flex com truncate sem min-w-0 nas 3 linhas seguintes, mas descartei o achado: truncate aplica overflow:hidden no proprio item, o que ja faz min-width:auto resolver para 0. So faltaria min-w-0 em ancestral intermediario sem overflow, caso que nao consegui isolar por grep.
- Medicoes de altura em 1366x768 sao somas de classes lidas no codigo (h-14, p-6 lg:p-8, pb-6, p-4, h-10, h-9, h-12) e nao de render no navegador. Nao executei o app nem o Playwright; altura de fonte e leading foram estimados a partir dos tokens text-2xl/text-sm/text-[10px] em src/index.css:2503-2545.
- Altura real dos cards de /clientes, /vendas e /produtos (usada para estimar quantas fileiras cabem) foi inferida de p-6 + Avatar h-14 + mb-6 + blocos internos, nao medida.
- Nao verifiquei o comportamento em dark mode, nem com a sidebar colapsada (3rem), nem com o PersonalAssistantDrawer aberto, que podem mudar a largura util de conteudo.
- Se lucide-react 1.92.0 marca AlertTriangle, CheckCircle2, XCircle, User2 e Users2 como aliases obsoletos dos nomes novos (TriangleAlert, CircleCheckBig, CircleX, UserRound, UsersRound): node_modules/ nao existe neste checkout, entao nao consegui ler a lista de exports da versao instalada. O achado sobre sinonimos se apoia apenas na coexistencia dos dois nomes no codigo, nao numa deprecacao confirmada
- Renderizacao visual real: a auditoria leu apenas o codigo-fonte, sem rodar o app nem inspecionar deploy na Vercel. Alinhamento otico, recorte da marca d'agua em viewport pequeno e contraste dos icones translucidos (opacity-5) nao foram medidos em tela
- Se os 93 icones h-2.5 dentro de badges densos cabem no piso de 16px sem quebrar a altura do badge: a troca pode exigir ajuste do padding do badge, o que nao foi medido
- Deteccao de icone grande ao lado de texto pequeno (item d do escopo): os 306 candidatos brutos foram inspecionados e a esmagadora maioria e empilhamento vertical legitimo (icone acima do texto em estado vazio ou botao de grade). Sobraram 3 casos reais de alvo interativo pequeno, reportados. Nao achei caso confirmado de icone inline horizontal maior que o texto ao lado fora dos cabecalhos de pagina e secao, que estao reportados como achado proprio de escala por papel
- Arquivos .ts fora de src/ (scripts/, tools/) e os diretorios ignorados pelo escopo (tests/, docs/, supabase/, inventario/) nao foram contabilizados

### 7.3 O que foi verificado no navegador

`/auth` em 375 × 812, 1366 × 768 e 1920 × 1080 (Chromium, deviceScaleFactor 1), com medida de `scrollWidth`, `scrollHeight`, `getComputedStyle` de campos, botões e dos menores textos. Achados confirmados visualmente:
- campos de e-mail e senha a **14 px** no celular (iOS dá zoom ao tocar);
- "ESQUECI A CHAVE" a **10 px**, com alvo de **15 px** de altura;
- rótulos de indicador ("TOP CLOSERS", "DEALS HOJE", "CONVERSÃO") a **9 px**, em branco a 40% de opacidade;
- botão de mostrar senha com **16 × 16 px** e **sem nome acessível** (texto vazio);
- documento de **818 px** em viewport de 768 px: o rodapé fica cortado no notebook;
- os três emblemas (LENDA / ELITE / VETERANO) usam **o mesmo desenho** em cores diferentes — estado comunicado só por cor.