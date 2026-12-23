# PADRÃO-ALVO — Promo Champions V2.1

> Decidido a partir do que **já predomina no código**, para que a migração seja a menor possível. Nenhum valor abaixo foi escolhido por gosto: cada um é o valor mais usado hoje, ou o degrau mais próximo dele dentro do piso de qualidade.
> Duas camadas: **primitivo** (o valor) → **semântico** (o papel). Camada de componente só onde já existe (`buttonVariants`, `badgeVariants`).

## Leitura rápida

| Dimensão | Hoje | Alvo | Esforço de migração |
|---|---|---|---|
| Tamanhos de texto | 23 distintos | **8 papéis** | 3.022 usos abaixo de 12 px + 75 acima de 36 px |
| Famílias de fonte | 4 carregadas (18 pesos) | **2 famílias, 4 pesos** | 1 linha em `index.html:75` |
| Pesos de fonte | 6 (`font-black` é o mais usado: 1.401) | **4** | 1.403 usos |
| Cor em tela | 87,6 % já semântica | **100 % semântica** | 2.954 usos de paleta crua |
| Espaçamento | 24 valores | **8 degraus** | 2.389 usos fora da escala (11,7 %) |
| Raios | 8 + `full` | **4 + `full`** | 352 usos nos raios que somem |
| Sombras | 11 níveis | **3** | 1.289 ocorrências a mapear |
| z-index | 18 valores soltos | **9 nomeados (já existem, 0 usos)** | 361 usos |
| Duração de animação | 6 valores, 87 % fora da faixa | **2 + 1 curva** | 435 usos |
| Altura de botão | 13 distintas | **3 (32/36/40)** | 496 overrides |
| Altura de campo | 11 distintas | **2 (36/40)** | 227 overrides |
| Tamanho de ícone | 19 distintos | **3 (16/20/24)** | 2.027 usos fora |
| Largura de página | 25 valores, 170 páginas sem limite | **1 largura de trabalho** | 238 páginas |

---

## 1. Regra comum (reaproveitável nos outros sistemas)

### 1.1 Escala de texto — 8 papéis

Os tokens **já existem** em `src/index.css:2490-2570`; 10 dos 18 têm zero uso. O alvo é reduzir para 8 papéis e usar só eles.

| Papel | Tamanho | Altura de linha | Peso | Tracking | Onde |
|---|---|---|---|---|---|
| `text-page-title` | 24 px | 1,25 | 700 | −0,01em | Título de página (1 por tela) |
| `text-section-title` | 18 px | 1,3 | 600 | 0 | Título de seção e de card |
| `text-metric` | 30 px | 1,1 | 700 | −0,02em | Número de destaque (**teto 32 px**) |
| `text-body-lg` | 16 px | 1,5 | 400 | 0 | Corpo de vitrine e campo no celular |
| `text-body` | 14 px | 1,5 | 400 | 0 | **Corpo padrão da tela de trabalho** |
| `text-label` | 14 px | 1,4 | 500 | 0 | Rótulo de campo, cabeçalho de tabela |
| `text-caption` | 12 px | 1,4 | 400 | 0 | Apoio, legenda, metadado |
| `text-overline` | 12 px | 1,4 | 600 | +0,1em | Rótulo em caixa alta (**sobe de 10 px**) |

**Piso:** nada abaixo de 12 px. **Teto em tela de trabalho:** 30 px (número de destaque) e 24 px (título de página). Acima de 36 px **só em vitrine** (`/auth`, `/reset-password`, `/acesso-negado`, `/embed/report/:token`).

### 1.2 Fonte

| Papel | Família | Pesos |
|---|---|---|
| Interface | **Inter** | 400, 500, 600, 700 |
| Código / número monoespaçado | **JetBrains Mono** | 400, 600 |

**Saem:** Space Grotesk e Sora (`index.html:75`). São usadas hoje como fonte de marca no painel gamificado; a marca permanece pelas cores e pelo logotipo, não por duas famílias extras carregadas em todas as 196 rotas. `font-black` (1.401 usos) e `font-extrabold` (2) migram para `font-bold`.

### 1.3 Espaçamento — grade de 4 px, 8 degraus

`4 · 8 · 12 · 16 · 24 · 32 · 48 · 64`

| Uso | Token | Valor |
|---|---|---|
| Padding de página | `p-6` | 24 px |
| Padding de card | `p-4` (compacto) / `p-6` (padrão) | 16 / 24 px |
| Folga do cabeçalho de card | `pb-3` | 12 px |
| Entre seções | `space-y-6` | 24 px |
| Entre campos | `space-y-4` | 16 px |
| Dentro de linha (ícone + texto) | `gap-2` | 8 px |

**Saem:** `0.5` (2 px, 561 usos), `1.5` (6 px, 1.256), `2.5` (10 px, 208), `3.5` (14 px, 9), `5`, `7`, `9`, `10`, `11`, `14`, `20`.

### 1.4 Forma

| Item | Alvo | Sai |
|---|---|---|
| Raios | `rounded-md` 8 px · `rounded-lg` 14 px · `rounded-xl` 16 px · `rounded-full` | `rounded` (4 px, 257), `rounded-sm` (44), `rounded-2xl` (277), `rounded-3xl` (64), 9 arbitrários (20) |
| Sombras | `shadow-sm` (repouso) · `shadow-md` (elevado) · `shadow-lg` (flutuante: modal, popover) | `shadow-xl`, `shadow-2xl`, `shadow-inner`, `shadow-glow-*`, `shadow-elegant` (inexistente, 4 usos), 50 `boxShadow` literais |
| Borda | **1 px**, cor `border-border` | 7 larguras extras; 274 usos de paleta crua; 73 cores de borda distintas |
| Opacidade em cor | 5 degraus: `/10 /20 /40 /60 /80` | 16 degraus restantes dos 21 atuais |
| z-index | os 9 tokens `--z-*` de `src/index.css:2095-2103`, **hoje com zero uso** | 18 valores soltos, incluindo `z-9999` e `zIndex: 10000` inline |

### 1.5 Movimento

`duration-150` (microinteração) e `duration-200` (padrão). Uma curva: `ease-out`. Tudo coberto por `@media (prefers-reduced-motion: reduce)`.
**Saem:** `duration-300` (204), `duration-500` (140), `duration-700` (58), `duration-1000` (33) — 435 dos 499 usos.

### 1.6 Controles

| Controle | Alturas | Regra |
|---|---|---|
| Botão | `h-8` 32 px · `h-9` 36 px (padrão) · `h-10` 40 px | Um **primário** por tela. Hierarquia: primário → secundário → terciário (ghost) → destrutivo |
| Campo | `h-9` 36 px · `h-10` 40 px | Campo e botão na mesma linha usam a **mesma** altura |
| Alvo clicável | ≥ 24 × 24 px; ≥ 44 × 44 px no toque | 84 interativos hoje têm ≤ 24 px |
| Foco | `ring-2 ring-ring ring-offset-2` | 17 variantes de foco hoje; `outline-none` sem substituto é proibido |
| Ícone | 16 px ao lado de corpo · 20 px ao lado de título de seção · 24 px como ação solta | `[&_svg]:size-4` no `buttonVariants` fecha 1.238 ícones de botão de uma vez |

### 1.7 Tabela

Linha de **44 px** (`TableHead h-11` + `TableCell py-3`), dentro da faixa Carbon `md`/`lg`. Hoje a linha real tem 53 px (`h-12` + `p-4`).
Texto à esquerda; número à direita com `tabular-nums`; cabeçalho fixo; truncamento com tooltip; estado vazio obrigatório; uma paginação só.
**Alvo em 1366 × 768:** no máximo **220 px** antes do primeiro dado (hoje: 336 px em `/vendas`, 288 px em `/orcamentos`, 285 px em `/clientes`) e **ao menos 8 linhas** visíveis.

### 1.8 Layout

| Item | Alvo |
|---|---|
| Largura de trabalho | `max-w-[1400px] mx-auto` — a mesma do `@utility container` de `src/index.css:14-23`, aplicada **uma vez** no `MainLayout` |
| Padding de página | `p-6` (24 px), aplicado uma vez no `MainLayout`, nunca somado ao `container` |
| Sidebar | **256 px** (`16rem`) aberta — o esqueleto de `MainLayout.tsx:118` usa 288 px e desloca o conteúdo em 32 px quando o chunk carrega |
| Breakpoints | padrão Tailwind v4 (640 / 768 / 1024 / 1280 / 1536). Não criar novos |
| Grade mínima | nenhum `grid-cols-3+` no breakpoint base (93 casos hoje dão menos de 120 px por coluna em 375 px) |

### 1.9 Estados e retorno

Todo bloco que busca dados tem **carregando** (`Skeleton`), **vazio** (frase + próximo passo) e **erro** (frase + como resolver) — erro nunca vira zero.
Toda ação de escrita confirma com toast de sucesso ou falha. Botão em ação fica desabilitado **e** com spinner (hoje: 97 de 268 arquivos).
Ação destrutiva pede confirmação **citando o item** ("Excluir o orçamento 1234 de ACME?").

### 1.10 Texto de interface

pt-BR sempre. Um termo por conceito. Verbo no botão ("Salvar orçamento", não "OK").
Capitalização de frase em título e botão; caixa alta só no papel `text-overline`.
Data `dd/mm/aaaa`; moeda `R$ 1.234,56` por `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`; número por `toLocaleString('pt-BR')`.
Erro diz **como corrigir**, nunca só "Erro ao carregar".

**Vocabulário único** (hoje convivem os dois lados):

| Usar | Não usar |
|---|---|
| Orçamento | Cotação, Proposta, Quote |
| Cliente | Conta, Empresa, Account |
| Vendedor | Representante, Rep |
| Negócio | Deal, Oportunidade |
| Atividade | Tarefa (quando é registro de contato) |
| Painel | Dashboard, HUD, Cockpit |
| Previsão | Forecast |
| Circuito | Arena, Race Circuito, Circuito de Duelos, Circuito Competitivo |

---

## 2. O que é próprio deste sistema (não muda)

- **Identidade de marca:** ciano → magenta/violeta, fundo escuro, estética de corrida/gamificação. Mantida.
- **Cores semânticas** de `src/index.css` (`:root`, `.dark`, `.cyber-mode`, `.standard-mode`): 259 tokens declarados, mantidos. O trabalho é **usar** os que existem, não trocá-los.
- **Biblioteca de UI:** shadcn/ui + Radix. Mantida.
- **Estrutura de menu e de tela, fluxos e rotas.** Mantidos.

---

## 3. Tabela de migração — valor atual → token

### 3.1 Texto

| Valor atual | Ocorrências | Vira |
|---|---|---|
| `text-[6px]`…`text-[11px]` | 2.836 | `text-caption` (12 px) |
| `fontSize` inline 7–11 | 185 | `text-caption` |
| `text-xs` (12 px) | 3.053 | `text-caption` |
| `text-sm` (14 px) | 2.330 | `text-body` |
| `text-base` (16 px) | 145 | `text-body-lg` |
| `text-lg` (18 px) | 229 | `text-section-title` |
| `text-xl` / `text-2xl` | 400 | `text-page-title` (24 px) |
| `text-3xl` (30 px) | 111 | `text-metric` se é número; `text-page-title` se é título |
| `text-4xl`…`text-9xl` em tela de trabalho | 73 | `text-metric` (número) ou `text-page-title` (título) |
| `text-[120px]`, `text-[12rem]` | 2 | `text-5xl` (48 px) — só overlay de tela cheia |
| 10 px + `uppercase` + `tracking-wid*` copiado à mão | 888 | `text-overline` (12 px) |
| `font-black` / `font-extrabold` | 1.403 | `font-bold` |
| 10 valores de `tracking-[...]` | 189 | `tracking-tight` / `tracking-wide` / `tracking-widest` |

### 3.2 Cor

| Valor atual | Ocorrências | Vira |
|---|---|---|
| `emerald-*` | 522 | `success` |
| `amber-*` / `yellow-*` | 469 | `warning` |
| `blue-*` / `sky-*` / `indigo-*` | 239 | `info` ou `primary` |
| `rose-*` / `red-*` | 186 | `destructive` |
| `slate-*` / `gray-*` / `zinc-*` | 71 | `muted` / `muted-foreground` |
| `status-success` / `status-warning` / `status-error` / `status-info` | 1.265 | `success` / `warning` / `destructive` / `info` (o alias aponta para o mesmo `var()`) |
| hex / rgb / hsl literal em `.tsx` | ver inventário | token semântico equivalente |
| `border/background`, `border/card`, `input/background` | reprovam 3:1 no tema claro | subir a luminosidade do token `--border` / `--input` no bloco `:root` |

### 3.3 Espaço, forma e controle

| Valor atual | Ocorrências | Vira |
|---|---|---|
| `*-0.5` (2 px) | 561 | `*-1` (4 px) |
| `*-1.5` (6 px) | 1.256 | `*-2` (8 px) |
| `*-2.5` (10 px) | 208 | `*-3` (12 px) |
| `*-5` / `*-7` / `*-9` / `*-10` / `*-11` / `*-14` / `*-20` | 350 | degrau mais próximo da escala curta |
| `p-0`, `p-2`, `p-3`, `p-8`, `p-10`, `p-12`, `p-16` em `CardContent` | 147 | `p-4` ou `p-6` |
| `pb-2` / `pb-3` / `pb-4` / `pb-6` em `CardHeader` | 432 | `pb-3` |
| `rounded` / `rounded-sm` / `rounded-2xl` / `rounded-3xl` / arbitrários | 662 | `rounded-md` / `rounded-lg` / `rounded-xl` |
| `shadow-xl` / `shadow-2xl` / `shadow-inner` / `shadow-glow-*` / `boxShadow` literal | 303+ | `shadow-sm` / `shadow-md` / `shadow-lg` |
| `z-5`…`z-9999`, `zIndex` inline | 361 | `--z-dropdown`…`--z-top` |
| `duration-300/500/700/1000` | 435 | `duration-200` |
| 13 alturas de botão | 496 | `h-8` / `h-9` / `h-10` |
| 11 alturas de campo | 227 | `h-9` / `h-10` |
| 19 tamanhos de ícone | 4.821 | `h-4 w-4` / `h-5 w-5` / `h-6 w-6` |
| `h-3.5` / `h-2.5` / `h-1.5` em ícone (meio passo) | 684 | `h-4` ou `h-3` → `h-4` |
| 25 valores de `max-w` em páginas | 150 | `max-w-[1400px]` no `MainLayout` |
| `h-[Npx]` fixo fora de gráfico | 192 | `max-h-[Npx]` ou altura por conteúdo |

### 3.4 Tokens que já existem e ninguém usa (adotar, não criar)

| Token | Onde está | Usos hoje |
|---|---|---|
| `--z-dropdown` … `--z-top` (9) | `src/index.css:2095-2103` | **0** |
| `--duration-*` (6) e `--ease-*` (7) | `src/index.css` | **0** |
| `--spacing-card`, `-card-sm`, `-card-lg`, `-section`, `-section-lg` | `tailwind.config.ts:158-164` | **0** |
| `text-body`, `text-body-lg`, `text-card-title`, `text-metric-sm`, `text-label-sm`, `text-caption-sm`, `text-mono`, `text-mono-sm`, `text-display-xl`, `text-display-2xl` | `src/index.css:2490-2570` | **0** |
| `.text-overline` | `src/index.css:2558` | **1** (contra 888 cópias à mão) |
| `icon-container*` (6) e `empty-state-icon` | `src/index.css:1011, 1162-1185` | **2** |

> Este é o achado estrutural da auditoria: **o design system já está escrito e quase ninguém o chama.** A maior parte das 150 etapas é trocar valor solto por token que já existe, não inventar token novo.

---

## 4. Piso de qualidade (critério de aprovação de tela)

Uma tela está aprovada quando, em **375 × 812**, **1366 × 768** e **1920 × 1080**, e com conteúdo extremo (nome de 80 caracteres, valor de 9 dígitos, lista vazia / 1 item / centenas):

1. **Sem quebra** — nada estoura, corta, sobrepõe, distorce ou gera rolagem horizontal; cards da mesma fileira com a mesma altura; tudo na grade.
2. **Sem espaço vazio** — conteúdo ocupa a largura útil ou fica centralizado na mesma largura máxima; card, modal e painel do tamanho do conteúdo; lista vazia diz o que fazer em seguida.
3. **Na proporção** — o maior elemento da tela é o mais importante para a tarefa; corpo 14 px, teto 30 px em tela de trabalho.
4. **Primeiro dado útil sem rolar** em 1366 × 768, com ao menos 8 linhas de tabela.
5. **Estados completos** — carregando, vazio, erro, sucesso.
6. **Foco visível** em todo interativo, alvo ≥ 24 px.
7. **Contraste** — texto ≥ 4,5:1; texto grande, ícone e borda de controle ≥ 3:1.
