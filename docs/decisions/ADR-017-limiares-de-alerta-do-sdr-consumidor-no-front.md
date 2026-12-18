# ADR-017 — Os limiares de `sdr_alert_configs` são comparados no front, e `low_activity` fica reservada

**Status:** aceito · **Data:** 2026-12-18 · **Achado:** DADO-01

## Contexto

`sdr_alert_configs` recebia escrita e ninguém lia. A tela
`src/components/activities/SDRAlertSettings.tsx:32-34` gravava três limiares
(`rejection_rate`, `no_answer_rate`, `low_activity`) e a busca pela tabela em
todo o código devolvia só essa escrita — nenhum `select`, nenhuma view, nenhuma
função SQL, nenhuma edge function. O gestor salvava, recebia o toast de sucesso
e nada mudava; na visita seguinte a tela voltava aos literais de fábrica
(`SDRAlertSettings.tsx:13-17`).

O motor de alerta por e-mail, `supabase/functions/sdr-consecutive-alerts/index.ts:407-415`,
usa outro limiar e outra pergunta: lê `notification_preferences.consecutive_days_threshold`
(padrão 3) e conta **dias consecutivos abaixo da meta de atividades** por SDR
(`index.ts:120-157`). Ele não calcula taxa de rejeição nem de não atendimento.

Já existiam, em produção, as taxas que esses limiares descrevem — no mesmo
módulo de Atividades: `ActivityEffectiveness.tsx:57` calcula a Taxa de Rejeição
(descarte sobre tentativas) e `ActivityEffectiveness.tsx:145` calcula a Perda
(Ghost) (`no_answer` + `voicemail` sobre o total). Faltava só a comparação.

## Decisão

1. **O consumidor dos limiares é o painel "Efetividade SDR"**, na mesma página
   onde eles são configurados. `rejection_rate` é comparado com a Taxa de
   Rejeição e `no_answer_rate` com a Perda (Ghost) — as duas taxas que a tela de
   alertas descreve ("Sem Interesse supera este %" e "a produtividade de voz
   cai") e que o painel já exibia. O padrão é o mesmo de
   `SDRDashboard.tsx:129`, que há tempos compara taxa com limiar salvo.
   Nenhuma nova definição de taxa foi criada: reaproveitamos as que já rodam.

2. **`sdr_alert_configs` continua sendo a casa desses limiares.** A tabela não é
   apagada nem migrada para `sdr_performance_settings` (que guarda a preferência
   do próprio SDR, consumida em `SDRDashboard.tsx:124-134`). Unificar as duas é
   decisão de arquitetura do dono, não de uma correção de achado.

3. **`low_activity` fica reservada.** Ela não tem controle na tela (as linhas
   13-17 definem o estado, mas só `rejection_rate` e `no_answer_rate` são
   renderizados) e a pergunta que ela faz — "atividade abaixo de N" — é a mesma
   que o `sdr-consecutive-alerts` já responde por outro caminho
   (meta de atividades × dias consecutivos). A escrita é mantida para não perder
   o valor configurado, e nada no front finge compará-la.

4. **O motor de e-mail não muda nesta correção.** Fazer `sdr-consecutive-alerts`
   ler `sdr_alert_configs` exigiria decidir de quem é o limiar (a tabela é por
   usuário; a rotina é global) e calcular taxas por SDR que a função hoje não
   calcula. Isso é escopo de produto, não de conserto.

## Consequências

- O que o gestor salva volta na tela e passa a marcar a taxa real como fora do
  limite. Fim da promessa de configuração que o sistema não cumpria.
- Com o alerta no painel e não por e-mail, o aviso só aparece para quem abre a
  página de Atividades. Alerta ativo (e-mail/push) por taxa de rejeição depende
  do item 4 e continua pendente do dono.
- `sdr_alert_configs` não tem índice único em `(user_id, metric_type)`
  (`supabase/schema.sql:4295-4303`): a gravação atualiza a linha pelo `id`, como
  `useSDRPerformanceSettings` faz, em vez de `upsert` com `onConflict` — que
  falharia com 42P10. Criar o índice é endurecimento desejável e exige DDL.
