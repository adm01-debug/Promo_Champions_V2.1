// Guard-rail estático do gate de autenticação de `create-stagnant-tasks`.
//
// A function está agendada no pg_cron (`create-stagnant-tasks-daily`, '0 8 * * *',
// supabase/migrations/20261208300000_agenda_crons_orfaos.sql:90-92) e o nome está na
// allowlist de jobs internos (20261209015000_allowlist_de_cron_vira_tabela.sql:96).
// Mas o agendador monta `Authorization: Bearer <anon key>` + `X-Cron-Secret`
// (public.post_internal_edge_job, supabase/schema.sql:23326-23332), e
// `getUserClient` recusa crachá de anon/service por desenho
// (supabase/functions/_shared/auth-client.ts:53-60). Resultado: exigir JWT humano
// como PRIMEIRA barreira faz o job das 8h responder 401 todo dia.
//
// Este teste fixa a ordem correta — cron primeiro, usuário depois — no mesmo estilo
// de src/hooks/activities/activitiesSoftDelete.guard.test.ts: lê o fonte da edge
// function, que não roda em Vitest (é Deno).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const FONTE = join(process.cwd(), 'supabase/functions/create-stagnant-tasks/index.ts');
const src = readFileSync(FONTE, 'utf8');
/** Sem comentários: senão a própria explicação acima casaria com as asserções. */
const executavel = src.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');

describe('create-stagnant-tasks: gate de autenticação aceita o cron', () => {
  it('confere o crachá de cron antes de exigir JWT de usuário', () => {
    const cron = executavel.indexOf('isAuthorizedCronRequest(req');
    const usuario = executavel.indexOf('getUserClient(req)');

    expect(cron).toBeGreaterThanOrEqual(0);
    expect(usuario).toBeGreaterThanOrEqual(0);
    // Se o getUserClient vier primeiro, a chamada do pg_cron morre em 401 antes
    // de o segredo compartilhado sequer ser olhado.
    expect(cron).toBeLessThan(usuario);
  });

  it('lê o mesmo segredo que o agendador envia (coaching_cron_secret)', () => {
    expect(executavel).toMatch(/['"]coaching_cron_secret['"]/);
  });

  it('mantém o caminho humano fechado para quem não é admin/manager', () => {
    // O cron ser aceito não pode afrouxar o gestor: a RPC de papel continua
    // obrigatória no ramo de usuário, e o 403 continua existindo.
    expect(executavel).toMatch(/is_admin_or_manager/);
    expect(executavel).toMatch(/FORBIDDEN|status: 403/);
    expect(executavel).toMatch(/UnauthorizedError/);
  });

  it('responde erro pelo envelope padrão, não com { error } solto', () => {
    expect(executavel).toMatch(/errorEnvelope\(/);
    // AGENTS.md §7: function tocada não devolve `{ error: ... }` cru.
    expect(executavel).not.toMatch(/JSON\.stringify\(\{\s*error:/);
  });

  it('atribui a tarefa ao vendedor do deal, nunca a quem chamou', () => {
    // Sem humano no caminho do cron, a dona da tarefa tem de continuar saindo da
    // linha do deal — é a mesma regra do caminho do gestor, então o cron não cria
    // dado novo nem diferente.
    expect(executavel).toMatch(/salesperson_id:\s*deal\.salesperson_id/);
    expect(executavel).not.toMatch(/salesperson_id:\s*caller\./);
  });
});
