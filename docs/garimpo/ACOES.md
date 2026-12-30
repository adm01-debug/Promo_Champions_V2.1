# Garimpo onda 3 — o que fazer, na ordem

Fonte: `INVENTARIO.md` (mesma pasta). Prova do inventário: `garimpo_confere.py` →
**F1 sem veredito: 0 · F3 sem veredito: 0 · fontes ausentes: nenhuma**.

## Já resolvido nesta rodada

- 11 PRs abertas repetidas **fechadas** com prova e tag `arquivo/2026-12-31/pr<N>`:
  #1863, #1866, #1889, #1890, #1891, #1892, #1895, #1912, #1913, #1914, #1915.
- O que elas traziam de verdade já entrou pelas PRs #1947 (mergeada) e #1949/#1951 (abertas).

## Falta conserto — grupos com prova (C)

1. **`supabase/functions/bitrix24-sync/index.ts`** — apagado e pedido por 7 PRs fechadas
   (#1304, #1375, #1376, #1379, #1460, #1461, #1494). O Bitrix saiu do ecossistema; decidir se a
   função sai do código de vez (veredito E com ordem registrada) ou volta. Sem decisão = C.
2. **`.github/workflows/edge-functions-bundle.yml` e `edge-functions-input-validation.yml`**
   (#1125, #1163) — não existem na main. Fluxos de CI: quem mexe em workflow precisa de liberação.
3. **`src/utils/csvImport.ts` + teste** (#1293) — importador de CSV do funil não está na main.
4. **`supabase/migrations/20261202180000`/`20261203130000`/`20261212000000`** (#944, #946, #1080,
   #1266) — crons de renovação e relatórios; conferir se o agendamento foi refeito com outro nome.
5. **`20270298000000_comissao_unica_de_4_por_cento.sql`** (#1810) — comissão única de 4% não tem par
   na main. Dinheiro: prioridade alta.
6. **`20270292000000_enum_integration_kind_sem_bitrix.sql`** (#1794) — Bitrix fora do enum; junto com 1.
7. **`20270340000000_barramento_kit_0230.sql`** (#1874) — kit 0.20.7→0.23.0; a main já tem a 0231.
8. **F3 — 1687 arquivos apagados** em 160 commits, sem ordem do dono registrada (G050/G051). Devolver
   por lote, começando pelos 7 arquivos de `.github`/`src` citados acima.

## Próxima rodada

- Devolver os lotes 1–4 e 8 (até 6 arquivos por PR, sem banco).
- 2, 5, 6 e 7 vão em PR de banco/CI, com liberação do dono.
