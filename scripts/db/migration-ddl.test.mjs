// Testes da isencao de schema.sql para migration sem DDL.
// Rodar: node --test scripts/db/migration-ddl.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MARCADOR_SEM_DDL,
  avaliarIsencao,
  declaraDdl,
  pediuIsencao,
} from './migration-ddl.mjs';

test('reconhece DDL de tabela, funcao, trigger, indice e policy', () => {
  for (const sql of [
    'CREATE TABLE public.x (id uuid);',
    'create or replace function public.f() returns void language sql as $$ select 1 $$;',
    'DROP TRIGGER IF EXISTS t ON public.x;',
    'CREATE UNIQUE INDEX idx ON public.x (id);',
    'CREATE POLICY "p" ON public.x FOR SELECT USING (true);',
    'ALTER TABLE public.x ADD COLUMN y text;',
    'CREATE MATERIALIZED VIEW public.mv AS SELECT 1;',
  ]) {
    assert.equal(declaraDdl(sql), true, sql);
  }
});

test('reconhece GRANT, REVOKE, COMMENT ON e RLS como DDL', () => {
  for (const sql of [
    'GRANT EXECUTE ON FUNCTION public.f() TO authenticated;',
    'REVOKE ALL ON TABLE public.x FROM anon;',
    "COMMENT ON TABLE public.x IS 'oi';",
    'ALTER TABLE public.x ENABLE ROW LEVEL SECURITY;',
  ]) {
    assert.equal(declaraDdl(sql), true, sql);
  }
});

test('migration so de dado, cron e backfill nao e DDL', () => {
  const sql = [
    '-- agenda o cron de 1 min',
    "INSERT INTO public.internal_edge_job_allowlist (job) VALUES ('x') ON CONFLICT DO NOTHING;",
    'DO $cron$',
    'BEGIN',
    "  PERFORM cron.schedule('x-1min', '* * * * *', 'SELECT public.trigger_internal_edge_job(''x'');');",
    'END;',
    '$cron$;',
    'UPDATE public.y SET z = 1 WHERE z IS NULL;',
    "DELETE FROM public.w WHERE id = '1';",
  ].join('\n');
  assert.equal(declaraDdl(sql), false);
});

test('DDL escondida dentro de DO/EXECUTE ainda conta', () => {
  const sql = "DO $$ BEGIN EXECUTE 'CREATE TABLE public.z (id int)'; END $$;";
  assert.equal(declaraDdl(sql), true);
});

test('DDL mencionada so em comentario nao conta', () => {
  const sql = [
    '-- esta migration NAO faz CREATE TABLE nenhum',
    'INSERT INTO public.x VALUES (1);',
  ].join('\n');
  assert.equal(declaraDdl(sql), false);
});

test('o marcador precisa ser a linha inteira', () => {
  assert.equal(pediuIsencao(`foo\n${MARCADOR_SEM_DDL}\nbar`), true);
  assert.equal(pediuIsencao(`  ${MARCADOR_SEM_DDL}  `), true);
  assert.equal(
    pediuIsencao(`-- isso nao vale: ${MARCADOR_SEM_DDL} porque tem texto depois`),
    false
  );
  assert.equal(pediuIsencao('nada aqui'), false);
});

test('isenta so quando ha marcador E nao ha DDL', () => {
  const semDdl = 'INSERT INTO public.x VALUES (1);';
  assert.equal(avaliarIsencao('a.sql', `${MARCADOR_SEM_DDL}\n${semDdl}`).isenta, true);
  assert.equal(avaliarIsencao('a.sql', semDdl).isenta, false);
});

test('marcador numa migration com DDL nao isenta, e explica por que', () => {
  const r = avaliarIsencao(
    'a.sql',
    `${MARCADOR_SEM_DDL}\nCREATE TABLE public.x (id int);`
  );
  assert.equal(r.isenta, false);
  assert.match(r.motivo, /declara DDL/);
});

test('sem marcador e sem DDL explica como pedir a isencao', () => {
  const r = avaliarIsencao('a.sql', 'INSERT INTO public.x VALUES (1);');
  assert.equal(r.isenta, false);
  assert.match(r.motivo, /marcador/);
});
