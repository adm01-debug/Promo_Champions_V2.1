# ADR-022 — `maintenance_log` é trilha de execução de job, sem tela por desenho

- **Status:** aceito
- **Data:** 2026-12-18
- **Escopo:** `public.maintenance_log`
- **Classe:** write-only por desenho (não é lacuna de produto)

## Contexto

Uma varredura das 437 tabelas de `public` cruzando `src/`, `supabase/functions/`,
as funções de `supabase/schema.sql` e os `INSERT` das migrations marcou
`maintenance_log` como **escritor sem leitor**: várias funções gravam ali e
nenhuma tela, hook ou edge function lê. O sintoma que isso costuma indicar é
"o sistema coleta esse dado e ninguém nunca vê". Aqui **não** é esse o caso, e
este ADR registra por quê, para a próxima varredura não reabrir o item.

### Quem escreve

Funções de manutenção agendadas no `pg_cron`:

- `public.admin_reset_query_stats` — `supabase/schema.sql:11123` e `:11128`
- `public.detect_slow_queries` — `supabase/schema.sql:23916` e `:23922`
- as duas outras rotinas do mesmo pacote — `supabase/schema.sql:17089`/`:17104`
  e `:18941`/`:18957` (`purge_old_telemetry`, `fn_cleanup_webhook_dedupe`; ver
  também `docs/API.md:664`, `:706`, `:859`)

### Quem lê: ninguém, nos quatro caminhos possíveis

1. **Função/trigger do banco:** `from public.maintenance_log` / `from
   maintenance_log` em `supabase/` e `src/` devolve apenas
   `supabase/tests/canonical_role_simulation.sql:169` (um `DELETE ... WHERE
   false`, teste de permissão). Nenhuma função do banco a lê.
2. **View (inclusive aninhada):** nenhuma view a referencia, nem nas migrations
   nem em `supabase/schema.sql`.
3. **PostgREST direto:** zero ocorrência de `/rest/v1/maintenance_log` e nenhum
   `.from('maintenance_log')` em `src/` — a tabela só aparece no arquivo gerado
   `src/integrations/supabase/types.ts:11864`.
4. **Fila/auditoria write-only de propósito:** é este o caso, detalhado abaixo.

## Decisão

`maintenance_log` continua **sem consumidor de produto**. Nenhuma tela nova será
criada para ela. A consulta se faz por SQL, por quem opera o banco.

O painel de saúde operacional que o dono enxerga em `/admin/conexoes` **já tem a
sua fonte, e não é esta tabela**: `CronJobsPanel.tsx:22` usa `useCronJobStats`
(`src/hooks/admin/useConnectionMetrics.ts:58`, RPC `admin_get_cron_job_stats`), e
essa RPC lê `FROM cron.job_run_details` (`supabase/schema.sql:11055`) — a fonte
canônica de "o job rodou? falhou?". Duplicar isso a partir de `maintenance_log`
daria duas respostas para a mesma pergunta.

A base de conhecimento do repo já havia fixado a mesma conclusão duas vezes:

- `docs/DEAD_TABLES.md:72-75` — "infra interna de auditoria/ops. **Manter**:
  custo é o de logs, não de dead table";
- `docs/FUNCIONALIDADES_SEM_UI.md:246` — lista de "Tabelas sem consumidor direto
  que **não** são lacuna ... sem tela por desenho".

Este ADR é a formalização que faltava: o status nunca tinha sido registrado como
decisão, só como nota em dois inventários.

## Correção de uma afirmação falsa deixada em código

`supabase/migrations/20261219330000_maintenance_log_grava_falha.sql` (commit
`ad16d6487`) afirma duas vezes que existe um painel lendo esta tabela:

- linhas 14-16: "quem olha só maintenance_log (painel de saúde operacional) não
  vê nada";
- linha 35: "maintenance_log — a fonte que o painel de saúde operacional lê".

**Isso não é verdade** e nunca foi: o painel lê `cron.job_run_details` via
`admin_get_cron_job_stats`, como citado acima. Quem ler apenas aquele comentário
conclui que existe tela e sai procurando uma que não existe. O texto da migration
não é reescrito (ela já rodou em produção; migration aplicada não se edita) — a
correção fica aqui, e é este ADR que vale.

O trade-off descrito naquela migration permanece válido e intencional: os quatro
jobs ganharam bloco `EXCEPTION` para que a **falha** também vire linha em
`maintenance_log`, e `20261221120000_admin_reset_query_stats_propaga_falha.sql`
depois fez `admin_reset_query_stats` propagar a falha ao chamador **depois** de
registrá-la. Ou seja: o lado do escritor foi endurecido de propósito; o que
faltava era só dizer, por escrito, que o lado do leitor fica vazio de propósito.

## Consequências

- Varredura futura que marcar `maintenance_log` como escritor sem leitor deve
  parar aqui: é (C), não (B). Nada a entregar.
- Se um dia o dono pedir "quero ver o histórico de manutenção na tela", a fonte a
  usar é `cron.job_run_details` (já exposto por `admin_get_cron_job_stats`), com
  `maintenance_log` apenas para o `error_message` que o `pg_cron` não guarda.
- A política de retenção de logs que cobre a tabela segue como está
  (`ADR-007-log-retention.md`).

## Não verificado

Nada aqui depende do banco vivo: toda a classificação sai de código e migrations
no repo. **Não foi verificada em produção** a contagem atual de linhas de
`maintenance_log` nem se os crons das quatro funções estão ativos hoje — o PAT do
Supabase desta sessão responde 401.
