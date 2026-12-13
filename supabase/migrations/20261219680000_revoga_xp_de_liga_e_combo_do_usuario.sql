-- [Etapa 072 — 04-PLANO.md] Revogar as funcoes de gamificacao que o vendedor pode
-- chamar sobre si (Achado A-137).
--
-- PROBLEMA
-- `public.add_league_weekly_xp(uuid, integer)` e `public.increment_combo(uuid)`
-- sao SECURITY DEFINER, tem GRANT EXECUTE para `authenticated`
-- (schema.sql:33851 e 34392) e o unico controle que fazem e comparar
-- `get_current_salesperson_id()` com o id recebido. Ou seja: o proprio vendedor
-- pode somar XP de liga (`league_members.weekly_xp`, que decide ranking, ligas e
-- premiacao) e combo (`combo_tracking.current_multiplier`) sobre si mesmo, sem
-- contrapartida nenhuma no servidor. As policies de UPDATE dessas duas tabelas
-- sao so de admin (schema.sql:28742 e 27289) — o grant da RPC e o unico caminho
-- que fura isso.
--
-- MEDIDO NO MAIN `c9416e47b`: nenhuma tela nem edge function chama as duas
-- (`grep -rn "add_league_weekly_xp|increment_combo" src/ supabase/functions/`
-- so encontra `src/integrations/supabase/types.ts`).
--
-- ESCOPO
-- A etapa pedia revogar o grupo de tres incluindo `increment_goal_progress`.
-- Essa ficou FORA: passou a ter chamador legitimo no front depois da auditoria
-- (`src/hooks/gamification/useIncrementGoalProgress.ts:33`, usado por
-- `RegistrarAvancoMetaDialog.tsx`) e revogar quebraria a tela. Ver a linha 072 e
-- a tabela de divergencias em docs/qa/05-PROGRESSO.md.
--
-- Os corpos das funcoes NAO mudam — so o privilegio. `service_role` continua com
-- EXECUTE, entao crons e edge functions que venham a usa-las seguem funcionando.

REVOKE ALL ON FUNCTION public.add_league_weekly_xp(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.increment_combo(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.add_league_weekly_xp(uuid, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.increment_combo(uuid) TO service_role;

-- ── Verificacao (rodar no banco de destino depois de aplicar) ───────────────
--   SELECT p.proname, r.rolname
--     FROM pg_proc p
--     JOIN pg_roles r ON has_function_privilege(r.oid, p.oid, 'EXECUTE')
--    WHERE p.proname IN ('add_league_weekly_xp', 'increment_combo')
--      AND r.rolname IN ('anon', 'authenticated', 'service_role');
--   -- esperado: apenas service_role