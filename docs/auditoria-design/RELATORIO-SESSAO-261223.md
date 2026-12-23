# Relatório da sessão — Auditoria de Design + execução das 12 primeiras etapas

Data: 2026-12-23. Sessão de nuvem, commit base `42c1021`.

Este relatório é o registro do que foi feito nesta sessão: a auditoria de refinamento de design, o plano de 150 etapas e a execução das 12 primeiras. Não substitui os entregáveis já commitados — linka para eles.

## 1. Auditoria de design + plano de 150 etapas

**Briefing:** o dono pediu uma auditoria de refinamento de design (tipografia, cor, espaçamento, layout, componentes, responsivo, acessibilidade) nas 196 rotas do sistema, com um plano de 150 etapas executáveis, cada uma citando `arquivo:linha`. Fora de escopo: regra de negócio, banco, RLS, edge functions.

**Entregáveis** (commitados em `docs/auditoria-design/`, PR [#1753](https://github.com/adm01-debug/Promo_Champions_V2.1/pull/1753), squash-merge em `f38f74e`):

| Arquivo                              | Linhas | Conteúdo                                                                                                                 |
| ------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------ |
| [`BRIEFING.md`](./BRIEFING.md)       | 131    | O pedido original, gravado como primeiro ato                                                                             |
| [`AUDITORIA.md`](./AUDITORIA.md)     | 1.049  | Resumo para o dono, inventário em números, percurso de 46 telas, cobertura das 196 rotas, fora de escopo, não verificado |
| [`PADRAO-ALVO.md`](./PADRAO-ALVO.md) | 226    | Tokens e regras extraídos do que já predomina no código + tabela de migração valor → token                               |
| [`PLANO-150.md`](./PLANO-150.md)     | 2.329  | 150 etapas em 10 ondas, formato fixo, mais backlog de 207 títulos e 55 propostas fora do refinamento                     |

**Números principais apurados:**

- 150 etapas em 10 ondas · 357 achados únicos de 397 brutos (40 fundidos) · 22 subagentes, ~6,5 M tokens de varredura.
- 406 evidências `arquivo:linha`, todas validadas por script (0 inválidas).
- **44 de 46 telas reprovadas** no piso de qualidade (percurso na cadeira do usuário).
- 3.022 textos abaixo de 12 px em 662 de 1.780 arquivos.
- 170 de 238 páginas sem largura máxima.
- Cabeçalho come 34–44% da altura em 1366×768 (336 px em `/vendas`).
- 4 famílias e 18 pesos de fonte; 10 dos 18 papéis de texto, 9 z-index e 5 espaçamentos nomeados com **zero uso**.
- 2.954 usos de paleta crua + 1.265 do alias duplicado `status-*`.
- 614 de 940 campos sem rótulo acessível.
- 87% das animações fora de 150–250 ms.
- **Não verificado visualmente:** 195 das 196 rotas. O sistema exige login; não havia credencial de teste no ambiente (`E2E_TEST_EMAIL`/`E2E_TEST_PASSWORD` são segredos de CI) e a Management API do Supabase respondeu `401`. Só `/auth` foi medida de verdade no navegador (Chromium, 375×812 / 1366×768 / 1920×1080).

## 2. Execução das 12 primeiras etapas

PR [#1754](https://github.com/adm01-debug/Promo_Champions_V2.1/pull/1754), branch `claude/fix-onda1-quebras-261223-0340`. Das 15 etapas marcadas como "primeiras, se só der para fazer 15" no plano, 3 ficaram de fora por serem esforço G / risco M (E031, E046, E057) — contrariam o próprio critério de seleção (risco baixo) e mereciam branch e CI próprias.

| Etapa | O que mudou                                                                                                                                  | Onde                                                               |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| E001  | Par explícito fundo/ícone nos 4 cartões de resumo de `/orcamentos` — o `card.color.replace('text-','bg-')` original nunca produzia contraste | `Orcamentos.tsx`                                                   |
| E002  | Formulário de orçamento empilha em 1 coluna abaixo de 640px                                                                                  | `Orcamentos.tsx`                                                   |
| E003  | Linhas de ação quebram em vez de vazar do cartão e do diálogo                                                                                | `QuoteCard.tsx`, `Orcamentos.tsx`, `QuoteDetailDialog.tsx`         |
| E004  | Remove o `PipelineHealthScore` duplicado de `/pipeline` (~120 px a menos)                                                                    | `Pipeline.tsx`                                                     |
| E005  | Diálogo "Novo evento" da Agenda ganha rolagem (`max-h-[85dvh]`)                                                                              | `Agenda.tsx`                                                       |
| E007  | Eleva ao piso de 12px os 81 textos de 8–11px em 6 arquivos                                                                                   | `Estoque.tsx` + 5 outros                                           |
| E008  | Faixas de abas de `/cadencias` e `/atividades` rolam na própria faixa no celular                                                             | `Cadencias.tsx`, `Atividades.tsx`                                  |
| E032  | Um único container (`max-w-[1600px] mx-auto p-4 md:p-6 lg:p-8`) nas 6 telas da rotina diária                                                 | `Tarefas.tsx` + 5 outras                                           |
| E055  | Força `pt-BR` nos 19 arquivos com `toLocaleString()` sem argumento                                                                           | 19 arquivos                                                        |
| E056  | Estado `active:scale-95` na base de `buttonVariants`                                                                                         | `button.tsx`                                                       |
| E058  | Título da página passa a repetir o nome do menu (Estoque, Configurações, Email Tracking, Lead Scoring)                                       | 5 arquivos                                                         |
| E059  | Alvos de clique de 10–14px viram 24–32px, com nome acessível e teclado                                                                       | `DealCard.tsx`, `DealContextSelector.tsx`, `ObjectionsLibrary.tsx` |

**Verificado de verdade**, na branch, no commit `376bbe5`/`0ec7da7`:

```
tsc --noEmit ............... sem erro
eslint --max-warnings=0 .... 43 arquivos tocados, sem saída
vitest run .................. 553 arquivos, 3.222 testes, 0 falha (399,83s)
npm run check:rotas ......... rotas.json em dia
npm run build ................ ok (precache 22 entries, 1977.34 KiB)
```

Correção adicional feita durante o trabalho: `handleClear` em `DealContextSelector.tsx` recebia só `React.MouseEvent` e passou a aceitar também `React.KeyboardEvent`, por causa do `onKeyDown` adicionado em E059.

Também corrigidos em `PLANO-150.md`: dois campos "Usuário percebe" (E031 e E059) que saíram trocados na fusão de duplicatas, e as 12 etapas marcadas como feitas.

## 3. CI vermelha herdada — diagnóstico e resolução

A PR #1754 abriu com `E2E — Quote-to-Sale Suite` vermelha (11 failed / 16 passed / 5 skipped). Diagnóstico: a mesma suíte, com a mesma contagem e a mesma causa (`APPROVAL_EVIDENCE_REQUIRED` — RN-24), já estava vermelha em `main` no commit `42c1021` ([run 51210704549](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/51210704549)). O diff da PR #1754 não toca RPC, RLS, migration nem o helper de seed — não era falha introduzida por ela.

A correção de fundo (3 foreign keys de `RESTRICT` para `CASCADE`, para que apagar um orçamento leve junto a prova da RN-24 e a cadência) já estava em andamento na PR [#1746](https://github.com/adm01-debug/Promo_Champions_V2.1/pull/1746) (`fix(db): exclusao de orcamento leva junto a prova da RN-24 e a cadencia`), aberta como DDL e aguardando o dono (regra 8 do fluxo Git). O dono mergeou a #1746 em `cefdb48`.

Com a correção em `main`, a branch `claude/fix-onda1-quebras-261223-0340` foi rebaseada em `origin/main` (sem conflito — arquivos diferentes), `typecheck` e `check:rotas` reconfirmados, e o push sincronizado (o GitHub já havia atualizado a branch remota com conteúdo idêntico). A CI do novo head está em execução ao fim desta sessão.

## 4. Fluxo Git desta sessão

| PR                                                                     | Branch                                      | Conteúdo                           | Estado                                                      |
| ---------------------------------------------------------------------- | ------------------------------------------- | ---------------------------------- | ----------------------------------------------------------- |
| [#1753](https://github.com/adm01-debug/Promo_Champions_V2.1/pull/1753) | `claude/chore-auditoria-design-261223-0250` | Auditoria + plano de 150 etapas    | Squash-merge em `f38f74e`                                   |
| [#1754](https://github.com/adm01-debug/Promo_Champions_V2.1/pull/1754) | `claude/fix-onda1-quebras-261223-0340`      | 12 primeiras etapas de refinamento | Aberta, rebaseada sobre a correção da RN-24, CI em execução |
| Este doc                                                               | `claude/docs-relatorio-sessao-261223-1232`  | Este relatório                     | —                                                           |

## 5. Fora desta sessão (próximos passos do plano)

- **E031** — reduzir a escala de espaçamento de 24 para 9 valores (`src/**/*.tsx`, esforço G, risco M).
- **E046** — remover as 73 fontes ≥ 36px das telas de trabalho (esforço M, risco M).
- **E057** — criar `PageHeader` compartilhado e remover a faixa de cabeçalho reimplementada em 70 páginas (esforço G, risco M).
- Ondas 2 a 10 do `PLANO-150.md`, restantes: 138 etapas.
