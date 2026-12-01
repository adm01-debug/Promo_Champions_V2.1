# Runbook — Regressão de Web Vitals (`webvitals-regression-alert`)

Alerta quando o p75 do dia de uma métrica vigiada fica `factor`× pior que a
média dos últimos 7 dias (default: 1,5×), com amostra mínima por dia.

Agendado por `webvitals-regression-alert-daily` (migration `20261002010000`).
Fonte dos dados: view `v_web_vitals_p75`, alimentada por `log-web-vitals`.

## O que significa

A experiência real dos usuários piorou de um dia para o outro — não é um
número de laboratório (Lighthouse), é campo. As métricas vigiadas são as do
Core Web Vitals (LCP, INP/FID, CLS) por tipo de dispositivo.

Regressão quase sempre vem de um deploy: bundle maior, imagem sem dimensão,
fonte bloqueando render, consulta lenta numa rota de entrada.

## Diagnóstico

```sql
-- p75 por métrica/dispositivo nos últimos 10 dias
SELECT day, metric_name, device_type, p75, samples
FROM v_web_vitals_p75
WHERE day > current_date - 10
ORDER BY metric_name, device_type, day DESC;
```

```sql
-- pior rota do dia da regressão
SELECT route, count(*) AS amostras,
       percentile_cont(0.75) WITHIN GROUP (ORDER BY value) AS p75
FROM web_vitals
WHERE metric_name = 'LCP' AND created_at::date = '<dia-do-alerta>'
GROUP BY route HAVING count(*) >= 10
ORDER BY p75 DESC LIMIT 10;
```

Cruzar o dia da regressão com os deploys da Vercel
(https://vercel.com/juca1/promo-champions-v2-1) e com o check
`Bundle Size Check` da PR que entrou naquele dia.

## Mitigação

- Regressão veio de um deploy identificado: `request_rollback` na Vercel e
  depois `fix:` em branch nova.
- LCP: checar imagem/hero da rota pior, `loading`/`fetchpriority`, e se o
  chunk da rota voltou para o bundle inicial.
- CLS: elemento sem dimensão reservada (imagem, banner, fonte com swap).
- INP: trabalho longo no main thread — procurar `useEffect` novo em rota de
  entrada e cálculo pesado sem memoização.
- Alerta enviesado (pouca amostra num feriado, por exemplo): ajustar
  `WEBVITALS_MIN_DAY_SAMPLES` / `WEBVITALS_REGRESSION_FACTOR` nos secrets da
  function. Não silenciar sem olhar a pior rota primeiro.

## Modo seco

A function aceita `{"mode":"dry-run"}` e devolve as regressões detectadas com
a prévia da mensagem, sem notificar ninguém — use para conferir threshold.

## Escalação

Severity critical → `escalateCriticalAlert`: Slack de escalação
(`SLACK_ALERT_WEBHOOK_URL`) ou e-mail Resend. Sem `ALERT_ESCALATION_EMAIL` /
`ADMIN_NOTIFICATION_EMAIL`, cai nos e-mails dos usuários com papel `admin`
(`user_roles` → `salespeople`). O envio exige remetente verificado em
`ALERT_FROM_EMAIL`. Ver `alertas-operacionais.md`.

`SLACK_WEBHOOK_URL` é opcional: sem ele a regressão continua sendo detectada e
escalada, apenas não é postada no canal operacional.
