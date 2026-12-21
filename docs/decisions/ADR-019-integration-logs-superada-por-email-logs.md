# ADR-019 — `integration_logs` está superada por `email_logs`

**Status:** aceito · **Data:** 2026-12-18 · **Achado:** varredura escritor-sem-leitor / leitor-sem-escritor (grupo `integracao-entrada`)

## Contexto

`public.integration_logs` entrou na varredura como "escritor sem leitor". Ao ler
o código, a classificação está **invertida**: a tabela não tem escritor **nem**
leitor em runtime.

- **Único `INSERT` do repositório inteiro:**
  `supabase/migrations/20260509115652_088f7d98-dabd-43e6-b438-b1e778e04fac.sql:29-33`,
  duas linhas sob o comentário literal `-- Example seed for initial validation`
  (`config_check` de e-mail e de push). Nenhuma edge function e nenhum arquivo de
  `src/` grava nela.
- **O leitor foi removido de propósito, e o motivo está escrito no código:**
  `src/components/dashboard/IntegrationStatusPanel.tsx:82-87` —
  "`integration_logs` nao tem produtor: nenhuma funcao do sistema grava nela,
  entao a leitura voltava sempre vazia e o painel nunca mostrava evento real.
  `email_logs` e a fonte de verdade - gravada por `send-transactional-email`,
  `send-alert-notifications`, `sdr-consecutive-alerts` e demais funcoes de envio."
  O painel passou a ler `email_logs` em `:87-89`.
- **A decisão já está travada por teste:**
  `src/components/dashboard/IntegrationStatusPanel.test.tsx:69-77`
  (`expect(from).not.toHaveBeenCalledWith('integration_logs')`).

O que ainda toca a tabela são apenas rotinas de governança, não fluxo de negócio:

- anonimização LGPD — `supabase/schema.sql:11690` e
  `supabase/migrations/20261019153000_lgpd_gamificacao_r2.sql:833` (`UPDATE`);
- retenção de 90 dias —
  `supabase/migrations/20261001151000_log_retention_indexes_and_purge.sql:69-70,110`
  e `supabase/schema.sql:23885`;
- revogação de `anon` — `supabase/migrations/20261220001300_revoke_anon_lote_195.sql:31`.

Cegueiras checadas antes de concluir: nenhuma view referencia a tabela; o único
trigger é `trg_integration_logs_updated_at` (`supabase/schema.sql:29111`), que só
carimba `updated_at`; não há acesso direto por `/rest/v1` nem `INSERT` montado em
string de SQL dentro de função do banco.

## Decisão

`integration_logs` fica registrada como **tabela legada, superada por
`email_logs`**. Não se cria produtor e **não se cria tela** para ela: a decisão de
abandoná-la já foi tomada, implementada e coberta por teste.

A policy de leitura `Admins and managers can view integration logs`
(`supabase/schema.sql:30366`) permanece **sem consumidor por decisão, não por
esquecimento** — este ADR existe para que a próxima varredura não a trate como
ponta solta e tente "ligar" o painel de volta.

## Consequências

1. Nenhuma mudança de código. O desligamento já está feito em
   `IntegrationStatusPanel.tsx` e travado pelo teste.
2. A tabela continua como alvo de LGPD e de retenção de 90 dias — essas rotinas
   não devem ser removidas enquanto a tabela existir.
3. `docs/DEAD_TABLES.md` **não** lista `integration_logs` — este ADR passa a ser
   o único registro da decisão, e é para cá que a próxima varredura deve olhar.

## O que fica para o dono

O `DROP TABLE public.integration_logs` é dado em produção e exige aval do dono
(AGENTS §5.8). Enquanto não houver esse aval, a tabela fica como está:
sem produtor, sem leitor, coberta por LGPD e retenção.

## Não verificado

Se as duas linhas do seed de validação ainda existem em produção: o PAT do
Supabase desta sessão responde 401, nenhuma consulta ao banco real foi feita.
