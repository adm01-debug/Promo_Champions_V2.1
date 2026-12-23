/**
 * Contrato de seed/cleanup da suíte E2E quote-to-sale diante da RN-24.
 *
 * A migration 20261221050000_aprovacao_orcamento_por_email_rn24 criou a guarda
 * `tg_quotes_guard_client_approval` (BEFORE INSERT OR UPDATE OF status em
 * `quotes`): nenhuma transição para approved/accepted/won/converted passa sem
 * `approval_evidence_id` apontando para uma prova do próprio orçamento. Os
 * specs que semeavam orçamento já aprovado por INSERT/UPDATE direto passaram a
 * morrer no beforeAll com [APPROVAL_EVIDENCE_REQUIRED], deixando a suíte
 * vermelha em TODA PR.
 *
 * Este teste trava o contrato no repositório, que é o que dá para verificar sem
 * as credenciais da suíte (E2E_TEST_EMAIL/E2E_TEST_PASSWORD): nenhum spec pode
 * voltar a escrever status aprovado sem passar pelo helper que anexa a prova.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const E2E_DIR = path.resolve(__dirname, '../../tests/e2e');
const HELPERS = path.join(E2E_DIR, 'helpers/quote-to-sale-helpers.ts');

/** Status que a guarda da RN-24 recusa sem prova anexada. */
const STATUS_GUARDADOS = ['approved', 'accepted', 'won', 'converted'];

/**
 * Escritas que a guarda aceita sem prova nova, com o motivo. A guarda só barra
 * a ENTRADA em status aprovado: `IF TG_OP = 'UPDATE' AND OLD.status = ANY
 * (v_aprovados) THEN RETURN NEW` (migration 20261221050000, item 4).
 */
const REESCRITA_DE_STATUS_JA_APROVADO: Record<string, string> = {
  'quote-to-sale-race-trigger-vs-rpc.spec.ts':
    'o quote já nasce approved pelo seedQuote (com prova); o UPDATE cru para approved é approved→approved, que a guarda deixa passar, e existe para redisparar o trigger legado em paralelo com a RPC',
};

const specs = fs
  .readdirSync(E2E_DIR)
  .filter(f => f.startsWith('quote-to-sale') && f.endsWith('.spec.ts'));

/** Remove comentários: eles citam os status de propósito, ao explicar a regra. */
function semComentarios(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

/** Remove espaços e quebras de linha: o encadeamento do supabase-js é multi-linha. */
const semEspacos = (s: string) => s.replace(/\s+/g, '');

describe('suíte quote-to-sale respeita a guarda da RN-24', () => {
  it('encontra os specs da suíte', () => {
    expect(specs.length).toBeGreaterThan(15);
  });

  it.each(specs)(
    '%s não escreve status aprovado em quotes sem a prova da RN-24',
    arquivo => {
      const src = semComentarios(fs.readFileSync(path.join(E2E_DIR, arquivo), 'utf8'));

      // Só interessa o que é ESCRITO na tabela `quotes`: um `status: 'won'`
      // passado como opção para seedQuote é legítimo (o helper anexa a prova
      // antes de transicionar). Por isso a varredura começa em cada
      // `.from('quotes')` e olha só o insert/update que vem logo depois.
      const escritas: string[] = [];
      for (const m of src.matchAll(/\.from\('quotes'\)\s*\.\s*(insert|update)\(/g)) {
        const inicio = m.index ?? 0;
        // Só o objeto da escrita. Antes o trecho ia até 600 caracteres e pegava
        // o UPDATE para 'won' que vem DEPOIS do helper de prova (falso positivo).
        // A prova chega pelo helper (aprovarQuoteComProva / aprovarComProvaNoStatus):
        // o objeto da escrita não a carrega, por isso olha-se a janela antes.
        const antes = semEspacos(src.slice(Math.max(0, inicio - 300), inicio));
        if (/aprovar(?:Quote)?ComProva\($/.test(antes)) continue;
        const apos = semEspacos(src.slice(inicio, inicio + 600));
        const obj = /^\.from\('quotes'\)\.(?:insert|update)\((\{.*?\})\)/.exec(apos);
        const corpo = obj?.[1] ?? '';
        if (/approval_evidence_id/.test(corpo)) continue;
        for (const st of corpo.matchAll(/status:'([a-z_]+)'/g)) {
          const status = st[1] ?? '';
          if (status === undefined || !STATUS_GUARDADOS.includes(status)) continue;
          escritas.push(status);
        }
      }

      if (REESCRITA_DE_STATUS_JA_APROVADO[arquivo]) {
        // A isenção só vale enquanto a premissa valer: o orçamento tem de
        // chegar aprovado pelo helper (que anexa a prova) ANTES do UPDATE cru.
        // Se o seed deixar de usar seedQuote com status aprovado, o UPDATE
        // vira entrada em status aprovado sem prova e a guarda volta a barrar.
        expect(
          /seedQuote\(\s*client\s*,\s*\{[^}]*status:\s*'(approved|accepted|won)'/s.test(
            src
          ),
          `${arquivo} está isento (${REESCRITA_DE_STATUS_JA_APROVADO[arquivo]}), mas não semeia mais o quote aprovado via seedQuote`
        ).toBe(true);
        return;
      }

      expect(
        escritas,
        `${arquivo} escreve status aprovado direto em quotes; use seedQuote/aprovarQuoteComProva`
      ).toEqual([]);
    }
  );

  it('o helper anexa a prova e só então muda o status', () => {
    const src = fs.readFileSync(HELPERS, 'utf8');
    const corpo = src.slice(src.indexOf('export async function aprovarQuoteComProva'));
    const posAnexo = corpo.indexOf('anexarProvaDeAprovacao(');
    const posUpdate = corpo.indexOf(".from('quotes')");
    expect(posAnexo, 'aprovarQuoteComProva não anexa prova').toBeGreaterThanOrEqual(0);
    expect(posUpdate, 'aprovarQuoteComProva não atualiza quotes').toBeGreaterThan(
      posAnexo
    );
    expect(corpo).toContain('approval_evidence_id: evidenceId');
  });

  it('a prova usa e-mail corporativo (gratuito exigiria liberação de coordenador)', () => {
    const src = fs.readFileSync(HELPERS, 'utf8');
    const email = /sender_email:\s*'([^']+)'/.exec(src)?.[1] ?? '';
    const dominio = email.split('@')[1] ?? '';
    expect(dominio).not.toBe('');
    // Lista de is_free_email_domain na migration da RN-24.
    expect([
      'gmail.com',
      'hotmail.com',
      'outlook.com',
      'yahoo.com',
      'uol.com.br',
    ]).not.toContain(dominio);
  });

  it('o cleanup confere que prova e cadências não ficaram órfãs', () => {
    const src = fs.readFileSync(HELPERS, 'utf8');
    expect(src).toContain('prova de aprovação órfã');
    expect(src).toContain('prospect_cadences órfãs');
  });
});
