-- Etapa 027 do plano de QA: revoga o DML anônimo/autenticado em tabelas de
-- segredo e configuração interna de cron, usadas só por service_role (edge
-- functions). A única barreira hoje é a policy "Deny all access" (USING
-- (false) WITH CHECK (false)); o grant de tabela continua liberado para
-- anon e authenticated (supabase/schema.sql:32192-32193, :32611-32612),
-- então HTTP 200 com [] é o papel sendo rejeitado pela policy, não pelo
-- grant. Defesa em profundidade: grant e policy são filtros em série, e o
-- padrão já adotado para esta mesma classe de tabela é só conceder a
-- service_role (public.geocode_cache, schema.sql:32868).
--
-- public._internal_secrets guarda os segredos usados pelos crons internos
-- (coaching_cron_secret, anon_key, functions_base_url, etc. — ver
-- supabase/functions/_shared/secret-refs.ts e cron-job-auth.ts). Confirmado
-- com `grep -rln "_internal_secrets" supabase/functions/` + inspeção: todos
-- os 28 leitores (sales-dispatch, check-lead-sla, qbr-scheduler,
-- generate-urgent-client-tasks, _shared/secret-refs.ts,
-- _shared/cron-job-auth.ts, etc.) usam createClient com
-- SUPABASE_SERVICE_ROLE_KEY — nenhum usa o client do usuário (getUserClient)
-- para ler esta tabela. `grep -rn "_internal_secrets" src/` só encontra a
-- entrada gerada em src/integrations/supabase/types.ts (tipagem, não leitura).
--
-- public.daily_challenge_rotations guarda a configuração dos crons de
-- rotação do desafio diário; mesma causa raiz (etapa 025/026) e mesmo
-- modelo: acesso só por service_role.
--
-- Diferente da etapa 025 (onde authenticated precisa manter o grant para
-- exercer uma policy própria), aqui authenticated também sai: nenhum
-- usuário logado deve ler segredo ou configuração interna de cron, e as
-- duas tabelas só têm a policy "Deny all access" (sem policy FOR
-- authenticated que precise do grant para funcionar).
--
-- A policy "Deny all access to _internal_secrets" / "... daily_challenge_rotations"
-- (USING (false) WITH CHECK (false)) NÃO é removida — as duas camadas juntas
-- são o objetivo desta etapa, não uma ou outra.

REVOKE ALL ON TABLE public._internal_secrets FROM anon, authenticated;

REVOKE ALL ON TABLE public.daily_challenge_rotations FROM anon, authenticated;
