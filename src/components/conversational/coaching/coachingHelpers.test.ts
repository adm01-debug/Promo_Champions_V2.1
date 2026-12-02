import { describe, expect, it } from 'vitest';
import { coberturaDoScorecard, textoDaCobertura } from './coachingHelpers';

// A nota de coaching era calculada com 50 (perguntas) e 60 (objeções) fixos
// quando a análise não existia — metade do peso. Agora a dimensão não medida
// é null e a tela precisa dizer isso, senão o dono lê a nota como se ela
// cobrisse a call inteira.

describe('coberturaDoScorecard', () => {
  it('lê as dimensões medidas gravadas pela edge function', () => {
    const c = coberturaDoScorecard({
      dimensoes_medidas: ['talk', 'questions'],
      dimensoes_nao_medidas: ['objections', 'sentiment', 'moments'],
      cobertura_do_peso: 0.45,
    });
    expect(c.medidas).toEqual(['talk', 'questions']);
    expect(c.naoMedidas).toHaveLength(3);
    expect(c.cobertura).toBe(0.45);
  });

  it('scorecard antigo, sem o campo, tem cobertura desconhecida — não 100%', () => {
    const c = coberturaDoScorecard({ critical_moments: 0 });
    expect(c.cobertura).toBeNull();
    expect(c.medidas).toEqual([]);
  });

  it('aguenta factors nulo ou com tipo errado', () => {
    expect(coberturaDoScorecard(null).cobertura).toBeNull();
    expect(coberturaDoScorecard(undefined).medidas).toEqual([]);
    expect(
      coberturaDoScorecard({ dimensoes_medidas: 'talk', cobertura_do_peso: 'alta' })
        .medidas
    ).toEqual([]);
  });
});

describe('textoDaCobertura', () => {
  it('nota parcial diz quantas dimensões entraram e o que falta', () => {
    const texto = textoDaCobertura(
      coberturaDoScorecard({
        dimensoes_medidas: ['talk', 'questions'],
        dimensoes_nao_medidas: ['objections', 'sentiment', 'moments'],
        cobertura_do_peso: 0.45,
      })
    );
    expect(texto).toContain('2 de 5');
    expect(texto).toContain('Objeções');
    expect(texto).toContain('Sentimento');
  });

  it('nota completa diz que cobre as 5', () => {
    const texto = textoDaCobertura(
      coberturaDoScorecard({
        dimensoes_medidas: ['talk', 'questions', 'objections', 'sentiment', 'moments'],
        dimensoes_nao_medidas: [],
        cobertura_do_peso: 1,
      })
    );
    expect(texto).toBe('Nota sobre as 5 dimensões');
  });

  it('scorecard antigo não ganha frase inventada', () => {
    expect(textoDaCobertura(coberturaDoScorecard({ critical_moments: 2 }))).toBeNull();
  });

  it('nenhuma dimensão medida é dito com todas as letras', () => {
    expect(
      textoDaCobertura(
        coberturaDoScorecard({
          dimensoes_medidas: [],
          dimensoes_nao_medidas: ['talk'],
          cobertura_do_peso: 0,
        })
      )
    ).toBe('Nenhuma dimensão medida');
  });
});
