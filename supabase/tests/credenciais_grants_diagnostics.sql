-- Sonda read-only: quem alcanca as tabelas que guardam credencial.
--
-- Somente leitura: nenhum INSERT/UPDATE/DDL. E RELATORIO, nao gate — falha so
-- se o proprio SQL quebrar. O objetivo e transformar "precisa conferir no
-- banco" em "o proximo run do CI responde".
--
-- POR QUE EXISTE
-- O item 18 de docs/pendencias/backlog-verificado.md esta aberto desde a
-- auditoria com o texto "Credenciais Twilio/Meta legiveis por manager;
-- external-db-bridge e ferramentas de teste — reconferir grants no banco", e a
-- propria entrada registra que ninguem conferiu. Nenhuma sessao tinha o banco
-- quando precisava: a de 02/12/2026 encontrou o Supabase em 403 na Management
-- API e no gateway MCP, e por isso o item seguiu "pendente" sem numero.
--
-- METADE DO ITEM JA DA PARA AFIRMAR PELA FONTE, e esta sonda existe para a
-- outra metade. Em supabase/schema.sql:27254-27267 as quatro policies de
-- public.channel_credentials (SELECT, INSERT, UPDATE, DELETE) sao
-- `USING ((owner_id = auth.uid()) OR is_admin_or_manager(auth.uid()))` — ou
-- seja gerente le, altera e apaga credencial de QUALQUER dono, nao so a
-- propria. Isso e leitura de arquivo, nao do banco, e confere com o texto do
-- item. O que NAO da para afirmar sem banco:
--   1. o grant de TABELA (um REVOKE para authenticated tornaria a policy
--      irrelevante, e o contrario tambem: policy restritiva com grant aberto
--      ainda depende de a RLS estar LIGADA);
--   2. se a RLS esta habilitada e forcada em cada uma dessas tabelas;
--   3. quantas credenciais existem de fato — com zero linha a exposicao e
--      latente, e isso muda a urgencia da decisao;
--   4. o estado de _internal_secrets, api_tokens e integration_secret_refs,
--      que a entrada do backlog nem nomeia.
--
-- O QUE ESTA SONDA NAO PROVA, dito de proposito para ninguem ler o resultado
-- como prova de ausencia: ela olha apenas as tabelas listadas abaixo. Segredo
-- guardado em coluna de outra tabela, em Vault, em secret de edge function ou
-- em variavel de ambiente nao aparece aqui.

\echo '## 0. tabelas examinadas'
WITH alvo(tabela, motivo) AS (
  VALUES
    ('channel_credentials',  'Twilio/Meta/Z-API: o item 18 nomeia esta'),
    ('_internal_secrets',    'chaves que o dispatcher de cron usa'),
    ('api_tokens',           'token de API de terceiro'),
    ('integration_secret_refs', 'referencia de segredo de integracao'),
    ('integration_connections', 'conexao de integracao'),
    ('embedded_report_tokens',  'token de relatorio embutido'),
    ('report_embed_tokens',     'idem, nome alternativo no schema'),
    ('webauthn_credentials',    'credencial de login sem senha')
)
SELECT a.tabela,
       a.motivo,
       (c.oid IS NOT NULL) AS existe
FROM alvo a
LEFT JOIN pg_class c
       ON c.relname = a.tabela
      AND c.relnamespace = 'public'::regnamespace
ORDER BY a.tabela;

\echo '## 1. grant de tabela por papel (o que o papel alcanca ANTES da RLS)'
SELECT c.relname                                              AS tabela,
       r.rolname                                              AS papel,
       has_table_privilege(r.rolname, c.oid, 'SELECT') AS pode_ler,
       has_table_privilege(r.rolname, c.oid, 'INSERT') AS pode_inserir,
       has_table_privilege(r.rolname, c.oid, 'UPDATE') AS pode_atualizar,
       has_table_privilege(r.rolname, c.oid, 'DELETE') AS pode_apagar
FROM pg_class c
CROSS JOIN pg_roles r
WHERE c.relnamespace = 'public'::regnamespace
  AND c.relkind = 'r'
  AND c.relname IN ('channel_credentials', '_internal_secrets', 'api_tokens',
                    'integration_secret_refs', 'integration_connections',
                    'embedded_report_tokens', 'report_embed_tokens',
                    'webauthn_credentials')
  AND r.rolname IN ('anon', 'authenticated', 'service_role')
ORDER BY c.relname, r.rolname;

\echo '## 2. RLS ligada e forcada? (sem isso, o grant da secao 1 e tudo)'
SELECT c.relname      AS tabela,
       c.relrowsecurity   AS rls_ligada,
       c.relforcerowsecurity AS rls_forcada_para_o_dono,
       (SELECT count(*) FROM pg_policies p
         WHERE p.schemaname = 'public' AND p.tablename = c.relname) AS policies
FROM pg_class c
WHERE c.relnamespace = 'public'::regnamespace
  AND c.relkind = 'r'
  AND c.relname IN ('channel_credentials', '_internal_secrets', 'api_tokens',
                    'integration_secret_refs', 'integration_connections',
                    'embedded_report_tokens', 'report_embed_tokens',
                    'webauthn_credentials')
ORDER BY c.relname;

\echo '## 3. as policies em vigor, e se o predicado cita is_admin_or_manager'
SELECT p.tablename                                           AS tabela,
       p.policyname                                          AS policy,
       p.cmd                                                 AS comando,
       p.roles::text                                         AS papeis,
       (COALESCE(p.qual, '') || COALESCE(p.with_check, ''))
         ILIKE '%is_admin_or_manager%'                        AS alcanca_gerente,
       (p.cmd = 'ALL' AND p.with_check IS NULL)               AS using_vale_de_escrita
FROM pg_policies p
WHERE p.schemaname = 'public'
  AND p.tablename IN ('channel_credentials', '_internal_secrets', 'api_tokens',
                      'integration_secret_refs', 'integration_connections',
                      'embedded_report_tokens', 'report_embed_tokens',
                      'webauthn_credentials')
ORDER BY p.tablename, p.policyname;

-- `using_vale_de_escrita` nao e curiosidade: em policy com cmd ALL e
-- with_check NULL o Postgres usa a expressao do USING como checagem de
-- escrita. Uma policy escrita para "ler a propria linha" vira, em silencio,
-- "escrever a propria linha". Esta sessao consertou um caso desses em
-- available_spins (migration 20261202150000).

\echo '## 4. quantas credenciais existem de fato (exposicao real x latente)'
SELECT 'channel_credentials' AS tabela, count(*) AS linhas,
       count(DISTINCT owner_id) AS donos,
       count(*) FILTER (WHERE enabled) AS habilitadas
FROM public.channel_credentials;

\echo '## 5. canais presentes (sem revelar valor de credencial)'
SELECT channel,
       count(*) AS linhas,
       count(*) FILTER (WHERE enabled) AS habilitadas,
       max(updated_at)::date AS ultima_alteracao
FROM public.channel_credentials
GROUP BY channel
ORDER BY linhas DESC;

-- Nenhuma secao desta sonda seleciona coluna de valor de credencial (token,
-- secret, api_key e afins). O log do CI e publico no repositorio publico:
-- contagem e metadado podem aparecer, valor nao.

\echo '## 6. o que decide o item 18'
\echo 'Com linhas > 0 na secao 4 e alcanca_gerente = true na secao 3, a'
\echo 'exposicao e REAL e a decisao do dono e: gerente deve alcancar credencial'
\echo 'de outro dono, ou a policy passa a exigir owner_id = auth.uid() e o'
\echo 'acesso de gestao vai por RPC SECURITY DEFINER com auditoria?'
\echo 'Com 0 linhas, a exposicao e LATENTE e a mesma decisao fica mais barata.'
