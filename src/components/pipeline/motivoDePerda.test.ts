import { describe, it, expect } from 'vitest';
import {
  MOTIVOS_DE_PERDA,
  montarAtualizacao,
  pedeConcorrente,
  pedeDetalhe,
  validarRegistroDePerda,
} from './motivoDePerda';

describe('vocabulario', () => {
  it('tem "Outro" como ultima opcao', () => {
    expect(MOTIVOS_DE_PERDA[MOTIVOS_DE_PERDA.length - 1]).toBe('Outro');
  });

  it('pede concorrente so nos dois motivos que citam concorrente', () => {
    expect(pedeConcorrente('Concorrência')).toBe(true);
    expect(pedeConcorrente('Comprou de outro fornecedor')).toBe(true);
    expect(pedeConcorrente('Preço')).toBe(false);
  });

  it('pede detalhe so em "Outro"', () => {
    expect(pedeDetalhe('Outro')).toBe(true);
    expect(pedeDetalhe('Preço')).toBe(false);
  });
});

describe('validarRegistroDePerda', () => {
  it('recusa motivo fora do vocabulario', () => {
    const v = validarRegistroDePerda({ motivo: 'caro demais' });
    expect(v.valido).toBe(false);
    expect(v.erros.motivo).toBeDefined();
  });

  it('aceita motivo simples sem campo extra', () => {
    expect(validarRegistroDePerda({ motivo: 'Preço' })).toEqual({
      valido: true,
      erros: {},
    });
  });

  it('exige concorrente quando o motivo e concorrencia', () => {
    expect(
      validarRegistroDePerda({ motivo: 'Concorrência' }).erros.concorrente
    ).toBeDefined();
    expect(
      validarRegistroDePerda({ motivo: 'Concorrência', concorrente: ' X ' }).erros
        .concorrente
    ).toBeDefined();
    expect(
      validarRegistroDePerda({ motivo: 'Concorrência', concorrente: 'Alfa' }).valido
    ).toBe(true);
  });

  it('exige detalhe quando o motivo e Outro', () => {
    expect(validarRegistroDePerda({ motivo: 'Outro' }).erros.detalhe).toBeDefined();
    expect(
      validarRegistroDePerda({ motivo: 'Outro', detalhe: 'ab' }).erros.detalhe
    ).toBeDefined();
    expect(
      validarRegistroDePerda({ motivo: 'Outro', detalhe: 'mudou de ramo' }).valido
    ).toBe(true);
  });
});

describe('montarAtualizacao', () => {
  it('loss_reason guarda o motivo do vocabulario, nao o texto livre', () => {
    const a = montarAtualizacao({ motivo: 'Outro', detalhe: 'empresa fechou' });
    expect(a.loss_reason).toBe('Outro');
    expect(a.notes).toContain('empresa fechou');
  });

  it('grava o concorrente so quando o motivo pede', () => {
    expect(
      montarAtualizacao({ motivo: 'Concorrência', concorrente: 'Alfa' }).competitor_name
    ).toBe('Alfa');
    expect(
      montarAtualizacao({ motivo: 'Preço', concorrente: 'Alfa' }).competitor_name
    ).toBeNull();
  });

  it('a nota montada sempre passa do limiar de 10 caracteres do analyze-win-loss', () => {
    for (const motivo of MOTIVOS_DE_PERDA) {
      const a = montarAtualizacao({ motivo });
      expect(a.notes.length).toBeGreaterThanOrEqual(10);
    }
  });

  it('acrescenta a nota sem apagar a anterior', () => {
    const a = montarAtualizacao(
      { motivo: 'Preço' },
      'Cliente pediu desconto em outubro.'
    );
    expect(a.notes.startsWith('Cliente pediu desconto em outubro.')).toBe(true);
    expect(a.notes).toContain('motivo: Preço');
  });

  it('nota anterior vazia nao deixa quebra de linha sobrando', () => {
    expect(
      montarAtualizacao({ motivo: 'Preço' }, '   ').notes.startsWith('Perda registrada')
    ).toBe(true);
  });

  it('junta detalhe, concorrente e observacao na mesma nota', () => {
    const a = montarAtualizacao({
      motivo: 'Comprou de outro fornecedor',
      concorrente: 'Beta',
      observacao: 'Fechou por indicação do sócio.',
    });
    expect(a.notes).toContain('Concorrente: Beta.');
    expect(a.notes).toContain('Fechou por indicação do sócio.');
    expect(a.competitor_name).toBe('Beta');
  });
});
