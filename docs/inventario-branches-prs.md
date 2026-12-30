# Inventário byte a byte de branches e PRs

Levantamento de 30/12/2026. Prova por **SHA de blob** (`git ls-tree`), não por nome de arquivo.

## Método

1. Todas as **116 refs** de `origin` foram varridas: para cada arquivo de cada branch, o SHA do blob foi confrontado com o conjunto de blobs da `main` e da branch de integração `claude/infra-lote-unico-271226-1820` (superset).
2. Arquivo cuja versão atual não é idêntica foi comparado por **linhas exclusivas** (`comm -23` sobre arquivos ordenados). Versão atual com zero linhas exclusivas da antiga = evolução pura, nada perdido.
3. Arquivo existente só na branch antiga foi procurado em todas as refs por conteúdo, para detectar renomeação.

## Categorias encontradas

| Categoria                   | Como se reconhece                                                                                          | Precisa de ação                           |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Derivado/gerado             | `types.ts`, `schema.sql`, `contratos.gerado.ts`, `inventario/*.json`, `.promo-tarefas.lock`, `docs/API.md` | Não — regenerado a partir do banco/código |
| Renomeado                   | mesmo blob em outro caminho                                                                                | Não                                       |
| Evoluído                    | versão atual = antiga + adições; zero linhas exclusivas do antigo                                          | Não                                       |
| Coberto por outra migration | diff de 6 linhas, só o número da versão no cabeçalho                                                       | Não                                       |
| Trabalho real em PR aberta  | arquivo existe só em branches com PR aberta e está importado                                               | Não — entra pelo merge da PR dona         |

## Resultado por branch

- **#1859** (`claude/infra-integra-main-igual-banco-261226`): 36 arquivos sem par na `main` → 34 evoluídos, 1 renomeado (`cron-e-botoes-auth_test.ts`), 1 coberto (`barramento_kit_0230` = `0231`, 6 linhas de diferença no cabeçalho). **Nada perdido.** Veredito comentado na PR.
- **#1916 / #1917** (filas 348–366): donas dos 68 arquivos de produto (`CancelamentoPedidoCard`, `CondicoesDoFinanceiroCard`, `DirecaoCard`, `QuemGrava`, `ValorEmEspera`, `ColaboradoresDpCard`, `VendedorDaVendaDialog`, hooks e suítes SQL). Todas **integradas** — `PipelineBoard.tsx`, `OrderItemsCard.tsx`, `QuoteCard.tsx`, `Configuracoes.tsx`, `AcompanhamentoPedidoDetalhe.tsx`.
- **`resgate/*`**: snapshots de `main` antiga e stashes, já arquivados em `refs/arquivo`.
- **`banco-de-teste.sh`**: existe na `main` (`fea8c4d1`); fora da branch de integração apenas por ela estar 21 commits atrás.

## Ordem de merge que fecha o drift

As colunas `orders.sinal_percentual` e `orders.modo_fiscal_a_conferir` **não existem em produção** hoje. Elas entram pelas PRs #1880 e #1885. Enquanto elas não entram, o `types.ts` gerado não as tem — que é o estado correto, não um defeito.
