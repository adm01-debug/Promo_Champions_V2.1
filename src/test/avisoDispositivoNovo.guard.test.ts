import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Guarda do contrato do aviso de login em aparelho novo, lido do código-fonte
 * das edge functions (mesmo estilo dos guards de `src/hooks/*.guard.test.ts`).
 *
 * Por que ler fonte em vez de executar: as duas funções são Deno + `npm:` e
 * chamam `Deno.serve` no import, então não há como importá-las sob vitest, e
 * o CI do repo roda `deno test` em workflow separado. O que precisa ficar
 * travado aqui é o contrato que o front passa a depender.
 */

const raiz = resolve(__dirname, '..', '..');
const ler = (rel: string) => readFileSync(resolve(raiz, rel), 'utf8');

const ALERTA = 'supabase/functions/new-device-alert/index.ts';
const PORTA = 'supabase/functions/registrar-dispositivo-login/index.ts';

describe('new-device-alert: decide "aparelho novo" sem corrida', () => {
  const fonte = ler(ALERTA);

  it('usa upsert com ignoreDuplicates na chave única (user_id, device_fingerprint)', () => {
    expect(fonte).toContain('ignoreDuplicates: true');
    expect(fonte).toContain('onConflict: "user_id,device_fingerprint"');
  });

  it('não volta ao SELECT-depois-INSERT, que mandava e-mail duplicado', () => {
    // O defeito era ler known_devices por eq+eq e só então inserir: dois
    // logins simultâneos do mesmo aparelho liam "não existe" e avisavam duas
    // vezes. A ausência do `.select("id")` com maybeSingle nessa tabela é o
    // que prova que a decisão virou atômica.
    expect(fonte).not.toMatch(/known_devices"\)\s*\.select\("id"\)\s*\.eq/);
    expect(fonte).not.toContain('existingDevice');
  });

  it('aparelho conhecido sai antes do envio: só atualiza last_seen_at', () => {
    const saidaConhecido = fonte.indexOf('is_new: false');
    const envio = fonte.indexOf('resend.emails.send');
    expect(saidaConhecido).toBeGreaterThan(-1);
    expect(envio).toBeGreaterThan(saidaConhecido);
    expect(fonte).toContain('last_seen_at');
  });

  it('continua sendo função interna: 401 sem service_role', () => {
    // Se o gate caísse, o navegador poderia disparar e-mail para qualquer
    // endereço. O contrato está também em
    // supabase/functions/_shared/gate_de_autenticacao_contract_test.ts:23.
    expect(fonte).toContain('isInternalServiceRequest(req)');
    expect(fonte).toContain('status: 401');
  });
});

describe('registrar-dispositivo-login: porta autenticada do front', () => {
  const fonte = ler(PORTA);

  it('exige JWT de usuário e responde 401 sem sessão', () => {
    expect(fonte).toContain('getUserClient(req)');
    expect(fonte).toContain('UnauthorizedError');
    expect(fonte).toContain("errorEnvelope('UNAUTHORIZED'");
  });

  it('não aceita user_id nem user_email do corpo do request', () => {
    // Aceitar do corpo deixaria um usuário autenticado disparar o alerta de
    // "novo dispositivo" para o e-mail de outra pessoa.
    expect(fonte).not.toMatch(/corpo\.user_id|corpo\.user_email/);
    expect(fonte).toContain('user_id: userId');
    expect(fonte).toContain('user_email: email');
  });

  it('encadeia new-device-alert com service_role pelo acesso auditável', () => {
    expect(fonte).toContain('getServiceRoleKey(');
    expect(fonte).toContain('/functions/v1/new-device-alert');
    // Nunca um segundo dono da escrita em known_devices: a tabela só é tocada
    // por new-device-alert (a citação em comentário aqui não conta).
    expect(fonte).not.toMatch(/\.from\(\s*['"]known_devices['"]/);
  });

  it('usa o envelope HTTP padrão (AGENTS §7, função nova)', () => {
    expect(fonte).toContain("from '../_shared/http-envelope.ts'");
    expect(fonte).toContain('jsonResponse(');
  });
});

describe('front: a promessa da tela tem um chamador de verdade', () => {
  it('o serviço de dispositivos invoca a edge function', () => {
    const servico = ler('src/services/knownDeviceService.ts');
    expect(servico).toMatch(
      /supabase\.functions\.invoke\(\s*'registrar-dispositivo-login'/
    );
    expect(servico).toContain('derivarImpressaoDigital');
  });

  it('o AuthContext chama o registro no SIGNED_IN', () => {
    const ctx = ler('src/contexts/AuthContext.tsx');
    expect(ctx).toContain("event === 'SIGNED_IN'");
    expect(ctx).toContain('knownDeviceService.registrarAcessoAtual()');
    // `void` = ninguém espera pela chamada: o login não fica preso nela.
    expect(ctx).toContain('void knownDeviceService.registrarAcessoAtual()');
  });
});
