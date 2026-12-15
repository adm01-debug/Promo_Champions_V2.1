// Testes de regressão da regra F0537: node --test scripts/check-migrations.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findDestructiveWithoutScope, hasUtf8Bom } from './check-migrations.mjs';

test('não acusa DELETE FROM com WHERE', () => {
  assert.deepEqual(findDestructiveWithoutScope('DELETE FROM public.sales WHERE id = 1;'), []);
});

test('acusa DELETE FROM sem WHERE', () => {
  assert.deepEqual(findDestructiveWithoutScope('DELETE FROM public.sales;'), [
    'DELETE FROM sem WHERE',
  ]);
});

test('acusa TRUNCATE', () => {
  assert.deepEqual(findDestructiveWithoutScope('TRUNCATE public.sales;'), [
    'TRUNCATE (limpa a tabela inteira, não aceita WHERE)',
  ]);
});

test('acusa TRUNCATE ... CASCADE', () => {
  assert.deepEqual(findDestructiveWithoutScope('TRUNCATE public.sales CASCADE;'), [
    'TRUNCATE (limpa a tabela inteira, não aceita WHERE)',
  ]);
});

test('não acusa hardening: REVOKE TRUNCATE e trigger ON TRUNCATE', () => {
  assert.deepEqual(
    findDestructiveWithoutScope(
      'REVOKE TRUNCATE ON public.sales FROM anon; ' +
        'CREATE TRIGGER t AFTER TRUNCATE ON public.sales FOR EACH STATEMENT EXECUTE FUNCTION public.f();',
    ),
    [],
  );
});

test('acusa TRUNCATE mesmo com REVOKE na mesma migration', () => {
  assert.deepEqual(
    findDestructiveWithoutScope('REVOKE ALL ON public.sales FROM anon; TRUNCATE public.sales;'),
    ['TRUNCATE (limpa a tabela inteira, não aceita WHERE)'],
  );
});

test('não acusa DROP TABLE nem DROP FUNCTION', () => {
  assert.deepEqual(
    findDestructiveWithoutScope('DROP TABLE public.old_stuff; DROP FUNCTION public.dead_fn();'),
    [],
  );
});

test('acusa cada statement destrutivo separadamente no mesmo arquivo', () => {
  const sql = 'TRUNCATE public.a; DELETE FROM public.b WHERE x = 1; DELETE FROM public.c;';
  assert.deepEqual(findDestructiveWithoutScope(sql), [
    'TRUNCATE (limpa a tabela inteira, não aceita WHERE)',
    'DELETE FROM sem WHERE',
  ]);
});

test('não acusa DELETE dentro de bloco DO $$ ... $$ com WHERE', () => {
  const sql = 'DO $$ BEGIN DELETE FROM public.sales WHERE archived_at < now(); END $$;';
  assert.deepEqual(findDestructiveWithoutScope(sql), []);
});

test('acusa DELETE sem WHERE dentro de bloco DO $$ ... $$', () => {
  const sql = 'DO $$ BEGIN DELETE FROM public.sales; END $$;';
  assert.deepEqual(findDestructiveWithoutScope(sql), ['DELETE FROM sem WHERE']);
});
test('hasUtf8Bom acusa BOM UTF-8 no inicio do arquivo', () => {
  assert.equal(hasUtf8Bom(Buffer.from([0xef, 0xbb, 0xbf, 0x2d, 0x2d, 0x20])), true);
});

test('hasUtf8Bom aceita SQL sem BOM', () => {
  assert.equal(hasUtf8Bom(Buffer.from('-- migration\nCREATE TABLE x ();', 'utf8')), false);
});

test('hasUtf8Bom ignora arquivo vazio e truncado', () => {
  assert.equal(hasUtf8Bom(Buffer.from([])), false);
  assert.equal(hasUtf8Bom(Buffer.from([0xef, 0xbb])), false);
});
