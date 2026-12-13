# Runbook — Cron parado (job agendado que não executa)

**Alerta típico:** nada chega. Este runbook existe para o caso em que alguém
percebe que uma automação não rodou — o `cron-failure-alerter` só notifica job
que **falhou**, e job que não roda não gera linha em `cron.job_run_details`
(é o achado A-111: falha silenciosa, sem ninguém reclamar).

Sinais de que é este caso: a tela mostra dado parado há dias, o cliente reclama
que não recebeu e-mail, ou o job não aparece no histórico.

## Diagnóstico

1. O job está agendado e ativo?

   ```sql
   SELECT jobid, jobname, schedule, active FROM cron.job ORDER BY jobname;
   ```

   `active = false` → alguém desagendou. `jobname` ausente → o agendamento nunca
   foi criado, ou foi recriado com outro nome por migration posterior.

2. Ele tentou rodar?

   ```sql
   SELECT jobid, status, start_time, end_time, return_message
   FROM cron.job_run_details
   WHERE jobid = <jobid>
   ORDER BY start_time DESC LIMIT 10;
   ```

   - **Sem linha nenhuma** → não é falha de execução: o job não está agendado, a
     extensão `pg_cron` está sem trabalhador, ou o `database` do agendamento não
     é o projeto. Siga para o passo 3.
   - Linhas antigas e nenhuma recente → o job foi desligado em algum momento
     (`active = false` depois do último `start_time`).

3. O trabalhador do pg_cron está vivo? Um job de teste simples separa
   "agendamento errado" de "pg_cron parado":

   ```sql
   SELECT cron.schedule('probe-temp', '* * * * *', 'SELECT 1');
   -- espere 2 minutos
   SELECT * FROM cron.job_run_details WHERE jobname = 'probe-temp';
   SELECT cron.unschedule('probe-temp');
   ```

   Sem linha após 2 minutos → problema na extensão/projeto, não no job.

4. A função que o job chama existe e responde? Job que chama edge function passa
   por `public.trigger_internal_edge_job` (allowlist). Função fora da allowlist
   ou **não publicada** não é chamada — e, por A-104, também não reclama.

   ```sql
   SELECT jobname, command FROM cron.job WHERE jobname LIKE '%<termo>%';
   ```

   O `command` mostra a URL e o header. Confira `_internal_secrets.functions_base_url`
   e se a função está publicada (`supabase functions list`, ou o painel).

## Mitigação

- **Reagendar**: use o mesmo bloco da migration de referência (as migrations de
  cron já têm guarda de existência e são idempotentes). Não invente schedule —
  copie o da migration, senão dois jobs com nomes diferentes passam a rodar o
  mesmo trabalho.
- **Publicar a função** que faltava e então reagendar: reagendar job que chama
  função inexistente recria o silêncio.
- **Nunca** rode o trabalho manualmente "para compensar" sem registrar: se a
  rotina é idempotente, rode e anote; se não é, o resultado fica duplicado.

## Escalação

Chame o dono quando: o `pg_cron` não executa nem o job de teste (é infraestrutura
do projeto, não código); ou quando o trabalho perdido afeta dinheiro (comissão,
premiação, cobrança) e precisa de recálculo — nesse caso, o recálculo é decisão
de negócio, não de engenharia.