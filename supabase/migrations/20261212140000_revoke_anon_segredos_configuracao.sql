-- Tira dos papéis `anon` e `authenticated` o acesso às tabelas de segredo e de
-- configuração sensível. Diferente das migrations 20261212120000/130000, aqui
-- revogar de `authenticated` também é correto: nenhum usuário logado deve ler
-- segredo. Quem lê é `service_role`, pelas edge functions.
--
-- _internal_secrets guarda os segredos usados pelos crons. Hoje a única barreira
-- é a policy USING (false) WITH CHECK (false); o grant de tabela continua lá.
-- Manter as duas camadas é exatamente o objetivo — a policy NÃO é removida.

revoke all on table public._internal_secrets from anon;
revoke all on table public._internal_secrets from authenticated;

revoke all on table public.daily_challenge_rotations from anon;
revoke all on table public.daily_challenge_rotations from authenticated;
