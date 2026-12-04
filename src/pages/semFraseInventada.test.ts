/**
 * Guarda contra a volta das frases inventadas das duas rotas de análise.
 *
 * `ClosingTimePage` e `ObjectionsLibraryPage` exibiam números escritos à mão ao
 * lado de dados reais — "40% a mais que a média histórica", "45% das perdas",
 * "Player X", "18% superior", e um array `benchmarks` com 2/5/7/10 dias que não
 * vinha de fonte nenhuma. Agora tudo sai de query.
 *
 * Este teste lê o código-fonte sem os comentários: a documentação da correção
 * cita as frases antigas de propósito, e isso não pode quebrar a guarda.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const semComentarios = (fonte: string) =>
  fonte.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');

const codigo = (arquivo: string) =>
  semComentarios(readFileSync(join(process.cwd(), 'src/pages', arquivo), 'utf-8'));

describe('ClosingTimePage', () => {
  const fonte = codigo('ClosingTimePage.tsx');

  it('nao afirma percentual fixo de gargalo', () => {
    expect(fonte).not.toContain('40% a mais');
  });

  it('nao tem mais o array de benchmark de industria', () => {
    expect(fonte).not.toMatch(/benchmark:\s*\d/);
    expect(fonte).not.toContain('Benchmarks da Indústria');
  });

  it('usa o modulo medido', () => {
    expect(fonte).toContain('gargalo(estagios)');
    expect(fonte).toContain('comparativoDeEstagios(estagios)');
  });
});

describe('ObjectionsLibraryPage', () => {
  const fonte = codigo('ObjectionsLibraryPage.tsx');

  it('nao afirma mais os tres percentuais fixos', () => {
    expect(fonte).not.toContain('45% das perdas');
    expect(fonte).not.toContain('Aumento de 12%');
    expect(fonte).not.toContain('18% superior');
  });

  it('nao cita concorrente inventado', () => {
    expect(fonte).not.toContain('Player X');
  });

  it('usa os modulos medidos', () => {
    expect(fonte).toContain('motivosDePerda(perdidas, agora)');
    expect(fonte).toContain('concorrenteMaisCitado(perdidas, agora)');
    expect(fonte).toContain('usoDaBiblioteca(itensDaBiblioteca)');
  });
});
