-- Etapa 090 (A-111): tirar a espera do despachante de cron do caminho critico.
--
-- A funcao `public.trigger_internal_edge_job` (criada em
-- `20261124120000_retry_trigger_internal_edge_job.sql`) fazia, por tentativa,
-- ate 4 iteracoes de `pg_sleep(2)` esperando o `net._http_response` gravar a
-- resposta — 8s por tentativa e ate 3 tentativas, ~24s de trabalhador do pg_cron
-- bloqueado por execucao. Com `cron.max_running_jobs = 32` e
-- `max_worker_processes = 6`, e jobs a cada 5 minutos, isso competia por
-- trabalhador com os jobs que precisam rodar.
--
-- O polling so serve para separar "resposta ja gravada" de "ainda em voo", e o
-- ramo de "ainda em voo" ja registra `response_pending` e retorna sem
-- re-enfileirar. Resposta de gateway chega em ~1s. Agora: 1 consulta imediata e
-- 1 apos 1s — no maximo 1s por tentativa, ~3s na pior execucao completa.
--
-- ESCOPO REVISADO EM 2026-12-24, e o motivo importa: a primeira versao desta
-- migration recriava o corpo de polling inteiro e, com ele, trazia de volta tres
-- defeitos ja corrigidos -- (a) allowlist em ARRAY embutido em vez da tabela
-- `internal_edge_job_allowlist` (regressao da `20261209015000`), (b) disparo
-- direto por `net.http_post`, sem passar por `post_internal_edge_job` (regressao
-- da `20261124130000`), (c) nenhuma linha nova em `edge_retry_events` do cron de
-- reconciliacao. Ou seja: derrubaria justamente a `20261219310000`, que
-- restaura o retry. Como a definicao vigente desde `20261219310000` ja DELEGA
-- para `post_internal_edge_job`, o polling de que esta etapa fala nao esta mais
-- no caminho: `20261219310000` nao tem nenhum `pg_sleep`. Aqui so se confirma a
-- definicao vigente, para o efeito da etapa (trabalhador do cron nao fica
-- parado) ficar travado por uma migration explicita e nao regredir por acidente.
-- A regra de re-tentativa, a allowlist por tabela, o registro em
-- `edge_retry_events` e o retorno de `v_request_id` ficam EXATAMENTE como
-- estavam nos arquivos anteriores.
--
-- Nao medido: a duracao real dos jobs (`cron.job_run_details`) — depende de
-- acesso ao banco de producao, que esta bloqueado nesta sessao. A reducao e
-- segura independentemente do numero, porque corta espera sem trocar decisao.

-- Corpo identico ao de `20261219310000_restaura_retry_do_trigger_internal_edge_job.sql`
-- (linhas 93-109): valida contra a tabela de allowlist e delega a
-- `post_internal_edge_job`, sem polling neste nivel.
CREATE OR REPLACE FUNCTION public.trigger_internal_edge_job(p_function_name text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'net'
AS $function$
BEGIN
  IF p_function_name IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.internal_edge_job_allowlist AS a
    WHERE a.function_name = p_function_name
  ) THEN
    RAISE EXCEPTION 'internal_edge_job_not_allowed'
      USING HINT = format('Inclua %L em public.internal_edge_job_allowlist.', p_function_name);
  END IF;

  RETURN public.post_internal_edge_job(p_function_name, 1, 3);
END;
$function$;
