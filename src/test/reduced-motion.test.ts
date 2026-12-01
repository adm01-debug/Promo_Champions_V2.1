import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

/**
 * `docs/accessibility-checklist.md:25` promete `prefers-reduced-motion`
 * respeitado. O `MotionConfig` do App, porém, só definia `transition` — e o
 * padrão do framer-motion é `reducedMotion: "never"`. Resultado: os arquivos
 * que animam ignoravam a preferência do sistema, e só um punhado a tratava à
 * mão.
 *
 * A prop `user` resolve na raiz: o framer-motion passa a desligar animação de
 * transform/layout em todo componente `motion` quando o usuário pede
 * movimento reduzido no sistema operacional.
 *
 * Estes testes travam a prop no App (é uma linha fácil de perder num
 * refactor) e medem quantos arquivos animam, para o número na documentação
 * não envelhecer calado.
 */
const raiz = path.resolve(__dirname, '../..');
const ESTE_ARQUIVO = path.join(__dirname, 'reduced-motion.test.ts');
const ler = (arquivo: string) => readFileSync(path.join(raiz, arquivo), 'utf8');

function arquivosFonte(dir: string): string[] {
  return readdirSync(dir).flatMap(entrada => {
    const completo = path.join(dir, entrada);
    if (statSync(completo).isDirectory()) return arquivosFonte(completo);
    // Este arquivo cita `<MotionConfig` dentro das próprias regex: ficaria
    // acusando a si mesmo na varredura abaixo.
    if (completo === ESTE_ARQUIVO) return [];
    return /\.tsx?$/.test(entrada) ? [completo] : [];
  });
}

/** Devolve a primeira tag de abertura `<MotionConfig ...>` do código. */
function aberturaMotionConfig(codigo: string) {
  const m = /<MotionConfig\b[^>]*>/.exec(codigo);
  if (!m) throw new Error('nenhuma tag <MotionConfig> encontrada');
  return { tag: m[0], fim: m.index + m[0].length };
}

describe('preferência de movimento reduzido', () => {
  it('a tag MotionConfig do App traz reducedMotion="user"', () => {
    const { tag } = aberturaMotionConfig(ler('src/App.tsx'));
    // Dentro da própria tag, não em comentário nem em outro ponto do arquivo.
    expect(tag).toContain('reducedMotion="user"');
  });

  it('o MotionConfig com a prop é o que envolve as rotas', () => {
    const app = ler('src/App.tsx');
    const { fim } = aberturaMotionConfig(app);
    // As rotas precisam estar dentro dele: um MotionConfig irmão, que não
    // envolve a árvore, não aplicaria a preferência a nada.
    expect(app.indexOf('<AppRoutes')).toBeGreaterThan(fim);
    expect(app.indexOf('</MotionConfig>')).toBeGreaterThan(app.indexOf('<AppRoutes'));
  });

  it('não existe um segundo MotionConfig sem a prop sobrepondo o primeiro', () => {
    const semProp: string[] = [];

    for (const arquivo of arquivosFonte(path.join(raiz, 'src'))) {
      const codigo = readFileSync(arquivo, 'utf8');
      for (const m of codigo.matchAll(/<MotionConfig\b([^>]*)>/g)) {
        // `m[1]` e `string | undefined` sob noUncheckedIndexedAccess; tag sem
        // atributo nenhum conta como sem a prop, que e o que queremos pegar.
        if (!/reducedMotion=/.test(m[1] ?? '')) {
          semProp.push(arquivo.replace(raiz + '/', ''));
        }
      }
    }

    expect(semProp).toEqual([]);
  });

  it('a quantidade de arquivos que animam justifica a correção na raiz', () => {
    const comAnimacao = arquivosFonte(path.join(raiz, 'src')).filter(f =>
      /from ['"]framer-motion['"]/.test(readFileSync(f, 'utf8'))
    );
    // Se este número cair muito, vale reavaliar se a correção global ainda é
    // a melhor abordagem. Em 01/12/2026 eram 376.
    expect(comAnimacao.length).toBeGreaterThan(100);
  });
});
