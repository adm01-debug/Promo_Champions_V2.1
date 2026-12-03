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
    const posSignOut = trecho.indexOf('signOut()');
    expect(posSemSessao).toBeGreaterThan(-1);
    expect(trecho.slice(posSemSessao, posSemSessao + 160)).toMatch(/createSession\(\)/);
    // O caminho de deslogar tem de vir DEPOIS do desvio de sessão ausente.
    expect(posSemSessao).toBeLessThan(posSignOut);
  });
});
