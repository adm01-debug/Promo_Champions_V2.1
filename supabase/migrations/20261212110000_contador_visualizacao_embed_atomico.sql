-- Contador de visualização do relatório público passa a ser atômico.
--
-- Antes: a edge function lia view_count, somava 1 no JavaScript e gravava.
-- Dois acessos simultâneos ao mesmo link liam o mesmo valor e gravavam o
-- mesmo resultado, então N acessos concorrentes viravam 1.
--
-- Agora: UPDATE ... SET view_count = view_count + 1 numa função só, que o
-- Postgres serializa por linha. Continua sendo disparo sem espera na edge
-- (a resposta do relatório não pode atrasar por causa do contador).

create or replace function public.increment_embed_view(p_token_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.report_embed_tokens
     set view_count = coalesce(view_count, 0) + 1,
         last_viewed_at = now()
   where id = p_token_id;
$$;

comment on function public.increment_embed_view(uuid) is
  'Incrementa o contador de visualizações do link público de forma atômica. Chamada pela edge report-embed-public com service role.';

revoke all on function public.increment_embed_view(uuid) from public;
revoke all on function public.increment_embed_view(uuid) from anon;
revoke all on function public.increment_embed_view(uuid) from authenticated;
grant execute on function public.increment_embed_view(uuid) to service_role;
