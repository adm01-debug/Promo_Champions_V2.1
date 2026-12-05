# Reverificação das pendências — 05/12/2026

Reverificação, item a item, dos 2.636 itens que a auditoria de 29/11
([funcionalidades-pendentes-2026-11-29](../funcionalidades-pendentes-2026-11-29/README.md)) deixou abertos.
A comparação foi feita contra a `main` `0d58dec` (05/12) e o banco de produção `usyxfpqlsspldubptrdl`,
com a identidade conferida (5/5 tabelas do CRM, 414 tabelas em `public`). Foi tudo só leitura.

Além disso, quatro varreduras cobriram o que a auditoria de 29/11 não cobria:

1. docs escritos depois da auditoria: `DECISOES_PENDENTES_DO_DONO.md`, `pendencias/*`, `PENDENCIAS.md`, `FUNCIONALIDADES_SEM_UI`;
2. `RELATORIO_CI.md` e os planos de CI (`PLANO_CI_WORKFLOWS_2026-10-01`, `PLANO_WORKFLOWS_100_ETAPAS_2026-09-27`);
3. trabalho parado no GitHub: PRs abertas e PRs fechadas sem merge desde 01/10;
4. estado atual do banco: crons, falhas reais em `edge_retry_events`, migrations não aplicadas e dados de teste.

## Método

- **68 lotes por domínio.** Cada item foi relido no código atual e no banco.
- **Agente cético.** Para cada item que virou "implementado", um segundo agente tentou refutar a conclusão. Os 60 itens refutados continuam abertos (`contestado`).
- **Deduplicação.** Os itens das varreduras extras foram deduplicados por F-id contra a base (14 duplicados removidos). Ainda restam ~5 sobreposições entre as varreduras de GitHub e de banco atual.

## Números

Da base de 2.636 itens, 273 foram concluídos ou descartados desde 29/11. **2.363 seguem abertos.**
As varreduras extras somaram **108 itens novos**.

| Categoria                                          | Base 29/11 |   Novos |      Total |
| -------------------------------------------------- | ---------: | ------: | ---------: |
| Parcial (existe, mas falta ligar de ponta a ponta) |      1.020 |      13 |      1.033 |
| Planejado e nunca iniciado                         |        473 |      34 |        507 |
| Implementado de forma errada                       |        306 |      17 |        323 |
| Iniciado e abandonado                              |        304 |       2 |        306 |
| Paralisado ou bloqueado                            |        203 |      29 |        232 |
| Não verificável                                    |         57 |      13 |         70 |
| **Total**                                          |  **2.363** | **108** | **≈2.465** |

Dependem do dono (decisão, secret, custo ou regra 8): **296**.

### Por domínio (base de 29/11 ainda aberta)

| Domínio                 | Abertos | Não iniciado | Abandonado | Paralisado | Errado | Parcial | Não verif. |
| ----------------------- | ------: | -----------: | ---------: | ---------: | -----: | ------: | ---------: |
| infra_ci_testes_deploy  |     615 |          121 |         68 |         75 |     40 |     288 |         23 |
| seguranca_lgpd_admin    |     373 |           64 |         57 |         39 |     53 |     143 |         17 |
| dados_banco             |     241 |           62 |         20 |         24 |     22 |     113 |          0 |
| gamificacao_race        |     166 |           16 |         35 |          0 |     25 |      89 |          1 |
| frontend_ux_transversal |     163 |           31 |         19 |          1 |     19 |      92 |          1 |
| vendas_cotacoes_pedidos |     114 |           18 |         11 |         17 |     18 |      50 |          0 |
| integracoes_plataforma  |     101 |           24 |         11 |         20 |     11 |      29 |          6 |
| pipeline_leads          |      96 |           24 |         16 |          7 |     11 |      38 |          0 |
| forecast_bi_relatorios  |      94 |           13 |         19 |          0 |     25 |      36 |          1 |
| ia_coaching_assistente  |      91 |           12 |         10 |          1 |     23 |      44 |          1 |
| sdr_cadencias_email     |      86 |           36 |         10 |          6 |     12 |      19 |          3 |
| crm_core                |      80 |           28 |         12 |          3 |     17 |      20 |          0 |
| winloss_competitivo     |      42 |            6 |          3 |          0 |     13 |      20 |          0 |
| customer_success        |      41 |            3 |          9 |          1 |      7 |      20 |          1 |
| whatsapp_multicanal_voz |      41 |            5 |          3 |          7 |      9 |      14 |          3 |
| outros                  |      19 |           10 |          1 |          2 |      1 |       5 |          0 |

## Quebrado hoje em produção (com evidência)

- **Estoque:** 3 triggers em `sales` (`tr_manage_stock`, `tr_update_product_stock`, `tr_handle_stock_on_sale`) descontam e estornam o mesmo estoque. Os três só olham o status `completed`, que tem 0 vendas, porque as vendas usam won/closed (F6050/F6051).
- **Comissão:** `transition_commission_status` aceita `p_actor` vindo do cliente e não impede o dono da comissão de aprová-la (F3928).
- **Crons:** o `pg_cron` mostra tudo verde, mas `edge_retry_events` registra as falhas reais.

  | Cron ou função               | Erro                      | Causa                             |
  | ---------------------------- | ------------------------- | --------------------------------- |
  | `wal-health-alert`           | 500 a cada minuto         | falta permissão em `pg_ls_waldir` |
  | `bitrix24-sync`              | 503 em 100% das execuções | secret `BITRIX24_DOMAIN` ausente  |
  | `winloss-webhook-dispatcher` | 400 a cada 5 minutos      | o cron não envia evento           |
  | 6 crons agendados pela #968  | 401 sempre                | as funções exigem JWT de usuário  |

  O alerta de cron só lê `cron.job_run_details`, então nenhuma dessas falhas aparece.

- **`merge_clients`:** quebra ao fazer UPDATE em `public.lead_scenarios` e `public.notes`, tabelas que não existem.
- **5 migrations de 02/12 nunca aplicadas:** o giro da roleta continua forjável, o MFA TOTP roda sem `extensions` no `search_path` e falta a policy admin em `page_analytics`.
- **Receita ganha:** 100% vem de dado de teste (`__aug2026__`, Cliente Demo, E2E). O E2E do CI continua gravando pedidos em produção.
- **MFA:** a aba SMS é stub (`setup_sms_mfa`). A verificação usa o RPC legado e ignora os fatores nativos (F5807/F5818).
- **Arena:** "1,248 Players / ONLINE" é texto fixo (`src/pages/ArenaCompetitiva.tsx:223-230`). O quiz diário não credita XP (F0970).

## PRs paradas (aguardam o dono pela regra 8)

- **Resgates abertos:** #960, #962, #965, #966, #967, #969 e #973 (todos com migration ou workflow).
- **Largadas:** #904 (token do Bitrix) e #570 (exige superusuário).

## Arquivo

[itens.csv](itens.csv) tem os 2.471 itens: os 2.363 da base e os 108 novos. Colunas:

| Coluna            | Conteúdo                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| `id`              | F-id do item                                                                                           |
| `dominio`         | domínio do item                                                                                        |
| `categoria`       | uma das categorias da tabela de números                                                                |
| `depende_do_dono` | se depende de decisão, secret, custo ou regra 8                                                        |
| `o_que_falta`     | o que falta para o item ficar pronto                                                                   |
| `evidencia`       | arquivo:linha, query ou run que sustenta a conclusão                                                   |
| `fonte`           | `auditoria-29-11` (base) ou `extra-docs_novos`, `extra-ci`, `extra-github`, `extra-banco_vivo` (novos) |
