-- O Realtime precisa mandar o valor ANTIGO para a tela saber que subiu de nivel.
--
-- CAUSA (medida em producao em 02/12/2026)
--   select c.relname, c.relreplident from pg_class c join pg_namespace n
--     on n.oid = c.relnamespace where n.nspname='public'
--      and c.relname in ('salesperson_xp','sales_streaks');
--   -- as duas respondem 'd' (default)
--
-- Com REPLICA IDENTITY `default`, o WAL registra apenas a CHAVE PRIMARIA das
-- colunas antigas, e o Realtime do Supabase entrega `payload.old` so com o id.
-- Em `CelebrationOverlayProvider.tsx` isso virava:
--
--   const oldLevel = calculateLevelFromXP(oldRecord.total_xp ?? 0);  // => nivel 1
--   const newLevel = calculateLevelFromXP(newRecord.total_xp ?? 0);  // nivel real
--   if (newLevel.level > oldLevel.level) { ...overlay de LEVEL UP em tela cheia... }
--
-- ou seja: `total_xp` antigo vinha `undefined`, o `?? 0` dizia "estava no nivel
-- 1", e o overlay disparava em QUALQUER update de XP de quem esta acima do
-- nivel 1 — a cada venda, nao ao subir de nivel.
--
-- `sales_streaks` entra pelo mesmo motivo: sem o `current_streak` antigo nao da
-- para saber se a sequencia CRUZOU um marco neste update ou se ja estava acima
-- dele. Hoje o provider nem assina essa tabela; a PR que acompanha esta
-- migration passa a assinar, e precisa do valor antigo para nao recelebrar os
-- marcos de 3 e 7 dias em cada venda de quem esta em 10.
--
-- CUSTO
-- REPLICA IDENTITY FULL faz o UPDATE registrar a linha antiga inteira no WAL.
-- Aqui e irrelevante: `salesperson_xp` tem 6 linhas e `sales_streaks` tem 9
-- (uma por vendedor), com poucas colunas pequenas e update esporadico. Nao e
-- algo que se faria numa tabela grande e quente como `sales`.
--
-- A tela tambem foi corrigida para FALHAR FECHADA: sem o valor antigo ela nao
-- celebra. Entao reverter esta migration volta ao comportamento "nunca
-- celebra", nunca ao "celebra errado".
--
-- Verificacao depois de aplicar:
--   select c.relname,
--          case c.relreplident when 'd' then 'default' when 'f' then 'full'
--               when 'n' then 'nothing' when 'i' then 'index' end as replica_identity,
--          now() as server_time
--     from pg_class c join pg_namespace n on n.oid = c.relnamespace
--    where n.nspname = 'public' and c.relname in ('salesperson_xp','sales_streaks');
--   -- esperado: full nas duas
--
--   select tablename from pg_publication_tables
--    where pubname = 'supabase_realtime' and tablename in ('salesperson_xp','sales_streaks');
--   -- esperado: as duas (ja estavam na publicacao antes desta migration)

ALTER TABLE public.salesperson_xp REPLICA IDENTITY FULL;
ALTER TABLE public.sales_streaks  REPLICA IDENTITY FULL;

COMMENT ON TABLE public.salesperson_xp IS
  'XP acumulado por vendedor. REPLICA IDENTITY FULL desde 20261202160000: o '
  'overlay de level-up compara o total_xp antigo com o novo, e com replica '
  'identity default o Realtime manda so a PK em payload.old — o overlay '
  'disparava em todo ganho de XP em vez de so na subida de nivel.';

COMMENT ON TABLE public.sales_streaks IS
  'Sequencia de dias com venda por vendedor. REPLICA IDENTITY FULL desde '
  '20261202160000: o overlay de marco de sequencia precisa do current_streak '
  'antigo para saber se o marco foi CRUZADO neste update, em vez de recelebrar '
  'marcos que a pessoa ja tinha passado.';
