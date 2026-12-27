# private.comissao_percentual_dp

> Percentual de comissao resolvido pelo DP, um por evento recebido. So cresce.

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
| 1 | `evento_id` | `uuid` | não |  |  |  |
| 2 | `dp_colaborador_id` | `text` | não |  |  |  |
| 3 | `regra` | `text` | não |  |  |  |
| 4 | `percentual` | `numeric(5,2)` | sim |  |  | Nulo (com vigencia_inicio nula) = aviso so de encerramento: vale para o que a regra ja tinha. |
| 5 | `vigencia_inicio` | `date` | sim |  |  |  |
| 6 | `vigencia_fim` | `date` | sim |  |  |  |
| 7 | `origem` | `text` | sim |  |  |  |
| 8 | `ocorrido_em` | `timestamp with time zone` | não |  |  | Ordem dos avisos: dados.definido_em do DP; sem ele, o ocorrido_em do envelope. |
| 9 | `recebido_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| comissao_percentual_dp_completo_check | CHECK | `CHECK ((percentual IS NULL) = (vigencia_inicio IS NULL) AND (percentual IS NOT NULL OR vigencia_fim IS NOT NULL))` |  |  | sim |
| comissao_percentual_dp_faixa_check | CHECK | `CHECK (percentual >= 0::numeric AND percentual <= 100::numeric)` |  |  | sim |
| comissao_percentual_dp_pkey | PRIMARY KEY | `PRIMARY KEY (evento_id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| comissao_percentual_dp_colaborador_idx | btree | dp_colaborador_id, regra, ocorrido_em | não | sim |  | `CREATE INDEX comissao_percentual_dp_colaborador_idx ON private.comissao_percentual_dp USING btree (dp_colaborador_id, regra, ocorrido_em DESC)` |
| comissao_percentual_dp_pkey | btree | evento_id | sim | sim |  | `CREATE UNIQUE INDEX comissao_percentual_dp_pkey ON private.comissao_percentual_dp USING btree (evento_id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

_nenhum_
