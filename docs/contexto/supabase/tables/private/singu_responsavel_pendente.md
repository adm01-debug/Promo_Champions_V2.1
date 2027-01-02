# private.singu_responsavel_pendente

> Avisos de responsavel do Singu que o Champions nao conseguiu aplicar (vendedor sem par, cliente sem vinculo ou ambiguo). A carteira fica como estava e o administrador e avisado.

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
| 1 | `singu_empresa_id` | `text` | não |  |  |  |
| 2 | `singu_responsavel_id` | `text` | não |  |  |  |
| 3 | `motivo` | `text` | não |  |  |  |
| 4 | `evento_id` | `uuid` | não |  |  |  |
| 5 | `alterado_em` | `timestamp with time zone` | não |  |  |  |
| 6 | `avisado_em` | `timestamp with time zone` | sim |  |  |  |
| 7 | `recebido_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| singu_responsavel_pendente_motivo_check | CHECK | `CHECK (motivo = ANY (ARRAY['vendedor_desconhecido'::text, 'vendedor_inativo'::text, 'cliente_sem_vinculo'::text, 'cliente_ambiguo'::text, 'evento_invalido'::text]))` |  |  | sim |
| singu_responsavel_pendente_pkey | PRIMARY KEY | `PRIMARY KEY (evento_id, singu_empresa_id, motivo)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| singu_responsavel_pendente_pkey | btree | evento_id, singu_empresa_id, motivo | sim | sim |  | `CREATE UNIQUE INDEX singu_responsavel_pendente_pkey ON private.singu_responsavel_pendente USING btree (evento_id, singu_empresa_id, motivo)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
