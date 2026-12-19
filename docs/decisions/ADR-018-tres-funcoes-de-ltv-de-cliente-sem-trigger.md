# ADR-018 — As três funções de LTV de cliente estão soltas de propósito

**Status:** aceito · **Data:** 2026-12-18 · **Escopo:** `public.clients.total_value`

## Contexto

Uma varredura das funções de `public` encontrou 121 funções `RETURNS trigger`, das
quais 16 não aparecem em nenhum `CREATE TRIGGER`. Três delas somam o valor de
venda no cliente:

- `public.handle_client_ltv_update()` — `supabase/schema.sql:21427-21448`
- `public.update_client_ltv_on_sale()` — `supabase/schema.sql:28133-28153`
- `public.update_client_total_value()` — `supabase/schema.sql:28190-28206`

Nenhum trigger vivo executa qualquer uma das três. No retrato de produção
(`supabase/schema.sql` em `origin/main`), os únicos lugares em que os três nomes
aparecem são a própria definição e os `GRANT EXECUTE`
(`:32702-32703`, `:33001-33002`, `:33005-33006`); `EXECUTE FUNCTION` /
`EXECUTE PROCEDURE` apontando para elas: **zero ocorrências**.

Ficarem soltas **não** é um acidente — foi uma decisão medida, e esta ADR existe
porque a decisão já foi esquecida uma vez.

## Decisão

As três são **obsoletas por substituição**. Não religar nenhuma delas.
`private.sync_client_total_value()` é o único caminho de `clients.total_value`.

### Por que foram desligadas

`supabase/migrations/20261209011000_profiling_sales_triggers_redundantes.sql`
derrubou os três triggers que as executavam (`:62-64`) e escreveu o motivo em
`:46-61`, com número medido em produção:

1. **Contagem tripla.** Os três triggers eram `AFTER INSERT OR UPDATE` em `sales`
   e somavam `NEW.amount` em `clients.total_value` com o mesmo guard — uma venda
   fechada creditava o cliente 3x (`:46-48`).
2. **O guard não existia nos dados.** As três testam `status = 'completed'`, valor
   que o CHECK de `sales` aceita mas que nenhuma venda usa: `won 464`,
   `cancelled 172`, `lost 103`, `pending 90`, `closed 86`, `lead 42`, `completed 0`
   (`:50-51`). O efeito medido: `clients.total_value` zerado em 101/101 clientes,
   e com isso `src/hooks/useLeadScoring.ts:216` dava nota mínima a todo cliente
   (`:52-53`).

### Quem faz o trabalho hoje

`private.sync_client_total_value()`, pelo trigger

```
CREATE TRIGGER tr_sync_client_total_value
  AFTER INSERT OR DELETE OR UPDATE OF status, deal_status, amount, client_id
  ON public.sales FOR EACH ROW
  EXECUTE FUNCTION private.sync_client_total_value();
```

— `supabase/schema.sql:29028`, criado em `20261209011000:135-138` e com o corpo
atual (corpo em produção: `supabase/schema.sql:10326-10390`) vindo de
`supabase/migrations/20261221001000_vendas_valor_total_e_estoque_idempotentes.sql:25-...`,
que consertou o cálculo de `v_fechada_antes` (`:5-24`).

### Prova de que nada se perde

| | as três antigas | `private.sync_client_total_value()` |
|---|---|---|
| Destinos de escrita | só `public.clients` (`total_value`, e `updated_at` em duas das três) | só `public.clients` (`total_value`, `updated_at`) |
| Guard de "venda fechada" | `status = 'completed'` | `status IN ('won','closed') OR deal_status = 'completed'` |
| `DELETE` de venda fechada | só `handle_client_ltv_update` | sim (`schema.sql:10344-10352`) |
| Venda troca de `client_id` | não (estornava no cliente **errado**) | sim, estorna no antigo e credita no novo (`schema.sql:10354-10369`) |
| `amount` muda em venda já fechada | não | sim (`schema.sql:10381-10386`) |

Três pontos fecham a conta:

- **Destino único.** Os três corpos têm um só destino, `public.clients`. Não há
  `INSERT INTO` nem `UPDATE` em nenhuma outra tabela
  (`schema.sql:21427-21448`, `:28133-28153`, `:28190-28206`). Logo, basta
  conferir quem mantém `clients.total_value`.
- **Não existe coluna de LTV separada.** `public.clients`
  (`supabase/schema.sql:1166-1191`) tem `total_value numeric(12,2)` (`:1172`) e
  **nenhuma** coluna `ltv`. A única coisa chamada "ltv" no banco é a matview
  `public.mv_client_ltv`, que nenhuma das três escreve (elas só fazem `UPDATE
  public.clients`); quem a atualiza é o `REFRESH MATERIALIZED VIEW` em
  `schema.sql:11894`.
- **O guard novo é superconjunto estrito do antigo.** `sales.deal_status` é coluna
  `GENERATED ALWAYS ... STORED` que traduz
  `status IN ('completed','won','closed')` para `deal_status = 'completed'`
  (`schema.sql:4052-4054`). Então toda linha que o guard antigo pegava
  (`status = 'completed'`) o novo também pega, e mais duas faixas que a produção
  de fato usa (`won`, `closed`).

A cláusula estreita de coluna do trigger novo (`UPDATE OF status, deal_status,
amount, client_id`) também não perde nada: os três corpos só reagem a mudança de
`status`, `amount` ou `client_id`, e `deal_status` é derivada de `status`.

## Aviso de reincidência

Dois dias **depois** do drop, outra migration afirmou por escrito que a função
solta estava viva:

> `update_client_score` → `clients.total_value`, mantido pelo trigger
> `public.update_client_total_value()`

— `supabase/migrations/20261211100000_remove_funcoes_que_citam_tabela_deals.sql:34-35`.

Isso está **errado**: aquele trigger foi derrubado em `20261209011000:63` e a
função nunca mais foi religada. É o mesmo padrão de
`public.notify_sale_completion()`, derrubada em `20260512213243` como "old
redundant trigger" e tratada como viva por dois agentes depois. Antes de afirmar
que uma função mantém uma coluna, confira o `CREATE TRIGGER` no retrato de
produção:

```sh
grep -nE "EXECUTE FUNCTION public\.<funcao>\(\)" supabase/schema.sql
```

Zero linhas = a função não roda, por mais depurada e endurecida que esteja.

## Consequências

- Nada muda no banco. Esta ADR não mergeia DDL: não há `DROP`, não há alteração
  de corpo de função e os `GRANT EXECUTE` das três ficam como estão.
- As três continuam no catálogo como código morto. O `DROP` fica fora de escopo
  de propósito: é DDL em produção (AGENTS.md §5.8) e a limpeza vale mais em lote,
  junto com as outras 13 funções `RETURNS trigger` sem trigger, não uma a uma.
- `COMMENT ON FUNCTION` apontando para esta ADR seria a defesa direta dentro do
  próprio banco contra o erro de `20261211100000:34-35`. Ficou de fora desta PR
  porque a versão de migration reservada para este trabalho (`20270122000000`) já
  está em uso pela PR #1602, aberta, e duas migrations com a mesma versão
  reprovam `npm run check:migrations` (regra 2 do gate,
  `scripts/check-migrations.mjs:7`). Fica como próximo passo, com versão livre.

## Não verificado

Nada foi conferido no banco de produção: o PAT do Supabase desta sessão responde
401. Toda a evidência acima vem de `supabase/schema.sql` (retrato de produção em
`origin/main`) e das migrations versionadas no repo.
