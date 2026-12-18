// Guard-rail estático do gate de autenticação de `run-integration-autotests`.
//
// O agendador monta `Authorization: Bearer <anon key>` + `X-Cron-Secret`
// (public.post_internal_edge_job, supabase/schema.sql), e `getUserClient`
// recusa crachá de anon/service por desenho
// (supabase/functions/_shared/auth-client.ts). Exigir JWT humano como PRIMEIRA
// barreira faz o tick de 5 min responder 401 para sempre — foi exatamente o que
// aconteceu com `create-stagnant-tasks` (ver
// src/hooks/tasks/createStagnantTasksCronAuth.guard.test.ts).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const FONTE = join(
  process.cwd(),
  'supabase/functions/run-integration-autotests/index.ts'
);
const src = readFileSync(FONTE, 'utf8');
/** Sem comentários: senão a própria explicação acima casaria com as asserções. */
const executavel = src.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');

describe('run-integration-autotests: gate de autenticação aceita o cron', () => {
  it('confere o crachá de cron antes de exigir JWT de usuário', () => {
    const cron = executavel.indexOf('isAuthorizedCronRequest(req');
    const usuario = executavel.indexOf('getUserClient(req)');

    expect(cron).toBeGreaterThanOrEqual(0);
    expect(usuario).toBeGreaterThanOrEqual(0);
    expect(cron).toBeLessThan(usuario);
  });

  it('lê o mesmo segredo que o agendador envia (coaching_cron_secret)', () => {
    expect(executavel).toMatch(/['"]coaching_cron_secret['"]/);
  });

  it('mantém o caminho humano fechado para quem não é admin/gestor', () => {
    expect(executavel).toMatch(/is_admin_or_manager/);
    expect(executavel).toMatch(/errorEnvelope\('FORBIDDEN'/);
  });
});
