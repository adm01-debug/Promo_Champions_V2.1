import { describe, expect, it } from 'vitest';
import { situacaoDoTeste, validarDecisao, validarNovoTeste } from './registroDeDecisao';

describe('registroDeDecisao', () => {
  it('exige título e hipótese', () => {
    expect(validarNovoTeste({ title: 'ab', hypothesis: 'x'.repeat(12) })).toMatch(
      /título/
    );
    expect(validarNovoTeste({ title: 'CTA novo', hypothesis: 'curta' })).toMatch(
      /hipótese/
    );
    expect(
      validarNovoTeste({ title: 'CTA novo', hypothesis: 'Mais cliques com CTA claro' })
    ).toBeNull();
  });

  it('decisão exige opção válida e aprendizado', () => {
    expect(validarDecisao({ decision: '', learnings: 'x'.repeat(20) })).toMatch(
      /decisão/
    );
    expect(validarDecisao({ decision: 'adotar', learnings: 'curto' })).toMatch(
      /aprendizado/
    );
    expect(
      validarDecisao({ decision: 'repetir', learnings: 'Amostra pequena demais' })
    ).toBeNull();
  });

  it('situação: sem decisão = aberto', () => {
    expect(situacaoDoTeste({ decision: null })).toBe('aberto');
    expect(situacaoDoTeste({ decision: 'adotar' })).toBe('adotar');
    expect(situacaoDoTeste({ decision: 'lixo' })).toBe('aberto');
  });
});
