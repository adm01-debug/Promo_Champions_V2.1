# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-23 11:27 UTC

- **functions** adicionado (1): `public.tg_supply_outbox_vinculo_singu()`
- **migrations** adicionado (1): `20270263000000_supply_outbox_leva_empresa_do_singu`
- **triggers** adicionado (1): `public.supply_outbox.trg_supply_outbox_vinculo_singu`

## 2026-12-23 00:30 UTC

- **functions** alterado (1): `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`
- **migrations** adicionado (1): `20270262000000_evento_sem_destino_fica_na_outbox`

## 2026-12-22 22:11 UTC

- **constraints** alterado (3): `public.cadence_ab_assignments.cadence_ab_assignments_prospect_cadence_id_fkey`, `public.cadence_tasks.cadence_tasks_prospect_cadence_id_fkey`, `public.quote_client_approval_evidence.quote_client_approval_evidence_quote_id_fkey`
- **migrations** adicionado (1): `20270261000000_apagar_orcamento_leva_prova_e_cadencia`

## 2026-12-22 21:10 UTC

- Snapshot inicial.

