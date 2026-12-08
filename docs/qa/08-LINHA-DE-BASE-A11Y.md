# Linha de base de acessibilidade (etapa 225 / achado A-09)

Varredura `npm run a11y:report` com a configuração de `playwright.a11y.config.ts`,
executada em **2026-12-06** contra o build de produção servido em `localhost:5173`.

Até então a cobertura de acessibilidade era **desconhecida**: a varredura anterior
rodava só 2 das 10 rotas, porque as outras 8 exigem sessão e eram puladas sem
sessão injetada. Sem este retrato, qualquer etapa de acessibilidade seria adivinhação.

## Como reproduzir

```bash
npm run build
npx vite preview --port 5173 --strictPort &
export LOVABLE_BROWSER_AUTH_STATUS=injected
export LOVABLE_BROWSER_SUPABASE_STORAGE_KEY=sb-usyxfpqlsspldubptrdl-auth-token
export LOVABLE_BROWSER_SUPABASE_SESSION_JSON="$(cat sessao.json)"   # /auth/v1/token
export A11Y_REPORT_ONLY=1 A11Y_BASE_URL=http://localhost:5173
npm run a11y:report
```

## Resultado

**10 de 10 rotas medidas. 17 violações `serious`/`critical` em 6 telas.**
4 telas limpas: `/auth`, `/404`, `/clientes`, `/configuracoes`.

| Tela | Rota | Violações |
| --- | --- | --- |
| dashboard-home | `/` | 5 |
| pipeline-kanban | `/pipeline` | 3 |
| playbooks | `/playbooks` | 2 |
| winloss-intelligence | `/win-loss-intelligence` | 3 |
| bi-gestor | `/bi-gestor` | 2 |
| admin-conexoes | `/admin/conexoes` | 2 |
| clientes-list | `/clientes` | 0 |
| configuracoes | `/configuracoes` | 0 |
| auth-login | `/auth` | 0 |
| not-found | `/404-…` | 0 |

### Por regra

| Regra | Nível | Ocorrências | O que significa |
| --- | --- | --- | --- |
| `button-name` | critical | 6 | botão sem texto acessível |
| `link-name` | serious | 5 | link sem texto acessível |
| `label-content-name-mismatch` | serious | 2 | o texto visível não está no nome acessível |
| `aria-progressbar-name` | serious | 2 | barra de progresso sem nome |
| `label` | critical | 1 | campo de formulário sem rótulo |
| `nested-interactive` | serious | 1 | controle interativo dentro de outro |

## Detalhe por tela

### `/` — dashboard-home (5)

| Regra | Alvo | Leitura |
| --- | --- | --- |
| `button-name` | `.bg-secondary` | botão de ícone sem rótulo |
| `aria-progressbar-name` | 2 barras `role="progressbar"` nos cartões de meta | barra sem `aria-label` |
| `label-content-name-mismatch` | `.bg-primary/15`; `button[aria-label="Registre seu primeiro lead"]`; `button[aria-label="Feche sua primeira venda"]` | o `aria-label` não contém o texto visível |
| `link-name` | `a[href="/"]` | link só com ícone |
| `nested-interactive` | `.cursor-pointer` | clicável dentro de clicável |

### `/pipeline` — pipeline-kanban (3)

| Regra | Alvo | Leitura |
| --- | --- | --- |
| `aria-progressbar-name` | 2 barras `.h-2[role=progressbar]` nos cartões do funil | barra sem `aria-label` |
| `button-name` | 2 botões nos cartões de etapa | botão de ícone sem rótulo |
| `label` | `.w-32` | campo de busca/filtro sem rótulo |

### `/playbooks` (2), `/win-loss-intelligence` (3), `/bi-gestor` (2), `/admin/conexoes` (2)

Todas as quatro repetem o **mesmo padrão de dois defeitos**:

| Regra | Alvo | Leitura |
| --- | --- | --- |
| `button-name` | botões Radix (`#radix-_r_*`) | o *trigger* de dropdown/menu não recebe texto acessível |
| `link-name` | `.hover\:text-primary` | link só com ícone |

`/win-loss-intelligence` tem ainda `label-content-name-mismatch` em
`button[aria-label="Copiar resumo executivo"]` — o rótulo não inclui o texto visível.

## Leitura para a etapa 226

O padrão **não é aleatório**, e isso muda a prioridade:

1. **`button-name` em Radix (6 de 6 telas afetadas)** — é um defeito de *componente*,
   não de tela. O `DropdownMenuTrigger`/`PopoverTrigger` do projeto precisa aceitar e
   repassar `aria-label`; corrigido no componente, corrige as 6 telas de uma vez.
2. **`link-name` em `.hover\:text-primary` (5 telas)** — mesmo componente de link-ícone
   repetido em cabeçalhos de cartão. Um só ponto de correção.
3. **`aria-progressbar-name` (2 telas)** — o componente de barra de meta precisa de
   `aria-label` obrigatório.
4. Casos isolados (`label`, `nested-interactive`, `label-content-name-mismatch`) são
   locais e cabem em correção pontual.

As telas de dinheiro (`/admin/conexoes`, `/bi-gestor`) estão entre as afetadas, o que
confirma a prioridade que a etapa 226 aponta.

## O que este número não é

Não é meta a zerar de imediato. A varredura cobre 10 rotas curadas de um app com mais
de 90; 17 violações nessa amostra é um sistema em condição **razoável**, com um punhado
de defeitos concentrados em poucos componentes reutilizáveis. O valor deste documento é
permitir medir se a etapa 226 melhorou ou piorou o estado.
---

## Resultado após as correções (etapa 226)

Re-medição com o mesmo comando e a mesma sessão de teste, em 08/12/2026:

| Medição | Nós serious/critical | Telas afetadas |
| --- | --- | --- |
| Linha de base (antes) | 37 | 6 de 10 |
| Após correções | **0** | 0 de 10 |

O que foi corrigido, por componente reutilizável (a causa não era por tela):

| Componente | Violação | Correção |
| --- | --- | --- |
| `Breadcrumbs.tsx` | `link-name` (5), `button-name` (5) — separador de 4px, seta `MoreHorizontal` e "Início" só com ícone | `aria-label` nos três gatilhos |
| `ui/progress.tsx` | `aria-progressbar-name` (1) | `aria-label` padrão + `aria-valuenow` derivado de `value` |
| `ui/progress.tsx` (consumidores) | `aria-progressbar-name` | rótulo específico em `DailyMissionsPanel`, `DealPlaybookModal`, `PipelineHealthScore`, `PredictiveRevenueForecast` |
| `GoalProgress.tsx` | `aria-progressbar-name` — `ProgressRing` é `svg aria-hidden` | `div role="progressbar"` envolvendo o anel, com `aria-valuenow` |
| `DashboardHeader.tsx` | `label-content-name-mismatch` (2) | nome acessível passou a conter o texto visível (`Central BI`, `Cyber Mode`/`Standard Mode`, `Export HUD`) |
| `WinLossPageHeader.tsx` | `label-content-name-mismatch` (1) | `Digest — copiar resumo executivo` |
| `OnboardingChecklist.tsx` | `label-content-name-mismatch` (4) | `aria-label` removido (redundante); `sr-only` cobre o título escondido em telas pequenas |
| `CompetitiveStatusBar.tsx` | `nested-interactive` (1) | `role="button"` saiu do cartão; o `<Button>` interno navega |
| `PipelineBoard.tsx` | `button-name` (2), `label` (1) | `aria-label` nos botões de ícone e no slider de simulação |
| `PipelineHealthScore.tsx` | `button-name` (2) | `aria-label` no gatilho do tooltip `Info` |
| `AtRiskDealsPanel.tsx` | `button-name` | `aria-label` no botão de recarga |

Reproduzir a medição completa (com sessão injetada):

```bash
export LOVABLE_BROWSER_AUTH_STATUS=injected
export LOVABLE_BROWSER_SUPABASE_STORAGE_KEY=sb-<ref>-auth-token
export LOVABLE_BROWSER_SUPABASE_SESSION_JSON="<json da sessão>"
export A11Y_BASE_URL=http://localhost:5173
npm run preview &
npx playwright test -c playwright.a11y.config.ts --reporter=line
```