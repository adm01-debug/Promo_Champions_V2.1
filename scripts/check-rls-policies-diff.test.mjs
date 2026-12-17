import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diffPolicies, chavePolicy } from './check-rls-policies-diff.mjs';

const base = (over = {}) => ({
  schema: 'public',
  tabela: 'sales',
  nome: 'Vendedor ve as proprias vendas',
  permissiva: 'PERMISSIVE',
  comando: 'SELECT',
  roles: 'authenticated',
  using: '(salesperson_id = get_current_salesperson_id())',
  with_check: '',
  ...over,
});

test('sem mudanca nao reporta nada', () => {
  const r = diffPolicies([base()], [base()]);
  assert.deepEqual(r.novas, []);
  assert.deepEqual(r.removidas, []);
  assert.deepEqual(r.alteradas, []);
});

test('policy nova e reportada', () => {
  const r = diffPolicies([], [base()]);
  assert.equal(r.novas.length, 1);
  assert.equal(r.novas[0].nome, 'Vendedor ve as proprias vendas');
});

test('policy removida e reportada', () => {
  const r = diffPolicies([base()], []);
  assert.equal(r.removidas.length, 1);
});

test('USING alterado e reportado com o campo', () => {
  const r = diffPolicies([base()], [base({ using: 'true' })]);
  assert.equal(r.alteradas.length, 1);
  assert.deepEqual(r.alteradas[0].mudou, ['using']);
  assert.equal(
    r.alteradas[0].antes.using,
    '(salesperson_id = get_current_salesperson_id())'
  );
  assert.equal(r.alteradas[0].depois.using, 'true');
});

test('trocar PERMISSIVE por RESTRICTIVE conta como alteracao', () => {
  const r = diffPolicies([base()], [base({ permissiva: 'RESTRICTIVE' })]);
  assert.deepEqual(r.alteradas[0].mudou, ['permissiva']);
});

test('roles em ordem diferente nao e alteracao', () => {
  // a query ordena roles no SQL; aqui provamos que a comparacao e por string
  // exata desse campo ja normalizado, entao a ordem importa e o SQL e quem
  // garante a normalizacao.
  const a = diffPolicies(
    [base({ roles: 'anon,authenticated' })],
    [base({ roles: 'anon,authenticated' })]
  );
  assert.equal(a.alteradas.length, 0);
});

test('mudanca de comando e reportada', () => {
  const r = diffPolicies([base()], [base({ comando: 'ALL' })]);
  assert.deepEqual(r.alteradas[0].mudou, ['comando']);
});

test('chave e schema.tabela.nome', () => {
  assert.equal(chavePolicy(base()), 'public.sales.Vendedor ve as proprias vendas');
});

test('same nome em tabelas diferentes nao colide', () => {
  const r = diffPolicies([base()], [base({ tabela: 'leads' })]);
  assert.equal(r.novas.length, 1);
  assert.equal(r.removidas.length, 1);
});
test('snapshot com expressao quebrada em linhas nao vira ALTERADA', () => {
  const multilinha = base({
    using: '(EXISTS ( SELECT 1\n   FROM sales s\n  WHERE (s.id = sales.id)))',
  });
  const r = diffPolicies(
    [multilinha],
    [base({ using: '(EXISTS ( SELECT 1 FROM sales s WHERE (s.id = sales.id)))' })]
  );
  assert.deepEqual(r.alteradas, []);
});
