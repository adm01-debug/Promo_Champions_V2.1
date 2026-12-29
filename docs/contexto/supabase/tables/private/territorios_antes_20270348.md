# private.territorios_antes_20270348

> Dono e totais de cada territorio antes de a migration 20270348000000 recalcular so com venda real. Serve para voltar.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 0 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | sim |  |  |  |
| 2 | `current_owner_id` | `uuid` | sim |  |  |  |
| 3 | `total_revenue` | `numeric` | sim |  |  |  |
| 4 | `total_deals` | `integer` | sim |  |  |  |
| 5 | `conquered_at` | `timestamp with time zone` | sim |  |  |  |
| 6 | `guardado_em` | `timestamp with time zone` | sim |  |  |  |


## Constraints

_nenhum_


## Índices

_nenhum_


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
