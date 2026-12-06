import {
  assertEquals,
  assertThrows,
} from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  ALLOWED_ENTITIES,
  EntidadeNaoPermitidaError,
  resolverEntidade,
} from './entidade.ts';

Deno.test('entidade simples permitida passa inalterada', () => {
  assertEquals(resolverEntidade('sales', undefined), 'sales');
  assertEquals(resolverEntidade('accounts', undefined), 'accounts');
  assertEquals(resolverEntidade('activities', undefined), 'activities');
  assertEquals(resolverEntidade('clients', undefined), 'clients');
});

Deno.test('salespeople vira a view publica', () => {
  assertEquals(resolverEntidade('salespeople', undefined), 'salespeople_public');
});

Deno.test('cross resolve pelo config.base', () => {
  assertEquals(resolverEntidade('cross', 'activities'), 'activities');
});

Deno.test('cross sem base cai no padrao sales', () => {
  assertEquals(resolverEntidade('cross', undefined), 'sales');
  assertEquals(resolverEntidade('cross', null), 'sales');
});

Deno.test('config.base nao pode apontar para a tabela de segredos', () => {
  const erro = assertThrows(
    () => resolverEntidade('cross', '_internal_secrets'),
    EntidadeNaoPermitidaError,
  );
  assertEquals(
    erro.message,
    'Entidade de relatorio nao permitida: _internal_secrets',
  );
});

Deno.test('config.base nao pode apontar para outras tabelas fora da allowlist', () => {
  for (const alvo of [
    'user_roles',
    'profiles',
    'commissions',
    'audit_log',
    'scheduled_reports',
  ]) {
    assertThrows(
      () => resolverEntidade('cross', alvo),
      EntidadeNaoPermitidaError,
    );
  }
});

Deno.test('entity fora da allowlist e recusada mesmo sem ser cross', () => {
  assertThrows(
    () => resolverEntidade('_internal_secrets', undefined),
    EntidadeNaoPermitidaError,
  );
});

Deno.test('entity vazia ou ausente e recusada', () => {
  assertThrows(() => resolverEntidade(undefined, undefined), EntidadeNaoPermitidaError);
  assertThrows(() => resolverEntidade('', undefined), EntidadeNaoPermitidaError);
});

Deno.test('a allowlist e a mesma das funcoes irmas do construtor de relatorios', () => {
  assertEquals([...ALLOWED_ENTITIES], [
    'sales',
    'accounts',
    'activities',
    'leads',
    'salespeople_public',
    'clients',
  ]);
});
