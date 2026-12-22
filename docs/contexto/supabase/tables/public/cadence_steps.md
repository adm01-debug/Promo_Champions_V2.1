# public.cadence_steps

> Etapas ordenadas que definem as ações de uma cadência.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 3 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Identificador único da etapa. |
| 2 | `cadence_id` | `uuid` | não |  |  | Cadência à qual a etapa pertence. |
| 3 | `day_number` | `integer` | não | `1` |  | Dia relativo da cadência em que a etapa está prevista. |
| 4 | `action_type` | `text` | não |  |  | Canal ou tipo de ação: email, call, linkedin, whatsapp, meeting ou other. |
| 5 | `title` | `text` | não |  |  | Título da etapa. |
| 6 | `description` | `text` | sim |  |  | Descrição da ação prevista. |
| 7 | `template_content` | `text` | sim |  |  | Conteúdo de mensagem ou modelo associado à etapa, quando informado. |
| 8 | `step_order` | `integer` | não | `0` |  | Posição da etapa na sequência da cadência. |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  | Data e hora de criação da etapa. |
| 10 | `needs_approval` | `boolean` | sim | `false` |  | Indica se a ação da etapa requer aprovação. |
| 11 | `singu_variables` | `jsonb` | sim | `'[]'::jsonb` |  | Variáveis associadas à etapa em formato JSON. |
| 12 | `task_type` | `text` | sim | `'manual'::text` |  | Tipo de tarefa criado ou usado para esta etapa. |
| 13 | `offset_hours` | `numeric(7,2)` | sim |  |  | RB-043: prazo do passo em horas úteis desde a matrícula (calendário do DP V3; padrão seg–sex 08–18 America/Sao_Paulo). NULL = passo em dia (day_number). |
| 14 | `prioridades` | `text[]` | sim |  |  | RB-043: prioridades do orçamento em que o passo existe (alta, media, baixa). NULL = todas. |
| 15 | `encerra_cadencia` | `boolean` | não | `false` |  | RB-043/RN-05: ao vencer, as demais tarefas pendentes viram skipped (a cadência para); este passo fica para o vendedor. |
| 16 | `ancora` | `text` | não | `'depois_do_envio'::text` |  | De onde o passo conta: depois do envio do orçamento ou antes do vencimento da proposta. |
| 17 | `dias_uteis` | `integer` | sim |  |  | Dias úteis entre a âncora e o toque. Com âncora antes do vencimento, 0 significa o último dia útil dentro da validade. |
| 18 | `horas_uteis` | `numeric` | sim |  |  | Com âncora depois do envio: horas úteis (janela 8h-18h) até o toque. Tem precedência sobre dias_uteis. |
| 19 | `arquivado_em` | `timestamp with time zone` | sim |  |  | Quando o passo saiu de uso. NULL = passo vigente. Preenchido só por public.arquivar_passo_cadencia: o DELETE está revogado desde 20261230120400. |
| 20 | `arquivado_por` | `uuid` | sim |  |  | auth.uid() de quem arquivou o passo. |
| 21 | `arquivado_motivo` | `text` | sim |  |  | Motivo opcional informado no arquivamento do passo. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| cadence_steps_action_type_check | CHECK | `CHECK (action_type = ANY (ARRAY['email'::text, 'call'::text, 'linkedin'::text, 'whatsapp'::text, 'meeting'::text, 'other'::text]))` |  |  | sim |
| cadence_steps_ancora_check | CHECK | `CHECK (ancora = ANY (ARRAY['depois_do_envio'::text, 'antes_do_vencimento'::text]))` |  |  | sim |
| cadence_steps_cadence_id_fkey | FOREIGN KEY | `FOREIGN KEY (cadence_id) REFERENCES cadences(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| cadence_steps_offset_hours_check | CHECK | `CHECK (offset_hours IS NULL OR offset_hours > 0::numeric AND offset_hours <= 2000::numeric)` |  |  | sim |
| cadence_steps_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| cadence_steps_prioridades_check | CHECK | `CHECK (prioridades IS NULL OR prioridades <@ ARRAY['alta'::text, 'media'::text, 'baixa'::text])` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.cadence_tasks | cadence_tasks_cadence_step_id_fkey | cadence_step_id | RESTRICT |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| cadence_steps_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX cadence_steps_pkey ON public.cadence_steps USING btree (id)` |
| idx_cadence_steps_cadence | btree | cadence_id, step_order | não | sim |  | `CREATE INDEX idx_cadence_steps_cadence ON public.cadence_steps USING btree (cadence_id, step_order)` |
| idx_cadence_steps_cadence_vigentes | btree | cadence_id, step_order | não | sim | `(arquivado_em IS NULL)` | `CREATE INDEX idx_cadence_steps_cadence_vigentes ON public.cadence_steps USING btree (cadence_id, step_order) WHERE (arquivado_em IS NULL)` |


## Policies (RLS)

### `Authenticated users can read cadence_steps`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `true` |
| WITH CHECK |  |

### `Quem gere cadencias atualiza passos`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `pode_gerir_cadencias(auth.uid())` |
| WITH CHECK | `pode_gerir_cadencias(auth.uid())` |

### `Quem gere cadencias insere passos`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `pode_gerir_cadencias(auth.uid())` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_cadence_steps_nova_versao | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.incrementar_versao_cadencia_por_passo |


## Grants

| role | privilégios |
|---|---|
| authenticated | INSERT, SELECT, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
