-- Etapa: restaura o gatilho de updated_at em public.sequences.
--
-- POR QUE ESTA MIGRATION EXISTE
-- A migration 20261219290000 (remocao de gatilhos duplicados de updated_at)
-- removeu `set_updated_at` de 111 tabelas partindo da premissa de que cada
-- uma tinha DOIS gatilhos equivalentes (o generico `set_updated_at` e um
-- especifico por tabela chamando update_updated_at_column()). Em
-- public.sequences essa premissa era falsa: `set_updated_at` era o UNICO
-- gatilho de updated_at da tabela, nenhuma migration anterior criou o
-- gatilho especifico. Depois da remocao, UPDATE em public.sequences (toggles
-- de enabled/auto_pause/send_time_optimization, edicao de nome/channel_mix
-- em src/hooks/sequences/useSequences.ts, useAutoPause.ts,
-- useSendTimeOptimization.ts) nunca mais atualiza `updated_at` - nenhum desses
-- hooks seta a coluna manualmente.
--
-- O QUE ESTA MIGRATION FAZ
-- Recria o gatilho no padrao documentado em docs/SCHEMA_CONVENTIONS.md
-- ("updated_at obrigatorio"), mesmo nome/funcao/timing usado nas demais 110
-- tabelas (ex.: trg_race_cars_updated em public.race_cars).
--
-- IDEMPOTENTE: DROP TRIGGER IF EXISTS antes do CREATE.

DROP TRIGGER IF EXISTS trg_sequences_updated ON public.sequences;

CREATE TRIGGER trg_sequences_updated
  BEFORE UPDATE ON public.sequences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
