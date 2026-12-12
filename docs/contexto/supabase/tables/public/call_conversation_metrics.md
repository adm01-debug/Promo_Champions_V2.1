# public.call_conversation_metrics

> Tabela public.call_conversation_metrics. Estrutura registrada no catálogo do PostgreSQL: id uuid NOT NULL DEFAULT gen_random_uuid(), recording_id uuid NOT NULL, seller_talk_ratio numeric NOT NULL DEFAULT 0, client_talk_ratio numeric NOT NULL DEFAULT 0, silence_ratio numeric NOT NULL DEFAULT 0, longest_monologue_seconds integer NOT NULL DEFAULT 0, interruptions_count integer NOT NULL DEFAULT 0, seller_words_per_minute integer NOT NULL DEFAULT 0, client_words_per_minute integer NOT NULL DEFAULT 0, pace_score numeric NOT NULL DEFAULT 0, engagement_score numeric NOT NULL DEFAULT 0, health text NOT NULL DEFAULT 'fair'::text, factors jsonb NOT NULL DEFAULT '{}'::jsonb, calculated_at timestamp with time zone NOT NULL DEFAULT now(). Relacionamentos FK: recording_id → public.call_recordings(id).

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  | Coluna id da tabela public.call_conversation_metrics. Tipo PostgreSQL: uuid. Participa da chave primária. Não aceita NULL. Valor padrão: gen_random_uuid(). |
| 2 | `recording_id` | `uuid` | não |  |  | Coluna recording_id da tabela public.call_conversation_metrics. Tipo PostgreSQL: uuid. Não aceita NULL. Referência FK: public.call_recordings(id). |
| 3 | `seller_talk_ratio` | `numeric` | não | `0` |  | Coluna seller_talk_ratio da tabela public.call_conversation_metrics. Tipo PostgreSQL: numeric. Não aceita NULL. Valor padrão: 0. |
| 4 | `client_talk_ratio` | `numeric` | não | `0` |  | Coluna client_talk_ratio da tabela public.call_conversation_metrics. Tipo PostgreSQL: numeric. Não aceita NULL. Valor padrão: 0. |
| 5 | `silence_ratio` | `numeric` | não | `0` |  | Coluna silence_ratio da tabela public.call_conversation_metrics. Tipo PostgreSQL: numeric. Não aceita NULL. Valor padrão: 0. |
| 6 | `longest_monologue_seconds` | `integer` | não | `0` |  | Coluna longest_monologue_seconds da tabela public.call_conversation_metrics. Tipo PostgreSQL: integer. Não aceita NULL. Valor padrão: 0. |
| 7 | `interruptions_count` | `integer` | não | `0` |  | Coluna interruptions_count da tabela public.call_conversation_metrics. Tipo PostgreSQL: integer. Não aceita NULL. Valor padrão: 0. |
| 8 | `seller_words_per_minute` | `integer` | não | `0` |  | Coluna seller_words_per_minute da tabela public.call_conversation_metrics. Tipo PostgreSQL: integer. Não aceita NULL. Valor padrão: 0. |
| 9 | `client_words_per_minute` | `integer` | não | `0` |  | Coluna client_words_per_minute da tabela public.call_conversation_metrics. Tipo PostgreSQL: integer. Não aceita NULL. Valor padrão: 0. |
| 10 | `pace_score` | `numeric` | não | `0` |  | Coluna pace_score da tabela public.call_conversation_metrics. Tipo PostgreSQL: numeric. Não aceita NULL. Valor padrão: 0. |
| 11 | `engagement_score` | `numeric` | não | `0` |  | Coluna engagement_score da tabela public.call_conversation_metrics. Tipo PostgreSQL: numeric. Não aceita NULL. Valor padrão: 0. |
| 12 | `health` | `text` | não | `'fair'::text` |  | Coluna health da tabela public.call_conversation_metrics. Tipo PostgreSQL: text. Não aceita NULL. Valor padrão: 'fair'::text. Validação CHECK: CHECK (health = ANY (ARRAY['poor'::text, 'fair'::text, 'good'::text, 'excellent'::text])). |
| 13 | `factors` | `jsonb` | não | `'{}'::jsonb` |  | Coluna factors da tabela public.call_conversation_metrics. Tipo PostgreSQL: jsonb. Não aceita NULL. Valor padrão: '{}'::jsonb. |
| 14 | `calculated_at` | `timestamp with time zone` | não | `now()` |  | Coluna calculated_at da tabela public.call_conversation_metrics. Tipo PostgreSQL: timestamp with time zone. Não aceita NULL. Valor padrão: now(). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| call_conversation_metrics_health_check | CHECK | `CHECK (health = ANY (ARRAY['poor'::text, 'fair'::text, 'good'::text, 'excellent'::text]))` |  |  | sim |
| call_conversation_metrics_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| call_conversation_metrics_recording_id_fkey | FOREIGN KEY | `FOREIGN KEY (recording_id) REFERENCES call_recordings(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| call_conversation_metrics_recording_id_key | UNIQUE | `UNIQUE (recording_id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| call_conversation_metrics_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX call_conversation_metrics_pkey ON public.call_conversation_metrics USING btree (id)` |
| call_conversation_metrics_recording_id_key | btree | recording_id | sim | sim |  | `CREATE UNIQUE INDEX call_conversation_metrics_recording_id_key ON public.call_conversation_metrics USING btree (recording_id)` |
| idx_ccm_health_calc | btree | health, calculated_at | não | sim |  | `CREATE INDEX idx_ccm_health_calc ON public.call_conversation_metrics USING btree (health, calculated_at DESC)` |


## Policies (RLS)

### `Dono ou gestor veem metricas de conversa da ligacao`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_admin_or_manager(auth.uid()) OR (EXISTS ( SELECT 1    FROM call_recordings cr   WHERE ((cr.id = call_conversation_metrics.recording_id) AND (cr.salesperson_id = get_current_salesperson_id())))))` |
| WITH CHECK |  |

### `ccm_write_admin_manager`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role))` |
| WITH CHECK | `(has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role))` |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
