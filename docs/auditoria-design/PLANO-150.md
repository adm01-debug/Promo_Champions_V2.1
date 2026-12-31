# PLANO-150 — Refinamento de design do Promo Champions V2.1

> **TOTAL REAL: 150 etapas.** Vieram de 357 achados únicos (397 brutos, 40 fundidos por duplicata) levantados em 22 subagentes paralelos sobre 1.780 arquivos `.tsx`, 196 rotas e 46 telas percorridas.
> As 207 que não couberam estão em **Backlog além das 150**, só como título. Ideia que mexeria em estrutura, fluxo ou identidade está em **Propostas além do refinamento** e não é etapa.
> Cada etapa é executável por um agente em uma sessão, sem nova decisão do dono. A ordem respeita dependência: nenhuma etapa depende de outra posterior. Padrão e tokens: `PADRAO-ALVO.md`. Números e evidências: `AUDITORIA.md`.

## Índice por onda

| Onda                                | Etapas  | Faixa     | O que entrega                                                                      |
| ----------------------------------- | ------- | --------- | ---------------------------------------------------------------------------------- |
| **1 Quebras de design**             | 29      | E001–E029 | O que está visivelmente quebrado: estouro, corte, sobreposição, rolagem horizontal |
| **2 Fundação**                      | 14      | E030–E043 | Escala e tokens no código — a base que as outras ondas consomem                    |
| **3 Fontes e proporções globais**   | 11      | E044–E054 | Fonte, títulos e números fora de proporção em tela de trabalho                     |
| **4 Componentes base**              | 22      | E055–E076 | Botão, campo, ícone, cabeçalho de página e estados do componente base              |
| **5 Telas das tarefas frequentes**  | 18      | E077–E094 | As telas das tarefas mais frequentes de SDR, Closer e Gestão                       |
| **6 Demais telas**                  | 12      | E095–E106 | Demais telas: proporção, vazios e alinhamento                                      |
| **7 Estados e retorno**             | 15      | E107–E121 | Carregando, vazio, erro, sucesso e confirmação destrutiva                          |
| **8 Navegação e acessibilidade**    | 16      | E122–E137 | Onde estou, voltar, foco, teclado e leitor de tela                                 |
| **9 Responsivo, textos e formatos** | 9       | E138–E146 | 375 px, textos de interface e formatos pt-BR                                       |
| **10 Blindagem**                    | 4       | E147–E150 | Regra de lint que barra o retrocesso + página de referência do design system       |
| **Total**                           | **150** | E001–E150 |                                                                                    |

## As 15 primeiras, se só der para fazer 15

Escolhidas por: defeito visível agora, risco baixo e por destravar o resto.

| #   | Etapa                                                                                                 | Onda | O que muda para quem usa                                                                                         |
| --- | ----------------------------------------------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------- |
| 1   | **E001** — Trocar o fundo dos ícones dos cartões de resumo                                            | 1    | Os quatro quadradinhos coloridos no topo da tela voltam a mostrar o desenho dentro deles, em vez de blocos de co |
| 2   | **E002** — Empilhar o formulário em uma coluna no celular                                             | 1    | No celular os campos deixam de ficar espremidos lado a lado e o botão de adicionar item para de vazar para fora  |
| 3   | **E003** — Permitir que a linha de ações quebre em telas estreitas                                    | 1    | No celular os botões do cartão passam a quebrar em duas linhas em vez de vazar para fora da caixa, e no notebook |
| 4   | **E004** — Remover o cartao de saude duplicado do pipeline                                            | 1    | O mesmo painel de saude do funil aparece duas vezes, uma embaixo da outra, e empurra os cards para fora da tela. |
| 5   | **E005** — Dar rolagem ao diálogo Novo evento da Agenda                                               | 1    | No celular, com o teclado aberto, a pessoa consegue rolar o formulário e chegar no botão Salvar - hoje o botão f |
| 6   | **E007** — Elevar ao piso de 12px todo texto menor que isso                                           | 1    | Os rotulos de coluna, os contadores e as etiquetas de status ficam legiveis a um palmo da tela, sem precisar apr |
| 7   | **E008** — Dar rolagem horizontal às faixas de abas no celular                                        | 1    | No celular a pessoa desliza a faixa de abas para o lado em vez de a página inteira escorregar; nenhuma aba fica  |
| 8   | **E031** — Reduzir a escala de espacamento de 24 para 9 valores                                       | 2    | O almoxarife le a tela em portugues e entende na hora o que cada coluna e cada botao fazem, em vez de adivinhar  |
| 9   | **E032** — Padronizar o respiro lateral das seis telas do cluster                                     | 2    | Tarefas e Follow-up deixam de ter os cartões colados na borda da tela, e as seis telas da rotina passam a ter a  |
| 10  | **E046** — Remover fontes >= 36px das telas de trabalho                                               | 3    | Números e títulos gigantes param de ocupar meia tela e sobra espaço para a lista de verdade.                     |
| 11  | **E055** — Passar locale pt-BR nos toLocaleString sem argumento                                       | 4    | Os valores voltam a aparecer no formato brasileiro (1.234 e não 1,234), em qualquer navegador.                   |
| 12  | **E056** — Adicionar estado pressed ao botao base                                                     | 4    | Todo botão passa a reagir ao toque, dando a certeza de que o clique foi registrado.                              |
| 13  | **E057** — Criar PageHeader compartilhado e remover a faixa de cabecalho reimplementada em 70 paginas | 4    | Toda página ganha o mesmo cabeçalho, com título, explicação e botão de ação sempre no mesmo lugar.               |
| 14  | **E058** — Alinhar o titulo da pagina ao nome que aparece no menu                                     | 4    | Ao clicar em Metas, o titulo da pagina diz Metas — a pessoa confirma que chegou onde queria.                     |
| 15  | **E059** — Corrigir o alvo clicavel de 10px no card de negocio                                        | 4    | Todo negocio diz que o responsavel esta com 85% de carga e as iniciais do avatar sao sempre as mesmas, mesmo tro |

---

## Onda 1 Quebras de design — 29 etapas

### E001 — Trocar o fundo dos ícones dos cartões de resumo

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O fundo do círculo do ícone é derivado da cor do próprio ícone por troca de texto: `card.color.replace('text-','bg-')`. O segundo `.replace('text-foreground','bg-muted')` nunca casa (a string já virou `bg-foreground`), então o cartão Total fica com ícone cor-de-texto sobre fundo cor-de-texto. No cartão Expirando o ícone é forçado a `text-status-warning` sobre `bg-status-warning` — mesma cor em cima de mesma cor. Em Aprovados e Enviados o ícone herda `text-current` sobre fundo sólido primary/success.
- **Usuário percebe:** Os quatro quadradinhos coloridos no topo da tela voltam a mostrar o desenho dentro deles, em vez de blocos de cor chapada.
- **Evidência:** src/pages/Orcamentos.tsx:734 (+4 ocorrências)
- **Mudança:** de `card.color.replace('text-','bg-').replace('text-foreground','bg-muted')` + ícone `text-current` -> para um par explícito por cartão (ex.: fundo `bg-primary/10` + ícone `text-primary`), como já é feito em QuoteCadenceMetrics.tsx:44-47
- **Arquivos:** src/pages/Orcamentos.tsx
- **Aceite:** Nos 4 cartões de resumo o ícone tem contraste visível contra o próprio fundo; nenhum par fundo/ícone usa o mesmo token de cor.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [x] feita em 2026-12-23

### E002 — Empilhar o formulário em uma coluna no celular

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O diálogo usa `grid grid-cols-2` sem nenhum breakpoint em dois blocos e `grid-cols-12` na linha de produto. Em 375px o diálogo tem 327px úteis (`w-full` + `p-6`): cada coluna fica com ~155px para opções como 'Venda Única (One-time)' e 'SaaS / Recorrente (MRR)'; na linha de 12 colunas cada coluna vale ~20px, então a célula `col-span-1` do botão de adicionar (40x40px) estoura o grid em 20px. A convenção correta já existe no mesmo cluster (RegistrarAprovacaoDialog.tsx:334 usa `sm:grid-cols-2`).
- **Usuário percebe:** No celular os campos deixam de ficar espremidos lado a lado e o botão de adicionar item para de vazar para fora da caixa.
- **Evidência:** src/pages/Orcamentos.tsx:380 (+3 ocorrências)
- **Mudança:** de `grid grid-cols-2 gap-4` -> para `grid grid-cols-1 sm:grid-cols-2 gap-4` (linhas 380 e 463) e de `grid grid-cols-12 gap-2` -> para `grid grid-cols-2 sm:grid-cols-12 gap-2` na linha 491
- **Arquivos:** src/pages/Orcamentos.tsx
- **Aceite:** Em 375px os blocos de 2 colunas aparecem empilhados e nenhum controle da linha de produto ultrapassa a borda do diálogo.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [x] feita em 2026-12-23

### E003 — Permitir que a linha de ações quebre em telas estreitas

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** Três linhas de cabeçalho/ações usam `flex items-center justify-between` sem `flex-wrap`, e no cartão a coluna de botões ainda é `shrink-0`. No cartão de um orçamento enviado há 5 ações (Detalhes, Iniciar Follow-up, 'Registrar aprovação (e-mail do cliente)', Rejeitar, excluir) que somam ~647px de largura mínima; em 375px o cartão tem ~311px úteis, então a linha estoura a borda. Em 1366 ela já consome ~60% da largura do cartão e espreme o nome do cliente. O resto do cluster usa `flex-wrap` (QuoteCadencesPage.tsx:148, QuoteCadenceFilters.tsx:53, RegistrarAprovacaoDialog.tsx:94).
- **Usuário percebe:** No celular os botões do cartão passam a quebrar em duas linhas em vez de vazar para fora da caixa, e no notebook sobra espaço para o nome do cliente.
- **Evidência:** src/components/quotes/QuoteCard.tsx:163 (+3 ocorrências)
- **Mudança:** de `flex items-center gap-1 shrink-0` -> para `flex flex-wrap items-center justify-end gap-1`, e acrescentar `gap-3 flex-wrap` aos cabeçalhos de Orcamentos.tsx:345 e QuoteDetailDialog.tsx:84
- **Arquivos:** src/components/quotes/QuoteCard.tsx, src/pages/Orcamentos.tsx, src/components/quotes/QuoteDetailDialog.tsx
- **Aceite:** Em 375px nenhuma linha de ações ultrapassa a borda do cartão ou do diálogo; os botões quebram para a linha seguinte.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [x] feita em 2026-12-23

### E004 — Remover o cartao de saude duplicado do pipeline

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** PipelineHealthScore e renderizado duas vezes na mesma tela: uma vez pela pagina (src/pages/Pipeline.tsx:59) e outra vez dentro do proprio board (src/components/pipeline/PipelineBoard.tsx:166). O componente tem CardContent p-4 + mb-6 (PipelineHealthScore.tsx:30,34), ~120px cada, entao a tela gasta ~240px repetindo o mesmo bloco antes do primeiro card.
- **Usuário percebe:** O mesmo painel de saude do funil aparece duas vezes, uma embaixo da outra, e empurra os cards para fora da tela.
- **Evidência:** src/pages/Pipeline.tsx:59 (+2 ocorrências)
- **Mudança:** PipelineHealthScore renderizado em Pipeline.tsx:59 e PipelineBoard.tsx:166 -> manter so o de PipelineBoard.tsx:166 e remover a chamada da pagina
- **Arquivos:** src/pages/Pipeline.tsx, src/components/pipeline/PipelineBoard.tsx
- **Aceite:** Em /pipeline o bloco 'Pipeline Health' aparece uma unica vez; ~120px a menos antes da primeira coluna.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [x] feita em 2026-12-23

### E005 — Dar rolagem ao diálogo Novo evento da Agenda

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O DialogContent base é 'fixed ... grid w-full max-w-lg ... p-6' sem max-height nem overflow (src/components/ui/dialog.tsx:37). O formulário de novo evento tem 7 campos mais rodapé e soma ~548px de altura estimada. Em 375x812 com o teclado aberto (~336px), a janela visual cai para ~476px e o botão Salvar fica fora da tela sem nenhum jeito de rolar até ele.
- **Usuário percebe:** No celular, com o teclado aberto, a pessoa consegue rolar o formulário e chegar no botão Salvar - hoje o botão fica escondido atrás do teclado e o evento não é salvo.
- **Evidência:** src/pages/Agenda.tsx:143 (+1 ocorrências)
- **Mudança:** DialogContent sem limite de altura -> DialogContent className='max-h-[85dvh] overflow-y-auto' no diálogo de novo evento
- **Arquivos:** src/pages/Agenda.tsx:143-254 · src/components/ui/dialog.tsx:37
- **Aceite:** Em 375x812 com o teclado aberto é possível rolar o diálogo até o botão Salvar; em 1366 nada muda.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [x] feita em 2026-12-23

### E006 — Estreitar a coluna do funil para caber mais etapas em 1366

- **Onda:** 1 Quebras de design
- **Tipo:** Ajuste
- **Problema:** Cada coluna tem min-w-[300px] (PipelineColumn.tsx:80) e sao 7 etapas (usePipeline.ts:22-63). Com o menu lateral de 16rem (sidebar.tsx:22) e o painel lateral de 340px + botao + gap (Pipeline.tsx:74-97), sobram ~714px de 1366 para o board, enquanto 7 colunas pedem 7*300 + 6*16 = 2196px. Cabem ~2,3 colunas; as outras 5 ficam em rolagem horizontal.
- **Usuário percebe:** No notebook so da para ver duas etapas de cada vez; para olhar Proposta e Negociacao junto tem que arrastar a barra de rolagem lateral.
- **Evidência:** src/components/pipeline/PipelineColumn.tsx:80 (+1 ocorrências)
- **Mudança:** min-w-[300px] max-w-[320px] -> min-w-[248px] max-w-[280px] (e xl:min-w-[232px]), passando de ~2,3 para ~3 colunas visiveis em 1366
- **Arquivos:** src/components/pipeline/PipelineColumn.tsx
- **Aceite:** Em 1366x768 com o painel lateral aberto aparecem pelo menos 3 colunas inteiras sem rolagem horizontal.
- **Impacto:** A · **Esforço:** P · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E007 — Elevar ao piso de 12px todo texto menor que isso

- **Onda:** 1 Quebras de design
- **Tipo:** Padronizacao
- **Problema:** O cluster usa 81 vezes tamanhos abaixo do piso de 12px: text-[10px] (64x), text-[9px] (10x), text-[8px] (2x), text-[11px] (1x). Sao rotulos de coluna de tabela (Estoque.tsx:457), contadores do cabecalho (Clientes.tsx:148), rotulos de campo do dialogo (Estoque.tsx:213), rotulos de valor do card de venda (SaleHUDCard.tsx:90) e badges (RankingGridItem.tsx:149). Em uso continuo o dia todo em notebook 1366x768, 8 a 10px e ilegivel.
- **Usuário percebe:** Os rotulos de coluna, os contadores e as etiquetas de status ficam legiveis a um palmo da tela, sem precisar aproximar o rosto.
- **Evidência:** src/pages/Estoque.tsx:185 (+409 ocorrências)
- **Mudança:** text-[8px]/text-[9px]/text-[10px]/text-[11px] -> text-xs (12px) para apoio e text-sm (14px) para rotulo de coluna de tabela
- **Arquivos:** src/pages/Estoque.tsx (47), src/components/sales/SaleHUDCard.tsx (11), src/pages/Clientes.tsx (11), src/components/vendedores/RankingGridItem.tsx (7), src/pages/Vendas.tsx (4), src/pages/Produtos.tsx (1)
- **Aceite:** `grep -rn 'text-\[\(8\|9\|10\|11\)px\]' src/pages/Clientes.tsx src/pages/Vendas.tsx src/pages/Produtos.tsx src/pages/Estoque.tsx src/components/sales/SaleHUDCard.tsx src/components/vendedores/RankingGridItem.tsx` retorna 0 linhas.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [x] feita em 2026-12-23

### E008 — Dar rolagem horizontal às faixas de abas no celular

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O TabsList base é inline-flex h-10 p-1 sem overflow (src/components/ui/tabs.tsx:15) e cada TabsTrigger é whitespace-nowrap. Em /cadencias são 6 abas com ícone e rótulo ('Monitoramento', 'Elite Analytics', 'Estratégia e Regras', 'Templates SINGU', 'Auditoria por Lead', 'Auditoria de Regras'), estimadas em ~965px; em /atividades são 4 abas com px-6, ~600px. Em 375x812 a largura útil é ~343px, então a faixa empurra a página e gera rolagem horizontal do documento.
- **Usuário percebe:** No celular a pessoa desliza a faixa de abas para o lado em vez de a página inteira escorregar; nenhuma aba fica escondida fora da tela.
- **Evidência:** src/pages/Cadencias.tsx:157 (+2 ocorrências)
- **Mudança:** TabsList inline-flex sem overflow -> wrapper com overflow-x-auto e TabsList com w-max (rolagem só na faixa, sem rolagem horizontal da página)
- **Arquivos:** src/pages/Cadencias.tsx:157-196 · src/pages/Atividades.tsx:70-95 · src/components/ui/tabs.tsx:15
- **Aceite:** Em 375x812 o document.scrollWidth é igual ao clientWidth nas duas telas e todas as abas são alcançáveis deslizando a própria faixa.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [x] feita em 2026-12-23

### E009 — Unificar os quatro avisos de risco empilhados no mesmo card

- **Onda:** 1 Quebras de design
- **Tipo:** Ajuste
- **Problema:** Um negocio parado e frio dispara quatro blocos ao mesmo tempo no mesmo card: nudge de acao (health<60, DealCard.tsx:372), alerta de churn (health<30, DealCard.tsx:405), selo 'Risco de Churn' (health<30 ou 10+ dias, DealCard.tsx:501) e StagnantDealAlert (7+ dias, DealCard.tsx:536). Somados passam de 100px de altura dizendo a mesma coisa.
- **Usuário percebe:** O mesmo negocio aparece com quatro avisos de risco seguidos no card, cada um com um texto diferente, e o card dobra de altura.
- **Evidência:** src/components/pipeline/DealCard.tsx:405 (+4 ocorrências)
- **Mudança:** 4 blocos simultaneos (nudge + churn + selo + parado) -> 1 faixa unica de risco com a causa mais grave e o selo de dias parado; os demais viram conteudo do balao
- **Arquivos:** src/components/pipeline/DealCard.tsx
- **Aceite:** Nenhum card exibe mais de um bloco de risco; a altura do card em risco cai ao menos 60px.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E010 — Empilhar as colunas do Kanban de Clientes no celular

- **Onda:** 1 Quebras de design
- **Tipo:** Ajuste
- **Problema:** O quadro usa grid-cols-2 md:grid-cols-3 lg:grid-cols-5 (ClientKanban.tsx:100). Em 375px, com o padding da pagina (px-3, KanbanClientes.tsx:40) e o gap-3, cada coluna fica em ~165px e precisa caber nome do cliente em text-sm uppercase truncado (:165), empresa (:169) e valor (:178). O overflow-x-auto no proprio grid nao ajuda: a grade encolhe em vez de rolar.
- **Usuário percebe:** No celular o vendedor ve duas colunas espremidas lado a lado, com os nomes dos clientes cortados.
- **Evidência:** src/components/clients/ClientKanban.tsx:100 (+2 ocorrências)
- **Mudança:** grid-cols-2 md:grid-cols-3 lg:grid-cols-5 -> grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5
- **Arquivos:** src/components/clients/ClientKanban.tsx
- **Aceite:** Em 375px cada estagio ocupa a largura toda e o nome do cliente aparece inteiro.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E011 — Quebrar a grade de 7 tipos de atividade quando o cartão é estreito

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** A grade de tipo usa lg:grid-cols-7, mas o lg do Tailwind responde à largura da janela (>=1024px), não à do cartão: em /atividades o formulário vive na primeira de três colunas (grid-cols-1 lg:grid-cols-3 em Atividades.tsx:98). Em 1366 a área útil é ~1030px, cada coluna fica com ~327px e o conteúdo do cartão com ~279px - a grade de 7 colunas dá ~33px por botão para caber ícone de 16px mais rótulos como 'WhatsApp' (~58px a 12px). A grade de desfechos tem o mesmo problema: lg:grid-cols-3 dá ~89px para 'Sem Interesse' e 'Momento Ruim'.
- **Usuário percebe:** Os botões de tipo de atividade e de desfecho param de espremer o texto: dá para ler 'WhatsApp' e 'Sem Interesse' inteiros, sem letra cortada nem quebra no meio da palavra.
- **Evidência:** src/components/activities/ActivityLogForm.tsx:364 (+2 ocorrências)
- **Mudança:** grid-cols-4 sm:grid-cols-4 lg:grid-cols-7 e grid-cols-2 sm:grid-cols-4 lg:grid-cols-3 -> grid com minmax, ex. grid-cols-[repeat(auto-fit,minmax(72px,1fr))] para os tipos e minmax(96px,1fr) para os desfechos
- **Arquivos:** src/components/activities/ActivityLogForm.tsx:364,505 · src/pages/Atividades.tsx:98
- **Aceite:** Em 1366x768, com o formulário na coluna de 1/3, nenhum rótulo de tipo ou desfecho aparece truncado ou quebrado; em 1920 o comportamento atual de 7 colunas é preservado.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E012 — Caber o valor em reais nos KPIs de 6 colunas do BI

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** Os dois paineis de BI usam grade de 6 colunas em telas grandes e imprimem o valor em reais em 18px negrito sem corte nem reticencias. Em 1366px com a barra lateral de 288px, cada card fica com cerca de 158px de largura e cerca de 126px uteis depois do padding de 16px; 'R$ 1.234.567,89' em 18px nao cabe e quebra em duas linhas ou vaza, desalinhando a altura dos seis cards. O rotulo acima ja tem truncate, o valor nao.
- **Usuário percebe:** O faturamento do time aparece inteiro e em uma linha so; os seis cards ficam da mesma altura em vez de um deles crescer e desalinhar a fileira.
- **Evidência:** src/pages/BIGestor.tsx:233 (+2 ocorrências)
- **Mudança:** <p className="text-lg font-bold"> sem corte (BIGestor.tsx:231-238 e BIVendedor.tsx:301-309) -> acrescentar 'truncate tabular-nums' com title no elemento, e reduzir a grade para lg:grid-cols-3 xl:grid-cols-6 para dar largura ao card em 1366px
- **Arquivos:** src/pages/BIGestor.tsx, src/pages/BIVendedor.tsx
- **Aceite:** Em 1366x768, valores de ate R$ 9.999.999,99 cabem em uma linha nos seis cards e todos mantem a mesma altura.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E013 — Fazer a grade de colunas seguir o numero real de etapas

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O container do board fixa 2xl:grid-cols-7 (PipelineBoard.tsx:358), mas o numero de etapas e dinamico: currentStages vem de dynamicStages quando o pipeline nao e o padrao (useBoardDeals.ts:45-58). Com 4 etapas sobram 3 colunas de grade vazias; com 8 ou mais a oitava quebra para uma segunda linha dentro de um quadro que deveria ser uma faixa unica. Em 1920 com o painel aberto cada coluna fica em ~167px ((1268-96)/7), menos que a largura minima do proprio card.
- **Usuário percebe:** Em pipelines personalizados a tela fica com buracos a direita ou com uma etapa sozinha numa segunda linha; no monitor grande os cards ficam espremidos.
- **Evidência:** src/components/pipeline/PipelineBoard.tsx:358 (+1 ocorrências)
- **Mudança:** 2xl:grid 2xl:grid-cols-7 fixo -> grade com gridTemplateColumns baseado em currentStages.length e minimo de 248px por coluna (repeat(N, minmax(248px, 1fr)))
- **Arquivos:** src/components/pipeline/PipelineBoard.tsx
- **Aceite:** Com 4, 7 e 9 etapas nenhuma coluna quebra de linha nem fica abaixo de 248px.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E014 — Parar de cobrir o nome do cliente com a camada de acoes rapidas

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O overlay de acoes rapidas e absolute inset-0 com bg-background/80 backdrop-blur e opacity-0 group-hover:opacity-100 dentro do mesmo bloco que contem nome do cliente, produto, score e playbook (DealCard.tsx:222 cobrindo 267-308). Como o gatilho e o hover do card inteiro (group em DealCard.tsx:186), passar o mouse apaga a identificacao do negocio. No celular nao existe hover, entao WhatsApp e Tarefas ficam inalcancaveis.
- **Usuário percebe:** Ao passar o mouse para clicar no card, o nome do cliente some atras de um borrao; no celular os botoes de WhatsApp e tarefa nunca aparecem.
- **Evidência:** src/components/pipeline/DealCard.tsx:222 (+1 ocorrências)
- **Mudança:** overlay absolute inset-0 sobre o cabecalho, so no hover -> botoes em linha fixa no rodape do card (sempre visiveis, 24x24 no mouse e 44x44 no toque), sem cobrir nome e produto
- **Arquivos:** src/components/pipeline/DealCard.tsx
- **Aceite:** Com o mouse sobre o card o nome do cliente continua legivel; em 375px os botoes de WhatsApp e tarefa sao tocaveis sem hover.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E015 — Deixar a barra de filtros de Tarefas quebrar linha

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** A barra de filtros da fila de tarefas é um 'flex items-center gap-4' sem flex-wrap contendo um Select de 220px fixos mais os botões Churn, Atrasadas e Lista/Colunas - cerca de 598px. O contêiner pai só vira coluna abaixo de sm, o grupo interno continua sendo uma linha única. Em 375x812 a largura útil é ~343px, sobrando ~255px de transbordo horizontal.
- **Usuário percebe:** No celular os filtros da fila de tarefas aparecem todos, um embaixo do outro, em vez de escaparem para fora da tela à direita.
- **Evidência:** src/components/tasks/TaskQueue.tsx:210 (+1 ocorrências)
- **Mudança:** flex items-center gap-4 com SelectTrigger w-[220px] -> flex flex-wrap items-center gap-2 com SelectTrigger w-full sm:w-[220px]
- **Arquivos:** src/components/tasks/TaskQueue.tsx:209-304
- **Aceite:** Em 375x812 todos os filtros da fila de tarefas ficam dentro da largura da tela e o document.scrollWidth é igual ao clientWidth.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E016 — Tornar a lista de propostas responsiva e caber mais linhas

- **Onda:** 1 Quebras de design
- **Tipo:** Ajuste
- **Problema:** A lista é uma VirtualizedList de altura fixa 560px com `itemHeight` 132px. Somando o que vem antes em 1366x768 (barra superior 56px + cabeçalho ~56 + espaço 24 + cartões de resumo ~72 + espaço 24 + filtros 36 + espaço 24 = ~292px), sobram ~476px de tela para uma caixa de 560px: o fim da lista nasce fora da dobra e o usuário fica com duas rolagens (a da página e a da lista), vendo cerca de 3,6 linhas onde o piso pede 8. Além disso o QuoteCard mede ~134px (p-4 32 + título 28 + linha de dados 20 + descrição 20 + 'Criado em' 20 + borda 2) mais `pb-3` do invólucro, dentro de uma célula posicionada em absoluto com `height: 132px` (virtualized-list.tsx:38-42) — a última linha do cartão é cortada.
- **Usuário percebe:** Cabem mais propostas na tela sem rolar, e a linha 'Criado em … por …' para de ficar cortada no pé do cartão.
- **Evidência:** src/pages/Orcamentos.tsx:836 (+1 ocorrências)
- **Mudança:** de `height={560} itemHeight={132}` -> para altura calculada do espaço disponível (ex.: `calc(100vh - 320px)` via medida do contêiner) e `itemHeight={148}`, ou compactar o QuoteCard para caber em 132px
- **Arquivos:** src/pages/Orcamentos.tsx, src/components/ui/virtualized-list.tsx
- **Aceite:** Em 1366x768 aparecem pelo menos 8 linhas sem rolar e nenhuma linha de texto do cartão fica cortada; não há barra de rolagem interna além da rolagem da página.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E017 — Limitar a altura dos modais a viewport

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O DialogContent base nao tem altura maxima nem rolagem. Dos 165 usos de DialogContent no app, apenas 26 passam max-h por conta propria: os outros 139 podem crescer alem dos 768px e, por estarem centrados com translate -50%, o topo (onde fica o titulo e o X) sai para fora da tela sem nenhuma barra de rolagem.
- **Usuário percebe:** Janelas com muito conteudo passam a rolar por dentro, em vez de empurrar o titulo e o botao de fechar para fora da tela.
- **Evidência:** src/components/ui/dialog.tsx:37 (grid w-full max-w-lg ... p-6, sem max-height nem overflow); 165 ocorrencias de <DialogContent em src/, 26 com max-h
- **Mudança:** sem altura maxima -> max-h-[85vh] com rolagem interna no corpo, mantendo cabecalho e rodape do modal visiveis
- **Arquivos:** src/components/ui/dialog.tsx
- **Aceite:** Em 1366x768, um modal com conteudo longo rola por dentro e mantem titulo e botao de fechar visiveis; nenhum modal ultrapassando a viewport.
- **Impacto:** A · **Esforço:** P · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E018 — Aplicar tabular-nums em todo valor monetario e numerico

- **Onda:** 1 Quebras de design
- **Tipo:** Padronizacao
- **Problema:** Nenhum valor de dinheiro do cluster usa tabular-nums. As 3 unicas ocorrencias no cluster estao em datas (Estoque.tsx:569, 797) e na media de markup (Vendas.tsx:194). Ficam com largura de digito variavel: o Volume Bruto de cada venda (SaleHUDCard.tsx:137), o LTV de cada cliente (Clientes.tsx:61), o preco de cada produto (Produtos.tsx:304), os 4 KPIs de Estoque (314/336/358/380), a quantidade de cada movimentacao (Estoque.tsx:825) e os 4 KPIs de Fornecedores (251/262/275/288). Em lista vertical os centavos nao alinham entre linhas.
- **Usuário percebe:** Os valores ficam alinhados uns sob os outros, entao da para comparar dois negocios ou dois produtos batendo o olho na coluna.
- **Evidência:** src/components/sales/SaleHUDCard.tsx:137 (+29 ocorrências)
- **Mudança:** adicionar `tabular-nums` a cada span/td de valor monetario e de quantidade
- **Arquivos:** src/components/sales/SaleHUDCard.tsx, src/pages/Clientes.tsx, src/pages/Produtos.tsx, src/pages/Estoque.tsx, src/pages/Fornecedores.tsx, src/components/fornecedores/SupplierTable.tsx
- **Aceite:** Todo elemento que imprime formatBRL/formatBRLCompact/quantidade nas 7 telas carrega tabular-nums; duas linhas com valores de mesmo numero de digitos terminam na mesma coluna.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E019 — Deixar visíveis as bolinhas de cor dos filtros de situação

- **Onda:** 1 Quebras de design
- **Tipo:** Padronizacao
- **Problema:** A bolinha de cada botão de filtro é montada pegando a primeira classe da cor do selo: `s.color.split(' ')[0]`. Para 4 das 5 situações isso devolve uma cor a 20% de opacidade (`bg-blue-500/20`, `bg-green-500/20`, `bg-destructive/20`, `bg-yellow-500/20`) — um ponto de 8x8px quase apagado. A legenda logo ao lado, para os mesmos conceitos, usa cor cheia (`bg-status-success`, `bg-status-warning`, `bg-destructive`), então a mesma situação aparece em dois tons diferentes na mesma linha.
- **Usuário percebe:** As bolinhas coloridas dos filtros ficam visíveis e com a mesma cor que a legenda ao lado usa para a mesma situação.
- **Evidência:** src/pages/Orcamentos.tsx:778 (+4 ocorrências)
- **Mudança:** de `cn('w-2 h-2 rounded-full', s.color.split(' ')[0])` -> para uma cor sólida por situação declarada em QUOTE_STATUSES (campo `dot`), alinhada com os tokens usados na legenda das linhas 785-792
- **Arquivos:** src/pages/Orcamentos.tsx, src/hooks/useQuotes.ts
- **Aceite:** As 5 bolinhas de filtro usam cor sólida e a cor de 'Aprovado' é a mesma no filtro e na legenda.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E020 — Alinhar valores monetarios a direita nas listas financeiras

- **Onda:** 1 Quebras de design
- **Tipo:** Padronizacao
- **Problema:** A linha da fila de desconto mostra orcamento, valor com desconto, custo e margem em um grid de quatro colunas com texto alinhado a esquerda; o card de aprovacao mostra valor solicitado e original em linha, tambem a esquerda; o ranking de ROI centraliza CAC, LTV e payback. Comparar valores entre linhas obriga a varrer a largura toda.
- **Usuário percebe:** Os valores de cada linha ficam na mesma coluna da direita, entao da para ver qual e maior sem ler numero por numero.
- **Evidência:** src/pages/admin/AlcadaDesconto.tsx:95 (+3 ocorrências)
- **Mudança:** Colunas de valor com alinhamento a esquerda / text-center -> text-right com tabular-nums, mantendo os rotulos a esquerda
- **Arquivos:** src/pages/admin/AlcadaDesconto.tsx, src/pages/ApprovalWorkflowsPage.tsx, src/components/roi/ROIRankingList.tsx
- **Aceite:** Nas tres listas, todo numero em R$ esta alinhado a direita e todo rotulo de texto a esquerda.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E021 — Fazer caber o rotulo dos tres botoes de modo de visao

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** Tres botoes dividem a largura util da sidebar: sobram ~71px por botao e, descontados padding (16px), icone (14px) e gap (6px), restam ~35px para o rotulo em 10px caixa alta com tracking-tighter. 'SDR / Prospect', 'Closer / Vendas' e 'Gestão / Admin' truncam os tres. O gestor que precisa trocar de visao le reticencias.
- **Usuário percebe:** Da para ler em qual visao a pessoa esta (SDR, Closer ou Gestão) sem adivinhar por metade da palavra.
- **Evidência:** src/components/organisms/AppSidebar.tsx:273 (text-[10px] px-2, flex-1 entre tres) e :295 (truncate uppercase tracking-tighter); rotulos em src/components/layout/sidebar/sidebarMenuData.ts:489-491 (+3 ocorrências)
- **Mudança:** rotulos 'SDR / Prospect', 'Closer / Vendas', 'Gestão / Admin' -> 'SDR', 'Closer', 'Gestão' em text-xs (12px) sem tracking-tighter, mantendo os tres botoes lado a lado
- **Arquivos:** src/components/organisms/AppSidebar.tsx, src/components/layout/sidebar/sidebarMenuData.ts
- **Aceite:** Os tres rotulos inteiros, sem reticencias, na sidebar de 256px; alvo de cada botao >= 24x24px.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E022 — Corrigir a classe quebrada do titulo do Kanban de Clientes

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O h1 traz className="text-page-title text-xl sm:" (KanbanClientes.tsx:46): o variante 'sm:' esta truncado, sem utilitario, e o text-xl sobrescreve o text-page-title (24px, definido em src/index.css:2503-2505), deixando o titulo em 20px. Nenhum outro titulo de pagina do sistema faz isso.
- **Usuário percebe:** O titulo do Kanban de Clientes e menor do que o titulo das outras paginas do sistema.
- **Evidência:** src/pages/KanbanClientes.tsx:46 (+2 ocorrências)
- **Mudança:** className="text-page-title text-xl sm:" -> className="text-page-title"
- **Arquivos:** src/pages/KanbanClientes.tsx
- **Aceite:** O titulo de /kanban-clientes tem o mesmo tamanho do de /pipeline e nao ha classe com variante vazia no arquivo.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E023 — Deixar o cabeçalho de Cadências quebrar linha em 1366

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O grupo de ações do cabeçalho é um 'flex items-center gap-3' sem flex-wrap com seis itens: selo Automação (~110px), Simulação, 'Regras automáticas' (~165px), 'Regras de Contato' (~160px), 'A/B Tests' (~110px) e 'Nova Cadência' (~150px) - ~915px. Com o bloco de título e subtítulo à esquerda (~370px pelo subtítulo 'Crie sequências automáticas de contato para seus prospects' a 14px), o cabeçalho pede ~1285px contra ~1030px de área útil em 1366. A linha das abas tem o mesmo problema: 6 abas (~965px) mais um 'Nova Cadência' no mesmo flex justify-between.
- **Usuário percebe:** No notebook o cabeçalho de Cadências para de espremer os botões um contra o outro: eles descem para uma segunda linha e cada rótulo aparece inteiro.
- **Evidência:** src/pages/Cadencias.tsx:145 (+2 ocorrências)
- **Mudança:** flex items-center gap-3 sem wrap -> flex flex-wrap items-center gap-2 (cabeçalho e linha de abas)
- **Arquivos:** src/pages/Cadencias.tsx:145-153,157-208
- **Aceite:** Em 1366x768 nenhum rótulo de botão do cabeçalho de /cadencias fica truncado e não há rolagem horizontal da página.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E024 — Tirar o esqueleto de carregamento de dentro da fileira de colunas

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** BoardSkeleton e renderizado como primeiro filho do container flex das colunas (PipelineBoard.tsx:358-359), e ele proprio contem uma barra de abas, uma barra de stats e cinco colunas falsas (useBoardSkeleton.tsx:5-27) com min-w-[280px], diferente dos 300px reais. Enquanto carrega, o esqueleto aparece lado a lado com as colunas de verdade.
- **Usuário percebe:** Durante o carregamento aparece um segundo quadro cinza grudado a esquerda das colunas reais, com largura diferente.
- **Evidência:** src/components/pipeline/PipelineBoard.tsx:359 (+1 ocorrências)
- **Mudança:** {carregandoEtapas && <BoardSkeleton />} dentro do flex das colunas, com colunas de 280px -> esqueleto substituindo o bloco inteiro do board (early return) e min-w igual ao da coluna real
- **Arquivos:** src/components/pipeline/PipelineBoard.tsx, src/components/pipeline/useBoardSkeleton.tsx
- **Aceite:** Durante o carregamento aparece apenas o esqueleto, com a mesma largura de coluna do quadro real.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E025 — Aumentar a reserva de espaco dos botoes no card de produto

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O bloco de conteudo do card de produto reserva pr-24 = 96px a direita (Produtos.tsx:265), mas os 3 botoes de acao ocupam 116px: 3x32px (size icon h-8 w-8, Produtos.tsx:240/249/258) + 2x4px de gap-1 + 12px de right-3 (Produtos.tsx:235). Sobram 20px de sobreposicao sobre a area do titulo e dos badges.
- **Usuário percebe:** O nome do produto para de ficar coberto pelos botoes quando o mouse passa no card.
- **Evidência:** src/pages/Produtos.tsx:265 (+1 ocorrências)
- **Mudança:** `pr-24` (96px) -> `pr-32` (128px), cobrindo os 116px ocupados pelos 3 botoes
- **Arquivos:** src/pages/Produtos.tsx
- **Aceite:** Com um produto de nome longo, nenhum caractere do titulo nem dos badges fica sob os 3 botoes em 1366x768.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E026 — Fazer o bloco de marca caber na sidebar recolhida

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** Ao recolher, o trilho fica com 48px de largura, mas o bloco de marca continua com px-4 (32px de padding) e logo de 40px, somando 72px. Sobram 24px de conteudo para um quadrado de 40px: a marca corta na borda.
- **Usuário percebe:** Com o menu recolhido, o simbolo da marca aparece inteiro e centrado em vez de cortado na lateral.
- **Evidência:** src/components/organisms/AppSidebar.tsx:228 (px-4 pt-4 pb-2) e :230 (h-10 w-10) contra SIDEBAR_WIDTH_ICON = '3rem' em src/components/ui/sidebar.tsx:24 (+1 ocorrências)
- **Mudança:** px-4 fixo + logo h-10 w-10 -> padding e logo reduzidos quando isCollapsed (ex.: px-1 e h-9 w-9), caindo dentro dos 48px
- **Arquivos:** src/components/organisms/AppSidebar.tsx
- **Aceite:** Com a sidebar recolhida, a marca fica inteira e centrada no trilho de 48px, sem corte nem rolagem horizontal.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E027 — Remover a classe de animação que não existe

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O cartão 'Expirando' recebe `animate-pulse-subtle` quando há orçamento vencendo, mas essa classe não está definida em lugar nenhum: nem keyframes `pulse-subtle` em src/index.css (76 blocos de keyframes), nem entrada no mapa `animation` de tailwind.config.ts. O destaque de urgência simplesmente não acontece; o cartão fica indistinguível dos outros exceto pela borda a 50% de opacidade.
- **Usuário percebe:** O cartão de orçamentos vencendo volta a chamar atenção de verdade quando há algo para resolver hoje.
- **Evidência:** src/pages/Orcamentos.tsx:730 (+1 ocorrências)
- **Mudança:** de `animate-pulse-subtle` (classe inexistente) -> para destaque estático mais forte no cartão: borda `border-status-warning` cheia + fundo `bg-status-warning/10` + rótulo em `text-status-warning`
- **Arquivos:** src/pages/Orcamentos.tsx
- **Aceite:** Com `summary.expiringSoon > 0`, o cartão Expirando se distingue dos outros três sem depender de classe de animação não declarada; nenhuma classe `animate-pulse-subtle` resta no arquivo.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E028 — Truncar o nome do produto no card

- **Onda:** 1 Quebras de design
- **Tipo:** Correcao
- **Problema:** O titulo do card de produto nao tem truncate nem line-clamp (Produtos.tsx:280-282), diferente do card de cliente, que trunca (Clientes.tsx:262). Nome longo quebra em 2 ou 3 linhas e, numa grade de ate 5 colunas (Produtos.tsx:227), cada card da fileira fica com altura diferente: a linha de preco, que e o dado procurado, desalinha entre os cards vizinhos.
- **Usuário percebe:** Os cards da mesma fileira ficam do mesmo tamanho e os precos alinhados, em vez de uns mais altos que os outros.
- **Evidência:** src/pages/Produtos.tsx:280 (+1 ocorrências)
- **Mudança:** `className="text-section-title ..."` -> `className="text-section-title line-clamp-2 ..."` com `title={product.name}`
- **Arquivos:** src/pages/Produtos.tsx
- **Aceite:** Com nome de 80 caracteres, o titulo ocupa no maximo 2 linhas, mostra o texto completo em tooltip e todos os cards da fileira terminam na mesma altura.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E029 — Fixar o cabecalho das tabelas ao rolar

- **Onda:** 1 Quebras de design
- **Tipo:** Ajuste
- **Problema:** As 3 tabelas do cluster rolam com o cabecalho junto: as duas de Estoque sao <table> cru dentro de um overflow-x-auto sem thead sticky (Estoque.tsx:454 e 771) e a de Fornecedores usa o TableHeader padrao, que tambem nao tem sticky (src/components/ui/table.tsx:19-25). Em 1366x768 so cabem ~3 linhas de inventario e ~5 de fornecedores na dobra, entao a rolagem e constante e o nome da coluna some.
- **Usuário percebe:** Rolando uma lista longa, o nome das colunas continua a vista e nao e preciso subir para lembrar o que e cada numero.
- **Evidência:** src/pages/Estoque.tsx:455 (+3 ocorrências)
- **Mudança:** `<thead>` -> `<thead className="sticky top-0 z-10 bg-background">` nas duas tabelas de Estoque e o mesmo no TableHeader de SupplierTable
- **Arquivos:** src/pages/Estoque.tsx, src/components/fornecedores/SupplierTable.tsx
- **Aceite:** Rolando cada uma das 3 tabelas ate a ultima linha, a faixa de cabecalho continua visivel e opaca (sem transparencia sobre as linhas).
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

## Onda 2 Fundação — 14 etapas

### E030 — Apagar tailwind.config.ts, que nao e lido pelo build

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** O projeto usa Tailwind v4 com configuracao em CSS (@import 'tailwindcss' sem @config), entao as 506 linhas de tailwind.config.ts com cores, raios, sombras, spacing e duracoes nao afetam nada — e duplicam, com valores divergentes, o bloco @theme de src/index.css.
- **Usuário percebe:** Mudar uma cor ou um arredondamento passa a valer na tela de verdade, sem uma segunda lista escondida brigando.
- **Evidência:** package.json ('tailwindcss': '^4.3.5'), src/index.css:8 (@import 'tailwindcss'), grep -n '@config' src/index.css retorna 0 ocorrencias, tailwind.config.ts:43-145 (bloco colors duplicando src/index.css:31-110)
- **Mudança:** remover tailwind.config.ts (e deixar src/index.css como unica fonte de tokens) ou adicionar @config './tailwind.config.ts' no topo do CSS e apagar o @theme duplicado
- **Arquivos:** tailwind.config.ts
- **Aceite:** grep -rn '@config' src/index.css -> 1 linha, OU: ls tailwind.config.ts -> inexistente
- **Impacto:** A · **Esforço:** P · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E031 — Reduzir a escala de espacamento de 24 para 9 valores

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** 24 valores distintos de padding/margin/gap convivem em 20.421 usos, sem nenhum arquivo que declare qual e a escala oficial.
- **Usuário percebe:** O espaço entre cartões, campos e botões passa a ser sempre o mesmo, em vez de variar de tela para tela.
- **Evidência:** src/components/conversational/ConversationalIntelligenceHub.tsx (51 tokens distintos no mesmo arquivo), src/components/intelligence/IntelligenceCockpit.tsx (41), src/pages/MetasAtividades.tsx (38), src/pages/Estoque.tsx (36), src/components/purchase-intelligence/PurchasePredictionCard.tsx (35) (+20421 ocorrências)
- **Mudança:** escala permitida 0,1,2,3,4,6,8,12,16 (0/4/8/12/16/24/32/48/64px); mapear 5->4 ou 6, 7->6 ou 8, 9/10/11->8 ou 12, 14->12 ou 16, 20/24->16 ou 24, 32->24
- **Arquivos:** src/**/*.tsx
- **Aceite:** grep -rohE '\b(p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|space-x|space-y)-(5|7|9|10|11|14|20|24|32)\b' src --include=*.tsx | wc -l -> 0
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E030
- **Status:** [x] feita em 2026-12-31

### E032 — Padronizar o respiro lateral das seis telas do cluster

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** As seis telas usam quatro receitas diferentes de contêiner: /agenda com 'container max-w-6xl py-6' (padding 2rem do tailwind.config.ts:15), /atividades e /cadencias com 'max-w-[1600px] mx-auto p-6 lg:p-8', /calendario com 'p-4 lg:p-8' e /tarefas e /follow-up com apenas 'space-y-6' - zero padding horizontal. Nem MainLayout (src/components/templates/MainLayout.tsx:200) nem PageTransition (src/components/transitions/PageTransition.tsx:224) acrescentam padding, então em /tarefas e /follow-up os cartões encostam na borda da janela e na divisa da barra lateral.
- **Usuário percebe:** Tarefas e Follow-up deixam de ter os cartões colados na borda da tela, e as seis telas da rotina passam a ter a mesma margem - não parece mais que cada uma foi feita por uma pessoa diferente.
- **Evidência:** src/pages/Tarefas.tsx:29 (+6 ocorrências)
- **Mudança:** quatro receitas (container max-w-6xl py-6 · max-w-[1600px] p-6 lg:p-8 · p-4 lg:p-8 · nenhuma) -> uma só: max-w-[1600px] mx-auto p-4 md:p-6 lg:p-8 nas seis telas
- **Arquivos:** src/pages/Tarefas.tsx:29 · src/pages/FollowUpInteligente.tsx:364 · src/pages/Agenda.tsx:365 · src/pages/Calendario.tsx:16 · src/pages/Atividades.tsx:37 · src/pages/Cadencias.tsx:126
- **Aceite:** Nas seis rotas o conteúdo tem a mesma margem lateral em 375, 1366 e 1920, e nenhum cartão toca a borda da janela.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E031
- **Status:** [x] feita em 2026-12-23

### E033 — Definir uma escala unica de tamanho de icone e eliminar os 19 valores em uso

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** Os 4.821 icones lucide do app usam 19 valores de tamanho distintos, de 6px a 192px, sem nenhum token de escala em tailwind.config.ts ou src/index.css.
- **Usuário percebe:** Os ícones param de mudar de tamanho a cada tela: some o desenho minúsculo e some o ícone gigante no meio do texto.
- **Evidência:** src/index.css:1011 (unico utilitario de tamanho de icone, empty-state-icon), tailwind.config.ts (zero entrada de icone), src/components/pipeline/DealCard.tsx:349 (h-2.5), src/components/purchase-intelligence/EmptyStateGuide.tsx:13 (h-40), src/components/conversational/NeuralSentimentTimeline.tsx:52 (h-48) (+4821 ocorrências)
- **Mudança:** 19 valores soltos (h-1.5 h-2 h-2.5 h-3 h-3.5 h-4 h-5 h-6 h-7 h-8 h-9 h-10 h-12 h-16 h-20 h-24 h-32 h-40 h-48) -> 4 degraus nomeados em src/index.css (icon-sm 16px / icon-md 20px / icon-lg 24px / icon-empty 48px) + 1 degrau decorativo
- **Arquivos:** src/index.css, tailwind.config.ts, src/**/*.tsx (1158 arquivos com import lucide)
- **Aceite:** grep -roE 'className="[^"]_\bh-(1\.5|2|2\.5|7|9|16|20|32|40|48)\b' src --include=_.tsx | wc -l retorna 0
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E030
- **Status:** [ ]

### E034 — Substituir 1828 usos de paleta crua do Tailwind por tokens semanticos

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** As telas pintam estado direto com emerald/amber/rose/blue, ignorando os tokens success/warning/destructive/info, de modo que trocar a cor de 'sucesso' no tema nao muda nada nessas telas.
- **Usuário percebe:** Sucesso, alerta e erro usam sempre o mesmo verde, amarelo e vermelho; mudar o visual muda todas as telas de uma vez.
- **Evidência:** src/pages/Estoque.tsx:68 (bg-amber-500, text-amber-500), src/pages/Estoque.tsx:73 (bg-emerald-500, text-emerald-500), src/pages/Estoque.tsx:328 (bg-rose-500), src/components/email/EmailTrackingDashboard.tsx:43-44 (text-emerald-500, bg-emerald-500), src/components/email/EmailTrackingDashboard.tsx:50-51 (text-blue-500, bg-blue-500), src/components/intelligence/ActivityPulse.tsx:42 (bg-emerald-500) (+1828 ocorrências)
- **Mudança:** emerald/green -> success; amber/yellow/orange -> warning; rose/red -> destructive; blue/sky -> info; violet/purple -> primary; slate/gray/zinc -> muted
- **Arquivos:** src/pages/Estoque.tsx (40), src/components/email/EmailTrackingDashboard.tsx (24), src/components/dashboard/modules/IntelligenceZones.tsx (23), src/components/performance/PerformanceMonitor.tsx (21), src/lib/xpLevels.ts (20)
- **Aceite:** grep -roE '\b(bg|text|border|ring|from|to|via|fill|stroke)-(emerald|amber|rose|blue|sky|green|red|yellow|orange|violet|purple|indigo|slate|gray|zinc|cyan|teal|pink|fuchsia|lime|neutral|stone)-(50|100|200|300|400|500|600|700|800|900|950)\b' src | wc -l deve retornar 0
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E035 — Eliminar os 1126 literais hex/rgba/hsl das telas e hooks

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** 413 hex (127 valores distintos em 77 arquivos), 347 rgba e 366 hsl numericos estao embutidos em componentes e hooks, fora de qualquer tema.
- **Usuário percebe:** As cores ficam iguais em todas as telas e acompanham o tema claro ou escuro, em vez de destoar em alguns gráficos.
- **Evidência:** src/components/race/raceColors.ts:34-44 (primary: '#0a0a0a', secondary: '#ff0033', accent: '#ff0033'), src/components/dashboard/widgets/PipelineFunnelWidget.tsx:14 (color: 'bg-[#0EA5E9]', gradient: 'from-[#0EA5E9] to-[#38BDF8]'), src/components/dashboard/widgets/PipelineFunnelWidget.tsx:22 (color: 'bg-[#6366F1]'), src/components/reports/ReportCharts.tsx:76-81 (stopColor="hsl(24, 100%, 55%)", "hsl(280, 80%, 60%)") (+1126 ocorrências)
- **Mudança:** '#0EA5E9' -> 'hsl(var(--info))'; 'hsl(24, 100%, 55%)' -> 'hsl(var(--streak))'; tabelas de cor de grafico -> chart-1..chart-5
- **Arquivos:** src/components/race/raceColors.ts (77 hex), src/components/race/RaceCar.tsx (25 hex + 40 hsl), src/components/race/track/TrackScenery.tsx (72 hsl), src/components/reports/ReportCharts.tsx (18 hsl), src/components/dashboard/widgets/PipelineFunnelWidget.tsx (11 hex)
- **Aceite:** grep -roE '#[0-9a-fA-F]{3,8}\b|rgba?\([0-9]|hsla?\([0-9]' src --include='_.tsx' --include='_.ts' | wc -l deve retornar 0
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E034
- **Status:** [ ]

### E036 — Padronizar a largura maxima de conteudo nas telas do cluster

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** Cada tela do cluster limita o conteudo numa largura diferente: 1024px em /acompanhamento-pedidos/:id (`max-w-5xl`, src/pages/AcompanhamentoPedidoDetalhe.tsx:34), 1400px no detalhe da conta (`container`, com 2xl em 1400px no tailwind.config.ts:17, em src/pages/AccountDetail.tsx:55), 1400px no painel do vendedor (src/pages/VendedorDashboard.tsx:237) e 1280px na lista de origem (`max-w-7xl`, src/pages/AcompanhamentoPedidos.tsx:50). Em 1920x1080, com a barra lateral de 288px, sobram cerca de 1632px uteis: a tela do pedido deixa aproximadamente 600px de area morta nas laterais e o conteudo salta de largura a cada navegacao dentro do mesmo fluxo.
- **Usuário percebe:** O conteudo para de mudar de largura ao navegar da lista para o detalhe, e no monitor grande o detalhe do pedido deixa de ficar espremido no meio com faixas vazias dos lados.
- **Evidência:** src/pages/AcompanhamentoPedidoDetalhe.tsx:34 (+4 ocorrências)
- **Mudança:** de: max-w-5xl / container / max-w-[1400px] / max-w-7xl -> para: max-w-7xl (1280px) nas quatro telas do fluxo
- **Arquivos:** src/pages/AcompanhamentoPedidoDetalhe.tsx, src/pages/AccountDetail.tsx, src/pages/VendedorDashboard.tsx, src/pages/AcompanhamentoPedidos.tsx
- **Aceite:** As quatro telas usam a mesma largura maxima; em 1920x1080 a faixa vazia lateral do detalhe do pedido cai de cerca de 600px para cerca de 350px; em 1366x768 nada muda, porque a largura util ja e menor que o limite.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** E032
- **Status:** [ ]

### E037 — Trocar os fundos pretos fixos por token de tema

- **Onda:** 2 Fundação
- **Tipo:** Correcao
- **Problema:** Ha 68 usos de bg-black/40, bg-black/60 e bg-black/90 escritos direto nos componentes dos paineis, sem checar o tema. O aplicativo tem modo claro (regras .dark no src/index.css) e um botao de tema claro/escuro na barra superior; o StatCard chega a tratar isso certo (StatCard.tsx:52, troca bg-black/40 por bg-card fora do modo cyber), mas o medidor do SDR, o funil, o cabecalho do dashboard e os seletores nao tratam. No modo claro esses cards ficam pretos no meio de uma tela clara, com texto muted-foreground claro sobre preto.
- **Usuário percebe:** Quem usa o sistema no modo claro para de ver blocos pretos cravados no meio da tela com texto quase ilegivel; o painel fica coerente nos dois temas.
- **Evidência:** src/components/sdr/SchedulingRateGauge.tsx:75 (+68 ocorrências)
- **Mudança:** bg-black/40 | bg-black/60 | bg-black/90 escritos direto -> bg-card/60 (ou a condicional de tema ja usada em StatCard.tsx:52), e border-white/5 | bg-white/3 -> border-border/40 | bg-muted/30
- **Arquivos:** src/components/sdr/SchedulingRateGauge.tsx, src/components/sdr/ProspectingFunnel.tsx, src/components/sdr/SDRActivityTrend.tsx, src/components/dashboard/DashboardHeader.tsx
- **Aceite:** No modo claro, nenhum card das rotas do cluster A tem fundo preto; o contraste de texto sobre fundo atende AA em ambos os temas.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E034
- **Status:** [ ]

### E038 — Fixar o padding de CardContent em 16 ou 24px

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** CardContent recebe 12 valores diferentes de padding uniforme em 367 usos; 147 (40%) ficam fora da faixa 16-24px, indo de 0 a 64px.
- **Usuário percebe:** Os quadros param de ter espaços tortos: o conteúdo não cola na borda nem fica perdido no meio do vazio.
- **Evidência:** src/components/roi/ROIRankingList.tsx:37, src/components/follow-up/FollowUpEmptyState.tsx:12, src/components/competitive/Benchmarking.tsx:285, src/components/race/CareerTimeline.tsx:67, src/components/competitive/GamifiedProfile.tsx:187 (+367 ocorrências)
- **Mudança:** p-3/p-3.5 -> p-4; p-5/p-7/p-8 -> p-6; p-10/p-12/p-16 (estados vazios) -> p-6 com py-12 so no bloco centralizado; manter p-0 apenas quando o filho e tabela/lista full-bleed
- **Arquivos:** src/components/**/\*.tsx, src/pages/**/*.tsx (top: src/pages/ROIDashboard.tsx 10 CardContent, src/components/customer-success/CS360Tabs.tsx 10, src/pages/admin/AdminQuoteConversionsPage.tsx 8)
- **Aceite:** grep -rohE '<CardContent[^>]_\bp-(2|3|3\.5|7|8|10|12|16)\b' src --include=_.tsx | wc -l -> 0
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E031
- **Status:** [ ]

### E039 — Eliminar a familia alias status-* que duplica os tokens de estado

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** status-success, status-warning, status-error e status-info mapeiam para exatamente os mesmos var() de success, warning, destructive e info, mas somam 1265 usos, dividindo o mesmo conceito em dois nomes.
- **Usuário percebe:** Verde, amarelo e vermelho passam a significar a mesma coisa em todas as telas, sem dois tons para o mesmo aviso.
- **Evidência:** src/index.css:106 (--color-status-success: hsl(var(--success))), src/index.css:107 (--color-status-warning: hsl(var(--warning))), src/index.css:108 (--color-status-info: hsl(var(--info))), src/index.css:109 (--color-status-error: hsl(var(--destructive))), src/index.css:110 (--color-status-purple: hsl(var(--accent))) (+1339 ocorrências)
- **Mudança:** bg|text|border-status-success -> -success; -status-warning -> -warning; -status-error -> -destructive; -status-info -> -info; -status-purple -> -accent; remover as 5 linhas do @theme
- **Arquivos:** src/index.css:106-110 e src/**/*.tsx (569+395+187+114+74 usos)
- **Aceite:** grep -roE '\b(bg|text|border|ring|from|to|via|fill|stroke)-status-(success|warning|error|info|purple)\b' src | wc -l deve retornar 0
- **Impacto:** A · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E040 — Substituir o padrão overline ad-hoc pelo token text-overline

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** 888 ocorrências em 306 arquivos repetem à mão a combinação text-[10px] + uppercase (+ tracking-wid* em 559 delas), que é exatamente o que o token text-overline já declara — e o token tem 1 uso.
- **Usuário percebe:** Os titulinhos em maiúsculas acima dos blocos ficam maiores e legíveis, sem precisar chegar perto da tela.
- **Evidência:** src/index.css:2558 (definição do token), src/pages/Estoque.tsx:185, src/components/win-loss/RiskDebugPanel.tsx:146, src/pages/admin/AdminComercial.tsx:295, src/pages/Estoque.tsx:61 (+888 ocorrências)
- **Mudança:** text-[10px] font-black uppercase tracking-widest text-muted-foreground -> text-overline (com o token reajustado para 12px)
- **Arquivos:** 306 arquivos em src/; concentração: src/pages/Estoque.tsx, src/pages/admin/AdminComercial.tsx, src/components/win-loss/_, src/pages/Configuracoes.tsx, src/components/dashboard/_
- **Aceite:** grep -rlE 'text-\[10px\][^"`}]*uppercase|uppercase[^"`}]_text-\[10px\]' src --include=_.tsx | wc -l -> 0
- **Impacto:** A · **Esforço:** G · **Risco:** B
- **Depende de:** E007
- **Status:** [ ]

### E041 — Eliminar os meio-passos de espacamento (0.5/1.5/2.5/3.5)

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** 2.039 ocorrencias usam meio-passos de 2/6/10/14px, quebrando a grade de 4px em telas de trabalho.
- **Usuário percebe:** Os espaços entre as coisas ficam iguais na tela toda: nada mais aparece torto ou grudado por alguns pontinhos.
- **Evidência:** src/components/shared/ICPBadge.tsx:36, src/components/closer/TopClosersRanking.tsx:116, src/components/closer/TopClosersRanking.tsx:134, src/components/teams/TeamCard.tsx:41, src/components/ui/breadcrumb.tsx:18 (+2039 ocorrências)
- **Mudança:** gap-1.5/space-y-1.5/py-1.5 -> gap-1/gap-2 (4px ou 8px); mt-0.5 -> mt-1; p-1.5/px-1.5 -> p-1/p-2; p-2.5/px-2.5 -> p-2/p-3; p-3.5 -> p-4
- **Arquivos:** src/**/*.tsx (top: src/components/win-loss/RiskDebugPanel.tsx 30, src/components/win-loss/WebhookDeadLetterPanel.tsx 21, src/components/competitive/TournamentBrackets.tsx 17, src/components/pipeline/DealCard.tsx 16, src/components/analytics/coaching/CoachingCardGrid.tsx 14)
- **Aceite:** grep -rnE '\b(p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y)-(0\.5|1\.5|2\.5|3\.5)\b' src --include=_.tsx --include=_.ts | grep -vE '\.test\.|**tests**' | wc -l -> 0
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** E031
- **Status:** [ ]

### E042 — Fixar o espaco vertical entre blocos de uma pagina

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** O empilhamento vertical de secoes usa 10 valores de space-y (0.5, 1, 1.5, 2, 2.5, 3, 4, 6, 8, 12) em mais de 2.000 usos, inclusive dentro do mesmo arquivo.
- **Usuário percebe:** Os blocos de cada página ganham respiro igual: dá para ver onde um assunto termina e o outro começa.
- **Evidência:** src/pages/RaceArenaHub.tsx (space-y-0.5 na raiz), src/pages/ClientHealthScore.tsx (space-y-2 na raiz), src/pages/Comissoes.tsx (space-y-3 na raiz), src/pages/AccountDetail.tsx (space-y-4 na raiz), src/pages/AdminDashboard.tsx (space-y-6 na raiz) (+2000 ocorrências)
- **Mudança:** space-y-6 entre secoes de pagina, space-y-4 entre blocos dentro de um card, space-y-2 entre linhas de um mesmo bloco; eliminar space-y-0.5/1.5/2.5 e space-y-8/12
- **Arquivos:** src/pages/_.tsx, src/components/\**/_.tsx
- **Aceite:** grep -rohE '(^|[ "])space-y-(0\.5|1\.5|2\.5|8|12)([ "])' src --include=*.tsx | wc -l -> 0
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** E031
- **Status:** [ ]

### E043 — Unificar as tres definicoes globais de foco em index.css

- **Onda:** 2 Fundação
- **Tipo:** Padronizacao
- **Problema:** src/index.css define :focus-visible tres vezes com desenhos diferentes (outline solido, box-shadow duplo, box-shadow triplo com glow), e ainda existe anel Tailwind por componente; qual aparece depende da ordem da cascata.
- **Usuário percebe:** A marca que mostra onde você está ao navegar pelo teclado fica sempre igual, em vez de mudar de cara a cada tela.
- **Evidência:** src/index.css:1408, src/index.css:2325, src/index.css:2332, src/index.css:2572, src/index.css:2580 (+3 ocorrências)
- **Mudança:** 3 definicoes concorrentes de :focus-visible (outline 2px solid + box-shadow 2 camadas + box-shadow 3 camadas com glow) -> 1 definicao unica, mais a utility focus-ring apontando para ela
- **Arquivos:** src/index.css
- **Aceite:** grep -cE '^\s*:focus-visible' src/index.css retorna 1
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

## Onda 3 Fontes e proporções globais — 11 etapas

### E044 — Mostrar o rotulo do filtro de periodo no celular

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Correcao
- **Problema:** O filtro de periodo esconde o texto abaixo de 640px e deixa so tres icones de calendario da mesma familia (Calendar, CalendarDays, CalendarRange), praticamente indistinguiveis em 375px, sem aria-label e sem aria-pressed. O vendedor na rua ve tres quadradinhos iguais e tem de tentar um por um para descobrir qual e semana, mes e trimestre; leitor de tela nao anuncia nada alem do icone.
- **Usuário percebe:** No celular da para ver qual periodo esta selecionado e escolher semana, mes ou trimestre na primeira tentativa, sem adivinhar por icone.
- **Evidência:** src/components/vendedores/PeriodFilter.tsx:33 (+1 ocorrências)
- **Mudança:** <span className="hidden sm:inline">{period.label}</span> (PeriodFilter.tsx:33) -> rotulo sempre visivel (abreviado no celular: 'Sem.', 'Mes', 'Trim.') e acrescentar aria-label={period.label} + aria-pressed={value === period.value} no Button (linha 21-31)
- **Arquivos:** src/components/vendedores/PeriodFilter.tsx
- **Aceite:** Em 375px os tres botoes exibem texto; cada botao anuncia o periodo e o estado selecionado para leitor de tela.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E045 — Padronizar os 42 h1 que não usam text-page-title

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Padronizacao
- **Problema:** Dos 192 h1 do sistema, 150 usam text-page-title (24px) e 42 declaram o tamanho à mão, variando de 18px a 96px; 19 deles passam do teto de 28px e 2 não têm classe de tamanho nenhuma.
- **Usuário percebe:** O título de cada página fica do mesmo tamanho em todas elas, sem umas gigantes e outras quase invisíveis.
- **Evidência:** src/pages/ArenaCompetitiva.tsx:199 (text-6xl sm:text-8xl), src/pages/MetasAtividades.tsx:255 (text-6xl sm:text-8xl), src/components/intelligence/IntelligenceCockpit.tsx:100 (text-5xl lg:text-7xl), src/components/win-loss/WinLossPageHeader.tsx:44 (exemplo correto com o token) (+42 ocorrências)
- **Mudança:** <h1 className="text-2xl|3xl|4xl|5xl|6xl|7xl|8xl|xl|lg ..."> -> <h1 className="text-page-title ...">
- **Arquivos:** 31 páginas em src/pages/ com h1 sem o token (ArenaCompetitiva, MetasAtividades, BIGestor, BISDR, BIVendedor, NotFound, OrderDetailPage, PoliticaFrete, PoliticaPrazo, RaceArenaTV e outras) + componentes de header
- **Aceite:** grep -rhoE '<h1[^>]_className="[^"]_"' src --include=*.tsx | grep -v 'text-page-title' | wc -l -> 0
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E046 — Remover fontes >= 36px das telas de trabalho

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Correcao
- **Problema:** 73 usos de texto com 36px ou mais vivem em telas de trabalho (listas, painéis, cards de KPI), onde o teto é 28px; só 2 dos 75 usos estão em rota de vitrine.
- **Usuário percebe:** Números e títulos gigantes param de ocupar meia tela e sobra espaço para a lista de verdade.
- **Evidência:** src/pages/ArenaCompetitiva.tsx:199, src/pages/MetasAtividades.tsx:255, src/components/closer/CloserStatCard.tsx:123, src/components/dashboard/StatCard.tsx:175, src/components/intelligence/IntelligenceCockpit.tsx:100, src/components/lead-scoring/LeadScoreExplainCard.tsx:290, src/components/vendedores/podium/podiumConfig.ts:45 (+73 ocorrências)
- **Mudança:** text-4xl/5xl/6xl/7xl/8xl em tela de trabalho -> text-metric-lg (30px) para número de destaque e text-page-title (24px) para título de página
- **Arquivos:** src/**/*.tsx e src/components/vendedores/podium/podiumConfig.ts; exceto src/components/auth/AuthBrandPanel.tsx e src/components/reporting/EmbeddedReportView.tsx
- **Aceite:** grep -rnoE '\b((sm|md|lg|xl|2xl):)?text-(4xl|5xl|6xl|7xl|8xl|9xl)\b' src --include=_.tsx --include=_.ts | grep -v 'auth/AuthBrandPanel\|reporting/EmbeddedReportView' | wc -l -> 0
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E045
- **Status:** [x] feita em 2026-12-31 (LiveScoreboard mantém 36px só no modo TV)

### E047 — Reduzir os titulos e numeros gigantes de /metas-atividades e dos cenarios

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Correcao
- **Problema:** Telas de trabalho usam tipos de vitrine: h1 em text-6xl sm:text-8xl (60px, 96px a partir de 640px), numeros de card em text-6xl (60px), ritmo coletivo em text-5xl (48px), valor de cenario em text-5xl e KPI do hub em text-4xl (36px). O teto definido e 28px para titulo de pagina e 32px para numero de destaque.
- **Usuário percebe:** Cabe mais informacao util na primeira tela: o titulo deixa de ocupar quase um terco da altura e os numeros param de competir entre si.
- **Evidência:** src/pages/MetasAtividades.tsx:255 (+5 ocorrências)
- **Mudança:** text-6xl sm:text-8xl -> text-page-title (24px); numeros de card text-6xl -> text-metric (24px) ou text-metric-lg (30px); text-5xl/text-4xl de valor -> text-metric-lg
- **Arquivos:** src/pages/MetasAtividades.tsx, src/components/forecast/ScenarioCard.tsx, src/components/forecast/RevenueForecastHub.tsx
- **Aceite:** Nenhuma das oito telas do cluster tem texto acima de 32px; o h1 de cada uma usa text-page-title.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E046
- **Status:** [ ]

### E048 — Limitar os números de KPI ao teto de 32px

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Correcao
- **Problema:** 28 ocorrências de valor de métrica passam de 32px em 17 componentes de card/gauge/pódio, chegando a 96px, enquanto o token feito para isso (text-metric-lg, 30px) tem 3 usos e text-metric-sm tem 0.
- **Usuário percebe:** O numero principal passa a caber inteiro no card, sem corte, e o painel deixa de parecer um placar de estadio: sobra espaco na primeira tela para os numeros que o vendedor precisa olhar junto.
- **Evidência:** src/components/dashboard/StatCard.tsx:175, src/components/closer/CloserStatCard.tsx:123, src/components/vendedor/StatCard.tsx:92, src/components/pricing/PricingKpiCard.tsx:104, src/components/vendedores/podium/podiumConfig.ts:22 e :45, src/index.css:2526 (token text-metric-lg) (+28 ocorrências)
- **Mudança:** text-4xl..text-8xl no valor do KPI -> text-metric-lg (30px) / text-metric (24px)
- **Arquivos:** src/components/dashboard/StatCard.tsx, src/components/closer/CloserStatCard.tsx, src/components/vendedor/StatCard.tsx, src/components/pricing/PricingKpiCard.tsx, src/components/vendedores/podium/podiumConfig.ts, src/components/sdr/SchedulingRateGauge.tsx, src/components/revenue-intelligence/CoverageRatioGauge.tsx
- **Aceite:** grep -rnoE 'text-(4xl|5xl|6xl|7xl|8xl|9xl)' src/components/dashboard/StatCard.tsx src/components/closer/CloserStatCard.tsx src/components/vendedor/StatCard.tsx src/components/pricing/PricingKpiCard.tsx src/components/vendedores/podium/podiumConfig.ts src/components/sdr/SchedulingRateGauge.tsx src/components/revenue-intelligence/CoverageRatioGauge.tsx | wc -l -> 0
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E045
- **Status:** [ ]

### E049 — Reduzir o numero heroi do painel do vendedor de 60px para o teto de 32px

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Correcao
- **Problema:** O card heroi de Faturamento Mensal usa `text-4xl sm:text-5xl lg:text-6xl` (src/components/vendedor/StatCard.tsx:92), ou seja 36px / 48px / 60px. Em 1366x768 o breakpoint lg (1024px) ja esta ativo, entao o numero sai em 60px, quase o dobro do teto de 32px para numero de destaque em tela de trabalho, e com o prefixo 'R$' em text-2xl sm:text-3xl (24-30px, linha 97) ao lado.
- **Usuário percebe:** O valor de faturamento continua sendo o numero mais forte da tela, mas em tamanho de painel de trabalho, sem ocupar a tela inteira.
- **Evidência:** src/components/vendedor/StatCard.tsx:92 (+1 ocorrências)
- **Mudança:** de: `text-4xl sm:text-5xl lg:text-6xl` (36/48/60px) -> para: `text-3xl` (30px), com o prefixo 'R$' caindo de text-2xl sm:text-3xl para text-xl
- **Arquivos:** src/components/vendedor/StatCard.tsx
- **Aceite:** Em 1366x768 e em 1920x1080 nenhum numero do painel do vendedor passa de 32px; o card heroi segue maior que os demais pelo dobro de largura (sm:col-span-2) e pelo peso da fonte.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E048
- **Status:** [ ]

### E050 — Subir os quatro KPIs do vendedor para logo abaixo do cabecalho

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Ajuste
- **Problema:** Em src/pages/VendedorDashboard.tsx os quatro numeros centrais da tela (faturamento, comissao, meta, pipeline) sao renderizados em StatCardsDoVendedor na linha 264, depois de cinco blocos auxiliares: PersonalAssistantSummaryCard (244), MyAssignedTasks (253), RunRateProjectionCard (255), EligibleBonusesCard (260) e CoachingProgressCard (262). Somando cabecalho de 56px da barra superior, p-6 do container, link de voltar, o cartao de perfil com avatar de 96px e os cards intermediarios, a estimativa a partir do codigo e de cerca de 1000px antes do primeiro KPI: em 1366x768 e preciso rolar mais de uma tela inteira para ver o faturamento.
- **Usuário percebe:** Ao abrir o painel, o faturamento, a comissao e a meta ja aparecem na primeira tela, sem rolar.
- **Evidência:** src/pages/VendedorDashboard.tsx:264 (+1 ocorrências)
- **Mudança:** de: StatCardsDoVendedor depois de 5 cards auxiliares -> para: StatCardsDoVendedor imediatamente apos VendedorHeader (linha 238), com os cards auxiliares mantidos na ordem atual logo abaixo
- **Arquivos:** src/pages/VendedorDashboard.tsx
- **Aceite:** Em 1366x768 os quatro KPIs ficam visiveis sem rolagem; nenhum bloco foi removido nem teve conteudo alterado, apenas a ordem.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E051 — Dar base de 1 coluna aos 93 grids densos

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Correcao
- **Problema:** 93 grids declaram 3 a 12 colunas no breakpoint base (sem prefixo), entao em 375px cada coluna fica abaixo de 120px: grid-cols-3 (65x), grid-cols-4 (12x), grid-cols-5 (6x), grid-cols-7 (4x), grid-cols-12 (4x), grid-cols-6 (2x).
- **Usuário percebe:** No celular as colunas deixam de ficar espremidas: cada informação ocupa a largura toda e volta a dar para ler.
- **Evidência:** src/components/bi/BIVendasMacro.tsx:120 (grid-cols-6), src/components/sdr/ProspectingFunnel.tsx:120 (grid-cols-5), src/components/pipeline/DealTimeline.tsx:65 (grid-cols-4), src/components/settings/ThemeCustomizer.tsx:85 (grid-cols-4), src/components/race/RaceArenaSkeleton.tsx:45 (grid-cols-12) (+93 ocorrências)
- **Mudança:** grid grid-cols-4 -> grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4
- **Arquivos:** src/components/**/\*.tsx, src/pages/**/*.tsx (grids com grid-cols-3 ou mais sem prefixo de breakpoint)
- **Aceite:** grep -rhoE '(^|[" ])grid-cols-([3-9]|1[0-9])' src --include=*.tsx | wc -l retorna 0
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E052 — Tirar o texto sub-12px de dentro das tabelas

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Correcao
- **Problema:** 44 TableCell/TableHead declaram texto entre 6px e 11px: é o dado tabular da tela de trabalho, exatamente onde o piso de 12px/14px precisa valer.
- **Usuário percebe:** Os dados das tabelas saem da letra miúda e voltam a ser lidos sem precisar chegar perto da tela.
- **Evidência:** src/components/competitive/FeatureComparison.tsx:94, src/components/competitive/FeatureComparison.tsx:97, src/components/competitive/FeatureComparison.tsx:100 (44 ocorrencias de <TableCell|TableHead> com text-[6..11px] em 8 arquivos)
- **Mudança:** <TableCell className="... text-[9px|10px|11px]"> -> text-xs para cabeçalho e text-sm para célula de dado
- **Arquivos:** src/**/*.tsx em componentes de tabela (clients, pipeline, win-loss, admin)
- **Aceite:** grep -rhoE '<(TableCell|TableHead)[^>]_text-\[(6|7|8|9|10|11)px\]' src --include=_.tsx | wc -l -> 0
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E007
- **Status:** [ ]

### E053 — Eliminar os dois tamanhos extremos de 120px e 192px

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Correcao
- **Problema:** RaceCountdown usa text-[12rem] (192px) e NotFound usa text-[120px], ambos renderizados dentro do shell autenticado — 192px é 13,7x o corpo de 14px.
- **Usuário percebe:** O contador da corrida e a tela de página não encontrada param de estourar para fora e cabem inteiros.
- **Evidência:** src/components/race/RaceCountdown.tsx:50, src/pages/NotFound.tsx:31, rota em src/routes/AppRoutes.tsx:1295 (path="*" dentro do layout autenticado) (+2 ocorrências)
- **Mudança:** text-[12rem] e text-[120px] -> text-5xl (48px) no contador de corrida e text-4xl (36px) no numeral 404, ambos fora do piso de tela de trabalho mas dentro de overlay de página cheia
- **Arquivos:** src/components/race/RaceCountdown.tsx, src/pages/NotFound.tsx
- **Aceite:** grep -rnE 'text-\[(1[2-9][0-9]|[3-9][0-9])px\]|text-\[([3-9]|1[0-9])(\.[0-9]+)?rem\]' src --include=_.tsx --include=_.ts | wc -l -> 0
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E054 — Devolver os títulos de seção aos 18px definidos no token

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Padronizacao
- **Problema:** O utilitário .text-section-title vale text-lg (18px) em src/index.css:2509, mas 20 cartões do cluster escrevem 'text-section-title text-sm', e o text-sm posterior rebaixa o título para 14px. O resultado é que /follow-up e /agenda têm títulos de seção a 18px e /cadencias, /atividades, /calendario e /tarefas a 14px. A Agenda ainda usa h2 com text-sm font-semibold puro nos quatro cabeçalhos de status.
- **Usuário percebe:** Os títulos dos blocos ficam do mesmo tamanho em todas as telas da rotina e dá para distinguir de relance o que é título de bloco e o que é texto comum.
- **Evidência:** src/pages/Cadencias.tsx:295 (+24 ocorrências)
- **Mudança:** text-section-title text-sm (14px) e h2 text-sm font-semibold -> text-section-title puro (18px) em todos os cabeçalhos de cartão e seção do cluster
- **Arquivos:** src/pages/Cadencias.tsx:295,422,443 · src/pages/Agenda.tsx:405 · src/components/activities/ActivityLogForm.tsx:306 · src/components/calendar/ActivityCalendar.tsx:197 · src/components/cadences/TodaysCadenceTasks.tsx:239,280 · src/index.css:2508
- **Aceite:** Nenhum CardTitle do cluster combina text-section-title com text-sm; todo título de seção renderiza entre 16 e 18px nas seis telas.
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** E045
- **Status:** [ ]

## Onda 4 Componentes base — 22 etapas

### E055 — Passar locale pt-BR nos toLocaleString sem argumento

- **Onda:** 4 Componentes base
- **Tipo:** Correcao
- **Problema:** 38 chamadas de toLocaleString() nao recebem locale, entao o separador de milhar sai conforme o idioma do navegador (1,234 em en-US em vez de 1.234); 119 das 160 chamadas ja passam 'pt-BR', o que mostra que o padrao existe e foi esquecido nesses pontos.
- **Usuário percebe:** Os valores voltam a aparecer no formato brasileiro (1.234 e não 1,234), em qualquer navegador.
- **Evidência:** src/components/gamification/XPProgressBar.tsx:59, src/components/gamification/GamificationCard.tsx:193, src/components/sdr/TargetSimulator.tsx:77, src/components/bi/BIProductCard.tsx:49, src/components/ui/chart.tsx:250 (+38 ocorrências)
- **Mudança:** valor.toLocaleString() -> valor.toLocaleString('pt-BR')
- **Arquivos:** src/pages/Orcamentos.tsx (6), src/components/gamification/XPProgressBar.tsx (6), src/pages/RankingCompetitivo.tsx (3), src/lib/bi/dossierPdfGenerator.ts (3), src/hooks/dashboard/useBIDossierExport.ts (3)
- **Aceite:** grep -rnoE "toLocaleString\(\)" src --include=_.ts --include=_.tsx | wc -l retorna 0
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [x] feita em 2026-12-23

### E056 — Adicionar estado pressed ao botao base

- **Onda:** 4 Componentes base
- **Tipo:** Padronizacao
- **Problema:** button.tsx nao define nenhum estado active:, entao nenhum clique no app tem retorno tatil visual vindo do primitivo.
- **Usuário percebe:** Todo botão passa a reagir ao toque, dando a certeza de que o clique foi registrado.
- **Evidência:** src/components/ui/button.tsx:8, src/components/ui/button.tsx:11, src/components/ui/sidebar.tsx (unica primitiva com active:) (+26 ocorrências)
- **Mudança:** 26 usos avulsos de active: espalhados (active:scale-95, active:scale-90, active:opacity-70) -> um unico active: na base de buttonVariants, herdado por button, alert-dialog, pagination e toggle-group
- **Arquivos:** src/components/ui/button.tsx
- **Aceite:** grep -c 'active:' src/components/ui/button.tsx retorna >=1 e grep -rhoE 'active:(scale|opacity)-[0-9]+' src/ --include=*.tsx | sort -u | wc -l retorna 1
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [x] feita em 2026-12-23

### E057 — Criar PageHeader compartilhado e remover a faixa de cabecalho reimplementada em 70 paginas

- **Onda:** 4 Componentes base
- **Tipo:** Padronizacao
- **Problema:** Nao existe componente de cabecalho de pagina para desktop: 136 das 190 paginas repetem h1 + subtitulo na mao e 70 delas repetem tambem a acao na mesma faixa, com titulos em text-xl, text-2xl, text-3xl e text-5xl.
- **Usuário percebe:** Toda página ganha o mesmo cabeçalho, com título, explicação e botão de ação sempre no mesmo lugar.
- **Evidência:** src/pages/BulkComposer.tsx:58, src/pages/RevenueForecastV2.tsx:110, src/pages/WorkflowsPage.tsx:206, src/pages/CompetitiveSeasonsAdmin.tsx:100, src/pages/RelatorioAtividades.tsx:177, src/pages/admin/AdminQuoteConversionsPage.tsx:198, src/pages/RaceArenaTV.tsx:64 (+136 ocorrências)
- **Mudança:** bloco <div justify-between><div><h1 className="text-2xl|3xl|xl">...<p>...</div><Button/></div> repetido -> <PageHeader title subtitle action /> com um unico tamanho de titulo (20-24px)
- **Arquivos:** src/pages/**/*.tsx (136 paginas com h1+subtitulo; 70 com h1+subtitulo+acao)
- **Aceite:** grep -rl '<h1' src/pages --include=*.tsx | wc -l cai de 151 para <=5 (apenas vitrine); existe src/components/shared/PageHeader.tsx importado por >=100 paginas
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [~] 140 páginas migradas em 2026-12-31; 14 ficaram de fora (banners de BI, arena e perfil, telas de TV, públicas, login e erro), acima do aceite de 5

### E058 — Alinhar o titulo da pagina ao nome que aparece no menu

- **Onda:** 4 Componentes base
- **Tipo:** Correcao
- **Problema:** Quatro telas abrem com um codinome em ingles que nao existe em nenhum menu: o item 'Estoque' abre a pagina 'Logistics Command', 'Configuracoes' abre 'System Core', 'Email Tracking' abre 'Comms Intel' e 'Lead Scoring' abre 'Lead Intelligence'. O usuario clica em um nome e le outro.
- **Usuário percebe:** Ao clicar em Metas, o titulo da pagina diz Metas — a pessoa confirma que chegou onde queria.
- **Evidência:** src/pages/Estoque.tsx:183, src/pages/Configuracoes.tsx:96, src/components/email/EmailTrackingDashboard.tsx:102, src/components/lead-scoring/LeadScoringHeader.tsx:33, src/components/layout/sidebar/sidebarMenuData.ts:350 (+4 ocorrências)
- **Mudança:** <h1>Logistics Command</h1> -> <h1>Estoque</h1> (e equivalentes para System Core, Comms Intel, Lead Intelligence)
- **Arquivos:** src/pages/Estoque.tsx, src/pages/Configuracoes.tsx, src/components/email/EmailTrackingDashboard.tsx, src/components/lead-scoring/LeadScoringHeader.tsx, src/components/lead-scoring/LeadScoringSkeleton.tsx
- **Aceite:** grep -rnE "<h1[^>]_>(Logistics Command|System Core|Comms Intel|Lead Intelligence)<" src --include=_.tsx | wc -l retorna 0
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E057
- **Status:** [x] feita em 2026-12-23

### E059 — Corrigir o alvo clicavel de 10px no card de negocio

- **Onda:** 4 Componentes base
- **Tipo:** Correcao
- **Problema:** O icone de editar valor do negocio no DealCard tem 10px de lado e e o proprio alvo de clique (role=button, onClick), alem de so aparecer no hover (opacity-0).
- **Usuário percebe:** O ícone de corrigir o valor do negócio ganha um alvo de toque de verdade, em vez de 10 px que só o mouse acerta.
- **Evidência:** src/components/pipeline/DealCard.tsx:349 (<Edit2 className="h-2.5 w-2.5 opacity-0 group-hover/edit:opacity-100 cursor-pointer" role="button" onClick=...>), src/components/assistant/DealContextSelector.tsx:110 (X h-3.5 clicavel), src/components/analytics/ObjectionsLibrary.tsx:364 (X h-3 clicavel) (+3 ocorrências)
- **Mudança:** Icone clicavel de 10-14px solto -> icone h-4 dentro de Button size="icon-sm" (alvo de 32px)
- **Arquivos:** src/components/pipeline/DealCard.tsx, src/components/assistant/DealContextSelector.tsx, src/components/analytics/ObjectionsLibrary.tsx
- **Aceite:** Nenhum icone lucide com h- menor que 4 carrega onClick, role="button" ou cursor-pointer
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [x] feita em 2026-12-23

### E060 — Encurtar o cabecalho de /metas-atividades para o dado aparecer sem rolar

- **Onda:** 4 Componentes base
- **Tipo:** Ajuste
- **Problema:** O cabecalho e um card com p-10 (40px de cada lado), h1 de 96px, barra decorativa e, na mesma faixa, a 'Arena Boss Bar' com min-w-[280px] e px-10 py-6. Somados ao topbar de 56px, ao p-6 e aos cards de resumo com CardContent p-8 e numero de 60px, o grid de desempenho individual so comeca por volta de 640px em 1366x768.
- **Usuário percebe:** Ao abrir a tela no notebook, a pessoa ja ve quem esta abaixo da meta, sem rolar.
- **Evidência:** src/pages/MetasAtividades.tsx:246 (+2 ocorrências)
- **Mudança:** Cabecalho p-10 com h1 de 96px e cards p-8 -> cabecalho com p-6 e titulo de 24px, cards de resumo com p-4 e numero de 24px, mantendo os mesmos blocos e a mesma ordem
- **Arquivos:** src/pages/MetasAtividades.tsx
- **Aceite:** Em 1366x768, o primeiro card de vendedor do grid de desempenho aparece sem rolagem; nenhum bloco foi removido.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E057
- **Status:** [ ]

### E061 — Usar o utilitario empty-state-icon ja existente nos 102 estados vazios

- **Onda:** 4 Componentes base
- **Tipo:** Padronizacao
- **Problema:** O utilitario empty-state-icon (w-12 h-12 mb-4 text-muted-foreground/50) existe no CSS e e usado em 1 lugar; os outros 102 icones de estado vazio reimplementam a mao em 4 tamanhos (h-12:54, h-10:33, h-8:14, h-16:1) e varias opacidades.
- **Usuário percebe:** As telas sem resultado ficam com a mesma cara: o aviso de que não há nada aparece sempre no mesmo lugar.
- **Evidência:** src/index.css:1011 (@utility empty-state-icon), src/pages/MetasAtividades.tsx:565 (unico consumidor), src/components/reporting/ReportPreview.tsx:86 (h-10 w-10 mx-auto text-muted-foreground mb-3), src/components/bi/BIVendedorCharts.tsx:150 (h-12 w-12 mx-auto mb-2 text-muted-foreground/50), src/components/race/CareerTimeline.tsx:31 (w-10 h-10 mx-auto text-muted-foreground/40 mb-2) (+102 ocorrências)
- **Mudança:** h-8/h-10/h-12/h-16 + mx-auto + mb-N + text-muted-foreground/XX soltos -> className="empty-state-icon"
- **Arquivos:** 95 arquivos; concentracao em src/pages/Estoque.tsx, src/pages/PowerDialer.tsx, src/pages/WebhooksPage.tsx, src/pages/BIGestor.tsx, src/components/competitive/CompetitiveTVDashboard.tsx
- **Aceite:** grep -rno 'empty-state-icon' src --include=*.tsx | wc -l passa de 1 para >=90 e nenhum icone de estado vazio declara mx-auto junto de text-muted-foreground
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E062 — Subir para 16px os 1.736 icones menores que o piso que acompanham texto

- **Onda:** 4 Componentes base
- **Tipo:** Correcao
- **Problema:** 36% dos icones (1.736 de 4.821) renderizam abaixo de 16px: h-3 (12px, 1043x), h-3.5 (14px, 585x), h-2.5 (10px, 99x), h-2 (8px, 7x), h-1.5 (6px, 2x).
- **Usuário percebe:** Os ícones minúsculos ao lado dos textos crescem e voltam a ser reconhecíveis sem forçar a vista.
- **Evidência:** src/pages/Configuracoes.tsx (18 ocorrencias <16px), src/components/pipeline/dealTimelineConstants.tsx (18), src/components/follow-up/FollowUpLeadCard.tsx (13), src/components/pipeline/DealCard.tsx (12), src/components/win-loss/AtRiskSettingsPopover.tsx (11)
- **Mudança:** h-3/h-3.5/h-2.5/h-2/h-1.5 -> h-4 (16px) quando o icone fica ao lado de texto de corpo ou apoio
- **Arquivos:** 619 arquivos .tsx; concentracao em src/pages/Configuracoes.tsx, src/components/pipeline/, src/components/follow-up/, src/components/win-loss/
- **Aceite:** Contagem de icones lucide com h- abaixo de 4 cai de 1736 para no maximo 200 (badges densos aprovados caso a caso)
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E033
- **Status:** [ ]

### E063 — Elevar o contraste de secondary-foreground sobre secondary (2,31:1 claro / 1,60:1 escuro)

- **Onda:** 4 Componentes base
- **Tipo:** Correcao
- **Problema:** Texto branco sobre o teal de --secondary reprova WCAG AA em ambos os temas, com a maior folga negativa de toda a paleta.
- **Usuário percebe:** O texto sobre os fundos verde-azulados deixa de sumir e passa a ser lido com facilidade, também no modo escuro.
- **Evidência:** src/index.css:1909 (--secondary: 172 66% 45%), src/index.css:1910 (--secondary-foreground: 0 0% 100%), src/index.css:2140 (--secondary: 172 80% 50%), src/index.css:2141 (--secondary-foreground: 0 0% 100%), src/components/ui/button.tsx:16, src/components/ui/badge.tsx:12 (+101 ocorrências)
- **Mudança:** --secondary-foreground: 0 0% 100% -> 172 90% 12% (escuro sobre teal), ou baixar --secondary para 172 66% 30%
- **Arquivos:** src/index.css:1909-1910, src/index.css:2140-2141
- **Aceite:** node /tmp/claude-0/s/464369833477/scratchpad/contrast.mjs deve mostrar secondary-foreground/secondary >= 4.5:1 nos dois temas
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E039
- **Status:** [ ]

### E064 — Corrigir o alias de 'info' no @theme, que renderiza violeta em vez de azul

- **Onda:** 4 Componentes base
- **Tipo:** Correcao
- **Problema:** O utilitario bg-info/text-info resolve para --primary (violeta 262), nao para --info (azul 200), criando tres cores diferentes para o mesmo significado semantico.
- **Usuário percebe:** Os avisos de informação voltam a sair em azul, e não em roxo, iguais em todo o sistema.
- **Evidência:** src/index.css:53 (--color-info: hsl(var(--primary))), src/index.css:54 (--color-info-foreground: hsl(var(--primary-foreground))), src/index.css:1934 (--info: 200 95% 50%), src/index.css:108 (--color-status-info: hsl(var(--info))), src/index.css:950 (.alert-card-info usa hsl(var(--info) / 0.08)), src/components/ui/badge.tsx:21 (variant info: bg-info/15 text-info) (+322 ocorrências)
- **Mudança:** --color-info: hsl(var(--primary)) -> --color-info: hsl(var(--info)); --color-info-foreground: hsl(var(--primary-foreground)) -> hsl(var(--info-foreground))
- **Arquivos:** src/index.css:53-54
- **Aceite:** grep -nE '^\s*--color-info(-foreground)?: hsl\(var\(--primary' src/index.css deve retornar 0 ocorrencias; Badge variant='info' e a classe bg-status-info devem renderizar a mesma cor
- **Impacto:** A · **Esforço:** P · **Risco:** M
- **Depende de:** E039
- **Status:** [ ]

### E065 — Centralizar o tamanho de icone dentro do Button em vez de repetir em 1.238 chamadas

- **Onda:** 4 Componentes base
- **Tipo:** Padronizacao
- **Problema:** buttonVariants nao tem regra para svg filho, entao cada chamada define o tamanho a mao: os 1.238 icones dentro de <Button> usam 6 tamanhos (h-4:744, h-3.5:236, h-3:232, h-5:18, h-8:6, h-2.5:2).
- **Usuário percebe:** Os ícones dentro dos botões ficam todos do mesmo tamanho, sem uns maiores e outros encolhidos.
- **Evidência:** src/components/ui/button.tsx:7-39 (cva sem [&_svg]:size-*; grep '\[&_svg\]' em src retorna 0 linhas), src/components/ui/button.tsx:28-33 (variantes de size sem regra de icone) (+1238 ocorrências)
- **Mudança:** Tamanho de icone repetido em cada <Button> -> '[&_svg]:size-4 [&_svg]:shrink-0' na base de buttonVariants e remocao das classes h-/w- dos icones filhos
- **Arquivos:** src/components/ui/button.tsx, mais os .tsx que passam h-3/h-3.5 a icones dentro de Button
- **Aceite:** grep -c '\[&_svg\]:size-4' src/components/ui/button.tsx retorna 1 e nenhum icone filho direto de <Button> declara h-3 ou h-3.5
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E033
- **Status:** [ ]

### E066 — Fixar um unico tamanho por papel: titulo de secao hoje aceita 7 tamanhos de icone

- **Onda:** 4 Componentes base
- **Tipo:** Padronizacao
- **Problema:** Icones ao lado de .text-section-title (18px) aparecem em 7 tamanhos (h-4:344, h-5:142, h-8:10, h-6:6, h-7:1, h-10:1, h-12:1) e ao lado de .text-page-title (24px) em 5 (h-6:13, h-7:9, h-8:7, h-5:1, h-10:1).
- **Usuário percebe:** Os ícones ao lado dos títulos ficam do mesmo tamanho, deixando as seções com aparência alinhada.
- **Evidência:** src/index.css:2503 (.text-page-title = text-2xl), src/index.css:2508 (.text-section-title = text-lg), src/pages/AccountDetail.tsx:68 (h-6 em section-title), src/pages/ClientHealthScore.tsx:173 (h-8 em page-title), src/pages/admin/AdminSaudeOperacionalPage.tsx:32 (h-7 em h1 text-3xl) (+536 ocorrências)
- **Mudança:** 7 tamanhos em titulo de secao e 5 em titulo de pagina -> h-5 (20px) fixo em titulo de secao e h-6 (24px) fixo em titulo de pagina
- **Arquivos:** 880 usos de text-section-title e 154 de text-page-title em src/pages/ e src/components/
- **Aceite:** grep -rn -A2 'text-section-title' src --include=*.tsx | grep -cE 'h-(6|7|8|10|12) w-' retorna 0
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E033
- **Status:** [ ]

### E067 — Unificar o rotulo de cada rota: sidebar, topbar e breadcrumb hoje divergem em 25 rotas

- **Onda:** 4 Componentes base
- **Tipo:** Correcao
- **Problema:** Ha tres mapas de rotulo por rota (sidebarMenuData 232 titulos, DesktopTopBar 30, Breadcrumbs 58) e em 25 rotas eles nomeiam a mesma tela de formas diferentes, inclusive trocando de idioma: /email-tracking e 'Email Tracking' no menu e 'Rastreamento' na trilha; /territory-optimization e 'Territory Optimization' e 'Territorios'; /conversational-intelligence e 'Inteligencia de Chamadas' e 'Conversational Intelligence'.
- **Usuário percebe:** O nome de cada tela passa a ser o mesmo no menu, no topo e na trilha, sem termos em inglês no meio do caminho.
- **Evidência:** src/components/layout/sidebar/sidebarMenuData.ts:203, src/components/navigation/Breadcrumbs.tsx:75, src/components/layout/sidebar/sidebarMenuData.ts:325, src/components/navigation/Breadcrumbs.tsx:97, src/components/organisms/DesktopTopBar.tsx:66 (+25 ocorrências)
- **Mudança:** tres dicionarios de rotulo independentes -> um unico mapa rota->rotulo consumido por sidebar, topbar e breadcrumbs
- **Arquivos:** src/components/layout/sidebar/sidebarMenuData.ts, src/components/navigation/Breadcrumbs.tsx, src/components/organisms/DesktopTopBar.tsx
- **Aceite:** script que cruza os tres mapas por URL/segmento e reporta divergencia retorna 0 divergencias
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E057
- **Status:** [ ]

### E068 — Encurtar o cabecalho que come 34-44% da tela em 1366x768

- **Onda:** 4 Componentes base
- **Tipo:** Ajuste
- **Problema:** Antes da primeira linha de dado as telas de lista gastam: /vendas 336px (44% de 768), /orcamentos 288px (37,5%), /clientes 285px (37%), /produtos 260px (34%), /pipeline 132px (17%). Em /clientes sobram 483px, o suficiente para uma unica fileira de cards; numa tela de tabela sobram 435px, ou 8 linhas de 53px.
- **Usuário percebe:** Nas listas de vendas, clientes e orçamentos aparecem mais linhas de uma vez, sem rolar para ver a primeira.
- **Evidência:** src/components/organisms/DesktopTopBar.tsx:99 (h-14 = 56px), src/pages/Vendas.tsx:116 (p-6 lg:p-8 = 32px) e Vendas.tsx:141,190 (barra de filtro 123px), src/pages/Clientes.tsx:137 (cabecalho 52px + pb-6 + borda = 77px), src/pages/Orcamentos.tsx:719 (cards de resumo 72px) e Orcamentos.tsx:760 (fileira de filtro h-9), src/components/ui/table.tsx:68 (TableHead h-12) e table.tsx (TableCell p-4 -> linha de 53px) (+5 ocorrências)
- **Mudança:** cabecalho com icone p-3 + titulo + subtitulo + barra de filtro em card separado (285-336px) -> cabecalho e filtros na mesma fileira, pb-3 no lugar de pb-6, meta de no maximo 200px ate a primeira linha
- **Arquivos:** src/pages/Vendas.tsx, src/pages/Clientes.tsx, src/pages/Produtos.tsx, src/pages/Orcamentos.tsx, src/pages/Pipeline.tsx
- **Aceite:** em 1366x768 a primeira linha de dado aparece acima de 220px do topo da janela nas 5 rotas
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E057
- **Status:** [ ]

### E069 — Trocar os 174 spinners manuais dentro de <Button> pela prop loading nativa

- **Onda:** 4 Componentes base
- **Tipo:** Padronizacao
- **Problema:** O <Button> ja expoe loading/loadingText (button.tsx:47-48) mas so 17 usos a utilizam; 174 instancias repetem na mao o ternario com <Loader2 className="animate-spin">.
- **Usuário percebe:** Ao salvar ou enviar, o botão mostra sempre o mesmo sinal de que está processando, sem sumir nem trocar de texto.
- **Evidência:** src/components/ui/button.tsx:47, src/components/auth/AuthFormCard.tsx:179, src/components/customer-success/HelpdeskConnectorPanel.tsx:203, src/components/settings/SoundSettings.tsx:162, src/components/settings/sound/CelebrationTab.tsx:191, src/components/tasks/ForgottenDealsInbox.tsx:162 (+174 ocorrências)
- **Mudança:** {x ? <Loader2 className="h-4 w-4 animate-spin"/> : 'Texto'} dentro de <Button> -> <Button loading={x} loadingText="...">Texto</Button>
- **Arquivos:** src/components/**/\*.tsx, src/pages/**/*.tsx (174 blocos <Button>...</Button> contendo animate-spin)
- **Aceite:** grep -rn 'animate-spin' src --include=*.tsx dentro de blocos <Button> retorna 0 ocorrencias; grep -rc 'loading={' nas mesmas telas sobe de 17 para ~191
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E070 — Adicionar size 'xs' em button.tsx e trocar os 102 h-7 soltos

- **Onda:** 4 Componentes base
- **Tipo:** Padronizacao
- **Problema:** h-7 (28px) e a altura de botao mais aplicada do app (102 ocorrencias nao-quadradas) e nao existe na escala de variantes, entao cada arquivo a reinventa em className.
- **Usuário percebe:** Os botões pequenos ficam todos da mesma altura, em vez de variar de tela para tela.
- **Evidência:** src/components/ui/button.tsx:31,src/components/reporting/EmbedTokenManagerDialog.tsx:183,src/components/sales/cadence/CadenceAlertConfig.tsx:255,src/components/closer/CloserHandoffs.tsx:188 (+102 ocorrências)
- **Mudança:** className="h-7 px-2 ... text-xs" solto -> nova variante size: { xs: 'h-7 rounded-md px-2 text-xs' } em button.tsx e uso de size="xs"
- **Arquivos:** src/components/ui/button.tsx + os 102 pontos de `grep -rn 'h-7' --include=*.tsx src/ | grep Button`
- **Aceite:** grep -rPzoe '<Button(?:[^<>]|\n)_?h-7' --include='_.tsx' src/ | grep -c h-7 retorna 0
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E071 — Subir o campo de busca para 16px no celular

- **Onda:** 4 Componentes base
- **Tipo:** Correcao
- **Problema:** O Input base e text-sm = 14px sem variante responsiva (src/components/ui/input.tsx:16). Os 12 campos do cluster herdam isso: as 3 buscas (Clientes.tsx:181, Vendas.tsx:147, Produtos.tsx:179), os 2 do dialogo de movimentacao (Estoque.tsx:270, 283) e os 7 do cadastro de fornecedor (Fornecedores.tsx:136-222). Abaixo de 16px o Safari do iPhone da zoom automatico ao focar, e o vendedor na rua perde o enquadramento da tela.
- **Usuário percebe:** No celular, tocar no campo de busca nao da mais aquele zoom que desenquadra a tela.
- **Evidência:** src/components/ui/input.tsx:16 (+12 ocorrências)
- **Mudança:** `text-sm` -> `text-base md:text-sm` na classe base do Input (16px no celular, 14px no desktop)
- **Arquivos:** src/components/ui/input.tsx
- **Aceite:** Em 375x812, focar qualquer um dos 12 campos do cluster nao dispara zoom; em 1366x768 o campo continua com 14px.
- **Impacto:** A · **Esforço:** P · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E072 — Deixar uma unica acao primaria por tela nas 34 paginas que tem 2 ou mais

- **Onda:** 4 Componentes base
- **Tipo:** Ajuste
- **Problema:** 34 de 190 paginas renderizam 2 ou mais <Button> sem variant (variante default = primaria, fundo solido), o que apaga a hierarquia de acao; AccountBasedSelling tem 5 na mesma tela.
- **Usuário percebe:** Em cada tela fica claro qual é o botão principal, em vez de cinco disputando atenção ao mesmo tempo.
- **Evidência:** src/pages/AccountBasedSelling.tsx:300,src/pages/admin/AdminRegrasDePrecoPage.tsx:198,src/pages/WorkflowsPage.tsx:214,src/pages/SequencesPage.tsx:179,src/pages/ImportExport.tsx:389 (+34 ocorrências)
- **Mudança:** 2+ Button default por tela -> 1 primaria e as demais com variant="outline" ou variant="ghost"
- **Arquivos:** src/pages/**/*.tsx (34 paginas listadas por /tmp/claude-0/s/464369833477/scratchpad/forms2.py) e 43 componentes
- **Aceite:** o script /tmp/claude-0/s/464369833477/scratchpad/forms2.py reporta 'PAGINAS com 2+ Button default: 0'
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E073 — Remover as 20 fontes arbitrarias abaixo de 12px aplicadas em campos

- **Onda:** 4 Componentes base
- **Tipo:** Correcao
- **Problema:** 20 campos usam text-[9px], text-[10px] ou text-[11px], abaixo do piso de 12px e muito abaixo dos 16px que o mobile exige.
- **Usuário percebe:** Os campos de digitar deixam de ter letra miúda e, no celular, o texto para de encolher ao tocar no campo.
- **Evidência:** src/components/sdr/SDRAlertHistory.tsx:176,src/components/pipeline/PipelineBoard.tsx:180,src/components/pipeline/DealCard.tsx:320,src/components/closer/CloserRevenueEvolution.tsx:198,src/components/sdr/SDRActivityTrend.tsx:193 (+20 ocorrências)
- **Mudança:** text-[9px]/[10px]/[11px] em Input/SelectTrigger -> token do componente (text-base md:text-sm)
- **Arquivos:** src/components/sdr/SDRAlertHistory.tsx, src/components/pipeline/PipelineBoard.tsx, src/components/pipeline/DealCard.tsx, src/components/closer/CloserRevenueEvolution.tsx, src/components/sdr/SDRActivityTrend.tsx, src/components/performance/PerformanceMonitor.tsx
- **Aceite:** o script /tmp/claude-0/s/464369833477/scratchpad/fs.py reporta 'Campos com text-[arbitrario] = {}'
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E074 — Corrigir animate-shake, que deixa o erro de formulario invisivel

- **Onda:** 4 Componentes base
- **Tipo:** Correcao
- **Problema:** animate-shake e aplicado no Input e no FormMessage em estado de erro, mas nao existe token --animate-shake no tema (so a classe sem relacao .race-screen-shake): nenhum campo invalido treme, e o mesmo vale para mais 6 nomes de animacao usados 19 vezes no total.
- **Usuário percebe:** Campo preenchido errado passa a chamar atenção na hora, em vez de o erro passar batido.
- **Evidência:** src/components/ui/input.tsx:23, src/components/ui/form.tsx:117, src/components/sdr/TopSDRsRanking.tsx:212 (animate-fire-pulse), src/pages/Orcamentos.tsx:730 (animate-pulse-subtle), src/components/dashboard/StatCard.tsx:175 (animate-pulse-gentle), src/index.css:3179 (race-screen-shake, outra coisa) (+19 ocorrências)
- **Mudança:** animate-shake / animate-fire-pulse / animate-pulse-subtle / animate-bounce-subtle / animate-float-up / animate-pulse-gentle / animate-tada -> declarar os --animate-* e @keyframes em src/index.css ou trocar pelos 29 ja definidos
- **Arquivos:** src/index.css; src/components/ui/input.tsx, src/components/ui/form.tsx, src/components/sdr/TopSDRsRanking.tsx, src/components/goals/TeamGoalProgress.tsx, src/components/achievements/*, src/pages/Orcamentos.tsx, src/pages/MetasAtividades.tsx
- **Aceite:** for a in shake fire-pulse pulse-subtle bounce-subtle float-up pulse-gentle tada; do grep -q -- "--animate-$a" src/index.css || echo FALTA $a; done nao imprime nada
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E075 — Trocar os 18 <input> crus por <Input> de ui/

- **Onda:** 4 Componentes base
- **Tipo:** Padronizacao
- **Problema:** 18 campos de texto usam <input> cru com estilo proprio em vez do <Input> (usado 536 vezes), perdendo altura, foco e raio padronizados; um deles aplica text-[10px], abaixo do piso de 12px para texto de apoio.
- **Usuário percebe:** Os campos de busca e de texto ficam todos com a mesma altura e o mesmo destaque ao clicar.
- **Evidência:** src/components/pipeline/PipelineBoard.tsx:183, src/components/cadences/CreateCadenceDialog.tsx:408, src/components/cadences/EditCadenceDialog.tsx:377, src/components/cadences/CadenceStepRow.tsx:192, src/components/intelligence/IntelligenceCommandBar.tsx:66, src/components/sales/CreateSaleDialog.tsx:445 (+18 ocorrências)
- **Mudança:** <input type="text" className="w-full bg-background/50 border border-border/40 rounded-xl py-2 pl-9 text-[10px]"> -> <Input type="text" />
- **Arquivos:** src/components/pipeline/PipelineBoard.tsx, src/components/cadences/CreateCadenceDialog.tsx, src/components/cadences/EditCadenceDialog.tsx, src/components/cadences/CadenceStepRow.tsx, src/components/intelligence/IntelligenceCommandBar.tsx, src/pages/MeuAssistente.tsx
- **Aceite:** grep -rn '<input' src --include=*.tsx | grep -v components/ui/ | grep -v 'type="file"' | wc -l retorna 0
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E076 — Dar tamanho explicito aos 13 icones que caem no default de 24px do lucide

- **Onda:** 4 Componentes base
- **Tipo:** Correcao
- **Problema:** 13 icones nao declaram nenhuma classe de tamanho e herdam o default de 24px da biblioteca, ficando 50% maiores que os icones h-4 vizinhos no mesmo bloco.
- **Usuário percebe:** Os icones param de aparecer em tamanhos diferentes no mesmo bloco: a tela fica alinhada em vez de desigual.
- **Evidência:** src/components/ui/sidebar.tsx:275 (PanelLeft sem classe), src/components/deal-intelligence/committee/RelationshipHealthGraph.tsx:388-391 (Star, Zap, Shield, Heart sem classe), src/components/shared/ICPBadge.tsx:58,76,92 (tamanho via mapa local iconSizes), src/components/race/RankBadge.tsx:36,56,75 (tamanho via width/height numerico) (+13 ocorrências)
- **Mudança:** Icone sem classe de tamanho -> h-4/h-5 explicito conforme o papel
- **Arquivos:** src/components/ui/sidebar.tsx, src/components/deal-intelligence/committee/RelationshipHealthGraph.tsx, src/components/shared/ICPBadge.tsx, src/components/race/RankBadge.tsx, src/components/gamification/SalespersonLevelBadge.tsx
- **Aceite:** Todo icone lucide em src/ declara tamanho via a classe de escala padrao (0 icones sem tamanho)
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** E033
- **Status:** [ ]

## Onda 5 Telas das tarefas frequentes — 18 etapas

### E077 — Reduzir a altura gasta antes do primeiro card do funil

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Em 1366x768, somando barra superior (h-14 = 56px, DesktopTopBar.tsx:99), cabecalho da pagina (~72px, Pipeline.tsx:35-52), dois PipelineHealthScore (~240px), barra de filtros p-3 com slider (~88px, PipelineBoard.tsx:169-287), barra de stats p-6 com botoes h-11 (~92px, PipelineBoard.tsx:290) e cabecalho de coluna p-5 (~100px, PipelineColumn.tsx:96) mais os espacos (space-y-6/space-y-4), chegam ~720px dos 768px disponiveis. Estimativa a partir do codigo, nao de pixel renderizado.
- **Usuário percebe:** Abre o funil e nao ve nenhum negocio: precisa rolar para encontrar o primeiro card.
- **Evidência:** src/components/pipeline/PipelineBoard.tsx:290 (+8 ocorrências)
- **Mudança:** p-6 na barra de stats + p-5 no cabecalho de coluna + health duplicado + slider de simulacao sempre aberto -> p-4 na barra de stats, p-3 no cabecalho de coluna, health unico; ~200px recuperados
- **Arquivos:** src/pages/Pipeline.tsx, src/components/pipeline/PipelineBoard.tsx, src/components/pipeline/PipelineColumn.tsx
- **Aceite:** Em 1366x768 o primeiro card de cada coluna aparece sem rolar a pagina.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E078 — Remover o botão Nova Cadência duplicado e os diálogos repetidos

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correcao
- **Problema:** CreateCadenceDialog é renderizado duas vezes na mesma tela: no cabeçalho (linha 152) e na linha das abas (linha 206). Como o cabeçalho fica sempre visível, aparecem dois botões 'Nova Cadência' idênticos simultaneamente. Além disso EnrollmentRulesDialog, ContactRulesDialog e ABTestDialog estão no cabeçalho (149-151) e de novo dentro da aba Estratégia e Regras (428-430) - na aba Estratégia os mesmos três botões aparecem duas vezes ao mesmo tempo.
- **Usuário percebe:** Um só botão Nova Cadência na tela; na aba de regras cada botão de configuração aparece uma vez, não duas, e a pessoa não fica em dúvida sobre se os dois fazem a mesma coisa.
- **Evidência:** src/pages/Cadencias.tsx:206 (+4 ocorrências)
- **Mudança:** CreateCadenceDialog em 152 e 206 + os três diálogos em 149-151 e 428-430 -> CreateCadenceDialog só no cabeçalho e os três diálogos só na aba Estratégia e Regras
- **Arquivos:** src/pages/Cadencias.tsx:148-152,206,428-430
- **Aceite:** Em qualquer aba de /cadencias existe no máximo um botão com cada rótulo visível ao mesmo tempo.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E079 — Subir a lista Suas Cadências para perto do topo da aba Monitoramento

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Na aba Monitoramento o objeto principal da tela (o cartão 'Suas Cadências', com busca, filtro e os cartões de cadência) vem depois de quatro cartões de estatística, do CadenceMetricsPanel (um bloco por cadência, src/components/cadences/CadenceMetricsPanel.tsx:59) e do CadenceFunnel. Com a barra superior (h-14 = 56px), o padding (24px), o título (~54px), as abas (40px) e os espaçamentos, a lista começa por volta de 1000px do topo em 1366x768 - mais de uma tela inteira de rolagem.
- **Usuário percebe:** Ao abrir Cadências a pessoa já vê a lista de cadências e a busca, em vez de rolar uma tela e meia de gráficos antes de chegar no que veio fazer.
- **Evidência:** src/pages/Cadencias.tsx:264 (+1 ocorrências)
- **Mudança:** ordem Stats -> MetricsPanel -> Funnel -> lista -> ordem Stats -> lista -> MetricsPanel -> Funnel dentro da mesma aba
- **Arquivos:** src/pages/Cadencias.tsx:211-396
- **Aceite:** Em 1366x768 o campo de busca e o primeiro cartão de cadência aparecem sem rolar, com pelo menos dois cartões visíveis.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E080 — Reduzir as 10 larguras de container concorrentes para 1

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Padronizacao
- **Problema:** Paginas equivalentes usam 10 larguras de conteudo diferentes: 1600px (18x), 7xl/1280px (13x), 5xl/1024px (10x), 1400px (8x), 6xl/1152px (8x), 4xl, 3xl, 2xl, xl, md.
- **Usuário percebe:** Telas parecidas passam a ter a mesma largura de conteudo: a leitura nao muda de lugar a cada troca de tela.
- **Evidência:** src/pages/Atividades.tsx:37 (max-w-[1600px]), src/pages/Clientes.tsx:136 (max-w-[1400px]), src/pages/ConversationalIntelligence.tsx:105 (max-w-7xl), src/pages/CategoryMetrics.tsx:98 (max-w-5xl), src/pages/VictoryFeedPage.tsx:60 (max-w-2xl) (+68 ocorrências)
- **Mudança:** max-w-[1600px] | max-w-7xl | max-w-[1400px] | max-w-6xl | max-w-5xl -> um unico token de container no layout
- **Arquivos:** src/pages/**/_.tsx (68 arquivos com 'max-w-_ mx-auto')
- **Aceite:** grep -rhoE 'max-w-[^ \"]+ mx-auto' src/pages --include=*.tsx | sort -u | wc -l retorna 1
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E081 — Dar margem lateral as 23 paginas coladas na borda

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correcao
- **Problema:** 23 paginas tem como raiz um div sem nenhum padding (space-y-6 puro), entao cards e tabelas encostam na sidebar a esquerda e na borda da janela a direita.
- **Usuário percebe:** O conteudo deixa de encostar na borda da janela e no menu lateral em 23 telas: da para ler sem aperto.
- **Evidência:** src/pages/Orcamentos.tsx:343, src/pages/Pipeline.tsx:33, src/pages/Tarefas.tsx (raiz space-y-6), src/pages/Territorios.tsx, src/pages/Notificacoes.tsx, src/pages/WebhooksPage.tsx (raiz 'flex items-center gap-3') (+23 ocorrências)
- **Mudança:** <div className="space-y-6"> -> herdar o padding do container do MainLayout (ou p-6 lg:p-8 enquanto o container nao existir)
- **Arquivos:** src/pages/Orcamentos.tsx, Pipeline.tsx, Tarefas.tsx, Times.tsx, Territorios.tsx, Notificacoes.tsx, Portfolio.tsx, Playbooks.tsx, ICP.tsx, Multichannel.tsx, Assistente.tsx, FollowUpInteligente.tsx, DealIntelligence.tsx, RelatoriosEmail.tsx, RelatoriosExecutivos.tsx, WinLossIntelligence.tsx, ApprovalWorkflowsPage.tsx, AuditLogsPage.tsx, LeadRoutingPage.tsx, SLATrackingPage.tsx, WebhooksPage.tsx, Index.tsx, ArenaCompetitiva.tsx
- **Aceite:** script que le o primeiro div apos <PageTransition> e verifica padding retorna 0 paginas sem gutter
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E082 — Subir o ranking completo para a dobra em Vendedores

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** O conteudo que da nome a tela — a lista 'Ranking Completo' — so comeca por volta de 1240px do topo: antes dele vem podio (Vendedores.tsx:108), 3 cartoes de resumo (113), grafico de h-[300px] (SalesChart.tsx:86) e cartao de liga (134), somados a barra fixa de 56px e aos espacos de 24px. Em 1366x768 isso e mais de 1,6 tela de rolagem antes do primeiro vendedor da lista. ESTIMATIVA a partir do codigo.
- **Usuário percebe:** Abrindo a tela de vendedores, o ranking ja aparece; o grafico e o cartao de liga ficam logo abaixo, para quem quiser.
- **Evidência:** src/pages/Vendedores.tsx:120 (+1 ocorrências)
- **Mudança:** ordem podio > resumo > grafico > liga > lista -> podio > resumo > lista > grafico > liga, sem mudar nenhum bloco
- **Arquivos:** src/pages/Vendedores.tsx
- **Aceite:** Em 1366x768, a primeira linha do 'Ranking Completo' aparece com no maximo uma rolagem de tela; os blocos continuam os mesmos.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E083 — Aproveitar a largura do monitor de 1920 na Agenda

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Padronizacao
- **Problema:** /agenda usa 'container max-w-6xl', que trava o conteúdo em 1152px. Em 1920 a área útil ao lado da barra lateral (w-72 = 288px) é de 1632px, sobrando ~480px mortos, divididos em duas faixas de 240px. As telas vizinhas do mesmo cluster usam max-w-[1600px].
- **Usuário percebe:** Na tela grande da gestão a agenda usa a largura toda e cabem mais compromissos lado a lado, em vez de ficar uma coluna estreita no meio com duas faixas vazias.
- **Evidência:** src/pages/Agenda.tsx:365 (+1 ocorrências)
- **Mudança:** container max-w-6xl (1152px) -> max-w-[1600px] mx-auto, como em Atividades.tsx:37 e Cadencias.tsx:126
- **Arquivos:** src/pages/Agenda.tsx:365
- **Aceite:** Em 1920x1080 a faixa vazia de cada lado da agenda cai de ~240px para menos de 40px e o layout de 1366 não muda.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E084 — Fechar o buraco da fileira de pendencias do Closer

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** A secao de pendencias rapidas declara grade de 3 colunas em telas grandes e coloca um unico card dentro. Em 1366px sobram dois tercos da largura vazios (cerca de 660px de nada) logo abaixo dos KPIs, exatamente onde o closer procura o que precisa de acao.
- **Usuário percebe:** A faixa de 'acao necessaria' deixa de ser um card solto com um vazio enorme ao lado; a tela fica mais curta e o closer rola menos para chegar no proximo bloco.
- **Evidência:** src/pages/CloserDashboard.tsx:185 (+1 ocorrências)
- **Mudança:** className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6" com 1 filho (CloserDashboard.tsx:185-195) -> grade de 1 coluna com largura maxima, ou juntar o card as pendencias existentes ('Em Proposta'/'Em Negociacao', linhas 161-177) na mesma fileira de 3
- **Arquivos:** src/pages/CloserDashboard.tsx
- **Aceite:** Em 1366px nao ha coluna vazia na secao de pendencias; a largura ocupada acompanha a quantidade de cards.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E085 — Dar o padding de página a /orcamentos

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Padronizacao
- **Problema:** A raiz da página é `<div className="space-y-6">` sem nenhum padding, e o `PageTransition` só aplica `w-full min-h-full` (PageTransition.tsx:224). O conteúdo encosta na borda direita da janela e na divisória do menu lateral, sem respiro. As telas vizinhas do mesmo fluxo têm padding: /cadencias-orcamentos usa `p-4 md:p-6` e /clientes usa `p-6 lg:p-8`.
- **Usuário percebe:** O conteúdo da tela de orçamentos deixa de ficar colado na borda da janela, como já acontece nas outras telas do sistema.
- **Evidência:** src/pages/Orcamentos.tsx:343 (+1 ocorrências)
- **Mudança:** de `<div className="space-y-6">` -> para `<div className="space-y-6 p-4 md:p-6">`, igual a QuoteCadencesPage.tsx:146
- **Arquivos:** src/pages/Orcamentos.tsx
- **Aceite:** A tela de orçamentos tem ao menos 16px de respiro nas laterais em 375px e 24px em 1366px.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E086 — Corrigir os contadores Aprovadas e Rejeitadas do topo de /aprovacoes

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correcao
- **Problema:** Os quatro cards de resumo contam dentro de `requests`, que ja vem filtrado pelo status selecionado. Com o filtro padrao 'pending', Aprovadas e Rejeitadas renderizam 0 sempre, e Pendentes repete o tamanho da lista logo abaixo.
- **Usuário percebe:** O resumo do topo para de mostrar zero em Aprovadas e Rejeitadas quando existem pedidos aprovados e rejeitados.
- **Evidência:** src/pages/ApprovalWorkflowsPage.tsx:485 (+3 ocorrências)
- **Mudança:** Contagem sobre a lista filtrada (statusFilter em src/pages/ApprovalWorkflowsPage.tsx:125) -> contagem sobre o conjunto completo, ou rotulo que diga explicitamente que o numero e do filtro atual
- **Arquivos:** src/pages/ApprovalWorkflowsPage.tsx
- **Aceite:** Com o filtro em Pendentes e existindo pedidos aprovados no periodo, o card Aprovadas mostra numero maior que zero.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E087 — Definir largura maxima unica no MainLayout

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Padronizacao
- **Problema:** A area de conteudo do MainLayout nao tem largura maxima, entao 170 das 238 paginas esticam ate a borda do monitor (1664px de texto em 1920px).
- **Usuário percebe:** No monitor grande o texto para de esticar de ponta a ponta: a linha fica mais curta e facil de acompanhar.
- **Evidência:** src/components/templates/MainLayout.tsx:200, src/components/transitions/PageTransition.tsx:224, src/pages/Orcamentos.tsx:343, src/pages/Pipeline.tsx:33 (+170 ocorrências)
- **Mudança:** <div className="flex-1">{children}</div> -> <div className="flex-1 w-full mx-auto max-w-[1600px] px-6 lg:px-8">{children}</div>, removendo os max-w/padding duplicados das 68 paginas que ja tem
- **Arquivos:** src/components/templates/MainLayout.tsx; src/pages/**/*.tsx
- **Aceite:** node -e "..." que conte raizes de pagina sem max-w deve retornar 0; visualmente nenhuma pagina passa de 1600px em 1920x1080
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E088 — Reduzir o peso visual das colunas Concluídos e Cancelados na Agenda

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** A agenda distribui as quatro seções (Pendentes, Em andamento, Concluídos, Cancelados) numa grade lg:grid-cols-2 de células iguais. 'Cancelados', que nunca exige ação, ocupa 25% da área - a mesma de 'Pendentes'. Quando uma seção está vazia ainda renderiza um cartão 'Nenhum evento' com p-6 (~72px), então no início do dia metade da grade são dois cartões vazios de igual destaque.
- **Usuário percebe:** O que precisa de ação (pendentes e em andamento) ocupa a parte de cima e a maior área; concluídos e cancelados ficam embaixo e menores, sem disputar atenção com o que falta fazer.
- **Evidência:** src/pages/Agenda.tsx:402 (+4 ocorrências)
- **Mudança:** grid gap-6 lg:grid-cols-2 com quatro células iguais -> Pendentes e Em andamento na primeira linha em largura plena/dupla e Concluídos e Cancelados em uma segunda linha mais compacta (cartão vazio com p-3 em vez de p-6)
- **Arquivos:** src/pages/Agenda.tsx:86-91,402-421
- **Aceite:** Em 1366x768 as seções Pendentes e Em andamento aparecem sem rolar e juntas ocupam ao menos 60% da área visível da grade; Cancelados não divide a primeira linha.
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E089 — Remover min-h-screen das paginas internas

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correcao
- **Problema:** 26 paginas internas abrem com min-h-screen dentro de um main que ja esta num flex min-h-screen e abaixo de um topo fixo de 56px, o que garante 56px de rolagem vertical mesmo em tela vazia.
- **Usuário percebe:** Trocando de tela, o conteudo comeca sempre no mesmo lugar: nada pula de lado nem cola na borda da janela.
- **Evidência:** src/pages/Clientes.tsx:135, src/pages/Vendas.tsx:116, src/pages/Produtos.tsx:150, src/pages/Atividades.tsx:36, src/components/templates/MainLayout.tsx:146, src/components/organisms/DesktopTopBar.tsx:99 (+26 ocorrências)
- **Mudança:** <div className="min-h-screen bg-background p-6 lg:p-8"> -> <div className="bg-background p-6 lg:p-8">
- **Arquivos:** 26 arquivos em src/pages/ com min-h-screen, exceto Auth, ResetPassword, AccessDenied, EmbedReportPage, EmbeddedReportByTokenPage, RaceSpectator
- **Aceite:** grep -rl 'min-h-screen' src/pages --include=*.tsx | grep -v test | grep -vE 'Auth|ResetPassword|AccessDenied|EmbedReport|EmbeddedReport|RaceSpectator' | wc -l retorna 0
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E090 — Corrigir as 15 sombras shadow-glow que nao existem

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correcao
- **Problema:** shadow-glow-gold, shadow-glow-accent, shadow-glow-xp e drop-shadow-glow-sm sao usados 15 vezes, mas o tema so define --shadow-glow-primary/secondary/success/warning/destructive/live: as 15 classes nao geram CSS e o destaque visual simplesmente nao aparece.
- **Usuário percebe:** O brilho de destaque que hoje simplesmente nao aparece volta a marcar o item em evidencia.
- **Evidência:** src/components/gamification/GamificationCard.tsx:45, src/components/arena/ArenaStatusBadge.tsx:28, src/components/activities/ActivityVersusDuel.tsx:35, src/components/gamification/LevelUpOverlay.tsx:67, src/components/goals/SalespersonGoalCard.tsx:259, src/index.css (tokens --shadow-glow-*) (+15 ocorrências)
- **Mudança:** shadow-glow-gold / shadow-glow-accent / shadow-glow-xp -> adicionar --shadow-glow-gold, --shadow-glow-accent e --shadow-glow-xp ao @theme de src/index.css, ou trocar pelos tokens existentes
- **Arquivos:** src/index.css; src/components/gamification/_, src/components/arena/_, src/components/activities/ActivityVersusDuel.tsx, src/components/achievements/*, src/pages/MetasAtividades.tsx
- **Aceite:** grep -rn 'shadow-glow-accent\|shadow-glow-gold\|shadow-glow-xp\|drop-shadow-glow-sm' src --include=*.tsx | wc -l retorna 0 ou os tokens existem em src/index.css
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E091 — Aplicar tabular-nums nas colunas de número

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Padronizacao
- **Problema:** Em todo o cluster há uma única ocorrência de `tabular-nums` (QuoteCadenceFilters.tsx:158), contra 11 células numéricas alinhadas à direita sem ela na tabela de itens do detalhe e na tabela comparativa, mais os blocos de subtotal/desconto/total do formulário. Sem largura fixa de dígito, as colunas de valor não alinham verticalmente e a conferência de totais fica visualmente irregular.
- **Usuário percebe:** Os números das colunas de valor ficam alinhados uns embaixo dos outros, o que facilita conferir a soma do orçamento.
- **Evidência:** src/components/quotes/QuoteDetailDialog.tsx:285 (+11 ocorrências)
- **Mudança:** de `className="p-3 text-right"` / `className="text-right"` -> para `className="p-3 text-right tabular-nums"` nas células de Qtd/Unitário/Total (QuoteDetailDialog.tsx:285-291), nas 5 colunas numéricas de QuoteCadenceComparison.tsx:77-88 e nos valores de Orcamentos.tsx:586-685
- **Arquivos:** src/components/quotes/QuoteDetailDialog.tsx, src/components/cadences/quote/QuoteCadenceComparison.tsx, src/pages/Orcamentos.tsx
- **Aceite:** Toda célula ou linha que mostra número alinhado à direita no cluster usa tabular-nums.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E092 — Usar um nome só por tela entre menu, cabeçalho e título da página

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Padronizacao
- **Problema:** Três telas se apresentam com nomes diferentes dos usados na navegação: /atividades tem h1 'SDR & Prospecção' enquanto o menu e o cabeçalho dizem 'Atividades'; /tarefas tem h1 'Fila de Tarefas' contra 'Tarefas'; /cadencias tem h1 'Gestão de Cadências' contra 'Cadências'. Dentro de /cadencias ainda convivem três noções de 'regras' lado a lado: o botão 'Regras automáticas', o botão 'Regras de Contato' e a aba 'Estratégia e Regras', além da aba 'Templates SINGU', que usa um nome de produto externo.
- **Usuário percebe:** O nome que a pessoa clicou no menu é o mesmo que ela lê no topo da tela, e 'regras' deixa de significar três coisas diferentes na mesma página.
- **Evidência:** src/pages/Atividades.tsx:45 (+4 ocorrências)
- **Mudança:** h1 'SDR & Prospecção' / 'Fila de Tarefas' / 'Gestão de Cadências' -> 'Atividades' / 'Tarefas' / 'Cadências', iguais ao menu e ao cabeçalho, com a frase atual virando subtítulo
- **Arquivos:** src/pages/Atividades.tsx:45 · src/pages/Tarefas.tsx:42 · src/pages/Cadencias.tsx:133 · src/components/organisms/DesktopTopBar.tsx:44-46
- **Aceite:** Para cada uma das seis rotas, o texto do item de menu, o do cabeçalho e o do h1 são idênticos.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E093 — Mostrar o texto completo onde a lista trunca

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Tres lugares cortam texto sem dar como ler o resto: a coluna 'Briefing' das movimentacoes usa `max-w-[200px] truncate` sem atributo title (Estoque.tsx:829), o nome do cliente trunca no card sem tooltip (Clientes.tsx:262) e o e-mail do fornecedor vai inteiro para a celula sem truncamento nem tooltip, empurrando a largura da coluna (SupplierTable.tsx:95-100).
- **Usuário percebe:** Passando o mouse em cima de um texto cortado, da para ler o conteudo inteiro sem abrir o registro.
- **Evidência:** src/pages/Estoque.tsx:829 (+3 ocorrências)
- **Mudança:** `truncate` sem titulo -> `truncate` + `title={valor}` (ou Tooltip) nos 3 pontos; e-mail do fornecedor ganha `truncate max-w-[220px]`
- **Arquivos:** src/pages/Estoque.tsx, src/pages/Clientes.tsx, src/components/fornecedores/SupplierTable.tsx
- **Aceite:** Todo texto truncado nas 3 telas revela o valor completo em tooltip; a coluna de contato do fornecedor nao passa de 220px.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E094 — Eliminar o indicador repetido no painel do SDR

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correcao
- **Problema:** 'Prospects Ativos' aparece duas vezes na mesma tela com o mesmo valor: uma vez na fileira de 4 cards grandes e outra na fileira de 6 cards compactos, 60 linhas abaixo. Alem disso 'Taxa Conversao' e 'Taxa de Qualificacao' na fileira compacta repetem exatamente os dois medidores de 160px do topo, em numero menor.
- **Usuário percebe:** O SDR para de ver o mesmo numero em dois lugares da mesma tela e deixa de se perguntar qual dos dois esta certo; sobra espaco para informacao nova.
- **Evidência:** src/pages/SDRDashboard.tsx:408 (+3 ocorrências)
- **Mudança:** CompactStatCard 'Prospects Ativos' (SDRDashboard.tsx:408-411), 'Taxa Conversao' (linha 395) e 'Taxa de Qualificacao' (linha 401) -> remover da fileira compacta, que ja tem equivalente nos medidores do topo e no card grande da linha 342
- **Arquivos:** src/pages/SDRDashboard.tsx
- **Aceite:** Nenhum indicador se repete em /sdr; a fileira compacta exibe apenas metricas que nao aparecem acima.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

## Onda 6 Demais telas — 12 etapas

### E095 — Corrigir os foregrounds de rank no tema escuro, que ficam claro sobre claro

- **Onda:** 6 Demais telas
- **Tipo:** Correcao
- **Problema:** No bloco .dark os tres rank-*-foreground foram levados a L95% enquanto os fundos continuam claros, derrubando o contraste para 1,49:1, 1,71:1 e 2,51:1 — pior que no tema claro.
- **Usuário percebe:** No tema escuro, o numero da posicao no ranking deixa de sumir no fundo claro e volta a ser legivel.
- **Evidência:** src/index.css:2184-2185 (--rank-gold: 45 100% 55% / --rank-gold-foreground: 45 100% 95%) = 1,49:1; src/index.css:2186-2187 (--rank-silver: 220 20% 75% / foreground 220 20% 95%) = 1,71:1; src/index.css:2188-2189 (--rank-bronze: 30 60% 55% / foreground 30 60% 95%) = 2,51:1; compare com src/index.css:1953-1958 no claro (6,68 / 6,90 / 4,49) (+6 ocorrências)
- **Mudança:** Repetir no .dark os foregrounds escuros do :root: rank-gold-foreground 45 100% 95% -> 45 100% 12%; rank-silver 220 20% 95% -> 220 20% 18%; rank-bronze 30 60% 95% -> 30 60% 12%
- **Arquivos:** src/index.css:2185, src/index.css:2187, src/index.css:2189
- **Aceite:** node /tmp/claude-0/s/464369833477/scratchpad/contrast.mjs deve mostrar os tres pares rank-_-foreground/rank-_ >= 4.5:1 no bloco DARK
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E096 — Resolver o conflito de valores da escala de raios declarada duas vezes

- **Onda:** 6 Demais telas
- **Tipo:** Correcao
- **Problema:** Os mesmos tokens de raio sao declarados com valores diferentes em @theme e em @layer base: --radius-sm 10px vs 6px, --radius-md 12px vs 8px, --radius-2xl 22px vs 24px — quem vence depende da ordem das layers, nao de uma decisao.
- **Usuário percebe:** Os cantos arredondados ficam iguais na tela toda, em vez de variar de um quadro para outro sem motivo.
- **Evidência:** src/index.css:116, src/index.css:117, src/index.css:118, src/index.css:120, src/index.css:2112 (+6 ocorrências)
- **Mudança:** manter uma unica declaracao por token (apagar o bloco :root de src/index.css:2112-2117 ou o de @theme em 116-121) e deixar explicito em px/rem o valor de cada nivel
- **Arquivos:** src/index.css
- **Aceite:** grep -cE '^\s*--radius-(sm|md|lg|xl|2xl):' src/index.css -> igual ao numero de niveis (sem repeticao)
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E097 — Traduzir o selo de situação da cadência

- **Onda:** 6 Demais telas
- **Tipo:** Correcao
- **Problema:** O selo de situação imprime o valor cru do banco: `{row.status}` no cartão e `{t.status}` nas duas listas de tarefas da gaveta de detalhe. O vendedor lê 'active', 'paused', 'completed', 'cancelled', 'pending' e 'skipped' numa tela cujas abas, logo acima, dizem 'Ativos / Pausados / Concluídos'.
- **Usuário percebe:** O selo do cartão passa a dizer 'Ativo' em vez de 'active', no mesmo português das abas.
- **Evidência:** src/components/cadences/quote/QuoteCadenceCard.tsx:141 (+3 ocorrências)
- **Mudança:** de `{row.status}` / `{t.status}` -> para um mapa de rótulos pt-BR ao lado do mapa de cores já existente (QuoteCadenceCard.tsx:50 e QuoteCadenceDetailDrawer.tsx:54), como QUOTE_STATUSES faz em useQuotes.ts:86
- **Arquivos:** src/components/cadences/quote/QuoteCadenceCard.tsx, src/components/cadences/quote/QuoteCadenceDetailDrawer.tsx
- **Aceite:** Nenhum selo da tela de cadências exibe texto em inglês; os rótulos batem com os nomes das abas.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E098 — Remover a lista de 1000 atividades inventadas da tela de entrada

- **Onda:** 6 Demais telas
- **Tipo:** Correcao
- **Problema:** O modulo da visao geral gera em laco 1000 itens ficticios ('Atividade Critica #1' a '#1000', todos com hora '2m atras' e status alternado por i % 3) e os exibe num bloco de 300px chamado 'Monitoramento de Fluxo Realtime (Virtualizado)' na primeira tela do dia de todo mundo. O proprio comentario do codigo admite ser demonstracao de virtualizacao. O titulo ainda expoe a palavra tecnica 'Virtualizado' ao usuario.
- **Usuário percebe:** Some da tela principal uma lista de mil alertas que nunca existiram: o vendedor para de procurar em 'atividades criticas' que nao sao dele e passa a confiar no que o painel mostra.
- **Evidência:** src/components/dashboard/modules/OverviewModule.tsx:26 (+1 ocorrências)
- **Mudança:** activityItems = Array.from({length:1000}) com titulo fixo (OverviewModule.tsx:26-35) + bloco VirtualizedList de 300px (OverviewModule.tsx:81-111) -> remover o bloco inteiro da visao geral enquanto nao houver fonte real; se a fonte existir, ligar na consulta real e renomear o titulo para 'Atividades recentes'
- **Arquivos:** src/components/dashboard/modules/OverviewModule.tsx
- **Aceite:** Nenhum texto 'Atividade Critica #' aparece em /dashboard/visao-geral; a palavra 'Virtualizado' nao aparece em nenhum titulo visivel.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E099 — Trocar altura fixa por altura maxima nos 90 ScrollArea

- **Onda:** 6 Demais telas
- **Tipo:** Padronizacao
- **Problema:** 90 dos 126 ScrollArea travam altura em pixel (h-[400px] 21x, h-[300px] 13x, h-[280px] 10x, 19 valores distintos): com 2 itens na lista sobram 300-400px de card vazio e com muitos itens a caixa nao acompanha a tela.
- **Usuário percebe:** Lista curta para de deixar um vazio enorme embaixo, e lista longa passa a aproveitar a altura da tela.
- **Evidência:** src/components/bi/BITopClientsSection.tsx (3 ScrollArea fixos), src/components/analytics/win-loss/WinLossDrillDown.tsx (3), src/components/analytics/CoachingResults.tsx (3), src/components/admin/AdminSecurityPanel.tsx (3), src/components/territories/TerritoriesBoard.tsx:87, src/components/closer/TopClosersRanking.tsx:59 (+192 ocorrências)
- **Mudança:** <ScrollArea className="h-[400px]"> -> <ScrollArea className="max-h-[400px]"> (ou token de altura de lista)
- **Arquivos:** 73 arquivos em src/components e src/pages com <ScrollArea className="...h-[Npx]"
- **Aceite:** grep -rnE '<ScrollArea[^>]_\sclassName="[^"]_\bh-\[[0-9]+px\]' src --include=*.tsx | wc -l retorna 0
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E100 — Subir a lista de cadências para dentro da primeira tela

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Em /cadencias-orcamentos o primeiro dado acionável (o cartão de uma cadência) só começa por volta de 824px, com a janela tendo 768px. Antes dele vêm: barra superior 56 + padding 24 + cabeçalho ~48 + 4 cartões de métrica (~100) + gráfico de conversão com 260px de área de desenho mais cabeçalho (~348) + comparativo recolhido (~52) + filtros (32) + abas (40), tudo com espaçamentos de 24px. O usuário abre a tela de trabalho e não vê nenhuma linha de trabalho.
- **Usuário percebe:** Ao abrir a tela de follow-up, a lista de orçamentos a cobrar já aparece sem precisar rolar.
- **Evidência:** src/pages/QuoteCadencesPage.tsx:209 (+1 ocorrências)
- **Mudança:** de ordem métricas -> gráfico (260px) -> comparativo -> filtros -> lista -> para métricas -> filtros -> lista, movendo o gráfico de conversão e o comparativo para depois da lista (mesma coluna, mesmos componentes), e reduzindo a área do gráfico de 260 para 180px
- **Arquivos:** src/pages/QuoteCadencesPage.tsx, src/components/cadences/quote/QuoteCadenceConversionChart.tsx
- **Aceite:** Em 1366x768 pelo menos dois cartões de cadência aparecem sem rolagem; a soma da altura antes do primeiro cartão fica abaixo de 500px.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E101 — Reduzir a altura da linha do inventario para caber 8 linhas na dobra

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A linha do inventario soma ~78px: td `p-4` (16+16) mais um conteudo de ~44px na coluna 'Stock Level' (numero text-lg ~28px + space-y-2 de 8px + barra h-2 de 8px, Estoque.tsx:493-530). Com o primeiro dado comecando em ~492px (barra 56 + padding 24 + cabecalho 77 + KPIs 104 + abas 48 + cabecalho do card 73 + thead 45 + espacos), sobram ~276px em 1366x768: ~3 linhas, contra o piso de 8. ESTIMATIVA a partir do codigo.
- **Usuário percebe:** Abrindo o estoque, da para ver cerca de 8 itens de uma vez em vez de 3, e o item critico costuma aparecer sem rolar.
- **Evidência:** src/pages/Estoque.tsx:481 (+1 ocorrências)
- **Mudança:** celula `p-4` + numero text-lg + barra em linha propria -> `px-4 py-2` com numero text-sm e barra na mesma linha: ~78px -> ~44px por linha
- **Arquivos:** src/pages/Estoque.tsx
- **Aceite:** Em 1366x768, a aba de inventario mostra >= 8 linhas completas abaixo do cabecalho fixo sem rolar.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E102 — Elevar as bordas acima de 3:1 nos dois temas (hoje 1,25:1 a 1,52:1)

- **Onda:** 6 Demais telas
- **Tipo:** Correcao
- **Problema:** --border e --input nao atingem o minimo de 3:1 para componentes de interface em nenhum dos tres temas, deixando campos, tabelas e separadores praticamente invisiveis.
- **Usuário percebe:** A borda dos campos e das tabelas deixa de ser quase invisivel: da para ver onde comeca e termina cada caixa.
- **Evidência:** src/index.css:1925 (--border: 220 15% 88%) e src/index.css:1888 (--background: 220 20% 97%) = 1,25:1; src/index.css:1925 vs src/index.css:1892 (--card: 0 0% 100%) = 1,34:1; src/index.css:2156 (--border: 230 15% 22%) vs src/index.css:2122 (--background: 230 25% 7%) = 1,52:1; src/index.css:2299 (.cyber-mode --border: 199 89% 25%) vs 2296 = 2,45:1; src/index.css:1926 e 2157 (--input identico a --border) (+6 ocorrências)
- **Mudança:** --border claro: 220 15% 88% -> 220 15% 72%; --border escuro: 230 15% 22% -> 230 15% 38%; replicar em --input
- **Arquivos:** src/index.css:1925-1926, src/index.css:2156-2157, src/index.css:2299
- **Aceite:** node /tmp/claude-0/s/464369833477/scratchpad/contrast.mjs deve mostrar border/background e border/card >= 3:1 nos dois temas
- **Impacto:** A · **Esforço:** P · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E103 — Mostrar o nome da conta como titulo de pagina, em h1 e 24px

- **Onda:** 6 Demais telas
- **Tipo:** Padronizacao
- **Problema:** O nome da conta, que e o dado-chave da tela, e renderizado em CardTitle com `text-section-title` (src/pages/AccountDetail.tsx:67), ou seja 18px, e CardTitle emite um h3 (src/components/ui/card.tsx:101). A tela nao tem nenhum h1, enquanto /acompanhamento-pedidos/:id usa h1 em 24px (src/pages/AcompanhamentoPedidoDetalhe.tsx:91) e /vendedor/:id usa h1 com text-page-title, tambem 24px.
- **Usuário percebe:** O nome da empresa fica do tamanho de um titulo de pagina, igual ao das outras telas de detalhe, em vez de parecer so o cabecalho de um quadro.
- **Evidência:** src/pages/AccountDetail.tsx:67 (+1 ocorrências)
- **Mudança:** de: `<CardTitle className="text-section-title">` (h3, 18px) -> para: `<h1 className="font-display text-2xl font-semibold tracking-tight">` (24px), como em AcompanhamentoPedidoDetalhe.tsx:91
- **Arquivos:** src/pages/AccountDetail.tsx
- **Aceite:** A tela tem exatamente um h1 e ele contem o nome da conta; o tamanho medido do nome e 24px, igual ao das outras duas telas de detalhe do cluster.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E104 — Alinhar os glows rgba do StatCard com os tokens que eles acompanham

- **Onda:** 6 Demais telas
- **Tipo:** Correcao
- **Problema:** O cartao pinta o fundo com o token (from-primary/20) mas o brilho com rgba(14,165,233), que e sky-500 azul, enquanto --primary e violeta 262 83% 58% — o halo nao combina com a cor do cartao.
- **Usuário percebe:** O brilho dos cartoes de indicador passa a ter a mesma cor do cartao, em vez de um azul que destoa.
- **Evidência:** src/components/dashboard/StatCard.tsx:54 (from-primary/20 ... shadow-[0_0_20px_rgba(14,165,233,0.05)]), src/components/dashboard/StatCard.tsx:67 (bg-primary/20 text-primary ... rgba(14,165,233,0.2)), src/components/dashboard/StatCard.tsx:56 (from-success/20 ... rgba(34,197,94,0.05), sendo --success 152 76% 42%), src/components/dashboard/StatCard.tsx:58 (from-warning/20 ... rgba(234,179,8,0.05), sendo --warning 38 95% 50%), src/index.css:1901, src/index.css:1930, src/index.css:1932 (+12 ocorrências)
- **Mudança:** rgba(14,165,233,X) -> hsl(var(--primary) / X); rgba(34,197,94,X) -> hsl(var(--success) / X); rgba(234,179,8,X) -> hsl(var(--warning) / X)
- **Arquivos:** src/components/dashboard/StatCard.tsx
- **Aceite:** grep -n 'rgba(' src/components/dashboard/StatCard.tsx deve retornar 0 ocorrencias
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E105 — Corrigir ou remover os tokens de spacing auto-referenciados e sem uso

- **Onda:** 6 Demais telas
- **Tipo:** Correcao
- **Problema:** --spacing-card e os outros quatro tokens de spacing sao declarados como var(--spacing-card) (referencia a si mesmos) em @theme, e nenhum dos cinco e usado em src/ — p-card, gap-section e afins tem zero ocorrencias.
- **Usuário percebe:** Nada muda na tela agora: o acerto evita que os espacos entre os blocos saiam tortos nas proximas telas.
- **Evidência:** src/index.css:126, src/index.css:127, src/index.css:128, src/index.css:129, src/index.css:1986 (+5 ocorrências)
- **Mudança:** declarar os valores literais em @theme (--spacing-card: 1.5rem etc) e passar os cards/secoes a usar p-card/gap-section, ou apagar os cinco tokens em src/index.css:126-130 e 1986-1990 e em tailwind.config.ts:158-164
- **Arquivos:** src/index.css, tailwind.config.ts
- **Aceite:** grep -nE -- '--spacing-[a-z-]+: *var\(--spacing-' src/index.css | wc -l -> 0
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E106 — Renomear a coluna Enrolados do comparativo

- **Onda:** 6 Demais telas
- **Tipo:** Correcao
- **Problema:** O cabeçalho da tabela de comparativo traduz literalmente o campo `total_enrolled` para 'Enrolados', que em português não quer dizer nada no contexto. A mesma ideia aparece como 'Iniciar Follow-up' no cartão do orçamento e 'em cadência' no restante do fluxo.
- **Usuário percebe:** A coluna passa a dizer quantos orçamentos entraram na cadência, em vez de 'Enrolados'.
- **Evidência:** src/components/cadences/quote/QuoteCadenceComparison.tsx:66 (+1 ocorrências)
- **Mudança:** de `<TableHead className="text-right">Enrolados</TableHead>` -> para `Em cadência`
- **Arquivos:** src/components/cadences/quote/QuoteCadenceComparison.tsx
- **Aceite:** A tabela comparativa não contém a palavra 'Enrolados'.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

## Onda 7 Estados e retorno — 15 etapas

### E107 — Traduzir e unificar o nome do que a tela faz

- **Onda:** 7 Estados e retorno
- **Tipo:** Padronizacao
- **Problema:** A mesma coisa recebe quatro nomes na mesma tela: o menu diz 'Orçamentos' (sidebarMenuData.ts:100), o H1 diz 'Quote-to-Cash (CPQ)', o botão diz 'Novo CPQ', o diálogo diz 'Configurar Proposta (CPQ)', o estado vazio diz 'Nenhuma Proposta Ativa' e o cartão diz 'Orçamento'. Somam-se 10 trechos em inglês ou jargão na tela: 'CPQ Engine', 'bundles', 'One-time', 'MRR', 'Subtotal Configurador', 'CPQ READY'. Há ainda 'LINHA #1' em caixa alta na linha 549 e 'Linha #1' em caixa baixa na linha 635 para o mesmo conceito.
- **Usuário percebe:** A tela passa a chamar tudo de orçamento, em português, igual ao nome do menu — sem siglas que o vendedor precisa decorar.
- **Evidência:** src/pages/Orcamentos.tsx:355 (+10 ocorrências)
- **Mudança:** de 'Quote-to-Cash (CPQ)' / 'Novo CPQ' / 'Configurar Proposta (CPQ)' / 'Subtotal Configurador' / 'CPQ READY' / 'Venda Única (One-time)' / 'SaaS / Recorrente (MRR)' -> para 'Orçamentos' / 'Novo orçamento' / 'Novo orçamento' / 'Subtotal dos itens' / (remover o selo) / 'Venda única' / 'Assinatura recorrente'; e padronizar 'Linha #N' em caixa baixa nas linhas 549 e 635
- **Arquivos:** src/pages/Orcamentos.tsx
- **Aceite:** Nenhum texto visível da tela contém CPQ, MRR, one-time ou bundle; o H1 usa o mesmo termo do menu; 'Linha #N' tem a mesma grafia nos dois lugares.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E108 — Tornar as acoes de card sempre visiveis

- **Onda:** 7 Estados e retorno
- **Tipo:** Correcao
- **Problema:** As acoes dos cards so aparecem no hover: 4 botoes em Clientes (`opacity-0 group-hover:opacity-100`, Clientes.tsx:217) e 3 em Produtos (Produtos.tsx:235). Em 1366x768 isso significa que a tela de clientes abre sem nenhum botao de acao a vista; no celular 375x812, onde nao existe hover, as 7 acoes ficam inalcancaveis.
- **Usuário percebe:** Editar, excluir e abrir o historico ficam sempre visiveis no card, inclusive no celular, em vez de aparecer so se o mouse passar por cima.
- **Evidência:** src/pages/Clientes.tsx:217 (+7 ocorrências)
- **Mudança:** `opacity-0 group-hover:opacity-100` -> visivel sempre (ou `opacity-70 group-hover:opacity-100`), mantendo os mesmos botoes e posicoes
- **Arquivos:** src/pages/Clientes.tsx, src/pages/Produtos.tsx
- **Aceite:** Em 375x812 e em 1366x768 sem mover o mouse, os 4 botoes do card de cliente e os 3 do card de produto aparecem; cada alvo continua >= 36x36px.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E109 — Tirar ou ligar o campo de busca semantica do board

- **Onda:** 7 Estados e retorno
- **Tipo:** Correcao
- **Problema:** O input 'Busca Semantica IA' nao tem value, onChange, onKeyDown nem form: e um campo decorativo. Alem disso usa text-[10px] (abaixo do piso de 12px e de 16px no celular) e usa placeholder no lugar de rotulo.
- **Usuário percebe:** Digita na busca do funil, aperta Enter e nada acontece.
- **Evidência:** src/components/pipeline/PipelineBoard.tsx:180 (+1 ocorrências)
- **Mudança:** <input type="text" placeholder="Busca Semantica IA..."> sem handler e 10px -> remover o campo do board (a busca global ja existe em DesktopTopBar.tsx:146) ou liga-lo a um estado com rotulo visivel e texto 14px
- **Arquivos:** src/components/pipeline/PipelineBoard.tsx
- **Aceite:** Nao existe na tela nenhum campo de texto que aceite digitacao sem efeito; se mantido, filtrar os cards ao digitar.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E110 — Remover o grafico de interacoes com dados inventados

- **Onda:** 7 Estados e retorno
- **Tipo:** Correcao
- **Problema:** O Sparkline do card recebe um array fixo quando o negocio nao tem historico: deal.interaction_history || [10, 20, 15, 30, 25, 40, 35] (DealCard.tsx:363). O desenho e sempre a mesma linha ascendente, em todos os cards sem dado, ocupando h-6 w-12 (Sparkline.tsx:12).
- **Usuário percebe:** Todo card mostra uma linha de evolucao subindo, inclusive negocios sem nenhuma interacao registrada; o grafico informa o contrario da realidade.
- **Evidência:** src/components/pipeline/DealCard.tsx:363 (+1 ocorrências)
- **Mudança:** data={deal.interaction_history || [10,20,15,30,25,40,35]} -> renderizar o Sparkline so quando interaction_history existir e tiver 2+ pontos; sem dado, nao desenhar nada
- **Arquivos:** src/components/pipeline/DealCard.tsx
- **Aceite:** Card de negocio sem interaction_history nao exibe sparkline; nenhum valor numerico fixo no JSX.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E111 — Citar o pedido no dialogo de decisao da aprovacao

- **Onda:** 7 Estados e retorno
- **Tipo:** Correcao
- **Problema:** O dialogo que efetiva a aprovacao mostra apenas o titulo 'Aprovar Solicitacao'/'Rejeitar Solicitacao' e um campo de comentario. Nao repete deal, valor solicitado, valor original nem o percentual de desconto, que ficam na linha atras do modal. A decisao e irreversivel pela tela (nao ha desfazer) e e confirmada sem o item a vista.
- **Usuário percebe:** Antes de clicar em confirmar, a pessoa le de qual cliente e o pedido, de quanto e o desconto e quanto fica o valor final, no proprio aviso de confirmacao.
- **Evidência:** src/pages/ApprovalWorkflowsPage.tsx:713 (+1 ocorrências)
- **Mudança:** Dialogo com titulo + campo de comentario -> dialogo com um bloco de resumo acima do comentario: deal_name, formatBRL(original_value) riscado, formatBRL(requested_value) em destaque e o percentual de desconto, com os mesmos dados ja presentes no card (linhas 636-659)
- **Arquivos:** src/pages/ApprovalWorkflowsPage.tsx
- **Aceite:** Abrir Aprovar e Rejeitar em um pedido com valor original e desconto: o dialogo mostra cliente, valor original, valor solicitado e % de desconto antes do botao de confirmar; nenhum valor aparece so na lista.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E112 — Separar erro de leitura de 'voce ainda nao tem nada' no /sdr

- **Onda:** 7 Estados e retorno
- **Tipo:** Correcao
- **Problema:** O /sdr le apenas data e isLoading do hook de metricas. O hook lanca excecao em falha (useSDRMetrics.ts:205-207), entao qualquer erro de rede ou de permissao deixa metrics indefinido, hasNoData vira verdadeiro e a tela mostra o estado de boas-vindas 'Inicie sua jornada de prospeccao' com o DashboardEmptyState de onboarding. O /closer e o /dashboard ja foram corrigidos para isso, com comentario explicito no codigo (CloserDashboard.tsx:45-48; Index.tsx:152-162); o /sdr ficou de fora.
- **Usuário percebe:** Quando a consulta falha, o SDR ve 'nao conseguimos carregar agora, tentar de novo' em vez de uma tela de conta nova dizendo que ele nao prospectou nada.
- **Evidência:** src/pages/SDRDashboard.tsx:83 (+1 ocorrências)
- **Mudança:** const { data: metrics, isLoading } = useSDRMetrics(...) (SDRDashboard.tsx:83) -> incluir isError/fetchStatus/refetch e, antes do teste de hasNoData (linha 144), renderizar QueryErrorState com acao de recarregar, no mesmo padrao de Index.tsx:262-275
- **Arquivos:** src/pages/SDRDashboard.tsx
- **Aceite:** Com a consulta de metricas falhando, /sdr exibe mensagem de erro com botao 'Tentar novamente' e nao exibe 'Inicie sua jornada de prospeccao'.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E113 — Nao exibir R$ 0 quando a leitura de metas falha

- **Onda:** 7 Estados e retorno
- **Tipo:** Correcao
- **Problema:** /metas usa `data?.totalGoal || 0` e `data?.totalSales || 0`; a query lanca em erro (src/hooks/dashboard/useGoalsDashboard.ts:85-88), entao falha de rede vira 'R$ 0' em Budget da Operacao e Volume Faturado, com 0/0 em atingimento. A pagina nao le isError. /metas-atividades tem o mesmo padrao e ainda exibe 'Nenhum piloto na pista'.
- **Usuário percebe:** Falha de conexao deixa de parecer meta zerada e time sem vendas: aparece um aviso de que os numeros nao foram lidos.
- **Evidência:** src/pages/Metas.tsx:138 (+4 ocorrências)
- **Mudança:** Fallback silencioso para 0 -> bloco de erro com botao de tentar de novo, no padrao ja escrito em src/pages/ROIDashboard.tsx:80-106
- **Arquivos:** src/pages/Metas.tsx, src/pages/MetasAtividades.tsx
- **Aceite:** Com a query em erro, /metas e /metas-atividades mostram aviso de falha em vez de R$ 0 e de contagens zeradas.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E114 — Nao transformar falha de leitura em lista vazia nas telas de aprovacao

- **Onda:** 7 Estados e retorno
- **Tipo:** Correcao
- **Problema:** Tres telas do cluster consomem apenas data/isLoading das queries e ignoram o erro: quando a consulta falha, a tela renderiza o estado vazio como se nao houvesse nada. Em /aprovacoes sai 'Nenhuma solicitacao / Nao ha solicitacoes com este filtro'; na fila de alcada sai 'Nenhum pedido pendente — nenhum vendedor passou da alcada'.
- **Usuário percebe:** Quando a consulta falha, aparece um aviso de falha com botao de tentar de novo, em vez de uma tela que afirma que nao ha nada pendente.
- **Evidência:** src/pages/ApprovalWorkflowsPage.tsx:608 (+3 ocorrências)
- **Mudança:** Apenas loading e vazio -> tres estados (carregando, erro com repetir, vazio), no padrao que /comissoes ja usa com QueryErrorState (src/pages/Comissoes.tsx:57)
- **Arquivos:** src/pages/ApprovalWorkflowsPage.tsx, src/pages/admin/AlcadaDesconto.tsx, src/hooks/comercial/useAlcadaDesconto.ts
- **Aceite:** Com a consulta falhando, as tres telas mostram o bloco de erro e o botao de tentar de novo; nenhuma afirma que a fila esta vazia.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E115 — Mostrar na lista de aprovacoes quem pediu e quanto tempo resta

- **Onda:** 7 Estados e retorno
- **Tipo:** Ajuste
- **Problema:** O card da solicitacao mostra status, deal, valores, justificativa e um 'ha X dias'. O solicitante (requester_id) e o prazo (expires_at) vem do banco no mesmo registro e nao sao renderizados em lugar nenhum, embora a regra de negocio expire o pedido em 7 dias.
- **Usuário percebe:** A pessoa ve de quem e cada pedido e quanto tempo resta antes de expirar, sem precisar abrir outra tela ou perguntar.
- **Evidência:** src/pages/ApprovalWorkflowsPage.tsx:626 (+2 ocorrências)
- **Mudança:** Card sem autor e sem prazo -> linha de apoio com nome do solicitante e selo de prazo (dd/mm/aaaa ou 'expira em Nh'), usando requester_id e expires_at ja declarados em src/hooks/admin/useApprovalWorkflows.ts:22 e :30
- **Arquivos:** src/pages/ApprovalWorkflowsPage.tsx, src/hooks/admin/useApprovalWorkflows.ts
- **Aceite:** Cada solicitacao pendente exibe o nome de quem pediu e o prazo restante; pedidos ja resolvidos exibem a data da decisao.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E116 — Dizer o que falta quando o botão de gerar está desabilitado

- **Onda:** 7 Estados e retorno
- **Tipo:** Correcao
- **Problema:** O botão 'Gerar Orçamento Inteligente' é desabilitado por três condições (`!form.client_name || !form.title || avaliacao.total <= 0`) sem nenhuma mensagem. Pior: duas das condições vivem na aba 'Geral & Cliente' e a terceira (total > 0, que depende de haver item) na aba 'Configuração de Itens', e as abas não marcam qual tem pendência.
- **Usuário percebe:** Quando o botão está cinza, a tela diz o que falta preencher em vez de deixar o vendedor clicando sem resposta.
- **Evidência:** src/pages/Orcamentos.tsx:700 (+1 ocorrências)
- **Mudança:** de botão só `disabled` -> para botão habilitado com mensagem abaixo dele listando o que falta ('Informe o cliente', 'Informe o título', 'Adicione ao menos um item') + marcador na aba que tem pendência
- **Arquivos:** src/pages/Orcamentos.tsx
- **Aceite:** Com o formulário incompleto, aparece abaixo do botão uma linha dizendo qual campo falta, e a aba com pendência recebe um indicador visual.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E117 — Paginar as listas que renderizam tudo de uma vez

- **Onda:** 7 Estados e retorno
- **Tipo:** Ajuste
- **Problema:** 3 telas imprimem a colecao inteira sem paginacao, enquanto /clientes, /vendas e /produtos ja usam TablePagination: o inventario (Estoque.tsx:470 `inventory.map`), as movimentacoes (Estoque.tsx:788 `movements.map`), os fornecedores (SupplierTable.tsx:77 `suppliers.map`) e o ranking completo (Vendedores.tsx:211 e 241 `salespeople?.map`). Nao ha nem rodape dizendo quantos registros existem.
- **Usuário percebe:** A lista mostra quantos registros existem no total e quebra em paginas, em vez de virar uma rolagem sem fim sem referencia de onde se esta.
- **Evidência:** src/pages/Estoque.tsx:470 (+4 ocorrências)
- **Mudança:** lista completa sem rodape -> usePagination + <TablePagination/> (o mesmo par usado em Produtos.tsx:129 e 312)
- **Arquivos:** src/pages/Estoque.tsx, src/components/fornecedores/SupplierTable.tsx, src/pages/Vendedores.tsx
- **Aceite:** As 4 listas mostram 'Mostrando X a Y de Z registros' e seletor de itens por pagina, com o mesmo componente TablePagination das outras telas do cluster.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E118 — Restaurar o foco nos campos que zeram anel e sombra

- **Onda:** 7 Estados e retorno
- **Tipo:** Correcao
- **Problema:** Tres campos combinam focus-visible:ring-0 com border-none, e dois deles ainda somam shadow-none, o que apaga tambem o box-shadow global de foco: o campo fica sem nenhuma indicacao ao navegar por teclado.
- **Usuário percebe:** Quem preenche usando o teclado volta a ver em qual campo está digitando, em vez de digitar às cegas.
- **Evidência:** src/pages/AccountBasedSelling.tsx:832, src/pages/AccountBasedSelling.tsx:842, src/pages/VictoryFeedPage.tsx:284, src/components/competitive/VictoryFeedItem.tsx:257 (+4 ocorrências)
- **Mudança:** focus-visible:ring-0 shadow-none / focus:ring-0 -> remover a supressao e manter o anel padrao do projeto
- **Arquivos:** src/pages/AccountBasedSelling.tsx, src/pages/VictoryFeedPage.tsx, src/components/competitive/VictoryFeedItem.tsx
- **Aceite:** grep -rn 'focus-visible:ring-0\|focus:ring-0' src/ --include=*.tsx retorna 0 ocorrencias
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E119 — Colocar campo de busca a vista em Estoque, Fornecedores e Vendedores

- **Onda:** 7 Estados e retorno
- **Tipo:** Ajuste
- **Problema:** Clientes, Vendas e Produtos tem campo de busca + 'Filtros' no topo (Clientes.tsx:179-192). Estoque, Fornecedores e Vendedores nao tem nenhum: para achar um SKU no inventario (Estoque.tsx:453) ou um fornecedor (SupplierTable.tsx:65) so rolando, e o ranking tambem nao tem busca por nome (Vendedores.tsx:142-171). Sao exatamente as 3 telas que tambem nao tem paginacao.
- **Usuário percebe:** Da para digitar o nome do produto, do fornecedor ou do vendedor e a lista filtra, em vez de rolar procurando.
- **Evidência:** src/pages/Estoque.tsx:453 (+3 ocorrências)
- **Mudança:** sem busca -> bloco de filtro no topo da lista com Input + icone Search, igual ao de Clientes.tsx:174-193
- **Arquivos:** src/pages/Estoque.tsx, src/pages/Fornecedores.tsx, src/pages/Vendedores.tsx
- **Aceite:** As 3 telas tem campo de busca visivel sem rolar em 1366x768, com debounce e contagem de resultados; o padrao visual e o mesmo das outras 4 telas do cluster.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E120 — Exigir confirmacao citando o item ao aprovar ou recusar desconto

- **Onda:** 7 Estados e retorno
- **Tipo:** Correcao
- **Problema:** Na fila de alcada, Aprovar e Recusar chamam a mutation no clique, sem nenhuma etapa de confirmacao. 'Encerrar hoje' encerra a vigencia de uma alcada tambem no clique. Sao decisoes financeiras que entram em historico imutavel.
- **Usuário percebe:** Um clique errado em Aprovar nao libera mais o desconto na hora: aparece uma confirmacao dizendo qual orcamento, qual cliente e qual percentual esta sendo concedido.
- **Evidência:** src/pages/admin/AlcadaDesconto.tsx:151 (+3 ocorrências)
- **Mudança:** onClick dispara decidir.mutate direto -> AlertDialog de confirmacao citando orcamento, cliente, percentual concedido e margem resultante; idem para 'Encerrar hoje' citando o vendedor e a data
- **Arquivos:** src/pages/admin/AlcadaDesconto.tsx
- **Aceite:** Clicar Aprovar, Recusar ou Encerrar hoje abre uma confirmacao que nomeia o item afetado; cancelar nao altera nada e a fila continua igual.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E121 — Confirmar o registro de atividade com retorno visível

- **Onda:** 7 Estados e retorno
- **Tipo:** Correcao
- **Problema:** useCreateActivity não tem onSuccess com toast (só invalidateQueries) e não tem onError próprio; o onError global do QueryClient ignora 401/403, justamente o código que a RLS devolve no INSERT de activities (o próprio comentário em ActivityLogForm.tsx:139-140 descreve essa policy). O botão volta de 'Registrando...' para 'Registrar Atividade' e os campos notes/duração/contato são limpos tanto no sucesso quanto sem nenhum aviso de falha.
- **Usuário percebe:** Depois de clicar em Registrar Atividade a pessoa passa a ver uma mensagem dizendo que deu certo, e vê o aviso quando não deu - hoje o campo esvazia igual nos dois casos e ela registra a mesma ligação de novo.
- **Evidência:** src/hooks/activities/useActivities.ts:447 (+3 ocorrências)
- **Mudança:** onSuccess apenas invalidando cache e sem onError -> onSuccess com toast.success('Atividade registrada') e onError com toast.error, igual ao que useUpdateActivity (linha 491) e useDeleteActivity (linha 523) já fazem
- **Arquivos:** src/hooks/activities/useActivities.ts:424-454
- **Aceite:** Registrar uma atividade mostra mensagem de sucesso; uma falha de permissão (403) mostra mensagem de erro em vez de limpar o campo em silêncio; os dois botões de atalho (Call Rápida e Email Rápido) produzem o mesmo retorno.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

## Onda 8 Navegação e acessibilidade — 16 etapas

### E122 — Parar de rotular 162 rotas como 'PROMO CHAMPIONS'

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correcao
- **Problema:** routeInfoMap cobre 35 das 196 rotas; as outras 162 caem no fallback { title: 'PROMO CHAMPIONS' }. Isso contamina tres lugares de uma vez: a aba do navegador vira 'PROMO CHAMPIONS | Promo Champions' (a comparacao de MainLayout.tsx:105 nao pega a diferenca de caixa), o cabecalho mobile exibe a marca no lugar do nome da tela, e o leitor de tela anuncia 'Você está em PROMO CHAMPIONS' a cada troca de rota.
- **Usuário percebe:** A aba do navegador e o topo da tela no celular passam a dizer em que tela a pessoa esta, em vez de repetir o nome da empresa duas vezes.
- **Evidência:** src/hooks/useMobileNavigation.ts:73 (return { title: 'PROMO CHAMPIONS' }) consumido em src/components/templates/MainLayout.tsx:95-96 e :101-109, e em src/components/mobile/MobilePageHeader.tsx:66 (+162 ocorrências)
- **Mudança:** fallback 'PROMO CHAMPIONS' -> nome real da rota pela fonte unica de nomes; aba sem duplicar a marca
- **Arquivos:** src/hooks/useMobileNavigation.ts, src/components/templates/MainLayout.tsx
- **Aceite:** Nenhuma das 196 rotas com document.title contendo a marca duas vezes; o h1 mobile nunca exibe 'PROMO CHAMPIONS' fora da home.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E123 — Ligar os rótulos aos campos do formulário de orçamento

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correcao
- **Problema:** Os 9 `<Label>` do diálogo de criação não têm `htmlFor` e nenhum `<Input>`/`<Select>` da página tem `id` (grep: 0 ocorrências de `htmlFor` e 0 de `id=` em campos, em 860 linhas). Clicar no rótulo não foca o campo e leitor de tela não anuncia o nome do campo. Os outros diálogos do mesmo cluster já seguem a convenção (RejeitarOrcamentoDialog.tsx:70-72, RegistrarAprovacaoDialog.tsx:311-312, EnrollQuoteCadenceDialog.tsx:89-96).
- **Usuário percebe:** Clicar no texto 'Cliente / Empresa' passa a colocar o cursor no campo, como em qualquer formulário.
- **Evidência:** src/pages/Orcamentos.tsx:382 (+9 ocorrências)
- **Mudança:** de `<Label>Cliente / Empresa *</Label>` + `<Input value=... />` -> para `<Label htmlFor="orcamento-cliente">` + `<Input id="orcamento-cliente">`, nas 9 duplas (linhas 382, 397, 419, 429, 438, 465, 475, 601)
- **Arquivos:** src/pages/Orcamentos.tsx
- **Aceite:** Todo `<Label>` do diálogo tem `htmlFor` casando com o `id` do controle; clicar no rótulo foca o controle.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E124 — Dar um nome so a Circuito e a Feed da Equipe no menu

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Padronizacao
- **Problema:** O mesmo destino aparece no menu com nomes diferentes. /arena e 'Circuito' no bloco principal, 'Circuito de Duelos' no grupo Comunidade e 'Circuito Competitivo' no modo gestao. /team-activity e 'Equipe (Activity)' e tambem 'Feed Equipe', ambos no mesmo menu de gestao. No modo SDR, /ranking e /arena aparecem duas vezes cada, com dois nomes.
- **Usuário percebe:** Cada tela tem um nome so no menu. Some a duvida de 'Circuito e Circuito de Duelos sao a mesma coisa?'.
- **Evidência:** src/components/layout/sidebar/sidebarMenuData.ts:93 e 107 ('Circuito'), :158 e 228 ('Circuito de Duelos'), :371 ('Circuito Competitivo'), todos url '/arena'; :370 ('Equipe (Activity)') e :397 ('Feed Equipe'), ambos url '/team-activity'; :92 e 157 para /ranking (+9 ocorrências)
- **Mudança:** 3 nomes para /arena e 2 para /team-activity -> 1 nome cada, e remover a entrada repetida dentro do mesmo modo
- **Arquivos:** src/components/layout/sidebar/sidebarMenuData.ts
- **Aceite:** Nenhuma url repetida dentro de um mesmo modo de visao; cada destino com um unico rotulo em todos os tres modos.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E125 — Eliminar o mesmo numero exibido com dois nomes no Closer

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correcao
- **Problema:** metrics.current.inProposal e renderizado duas vezes na mesma tela com rotulos diferentes: 'Em Proposta / Aguardando resposta' e, dois blocos abaixo, 'Orcamentos Pendentes / Acao necessaria' em vermelho com destaque. Sao o mesmo dado, entao o closer que soma os dois conta a carteira em dobro, e quem compara acha que ha divergencia entre indicadores.
- **Usuário percebe:** Cada numero aparece uma vez so, com um nome so: o closer para de somar a mesma pendencia duas vezes.
- **Evidência:** src/pages/CloserDashboard.tsx:189 (+2 ocorrências)
- **Mudança:** CloserStatCard 'Orcamentos Pendentes' value={metrics?.current.inProposal} (CloserDashboard.tsx:189) -> remover o card duplicado e levar o destaque de 'acao necessaria' para o card 'Em Proposta' (linha 162-167), ou ligar o card de pendencias a uma metrica propria de orcamentos
- **Arquivos:** src/pages/CloserDashboard.tsx
- **Aceite:** Nenhum valor numerico aparece duas vezes em /closer; cada metrica tem um unico rotulo na tela.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E126 — Tornar visivel e clicavel o lapis de corrigir valor

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correcao
- **Problema:** O gatilho da edicao rapida de valor e um icone de 10px (h-2.5 w-2.5) com opacity-0 ate o hover, declarado como role="button" num svg sem tabIndex nem onKeyDown (DealCard.tsx:349-354). Alvo de 10x10px contra o piso de 24x24px, invisivel em repouso e inalcancavel por teclado.
- **Usuário percebe:** Nao existe pista de que da para corrigir o valor do negocio no card; quem descobre precisa acertar um alvo de um decimo de centimetro.
- **Evidência:** src/components/pipeline/DealCard.tsx:349 (+1 ocorrências)
- **Mudança:** Edit2 h-2.5 w-2.5 com opacity-0 e role=button num svg -> <Button variant="ghost" size="icon" class="h-6 w-6"> com icone 16px sempre visivel em opacidade reduzida
- **Arquivos:** src/components/pipeline/DealCard.tsx
- **Aceite:** O botao de corrigir valor mede ao menos 24x24px, aparece sem hover e e alcancavel por Tab com Enter.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E127 — Corrigir o contraste do rotulo do item ativo do menu

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correcao
- **Problema:** O item ativo usa text-primary sobre o proprio fundo ativo (from-primary/15): no tema escuro, que e o padrao, isso da 3,56:1 — abaixo dos 4,5:1 exigidos para texto de 13px. Os itens INATIVOS ficam em 11,9:1. Ou seja, o item onde a pessoa esta e o mais apagado da lista inteira.
- **Usuário percebe:** O item do menu onde a pessoa esta para de parecer desbotado e passa a ser o mais legivel da lista, nao o menos.
- **Evidência:** src/components/navigation/NavItem.tsx:55 (text-primary + from-primary/15) com os tokens de src/index.css:2135 (--primary: 262 90% 65%) e src/index.css:2265 (--sidebar: 230 25% 10%) (+1 ocorrências)
- **Mudança:** texto do item ativo de text-primary (3,56:1) -> um tom claro o bastante para >= 4,5:1 sobre o fundo ativo, mantendo a barra de 3px, o fundo e a borda como estao
- **Arquivos:** src/components/navigation/NavItem.tsx
- **Aceite:** Contraste medido do rotulo ativo sobre o fundo ativo >= 4,5:1 nos temas claro e escuro; o item ativo nunca com contraste menor que o de um item inativo.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E128 — Subir o rotulo do item de menu de 13px para 14px

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Padronizacao
- **Problema:** O rotulo de cada um dos 231 itens do menu lateral — o texto que o vendedor le o dia inteiro para se localizar — esta em 13px, fora da escala e abaixo do piso de corpo de 14px para tela de trabalho.
- **Usuário percebe:** O nome de cada item do menu fica um pouco maior e mais facil de bater o olho e achar, sem mudar nada de lugar.
- **Evidência:** src/components/navigation/NavItem.tsx:93 (+15 ocorrências)
- **Mudança:** text-[13px] -> text-sm (14px)
- **Arquivos:** src/components/navigation/NavItem.tsx
- **Aceite:** Nenhum item do menu abaixo de 14px; a altura da linha do item permanece entre 40 e 44px e o numero de linhas visiveis na sidebar nao cai.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E129 — Recuperar altura util da sidebar reduzindo o cromo fixo

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Ajuste
- **Problema:** Antes do primeiro item do menu a sidebar ja gastou 298px dos 768px de tela (39%): cabecalho de marca 64px, seletor de modo de visao 92px, padding 16px e rodape de 125px. Sobram ~470px para um menu que no modo gestao tem 53 linhas de primeiro nivel (8 itens diretos + 6 grupos + 2 de sistema + 37 de administracao), ou seja ~10 a 11 linhas visiveis de cada vez.
- **Usuário percebe:** Cabem mais itens do menu na tela de uma vez, com menos rolagem para achar o que procura.
- **Evidência:** src/components/organisms/AppSidebar.tsx:228-232 (cabecalho pt-4 + logo h-10), :247-303 (bloco do seletor), :308 (py-2), :349-417 (rodape p-3 com bloco de usuario e botao de sair) (+4 ocorrências)
- **Mudança:** cabecalho pt-4 pb-2 + logo h-10 w-10 -> pt-3 pb-2 + logo h-9 w-9; bloco do seletor mt-4 pb-3 -> mt-2 pb-2; rodape: fundir a linha de usuario e o botao 'Sair do sistema' numa linha so, de p-3 para p-2
- **Arquivos:** src/components/organisms/AppSidebar.tsx
- **Aceite:** Cromo fixo da sidebar <= 210px em 1366x768, com pelo menos 14 linhas de menu visiveis sem rolar; alvos clicaveis do rodape continuam >= 24x24px.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E130 — Dar nome acessivel aos botoes so-icone

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correcao
- **Problema:** 62 botoes cujo unico conteudo e um icone nao tem aria-label, title nem sr-only, entao leitor de tela anuncia so "botao".
- **Usuário percebe:** Quem usa leitor de tela passa a ouvir o que cada botão sem texto faz, em vez de ouvir apenas "botão".
- **Evidência:** src/components/analytics/ObjectionsLibrary.tsx:472, src/components/analytics/ObjectionsLibrary.tsx:480, src/components/analytics/ObjectionsLibrary.tsx:488, src/pages/Clientes.tsx:220, src/pages/Clientes.tsx:228, src/pages/Clientes.tsx:236, src/pages/Clientes.tsx:244, src/components/customer-success/CS360OrdersDialog.tsx:109, src/components/lead-scoring/LeadChurnAlertsPanel.tsx:57, src/components/shared/FilterPopover.tsx:55, src/components/icp/ICPConfigForm.tsx:103, src/components/win-loss/InsightAssignPopover.tsx:81 (+62 ocorrências)
- **Mudança:** <Button size="icon"><Trash2/></Button> -> <Button size="icon" aria-label="Excluir objecao"><Trash2 aria-hidden="true"/></Button>
- **Arquivos:** 37 em <Button size="icon"> (242 no total) + 25 em <button> nativo (178 no total); concentrados em src/components/analytics/ObjectionsLibrary.tsx (4), src/pages/Clientes.tsx (4), src/components/customer-success/CS360OrdersDialog.tsx (3), src/components/shared/FilterPopover.tsx (2), src/components/icp/ICPConfigForm.tsx (2)
- **Aceite:** node /tmp/claude-0/s/464369833477/scratchpad/icon-btn.mjs retorna "sem nome acessivel 0"; axe rule button-name sem violacao nas rotas do sweep
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E131 — Dar um h1 as 18 paginas que nao tem

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correcao
- **Problema:** 18 das 190 paginas nao expoem h1 em lugar nenhum da arvore: 5 comecam em h2/h3 no proprio arquivo e 13 delegam para componentes cujo maior titulo e h2, h3 ou h5 (2 nao tem heading nenhum).
- **Usuário percebe:** As 18 telas sem título passam a dizer de cara onde a pessoa está, e ficam mais fáceis de percorrer.
- **Evidência:** src/pages/CloserMetricsError.tsx:14 (h2), src/pages/SalesReportPage.tsx:127 (h2), src/pages/FollowUpInteligente.tsx:392 (h2), src/pages/ColdLeadsError.tsx:14 (h3), src/pages/VendedorDashboard.tsx:211 (h2), src/components/playbooks/PlaybooksManager.tsx:84 (h2, usado por src/pages/Playbooks.tsx:8), src/components/lead-scoring/LeadScoreExplainCard.tsx:202 (h5, maior titulo de src/pages/LeadScoring.tsx:5), src/pages/RaceArenaSDR.tsx:2 (nenhum heading), src/pages/RaceArenaCloser.tsx:2 (nenhum heading) (+18 ocorrências)
- **Mudança:** <h2 className="text-section-title">Playbooks de Vendas</h2> -> <h1 className="text-page-title">Playbooks de Vendas</h1> no topo da pagina
- **Arquivos:** src/pages/{CloserMetricsError,SalesReportPage,FollowUpInteligente,ColdLeadsError,VendedorDashboard,RaceArenaGarage,BICloser,MapaClientes,RaceArenaCloser,RaceArenaView,Playbooks,PricingIntelligenceHub,LeadScoring,Calendario,RaceArenaSDR,RevOpsHub,AccountDetail,PrevisaoDemanda}.tsx
- **Aceite:** node /tmp/claude-0/s/464369833477/scratchpad/h1res.mjs retorna 0 em ambas as listas
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E132 — Ligar <Label> ao campo com htmlFor/id

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Padronizacao
- **Problema:** 425 de 718 <Label> nao tem htmlFor; em 311 casos existe um <Label> visivel ao lado do campo mas sem vinculo programatico, entao o texto nao vira nome acessivel nem alvo de clique.
- **Usuário percebe:** Clicar no nome do campo já leva o cursor para ele, e quem usa leitor de tela ouve o que preencher em cada caixa.
- **Evidência:** src/components/reporting/ReportBuilder.tsx:125, src/components/reporting/ReportBuilder.tsx:134, src/components/reporting/ReportBuilder.tsx:143, src/components/reporting/EmbedTokenManagerDialog.tsx:102, src/components/reporting/ReportSchedulesPanel.tsx:298 (+425 ocorrências)
- **Mudança:** <Label>Nome</Label><Input value={x}/> -> <Label htmlFor="rel-nome">Nome</Label><Input id="rel-nome" value={x}/>
- **Arquivos:** src/pages/AccountBasedSelling.tsx (19), src/pages/AdminAlertasChurn.tsx (14), src/pages/ApprovalWorkflowsPage.tsx (11), src/components/cadences/CadenceStepRow.tsx (10), src/components/sales/cadence/CadenceOutcomeConfig.tsx (9)
- **Aceite:** node /tmp/claude-0/s/464369833477/scratchpad/lbl.mjs retorna "sem htmlFor 0"
- **Impacto:** A · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E133 — Tornar operaveis por teclado os cards e linhas com onClick

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correcao
- **Problema:** 23 de 27 elementos nao interativos (Card, div, span, TableRow) com onClick nao tem role, tabIndex nem onKeyDown — a acao so existe para quem usa mouse.
- **Usuário percebe:** Cards e linhas que só abriam no clique do mouse passam a abrir também pelo teclado, mais rápido no dia a dia.
- **Evidência:** src/components/territories/TerritoriesBoard.tsx:138, src/components/admin/connections/IntegrationHealthCard.tsx:286, src/components/admin/task-console/SquadManager.tsx:139, src/components/follow-up/FollowUpStatsGrid.tsx:47, src/components/revenue-intelligence/PipelineInspectionTable.tsx:87, src/components/revenue-intelligence/ForecastDealsTable.tsx:67, src/components/pipeline/DealCard.tsx:313, src/components/cadences/quote/QuoteCadenceCard.tsx:113 (+23 ocorrências)
- **Mudança:** <Card onClick={abrir}> -> <Card role="button" tabIndex={0} onClick={abrir} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && abrir()}>
- **Arquivos:** src/components/coaching/sessions/CoachingSessionPlanner.tsx (2), src/pages/WebhooksPage.tsx (2), src/components/pipeline/DealCard.tsx, src/components/revenue-intelligence/PipelineInspectionTable.tsx, src/components/cadences/CadenceCard.tsx
- **Aceite:** node /tmp/claude-0/s/464369833477/scratchpad/clickdiv.mjs retorna "sem role/tabIndex/onKeyDown: 0"
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E134 — Parar de ignorar color-contrast em 8 rotas do sweep

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Padronizacao
- **Problema:** 8 das 9 rotas autenticadas do sweep listam color-contrast em ignoreRules e 4 tambem svg-img-alt, entao nenhuma violacao de contraste do app autenticado e contada.
- **Usuário percebe:** Texto apagado demais volta a ser pego na checagem antes de ir ao ar, em vez de passar batido até o cliente ver.
- **Evidência:** tests/a11y/routes.ts:47 (dashboard-home), tests/a11y/routes.ts:54 (pipeline-kanban), tests/a11y/routes.ts:61 (clientes-list), tests/a11y/routes.ts:68 (playbooks), tests/a11y/routes.ts:75 (winloss-intelligence), tests/a11y/routes.ts:82 (bi-gestor), tests/a11y/routes.ts:89 (admin-conexoes), tests/a11y/routes.ts:96 (configuracoes) (+12 ocorrências)
- **Mudança:** ignoreRules: ['color-contrast', 'svg-img-alt'] -> ignoreRules: [] com as violacoes reais registradas no baseline
- **Arquivos:** tests/a11y/routes.ts
- **Aceite:** grep -c "color-contrast" tests/a11y/routes.ts retorna 0 e `npm run a11y:ratchet` passa com o novo baseline
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E135 — Remover da paleta os cinco atalhos que nao existem

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correcao
- **Problema:** A paleta de comandos exibe teclas de atalho ao lado dos itens: Cmd+D, Cmd+P, Cmd+V, Cmd+C e Cmd+T. Nenhuma dessas combinacoes tem tratador no app — as unicas registradas sao Escape, ArrowLeft, k, /, n, j, \ e ?. O painel de ajuda de atalhos ainda anuncia 'Alt + ←', que o proprio codigo documenta como removido.
- **Usuário percebe:** As teclas de atalho que o sistema mostra passam a funcionar de verdade; some a frustacao de apertar e nada acontecer.
- **Evidência:** src/components/command/CommandPalette.tsx:146 (⌘D), :236 (⌘P), :249 (⌘V), :262 (⌘C), :409 (⌘T) contra as teclas registradas em src/hooks/useGlobalKeyboardShortcuts.ts:41,49,61,69,74,82,92,100; 'Alt + ←' em src/components/keyboard/KeyboardShortcutsProvider.tsx:176 contra o comentario de src/components/navigation/BackButton.tsx:82-83 (+6 ocorrências)
- **Mudança:** 6 atalhos anunciados e inexistentes -> remover o <kbd> desses itens (ou registrar a tecla); manter so os que existem
- **Arquivos:** src/components/command/CommandPalette.tsx, src/components/keyboard/KeyboardShortcutsProvider.tsx
- **Aceite:** Toda tecla exibida na paleta e no painel de ajuda tem tratador correspondente; nenhuma tecla anunciada sem efeito.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E136 — Cadastrar Agenda, Calendário e Follow-up nos mapas de título de página

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correcao
- **Problema:** O mapa de rotas do cabeçalho móvel (routeInfoMap) não tem /agenda, /calendario nem /follow-up, e o fallback é { title: 'PROMO CHAMPIONS' } (src/hooks/useMobileNavigation.ts:71-72). O mapa do cabeçalho de desktop (PAGE_TITLES) não tem /agenda nem /follow-up, então nessas rotas o chip de título fica sem texto. /calendario ainda não tem nenhum h1 no corpo: o único título é um CardTitle a 14px.
- **Usuário percebe:** Nessas três telas o cabeçalho diz o nome da página em vez de 'PROMO CHAMPIONS', então a pessoa sabe onde está quando volta ao celular depois de uma ligação.
- **Evidência:** src/hooks/useMobileNavigation.ts:10 (+6 ocorrências)
- **Mudança:** routeInfoMap sem /agenda, /calendario e /follow-up e PAGE_TITLES sem /agenda e /follow-up -> as cinco entradas acrescentadas, mais um h1 text-page-title em /calendario
- **Arquivos:** src/hooks/useMobileNavigation.ts:10-47 · src/components/organisms/DesktopTopBar.tsx:38-69 · src/pages/Calendario.tsx:16-18
- **Aceite:** Em 375x812 o cabeçalho das três rotas mostra o nome da página; em 1366 o chip de título aparece preenchido em /agenda e /follow-up; /calendario tem um h1 visível.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E137 — Guardar periodo e aba na URL para o voltar funcionar

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correcao
- **Problema:** Nenhuma das cinco telas do cluster usa useSearchParams: periodo e filtros vivem em useState (Index.tsx:114, SDRDashboard.tsx:79-82, CloserDashboard.tsx:40) e as abas internas de inteligencia sao nao-controladas (defaultValue="cockpit"). Entao: trocar para 'trimestre', abrir um detalhe e voltar devolve 'mes'; recarregar perde tudo; e nao da para mandar um link do painel no periodo certo para o gestor.
- **Usuário percebe:** Depois de escolher o periodo e abrir um detalhe, voltar traz a tela como ela estava; e da para mandar o link do painel ja no periodo certo para outra pessoa.
- **Evidência:** src/pages/Index.tsx:114 (+4 ocorrências)
- **Mudança:** useState<KPIPeriod>('current_month') (Index.tsx:114), useState<PeriodFilter>('month') (SDRDashboard.tsx:79, CloserDashboard.tsx:40) e <Tabs defaultValue="cockpit"> (IntelligenceModule.tsx:20) -> ler e escrever em useSearchParams ('periodo', 'aba'), com o valor atual como padrao
- **Arquivos:** src/pages/Index.tsx, src/pages/SDRDashboard.tsx, src/pages/CloserDashboard.tsx, src/components/dashboard/modules/IntelligenceModule.tsx
- **Aceite:** Trocar periodo ou aba muda a URL; recarregar e voltar preservam a escolha; colar a URL em outra aba abre no mesmo periodo e na mesma aba.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

## Onda 9 Responsivo, textos e formatos — 9 etapas

### E138 — Subir para 12px os textos de apoio abaixo do piso

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Padronizacao
- **Problema:** O cluster tem 57 usos de tamanhos fixos abaixo de 12px (47 de text-[10px], 5 de text-[9px], 4 de text-[8px], 1 de text-[11px]), varios deles em informacao financeira: data e base de calculo da comissao, selos de status e de provisao, legendas de cenario e rotulos de KPI.
- **Usuário percebe:** Quem passa o dia na tela consegue ler data, base de calculo e status da comissao sem aproximar do monitor.
- **Evidência:** src/pages/Comissoes.tsx:97 (+57 ocorrências)
- **Mudança:** text-[8px]/[9px]/[10px]/[11px] -> text-xs (12px) como piso, reservando tracking-widest para selos curtos
- **Arquivos:** src/pages/Comissoes.tsx, src/pages/Metas.tsx, src/pages/MetasAtividades.tsx, src/pages/ApprovalWorkflowsPage.tsx, src/components/forecast/RevenueForecastHub.tsx, src/components/forecast/ScenarioCard.tsx, src/components/analytics/WeightedForecastDashboard.tsx, src/components/roi/ROIRankingList.tsx
- **Aceite:** Varredura por text-[8px], text-[9px], text-[10px] e text-[11px] nos arquivos do cluster retorna zero ocorrencia.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E139 — Padronizar o dinheiro do formulário para R$ 1.234,56

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Padronizacao
- **Problema:** No diálogo de criação, seis valores monetários usam `.toLocaleString()` sem locale e sem casas decimais fixas, e o prefixo é o código da moeda (`form.currency` = 'BRL'/'USD'). O resultado é 'BRL 1.234,5' no mesmo fluxo em que o cartão e o detalhe já mostram 'R$ 1.234,56' via `formatBRL(..., {decimals: 2})`.
- **Usuário percebe:** O valor da proposta aparece com centavos completos e com R$, igual ao que aparece depois na lista e no PDF — hoje o total no formulário pode mostrar um centavo a menos que o orçamento gravado.
- **Evidência:** src/pages/Orcamentos.tsx:554 (+8 ocorrências)
- **Mudança:** de `{form.currency} {valor.toLocaleString()}` -> para `formatBRL(valor, { decimals: 2 })` (lib/money.ts, ponto único do projeto) nas linhas 554, 567, 586, 594, 625 e 685
- **Arquivos:** src/pages/Orcamentos.tsx
- **Aceite:** Nenhum `.toLocaleString()` sem argumentos resta em Orcamentos.tsx; subtotal, descontos e total final exibem sempre 2 casas decimais com prefixo R$.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E140 — Corrigir os rotulos fixos do segundo medidor do SDR

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Correcao
- **Problema:** O /sdr usa o mesmo componente duas vezes lado a lado. O segundo recebe a taxa de qualificacao, mas os textos internos do componente sao fixos e continuam descrevendo a primeira metrica: 'SDR Operational Telemetry', 'METRIC: SCHEDULING_RATE' e o card de apoio 'Confirmed' (que na verdade mostra leads qualificados). Resultado: dois medidores visualmente identicos, com numeros diferentes, e o segundo se identifica como sendo o primeiro.
- **Usuário percebe:** Os dois medidores passam a dizer o que realmente medem; o SDR deixa de ler 'reunioes confirmadas' onde o numero e de leads qualificados.
- **Evidência:** src/components/sdr/SchedulingRateGauge.tsx:138 (+4 ocorrências)
- **Mudança:** Transformar os textos fixos em props: 'METRIC: SCHEDULING_RATE' (linha 138), 'SDR Operational Telemetry' (linha 124) e 'Confirmed' (linha 236) -> props metricaId/subtitulo/rotuloSecundario, passadas pelo SDRDashboard.tsx:288-298 como 'Taxa de qualificacao' e 'Leads qualificados'
- **Arquivos:** src/components/sdr/SchedulingRateGauge.tsx, src/pages/SDRDashboard.tsx
- **Aceite:** O segundo medidor nao exibe nenhuma string que cite agendamento ou 'Confirmed'; cada medidor tem titulo, subtitulo e rotulo secundario coerentes com o numero que exibe.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E141 — Traduzir os rotulos de interface que estao em ingles

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Padronizacao
- **Problema:** As telas de entrada misturam 33 textos em ingles tecnico com o restante em pt-BR, inclusive em botoes e titulos de bloco: 'Export HUD', 'Compiling...', 'Cyber Mode', 'Standard Mode', 'Session Established', 'Performance HUD', 'Target Conversion', 'Qualification Efficiency', 'SDR Operational Telemetry', 'CORE_METRIC', 'Leads Flow', 'Confirmed', 'Efficiency Index', 'Critical/Optimal/Apex', 'SUPREME PERFORMANCE', 'CRITICAL FAILURE', 'Prospecting Funnel', 'Active Sync', 'Analyzing Funnel...', '94% CONFIDENCE', alem das frases motivacionais 'SYSTEM STATUS: PEAK PERFORMANCE REQUIRED', 'FOCUS PROTOCOL: ACTIVE', 'TARGET ACQUISITION: META STRIKE' e do nome padrao 'Operator' quando o vendedor nao tem nome cadastrado.
- **Usuário percebe:** O SDR e o closer leem os botoes e titulos na propria lingua: 'Exportar relatorio' em vez de 'Export HUD', 'Taxa de agendamento' em vez de 'Target Conversion'. Ninguem precisa adivinhar o que o controle faz.
- **Evidência:** src/components/dashboard/DashboardHeader.tsx:182 (+33 ocorrências)
- **Mudança:** 'Export HUD'/'Compiling...' -> 'Exportar relatorio'/'Gerando...'; 'Cyber Mode'/'Standard Mode' -> 'Visual destacado'/'Visual sobrio'; 'Session Established' -> remover; 'Performance HUD' -> 'Performance'; 'Target Conversion' -> 'Taxa de agendamento'; 'Qualification Efficiency' -> 'Taxa de qualificacao'; 'Leads Flow'/'Confirmed' -> 'Leads'/'Reunioes confirmadas'; 'Prospecting Funnel'/'Active Sync'/'Analyzing Funnel...' -> 'Funil de prospeccao'/'Atualizado'/'Carregando funil...'; firstName fallback 'Operator' -> 'vendedor'
- **Arquivos:** src/components/dashboard/DashboardHeader.tsx, src/components/dashboard/FuturisticSpeedometerDashboard.tsx, src/components/dashboard/StatCard.tsx, src/components/sdr/SchedulingRateGauge.tsx, src/components/sdr/ProspectingFunnel.tsx, src/pages/SDRDashboard.tsx
- **Aceite:** Nenhum texto visivel em ingles nas rotas do cluster A; botoes comecam por verbo em pt-BR; um grep por 'HUD|Mode|Sync|CONFIDENCE|Telemetry' nos arquivos tocados volta zero em strings de interface.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E142 — Subir os campos do formulário de atividade para 16px no celular

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Correcao
- **Problema:** O formulário de registro usa text-xs (12px) em 7 campos de texto e 2 comboboxes, e 4 deles têm altura h-8 (32px). Abaixo de 16px o iOS dá zoom automático ao focar o campo e desenquadra a tela; 32px também está abaixo do alvo de toque de 44px.
- **Usuário percebe:** No celular, tocar num campo do registro de atividade deixa de dar aquele zoom que joga a tela para o lado, e o campo fica grande o bastante para acertar com o dedo.
- **Evidência:** src/components/activities/ActivityLogForm.tsx:418 (+9 ocorrências)
- **Mudança:** h-8/h-9 + text-xs (32-36px de altura, fonte 12px) -> text-base md:text-xs e h-11 md:h-9 (44px no celular, 36px no desktop)
- **Arquivos:** src/components/activities/ActivityLogForm.tsx:418,436,454,472,543,609,682,704,764
- **Aceite:** Em 375x812 nenhum campo de entrada do formulário tem fonte abaixo de 16px nem altura abaixo de 44px; em 1366 a densidade atual é mantida.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E143 — Alinhar o campo de desconto com os demais campos

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Padronizacao
- **Problema:** O campo 'Desconto Estratégico' é o único fora do padrão do formulário: `h-8` (32px) contra `h-10` (40px) de todos os outros campos da primitiva Input, rótulo em `text-xs` (12px) contra os 14px dos demais `<Label>`, e um ícone `DollarSign` de 12px (abaixo dos 16-20px do piso) posicionado em `top-1.5` dentro de uma caixa de 32px — o centro do ícone cai a 12px do topo quando deveria cair a 16px, ficando 4px acima do eixo. O ícone é ainda o cifrão norte-americano num campo em reais.
- **Usuário percebe:** O campo de desconto fica do mesmo tamanho dos outros campos e com o símbolo certo de real, centralizado.
- **Evidência:** src/pages/Orcamentos.tsx:606 (+1 ocorrências)
- **Mudança:** de `<DollarSign className="absolute left-2 top-1.5 h-3 w-3" />` + `<Input className="w-32 h-8 text-right pl-6">` -> para prefixo textual 'R$' em `text-sm` centralizado (`top-1/2 -translate-y-1/2`) e `<Input className="w-36 h-10 text-right pl-9 tabular-nums">`, com o rótulo voltando ao `<Label>` padrão de 14px
- **Arquivos:** src/pages/Orcamentos.tsx
- **Aceite:** O campo de desconto tem 40px de altura como os demais, prefixo R$ centralizado verticalmente e rótulo de 14px.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E144 — Escolher um nome unico para negocio no modulo de pipeline

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Padronizacao
- **Problema:** O mesmo registro aparece como 'Deal' (41 ocorrencias em texto de interface), 'Negocio' (3) e 'Oportunidade' (3), as tres dentro do modulo pipeline: o painel de risco diz 'Deals em Risco', a timeline do mesmo card diz 'Negocio ganho' e o proprio card diz 'Oportunidade:'.
- **Usuário percebe:** O mesmo registro deixa de ter três nomes diferentes na tela e a equipe para de discutir se Deal e Negócio são a mesma coisa.
- **Evidência:** src/components/pipeline/AtRiskDealsPanel.tsx:65, src/components/pipeline/DealTimeline.tsx:197, src/components/pipeline/DealCard.tsx:391, src/components/pipeline/InactivityPanel.tsx:47, src/components/revops/RevOpsHub.tsx:202 (+47 ocorrências)
- **Mudança:** Deal/Deals em texto visivel -> Negocio/Negocios (ou Oportunidade, mas um so), mantendo 'deal' apenas em nomes de codigo
- **Arquivos:** src/components/pipeline/*, src/components/revops/RevOpsHub.tsx, src/components/revenue-intelligence/ForecastDealsTable.tsx, src/components/win-loss/RiskCompareModal.tsx, src/components/coaching/CoachingIntelligenceHub.tsx
- **Aceite:** grep -rnoE ">[^<>{}]_\bDeals?\b[^<>{}]_<" src --include=*.tsx | grep -v test | wc -l retorna 0
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E145 — Adicionar locale ptBR aos format de mes que alimentam graficos de BI

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Correcao
- **Problema:** 4 chamadas de date-fns format com token de mes nao recebem { locale: ptBR }, entao o eixo dos graficos de receita mostra Jan/Feb/Mar em ingles; 331 das demais chamadas ja passam o locale.
- **Usuário percebe:** O gráfico de receita mostra Jan, Fev, Mar em português, em vez de misturar meses em inglês.
- **Evidência:** src/utils/bi-helpers.ts:153, src/utils/bi-helpers.ts:169, src/hooks/bi/useBICloserTransformers.ts:94, src/hooks/useLeadSourceAnalysis.ts:245 (+4 ocorrências)
- **Mudança:** format(parseISO(sale.created_at), 'MMM/yy') -> format(parseISO(sale.created_at), 'MMM/yy', { locale: ptBR })
- **Arquivos:** src/utils/bi-helpers.ts, src/hooks/bi/useBICloserTransformers.ts, src/hooks/useLeadSourceAnalysis.ts
- **Aceite:** grep -rnE "format\([^)]_'[^']_(MMM|EEE)[^']_'\)" src --include=_.ts --include=*.tsx | grep -v ptBR | wc -l retorna 0
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E146 — Padronizar valor do negocio: precisao no card e formato no campo de edicao

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Padronizacao
- **Problema:** O card mostra o valor com formatBRLCompact (DealCard.tsx:347), que arredonda para 1 casa ('R$ 12,5 mil'), enquanto o campo de edicao carrega deal.amount.toString() cru, sem mascara, num input w-20 com text-[11px] (DealCard.tsx:320-327). O total da coluna tambem usa compacto (PipelineColumn.tsx:144) e nao ha nenhum tabular-nums no cluster (0 ocorrencias), entao os valores empilhados na coluna nao alinham.
- **Usuário percebe:** O card diz 'R$ 12,5 mil', mas ao clicar para corrigir aparece '12480' sem pontuacao; e os valores de uma mesma coluna ficam desalinhados entre si.
- **Evidência:** src/components/pipeline/DealCard.tsx:347 (+3 ocorrências)
- **Mudança:** formatBRLCompact no card + input cru 80px -> formatBRL com tabular-nums no card e campo com mascara pt-BR (R$ 1.234,56) e largura minima de 112px
- **Arquivos:** src/components/pipeline/DealCard.tsx, src/components/pipeline/PipelineColumn.tsx
- **Aceite:** O valor exibido e o valor carregado no campo coincidem na mesma formatacao pt-BR; valores da coluna alinham na virgula.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

## Onda 10 Blindagem — 4 etapas

### E147 — Barrar cor crua e hex literal com regra de lint

- **Onda:** 10 Blindagem
- **Tipo:** Padronizacao
- **Problema:** Nada impede hoje que uma tela nova volte a usar bg-emerald-500 ou #0ea5e9: a paleta crua reaparece a cada PR.
- **Usuário percebe:** As cores param de voltar a destoar a cada tela nova que a equipe entrega.
- **Evidência:** eslint.config.js:1, src/index.css:106-110 (+2954 ocorrências)
- **Mudança:** sem regra -> regra no-restricted-syntax em eslint.config.js barrando className com (bg|text|border|ring|from|to|via)-(slate|gray|zinc|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]+ e literais #RRGGBB/rgba()/hsl() em .tsx
- **Arquivos:** eslint.config.js
- **Aceite:** npm run lint falha ao adicionar bg-blue-500 num .tsx de teste e passa com bg-primary
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E034, E035
- **Status:** [ ]

### E148 — Barrar tamanho de texto fora da escala com regra de lint

- **Onda:** 10 Blindagem
- **Tipo:** Padronizacao
- **Problema:** Nada impede que volte text-[10px] ou text-6xl numa tela de trabalho: a escala se solta de novo a cada entrega.
- **Usuário percebe:** Letra miuda e titulo gigante param de reaparecer nas telas novas.
- **Evidência:** eslint.config.js:1, src/index.css:2490-2570 (+3097 ocorrências)
- **Mudança:** sem regra -> regra de lint barrando text-\[Npx\] fora de 12-30px e text-(4xl|5xl|6xl|7xl|8xl|9xl) fora dos arquivos de vitrine listados
- **Arquivos:** eslint.config.js
- **Aceite:** npm run lint falha com text-[10px] e com text-5xl em src/pages/, e passa em src/components/auth/AuthBrandPanel.tsx
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E007, E046
- **Status:** [ ]

### E149 — Barrar espacamento fora da grade de 4px com regra de lint

- **Onda:** 10 Blindagem
- **Tipo:** Padronizacao
- **Problema:** Os meio-passos 0.5/1.5/2.5/3.5 voltam sozinhos: sao 2.039 usos hoje e nada impede o 2.040.
- **Usuário percebe:** Os espacos entre os blocos param de sair tortos nas telas novas.
- **Evidência:** eslint.config.js:1 (+2389 ocorrências)
- **Mudança:** sem regra -> regra de lint barrando (p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|space-x|space-y)-(0\.5|1\.5|2\.5|3\.5|5|7|9|10|11|14|20) em className
- **Arquivos:** eslint.config.js
- **Aceite:** npm run lint falha com gap-1.5 e passa com gap-2
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** E041
- **Status:** [ ]

### E150 — Publicar a pagina de referencia do design system em /docs

- **Onda:** 10 Blindagem
- **Tipo:** Padronizacao
- **Problema:** Os tokens existem em src/index.css mas ninguem os ve: 10 dos 18 papeis de texto, os 9 niveis de z-index e os 5 espacamentos nomeados tem zero uso porque nao ha onde consultar.
- **Usuário percebe:** Quem entra no time ve numa tela so como o sistema deve parecer, e para de inventar tamanho e cor.
- **Evidência:** src/pages/Docs.tsx:1, src/index.css:2490-2570, src/index.css:2095-2103 (+1 ocorrências)
- **Mudança:** rota /docs sem referencia visual -> secao Design System com os 8 papeis de texto, a paleta semantica nos dois temas com a razao de contraste de cada par, os 8 degraus de espacamento, os 4 raios, as 3 sombras, os 9 z-index e as alturas de botao e campo, cada um renderizado com o token real
- **Arquivos:** src/pages/Docs.tsx
- **Aceite:** abrir /docs e ver os 8 papeis de texto renderizados com o nome do token ao lado, e trocar o tema reflete na pagina
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** E031, E033
- **Status:** [ ]

---

## Backlog além das 150 — 211 títulos

Achados reais, com evidência, que ficaram de fora por impacto menor. Entram numa próxima rodada sem precisar reauditar.

**1 Quebras de design** (28)

- Subir os 185 fontSize inline abaixo de 12px nos gráficos
- Empilhar as ações do cartão de lead no celular
- Dar largura mínima às células do calendário no celular
- Cortar titulos de card com nome dinamico
- Alinhar o padding do topo fixo com o das paginas
- Criar um cabecalho de pagina compartilhado
- Adotar a escala nomeada de z-index, hoje com zero usos
- Alinhar numero a direita nas tabelas
- Aplicar tabular-nums nos numeros que entram animados
- Remover o selo de confianca fixo e invisivel do card heroi
- Travar largura das colunas de tabela para o texto nao esticar a grade
- Tornar rolaveis as 7 barras de abas que estouram
- Parar de sobrescrever o tamanho do titulo de secao
- Tirar da grade de 4px os 684 icones em meio passo (h-3.5, h-2.5, h-1.5)
- Resolver o conflito de tamanho nos rotulos de KPI de comissoes
- Alinhar campo e botao nas 4 linhas flex com alturas diferentes
- Pôr o cadastro de fornecedor em uma coluna com mascara pt-BR
- Trocar as duas tabelas cruas de Estoque pelo componente de tabela do projeto
- Limpar a chamada que aplica icon-container-primary e redeclara o que o utilitario ja faz
- Remover os 73 !important do CSS e corrigir a especificidade na origem
- Corrigir as classes conflitantes dos titulos de KPI em Fornecedores
- Alinhar os valores das listas do rodape do vendedor com tabular-nums
- Remover a variante de breakpoint vazia no titulo do vendedor
- Igualar o tamanho dos titulos de card na tela do pedido
- Reduzir os 18 niveis de z-index para uma escala
- Normalizar os 18 valores de z-index usados nos overlays
- Dar rolagem horizontal as 3 tabelas cruas que nao tem
- Remover as escalas de token declaradas e nunca lidas em src/index.css

**2 Fundação** (19)

- Fixar uma unica cor-token para o anel de foco
- Unificar o respiro do CardHeader em um unico valor
- Fechar a escala de larguras de borda em 1, 2 e 4px
- Tokenizar os 189 tracking arbitrários
- Trocar as 10 cores de grafico hardcoded por chart-1..chart-5 nos paineis de BI
- Tirar os raios e paddings cravados em JS dos graficos
- Trocar os 19 literais rgba(255,255,255,...) por hsl(var(--foreground) / ...)
- Remover as variaveis cruas --status-success/warning/info, segunda fonte de verdade dos estados
- Reduzir a escala de raios de 8 niveis para 3 + full
- Reduzir os degraus de alfa de cor de 21 para 4
- Reduzir os niveis de sombra de 11 para 3 e tirar shadow-2xl de telas de trabalho
- Resolver os 10 tokens tipográficos com zero uso
- Eliminar os 295 style inline estaticos, convertendo para classes de token
- Padronizar anel local nos 108 arquivos com <button> nativo
- Consolidar os 127 hex distintos do modulo race em tokens --race-*
- Trocar as opacidades arbitrarias por degraus da escala
- Normalizar os raios arbitrarios para a escala
- Remover os aliases de cor gold/silver/bronze, duplicatas quase nao usadas de rank-*
- Remover o bloco duplicado de prefers-reduced-motion no index.css

**3 Fontes e proporções globais** (26)

- Corrigir os tokens do próprio sistema que codificam 10px
- Elevar a fonte dos campos para 16px no mobile e eliminar o zoom do iOS
- Usar icon-container nas 141 caixas de icone feitas a mao
- Subir os textos abaixo de 12px para o piso de leitura
- Igualar o tamanho dos números de KPI entre os painéis do cluster
- Subir os 2.836 textos arbitrários abaixo de 12px para o piso
- Trocar o texto da coluna vazia por uma acao
- Juntar os dois cards de excecao comercial em um so
- Substituir o UUID do ultimo nivel do caminho por um rotulo legivel
- Corrigir o ponto em que o Pipeline vira grade
- Declarar a escala tipográfica em tailwind.config.ts
- Traduzir os rotulos em ingles das telas financeiras
- Substituir emoji por icone lucide nos 219 campos de icone de dados
- Padronizar a escala de botao das barras do funil
- Reduzir a caixa vazia do Power Dialer e corrigir a data com maiuscula errada
- Traduzir os 45 titulos de menu que carregam palavra em ingles
- Baixar os 18 ScrollArea de 500px ou mais que nao cabem em 768px
- Dar contraste ao prefixo R$ dos cards de cenario e KPI
- Formatar o valor heroi do vendedor com o formatador unico de moeda
- Aumentar o alvo do seletor de horizonte do forecast
- Alinhar h2 e h3 à faixa de 16-18px do título de seção
- Encurtar a cadeia responsiva de 5 breakpoints do StatCard
- Reduzir font-black, que hoje é o peso mais usado do sistema
- Substituir os 3 leading arbitrários por degraus nomeados
- Alinhar os numeros dos cards compactos com fonte tabular
- Transformar a marca d'agua decorativa num utilitario unico

**4 Componentes base** (44)

- Dar estado de foco as 6 primitivas que nao tem nenhum
- Renderizar erro por campo em Orcamentos.tsx
- Alinhar a largura do esqueleto da sidebar com a sidebar real
- Fixar um tamanho por icone: o mesmo glifo aparece em ate 11 tamanhos
- Mostrar spinner nos botoes que so ficam desabilitados
- Remover os overrides de cor/altura/padding em <Button className>
- Migrar os modais proprios com fixed inset-0 para Dialog/Sheet
- Elevar os 66 botoes h-6 e h-5 ao minimo de alvo de toque
- Anunciar carregamento para leitor de tela
- Trocar os 62 title= nativos pelo componente Tooltip
- Trocar os 51 medidores de progresso manuais por <Progress>
- Resolver os sinonimos de icone para o mesmo significado
- Devolver indicador de foco onde outline-none nao tem substituto
- Colapsar para uma coluna os 16 formularios em grid-cols-2+
- Reduzir as 11 alturas de botao aplicadas a mao para a escala de variantes
- Unificar as 11 alturas de campo em torno do h-10 do componente
- Substituir os 180 card shells manuais por <Card>
- Declarar scope nas celulas de cabecalho de tabela
- Migrar as 21 tabelas de dados cruas para ui/table
- Trocar os 12 <select>/<textarea> crus pelos componentes de ui/
- Elevar o contraste dos tokens de gamificacao xp e streak
- Trazer as transicoes de interface para a faixa de 150-250ms
- Elevar o badge pequeno de 10px para 12px
- Unificar os 7 StatCard/KPI card duplicados num unico componente
- Trocar focus: por focus-visible: nas primitivas de overlay
- Criar mascaras de entrada pt-BR para CNPJ, CPF, CEP, telefone e moeda
- Dar nome acessivel e mais altura a paleta de comandos
- Dar DialogTitle aos 2 dialogs sem titulo
- Aumentar o alvo do botao de fechar dos modais
- Reduzir o vocabulario de 323 icones distintos, 87 deles usados uma unica vez
- Criar um Spinner unico para os 258 animate-spin com 13 tamanhos diferentes
- Eliminar a segunda convencao de dimensionamento (size-N) e a terceira (width/height)
- Separar as variantes de Badge que hoje renderizam cor identica
- Quebrar os 58 arquivos .tsx acima de 500 linhas em componentes compartilhados
- Marcar campo obrigatorio tambem para leitor de tela (aria-required)
- Trocar os 39 <button> crus estilizados por <Button>
- Consolidar os 11 EmptyState e aproveitar o generico que esta orfao
- Unificar o indicador de posicao 1/2/3 do ranking, hoje em 3 linguagens diferentes
- Padronizar os 646 emoji pictograficos renderizados em texto de interface
- Podar as 5 variants mortas do Card (15 declaradas, 93% dos usos sem variant)
- Remover os 9 strokeWidth manuais concentrados em src/components/race
- Remover ou aplicar a escala de spacing de componente, hoje morta e circular
- Encurtar o texto de ajuda do campo de busca da paleta
- Eliminar os mapas locais de tamanho de icone em 10 arquivos

**6 Demais telas** (5)

- Reduzir para 20px o icone ao lado do nome da conta
- Completar ou remover o tema .cyber-mode, que cobre 9 de 65 tokens de cor
- Declarar proporcao nas 7 imagens remotas
- Remover a classe de sombra inexistente shadow-elegant
- Remover o texto solto de dentro do Helmet

**7 Estados e retorno** (29)

- Avisar quando mover um cliente de estagio falhar
- Resolver os dois itens da paleta que nao fazem nada
- Tratar erro e conta inexistente no detalhe da conta
- Confirmar sucesso ou falha ao gravar o snapshot de forecast
- Pedir confirmação antes de cancelar cadências em lote
- Confirmar o salvamento do fornecedor antes de fechar o dialogo
- Dar feedback de erro aos 34 hooks de mutacao sem toast
- Acentuar os textos visiveis da tela de alcada de desconto
- Exigir confirmacao nos 8 deletes que apagam direto
- Substituir a tela em branco do forecast por estado de erro
- Dar estado de carregando e de erro aos blocos de altura fixa
- Mostrar o nome da etapa, e nao o identificador, no aviso de movimentacao
- Separar lista vazia de busca sem resultado em Clientes
- Fazer o estado vazio refletir o filtro e oferecer a saída
- Traduzir a mensagem do banco antes de mostrar no toast
- Expor isError nos hooks de dados
- Tratar lista vazia nas listas de dados que renderizam nada
- Consolidar os estados vazios num unico componente
- Adotar QueryErrorState nas buscas que hoje ignoram erro
- Confirmar por toast as escritas que hoje salvam em silencio
- Remover outline-none solto dos controles proprios
- Mostrar quantos filtros estao ativos no botao Filtros
- Explicar no proprio botao por que o pedido de excecao esta bloqueado
- Estabilizar o destaque da coluna durante o arraste de clientes
- Marcar como obrigatorio o motivo da excecao e dizer como corrigir
- Trocar texto de carregamento e skeleton artesanal por <Skeleton>
- Trocar o fallback 'Tente novamente' por uma instrucao concreta
- Tirar emoji do titulo de confirmacao e dos avisos de decisao
- Trocar o unico window.confirm por AlertDialog

**8 Navegação e acessibilidade** (39)

- Levar o filtro e a aba da lista de pedidos para a URL
- Trazer as acoes do pedido para o topo da tela
- Dar rolagem propria e cabecalho fixo a coluna do funil
- Corrigir o texto branco sobre fundo branco nos botões de template
- Criar um unico shell de pagina em vez de 25 variacoes
- Dar rotulo aos 45 campos que hoje so tem placeholder
- Dar nome a pagina nas 93 rotas de nivel 1 sem chip de titulo
- Trocar o slug cru por nome legivel nas migalhas de nivel 2+
- Destravar os 67 usos de paleta crua presos em um unico tema
- Dar rotulo acessivel aos indicadores que comunicam estado so por cor
- Ligar os rótulos aos campos e marcar o que é obrigatório na Agenda
- Corrigir 'Alcada de desconto' e tirar o emoji dos rotulos do menu
- Rotular os 228 campos que nao tem rotulo nenhum
- Expandir o baseline de a11y das 2 rotas medidas para as 11 declaradas
- Unificar os tres dicionarios de nome de pagina
- Tirar os controles de dentro do cartão-botão de cadência
- Guardar os 11 pontos de confete sob prefers-reduced-motion
- Elevar a 12px os textos miudos da casca de navegacao do detalhe
- Levar os alvos de toque menores que 44px ao mínimo no celular
- Quebrar os grupos de menu acima de 15 itens
- Cadastrar rotulo das secoes do cluster no mapa da trilha
- Levar o filtro de situação para a URL
- Tirar a aparencia de botao dos icones de e-mail e telefone
- Unificar o controle de voltar das tres telas de detalhe
- Aumentar o alvo clicavel dos botoes de periodo do painel de performance
- Dar contraste e alvo de clique ao separador da trilha
- Avisar quando o link antigo de venda cair na lista
- Dar nome acessivel ao botao de atualizar o forecast
- Subir o contraste da linha de autoria do cartão
- Aumentar o alvo da caixa de seleção do cartão
- Corrigir o separador do breadcrumb: 1,7:1 de contraste e alvo de 16px
- Revelar as acoes da notificacao tambem no foco de teclado
- Respeitar a preferencia de menos animacao nas animacoes infinitas
- Fechar os pulos de nivel de titulo (h1 -> h3)
- Dar alternativa textual aos medidores e cards de KPI
- Traduzir o primeiro item da trilha para 'Inicio'
- Corrigir o rotulo do botao de tema, que anuncia sempre a mesma coisa
- Trocar 'Home' por 'Início' na primeira migalha
- Revisar o alt vazio da miniatura de arte no inbound de design

**9 Responsivo, textos e formatos** (21)

- Traduzir os atalhos de desfecho que imprimem o valor cru em inglês
- Unificar os três controles de WhatsApp do cartão de follow-up
- Elevar as fontes abaixo de 12px nas telas da rotina diária
- Dizer qual tarefa o botão Reagendar vai mexer
- Substituir os R$ montados a mao pelo formatBRL/formatBRLCompact canonicos
- Tirar os selos fixos do card de cliente
- Formatar percentual com virgula decimal em vez de ponto
- Padronizar a abreviacao de milhar em pt-BR (mil) no lugar do k ingles
- Usar os breakpoints xl e 2xl ou assumir que o app para em 1280px
- Fixar uma convencao de capitalizacao para titulos e rotulos
- Chamar o cliente de Cliente tambem na tela de Account-Based Selling
- Usar virgula decimal nos percentuais e nas horas
- Unificar a abreviacao de valores em portugues
- Traduzir os placeholders em ingles da tela de Estoque
- Traduzir o status cru do pedido ja decidido na fila de desconto
- Encurtar o rótulo do botão de registrar aprovação
- Mostrar o percentual de desconto com uma casa decimal
- Unificar os 10 formatadores locais de percentual em um util central
- Remover emoji do titulo de pagina
- Traduzir 'Buying Committee' no detalhe da conta
- Corrigir a cedilha em Alcada de desconto

---

## Propostas além do refinamento — 55 títulos

Mexem em estrutura de tela, fluxo ou identidade. **Não entram nas 150** e dependem de decisão do dono.

- Virtualizar as colunas do funil (lista virtual por etapa) em vez de renderizar todos os cards
- Abrir o detalhe do negocio ao clicar no card, hoje o clique no card nao leva a lugar nenhum
- Unificar /pipeline e /kanban-clientes num unico quadro com seletor de visao
- Mover o painel lateral de Risco/SLA/Inativos para uma gaveta sobreposta, liberando a largura toda para as colunas
- Trocar o arraste nativo do kanban de clientes pelo mesmo dnd-kit do funil
- Densidade configuravel do card (compacto/completo) salva por usuario
- Transformar /clientes de grade de cards em tabela densa com colunas ordenaveis (hoje sao 4 cards por fileira em 1366x768)
- Transformar /vendas de cards HUD empilhados em tabela de negocios com colunas configuraveis
- Unificar /estoque e /produtos numa unica tela de catalogo com aba de estoque, eliminando a duplicacao de SKU e quantidade
- Separar as 3 abas de /estoque em rotas proprias, para que inventario, previsao e movimentacoes tenham URL e filtro proprios
- Dar acoes por linha a /fornecedores (editar, desativar, ver pedidos) com um menu de linha padronizado para todas as tabelas do CRM
- Criar um componente unico DataTable do projeto (cabecalho fixo, ordenacao, estado vazio, paginacao, selecao) e migrar as 91 telas que hoje montam tabela a mao
- Adotar virtualizacao nas listas longas (/estoque, /vendedores) em vez de paginacao por pagina
- Mover a busca das listas para a barra global da casca (DesktopTopBar), com escopo pela rota atual
- Acrescentar visao mobile dedicada para as tabelas (cartao por registro) em vez de rolagem horizontal em 375x812
- Revisar a identidade verbal do sistema: hoje convivem tom militar ('Logistics Command', 'Tactical Log', 'Deploy Movement') e tom comercial neutro nas demais telas
- Criar tela propria de detalhe da venda em /vendas/:id
- Unificar a linha do tempo de status e o quadro de trilhas do pedido em uma visao unica
- Organizar o painel do vendedor em abas (Resultado, Metas, Coaching, Telemetria)
- Criar um cabecalho de detalhe unico (titulo, status, acoes) compartilhado pelas telas de detalhe
- Tornar as linhas de Vendas Recentes e Tarefas Pendentes clicaveis para a venda correspondente
- Expor no detalhe da conta as acoes de editar conta e gerenciar contatos que hoje so existem na lista
- Abrir /admin/alcada-desconto na aba Fila quando houver pedido pendente, em vez de sempre em Parametros
- Unificar /forecast, /revenue-forecast e /revenue-forecast-v2 em uma unica rota de previsao de receita com seletor de visao
- Mostrar o bloco Workflows de /aprovacoes em tela propria de configuracao, deixando a rota so para decidir pedidos
- Trocar o cabecalho decorativo de /metas-atividades (scan-line, grid pulsante, particulas de emoji) por uma faixa de resumo compacta
- Transformar a lista de cartoes de /comissoes em tabela com cabecalho fixo, colunas ordenaveis e paginacao unica
- Refletir aba e filtro na URL em /aprovacoes, /metas-atividades e /admin/alcada-desconto para que voltar preserve o estado
- Dar ao aprovador um atalho do pedido para o orcamento de origem, hoje sem link em nenhuma das duas filas
- Visão de semana e de dia no calendário, além da mensal
- Alternativa por toque ao arrastar-e-soltar para reagendar tarefa no celular
- Agenda, Calendário e Tarefas como abas de uma única tela de rotina, hoje três rotas com o mesmo conteúdo
- Consolidar as seis abas de /cadencias em três (Operação, Regras, Auditoria)
- Formulário de registro rápido em folha deslizante fixa no rodapé do celular
- Seleção múltipla de tarefas na fila para reagendar em lote
- Reorganizar o menu de gestao por frequencia de uso em vez das 6 secoes atuais de 95 itens
- Substituir a lista de 37 itens de Administração por uma tela de indice de administracao
- Transformar o seletor de modo de visao (SDR/Closer/Gestão) em um seletor no cabecalho, fora da sidebar
- Unificar Circuito, Race Circuito e Temporadas em um unico modulo de competicao
- Unificar os 5 destinos de BI (BI SDR, BI Closer, Meu BI, BI Gestão, BI Cliente 360) em uma tela com seletor de recorte
- Unificar os 5 destinos de busca com IA (Assistente IA, Perguntar à IA, Busca Inteligente, Busca Semântica, Agentes IA) em uma entrada so
- Promover a paleta de comandos a navegacao primaria das 196 rotas, com a sidebar reduzida aos favoritos
- Adotar um cabecalho de pagina com breadcrumb permanente a partir do nivel 2, no lugar da alternancia chip-ou-breadcrumb de hoje
- Unificar os dois toggles de tema concorrentes (Cyber/Standard e claro/escuro) em um unico controle de aparencia
- Transformar os cards de pendencia do /closer em links para a lista filtrada correspondente
- Dar ao /bi-vendedor um filtro de periodo, hoje a tela e fixa no mes corrente
- Unificar /sdr, /closer e /dashboard/:section em um unico painel por papel, eliminando a duplicacao de KPIs entre eles
- Reduzir os 15 blocos empilhados do /sdr a uma primeira dobra operacional com o restante atras de abas
- Trocar os dois medidores circulares de 160px do /sdr por uma barra de progresso horizontal com meta e realizado
- Substituir o bloco de medidores 'Performance HUD' por uma tabela comparativa de vendedores para a visao de gestao
- Transformar o diálogo 'Novo CPQ' em rota própria (/orcamentos/novo) com as duas abas virando passos
- Dar rota de detalhe por id ao orçamento (/orcamentos/:id) em vez de diálogo aberto por query string
- Separar /cadencias-orcamentos em duas rotas: monitoramento e estratégia (hoje são dois modos de visão na mesma tela)
- Trocar a lista de cartões de orçamento por tabela densa com colunas ordenáveis
- Unificar o seletor de produto do orçamento com o catálogo (busca por SKU com autocompletar em vez de texto livre)
