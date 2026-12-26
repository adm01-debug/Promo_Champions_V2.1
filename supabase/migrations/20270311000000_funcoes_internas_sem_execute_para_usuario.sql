-- Tres funcoes SECURITY DEFINER ficaram executaveis por qualquer usuario
-- logado, sem nenhum chamador em src/ nem em supabase/functions/.
--
--   fn_marcar_dados_de_teste_existentes() — backfill de uma vez so, sem checagem
--     de papel: marca clientes, pedidos e orcamentos como teste em massa.
--   increment_sales_streak(uuid) — o vendedor soma +1 na propria sequencia a
--     cada chamada. A sequencia legitima vem do trigger tr_maintain_streaks.
--   log_rate_limit(text,text,text,boolean) — insere linhas arbitrarias em
--     rate_limit_logs, que check_rate_limit conta. As edge functions gravam
--     direto na tabela com service_role.
--
-- Corpos inalterados; muda so o privilegio. service_role continua executando.

REVOKE ALL ON FUNCTION public.fn_marcar_dados_de_teste_existentes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.increment_sales_streak(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.log_rate_limit(text, text, text, boolean) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.fn_marcar_dados_de_teste_existentes() TO service_role;
GRANT EXECUTE ON FUNCTION public.increment_sales_streak(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.log_rate_limit(text, text, text, boolean) TO service_role;
