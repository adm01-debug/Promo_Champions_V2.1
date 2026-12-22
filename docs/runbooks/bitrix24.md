# Runbook — Bitrix24 (REMOVIDO do ecossistema)

> **REMOVIDO do ecossistema em 21/12/2026.** O Bitrix24 foi trocado pelos
> sistemas próprios da Promo (decisão do dono, 17/12/2026). O que existia:
>
> | Peça | Estado |
> |---|---|
> | Edge functions `bitrix24-oauth`, `bitrix24-sync` | **removidas do repositório** (as publicadas em produção não têm mais código e estão sem secrets) |
> | UI `/admin/conexoes` → aba Bitrix24, página `/bitrix24`, `BitrixSyncHistory` | removidas; as rotas `/bitrix24` redirecionavam para `/admin/conexoes` e foram retiradas |
> | Card "Bitrix24 Sync" em Admin → Sistema | removido |
> | Alerta de falhas consecutivas em `cron-failure-alerter` | removido |
> | Secrets `BITRIX24_*` | já não existem no projeto Supabase |
> | Tabela `bitrix24_sync_logs` (836 linhas, todas `error`, 0 sincronizadas) | **mantida** como histórico; nenhum código lê mais |
> | Coluna `icp_data.bitrix_id` (0 de 102 preenchidas) | **mantida** por compatibilidade de schema/tipos |
>
> O equivalente funcional (ICP e dados de cliente) agora é nativo:
> `fn_calculate_icp_score()`, `fn_icp_sync_client()` e
> `fn_icp_recalcular_por_parametros()` — ver `docs/ICP_NATIVO.md` e a migration
> `20270220000000_icp_nativo_sem_bitrix`.
>
> A suíte `supabase/tests/bitrix_fora_do_ecossistema_assertions.sql` vigia que
> nenhum cron, allowlist ou função volte a depender do Bitrix24. **Se algo
> voltar a citar Bitrix24, a suíte fica vermelha — não reative.**
