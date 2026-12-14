-- Etapa 145 do docs/qa/04-PLANO.md -- a policy permissiva e provada contra o
-- catalogo, nao contra o texto da migration (achados A-144, A-148).
--
-- Por que este arquivo existe: `canonical-hardening_contract_test.ts` faz
-- assertMatch no arquivo .sql. Isso prova que o repositorio contem o DDL, nao
-- que o banco esta assim -- e A-43/A-04/A-46 sao exatamente casos em que os
-- dois divergem. Aqui a fonte e pg_policy/pg_class do banco vivo.
--
-- A regra do Postgres que torna a checagem suficiente: policies PERMISSIVE se
-- combinam com OR dentro do mesmo comando e papel. Basta UMA `USING (true)`
-- para o comando inteiro ficar visivel a qualquer autenticado, por mais
-- restritivas que as outras sejam. Logo "existe permissiva com USING/WITH
-- CHECK (true)" <=> "a tabela esta aberta para o papel da policy".
--
-- Escopo: tabelas de negocio com dado individual ou dinheiro. A lista das
-- tabelas de desempenho/previsao ja e gate da etapa 235
-- (rls_desempenho_por_papel_assertions.sql); aqui ficam as da cadeia
-- comercial e financeira.
--
-- Baseline de 12/2026: docs/estado/policies-snapshot.json (1052 policies) mostra
-- zero permissivas USING(true) nestas 16 tabelas -- por isso a suite e gate e
-- nao ratchet. Tabela nova nesta lista entra aberta e falha aqui na hora.
--
-- Somente leitura. Sem `-- pre-migration:`: nao depende de migration pendente.

BEGIN;

DO $t$
DECLARE
  alvos text[] := ARRAY[
    -- cadeia comercial
    'clients',
    'client_portfolio',
    'suppliers',
    'teams',
    'activities',
    -- cadeia de dinheiro
    'sales',
    'salespeople',
    'sales_goals',
    'commissions',
    'commission_bonus_awards',
    'user_roles',
    -- orcamento e pedido
    'quotes',
    'quote_items',
    'orders',
    'order_items',
    'order_status_events'
  ];
  v_tabela text;
  v_nome text;
  v_faltando text[] := ARRAY[]::text[];
  v_sem_rls text[] := ARRAY[]::text[];
  v_abertas text[] := ARRAY[]::text[];
BEGIN
  FOREACH v_tabela IN ARRAY alvos LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = v_tabela AND c.relkind = 'r'
    ) THEN
      v_faltando := array_append(v_faltando, v_tabela);
      CONTINUE;
    END IF;

    -- (1) RLS ligada. Sem isso nenhuma policy importa.
    IF NOT (SELECT c.relrowsecurity FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relname = v_tabela) THEN
      v_sem_rls := array_append(v_sem_rls, v_tabela);
    END IF;

    -- (2) Nenhuma permissiva liberando tudo. O cast de pg_node_tree para text
    --     normaliza USING (true) como 'true', qualquer que seja a grafia.
    FOR v_nome IN
      SELECT p.polname
      FROM pg_policy p
      JOIN pg_class c ON c.oid = p.polrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relname = v_tabela
        AND p.polpermissive
        AND (pg_get_expr(p.polqual, p.polrelid) = 'true'
             OR pg_get_expr(p.polwithcheck, p.polrelid) = 'true')
    LOOP
      v_abertas := array_append(v_abertas, v_tabela || ':' || v_nome);
    END LOOP;
  END LOOP;

  IF array_length(v_faltando, 1) > 0 THEN
    RAISE EXCEPTION
      'FAIL(145.1): tabela(s) alvo nao existem em public: %',
      array_to_string(v_faltando, ', ')
      USING HINT = 'A suite aponta para o schema real; renomear ou remover tabela exige atualizar a lista.';
  END IF;

  IF array_length(v_sem_rls, 1) > 0 THEN
    RAISE EXCEPTION
      'FAIL(145.2): RLS desligada em % tabela(s): %',
      array_length(v_sem_rls, 1), array_to_string(v_sem_rls, ', ')
      USING HINT = 'ALTER TABLE ... ENABLE ROW LEVEL SECURITY; sem RLS, policy nenhuma vale.';
  END IF;

  IF array_length(v_abertas, 1) > 0 THEN
    RAISE EXCEPTION
      'FAIL(145.3): policy permissiva USING(true)/WITH CHECK(true) abre % tabela(s): %',
      array_length(v_abertas, 1), array_to_string(v_abertas, ', ')
      USING HINT = 'PERMISSIVE combina com OR: uma unica USING(true) anula todas as restritivas daquele comando.';
  END IF;

  RAISE NOTICE 'OK(145): % tabelas sensiveis com RLS ligada e sem policy permissiva', array_length(alvos, 1);
END
$t$;

ROLLBACK;
