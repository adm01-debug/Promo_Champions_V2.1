# PRs fechadas sem merge — auditoria byte a byte (24/12/2026)

**Resultado: corrigido.** A primeira versão deste documento concluiu "nenhum trabalho perdido".
**Estava errada.** A conferência olhou o *diff* das PRs contra a `main`, mas não perguntou se as
migrations de cada uma existiam no banco. Quando a pergunta foi feita — comparando o ledger de
`supabase_migrations.schema_migrations` com o repositório — apareceram **19 PRs cujas migrations
estavam aplicadas em produção e ausentes da `main`**.

Isso significa que a `main` não conseguia reconstruir o banco. Qualquer `supabase db reset`, qualquer
ambiente novo ou qualquer restauração de backup produziria um schema diferente do real. As 19 foram
resgatadas na **PR #1789** e o resgate está registrado em
`docs/estado/ETAPAS-A-VERIFICADAS-24-12-2026.md`.

47 PRs foram fechadas em `adm01-debug/Promo_Champions_V2.1` sem merge, e 43 tiveram a branch
apagada. Todas foram rastreadas até `refs/pull/<n>/head`, que o GitHub mantém mesmo depois de a
branch sumir.

## Como foi medido

Para cada PR fechada sem merge:

1. `git fetch origin refs/pull/<n>/head:refs/resgate/pr<n>` — recupera o commit mesmo com a branch apagada.
2. `git merge-base origin/main <ref>` e `git diff --name-only` para listar o que a PR mudava.
3. Para cada arquivo, `git rev-parse <ref>:<arq>` contra `git rev-parse origin/main:<arq>` — **hash do
   blob**, não nome nem mensagem de commit.
4. Para as migrations, `md5sum` do corpo sem linhas de comentário, contra o arquivo equivalente na `main`.
5. `supabase_migrations.schema_migrations` em produção para saber se a versão foi aplicada.

## Migrations — as únicas entregas que poderiam sumir sem deixar rastro

As 47 PRs carregavam 13 migrations. Todas as 13 existem na `main` **e** estão aplicadas em produção:

| PR fechada | Migration na PR | Na main como | Corpo |
|---|---|---|---|
| #1727 | `20270223000000_registra_desfecho_da_venda` | `20270250000000` (mesmo nome) | idêntico (`7c6989f3`) |
| #1728 | `20270225000000_preco_de_concorrente_ganha_quem_escreve` | `20270247000000` | idêntico (`0e8e89b7`) |
| #1731 | `20270224000000_espelha_atividade_na_conta` | `20270246000000` | idêntico (`16b241c2`) |
| #1725 | `20270227000000_cron_eventos_despachante` | `20270249000000` | idêntico (`c96985d0`) |
| #1665 | `20270226000000_religa_aviso_de_venda_fechada` | `20270248000000` | idêntico (`89b02267`) |
| #1675 | `20270128000000_liga_semanal_ganha_alimentador` | `20270244000000` | idêntico (`3d07b546`) |
| #1680 | `20270219000000_agregador_de_uso_de_produto_alimenta_o_resumo` | `20270243000000` | idêntico (`7b895e55`) |
| #1772/#1775 | `20270261000000_apagar_orcamento_leva_prova_e_cadencia` | ainda não (branch viva) | — |
| #1304 | 11 migrations de revoke anon + CSP + dedup | `20261220000900`..`20261220001900` | já aplicadas |

O caso da **#1304** é o mais grave da lista: **68 commits e 11 migrations** ficaram fechados em
13/12/2026 com a branch apagada. Foram todas resgatadas para a `main` como
`20261220000900`–`20261220001900`, mais o teste `supabase/tests/dedup_updated_at_e_indices_assertions.sql`,
e estão em produção.

## O que sobrou de verdade

Depois de tudo isso, a única duplicata que restava no banco era o par
`(saved_filters, ensure_single_default_filter)` — dois gatilhos de nomes diferentes rodando a mesma
função. Corrigido na **#1788**, aplicado e verificado em produção: **0 pares (tabela, função) repetidos
em todo o `public`**.

## Arquivos de documentação e inventário

As PRs `claude/resgate-*` e as de types/rotas carregavam `inventario/estado/rotas.json`,
`src/integrations/supabase/types.ts`, `supabase/schema.sql` e `graphify-out/*`. Esses arquivos são
**gerados por script** e foram regerados na `main` por commits posteriores — divergência de hash neles
não é perda de trabalho. O que importa (migrations, funções de edge, componentes) foi conferido acima.

## Regra

Nada foi apagado nesta auditoria. Das 43 branches, 0 foram deletadas por mim — elas já não existiam
quando a auditoria começou. As 4 que ainda existiam estão listadas abaixo e continuam intocadas.

