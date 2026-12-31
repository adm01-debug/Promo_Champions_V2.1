import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Contrato de segurança da gestão de sessão, lido na fonte.
 *
 * Os dois defeitos que estes testes travam são de efeito, não de aparência, e
 * nenhum deles aparece num teste de render:
 *
 * 1. **Revogação cosmética.** `terminateOtherSessions` apagava linhas de
 *    `active_sessions` e dizia "outras sessões encerradas". Apagar a linha não
 *    invalida o refresh token do outro aparelho: quem estava logado em outro
 *    lugar continuava entrando. Só `signOut({ scope: 'others' })` revoga no
 *    servidor de autenticação.
 *
 * 2. **Login derrubando a si mesmo.** `validateSession` devolvia o mesmo
 *    `valid: false` para "ainda não criei a sessão" e "a sessão não vale mais",
 *    e a verificação periódica deslogava nos dois casos. No primeiro mount
 *    depois do login, a verificação corre antes de `createSession` gravar o id
 *    — e o usuário era expulso do login que acabou de fazer.
 *
 * Teste de fonte, e não de comportamento, porque o hook depende de
 * `supabase.auth`, de `localStorage` e de um intervalo; o que precisa ficar
 * travado aqui é a decisão, que é visível no código.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FONTE = fs.readFileSync(path.resolve(__dirname, 'useSessionManagement.ts'), 'utf8');

describe('useSessionManagement — contrato de segurança', () => {
  it('encerrar outras sessões revoga no servidor, não só apaga linha', () => {
    expect(FONTE).toMatch(/signOut\(\{\s*scope:\s*'others'\s*\}\)/);
  });

  it('a revogação acusa erro em vez de dizer sucesso', () => {
    const trecho = FONTE.slice(
      FONTE.indexOf('terminateOtherSessions'),
      FONTE.indexOf('// Verificação periódica da sessão')
    );
    expect(trecho).toMatch(/revokeError/);
    expect(trecho).toMatch(/if \(revokeError\) throw revokeError;/);
    // A ordem importa: o toast de sucesso só pode vir depois da revogação.
    expect(trecho.indexOf('revokeError')).toBeLessThan(
      trecho.indexOf('Outras sessões encerradas')
    );
  });

  it('validateSession separa "sem sessão" de "sessão inválida"', () => {
    expect(FONTE).toMatch(/semSessao: boolean/);
    expect(FONTE).toMatch(
      /return \{ valid: false, needsRefresh: false, semSessao: true \}/
    );
  });

  it('sem sessão a verificação cria, não desloga', () => {
    const trecho = FONTE.slice(FONTE.indexOf('const checkSession'));
    const posSemSessao = trecho.indexOf('if (semSessao)');
    const posSignOut = trecho.indexOf('auth.signOut(');
    expect(posSemSessao).toBeGreaterThan(-1);
    expect(trecho.slice(posSemSessao, posSemSessao + 160)).toMatch(/createSession\(\)/);
    // O caminho de deslogar tem de vir DEPOIS do desvio de sessão ausente.
    expect(posSemSessao).toBeLessThan(posSignOut);
  });

  it('encerrar a sessão atual ou invalidada sai só deste aparelho', () => {
    const atual = FONTE.slice(
      FONTE.indexOf('const terminateSession'),
      FONTE.indexOf('const terminateOtherSessions')
    );
    expect(atual).toMatch(/signOut\(\{ scope: 'local' \}\)/);
    const invalida = FONTE.slice(
      FONTE.indexOf('if (!valid)'),
      FONTE.indexOf('// Timeout de inatividade')
    );
    expect(invalida).toMatch(/signOut\(\{ scope: 'local' \}\)/);
  });

  it('encerrar todas apaga as linhas antes de revogar no servidor', () => {
    const trecho = FONTE.slice(
      FONTE.indexOf('const terminateAllSessions'),
      FONTE.indexOf('// Verificação periódica da sessão')
    );
    expect(trecho).toMatch(/signOut\(\{ scope: 'global' \}\)/);
    expect(trecho.indexOf('.delete()')).toBeLessThan(trecho.indexOf("scope: 'global'"));
    expect(trecho).toMatch(/if \(revokeError\) throw revokeError;/);
  });

  it('encerra a sessão após 30 minutos sem atividade', () => {
    const trecho = FONTE.slice(
      FONTE.indexOf('const checkSession'),
      FONTE.indexOf('// Verificar imediatamente')
    );
    // Sem relógio de inatividade, a única barreira era a expiração absoluta
    // de 24h — docs/SECURITY.md promete 30 minutos.
    expect(FONTE).toMatch(/IDLE_TIMEOUT_MS\s*=\s*30\s*\*\s*60\s*\*\s*1000/);
    const posIdle = trecho.indexOf('readLastActivity() > IDLE_TIMEOUT_MS');
    expect(posIdle).toBeGreaterThan(-1);
    // Depois do desvio de sessão inválida, para não mascarar o motivo real.
    expect(posIdle).toBeGreaterThan(trecho.indexOf('if (!valid)'));
  });

  it('atividade é gravada nos eventos de interação, não só no clique', () => {
    expect(FONTE).toMatch(/writeLastActivity\(Date\.now\(\)\)/);
    expect(FONTE).toMatch(/addEventListener\('scroll'/);
    expect(FONTE).toMatch(/addEventListener\('visibilitychange'/);
  });
});
