import { describe, it, expect } from 'vitest';
import {
  MAPA_MOTIVOS_ANTIGOS,
  MOTIVOS_DE_PERDA,
  montarAtualizacao,
  motivoCanonico,
  validarRegistroDePerda,
} from './motivoDePerda';

describe('vocabulario', () => {
  it('e exatamente a lista do dono, nesta ordem', () => {
    expect([...MOTIVOS_DE_PERDA]).toEqual([
      'Valor',
      'Prazo',
      'Atendimento',
      'Desistiu da compra',
      'Perdeu para concorrente',
      'Sem resposta',
      'Sem estoque/produto',
    ]);
  });

  it('todo motivo antigo aponta para um motivo da lista nova', () => {
    for (const novo of Object.values(MAPA_MOTIVOS_ANTIGOS)) {
      expect(MOTIVOS_DE_PERDA).toContain(novo);
    }
  });
});

describe('motivoCanonico (dados antigos no relatorio)', () => {
  it('traduz a lista antiga para a nova', () => {
    expect(motivoCanonico('Preço')).toBe('Valor');
    expect(motivoCanonico('Sem orçamento')).toBe('Valor');
    expect(motivoCanonico('Concorrência')).toBe('Perdeu para concorrente');
    expect(motivoCanonico('Comprou de outro fornecedor')).toBe(
      'Perdeu para concorrente'
    );
    expect(motivoCanonico('Prazo de entrega')).toBe('Prazo');
    expect(motivoCanonico('Sem resposta do cliente')).toBe('Sem resposta');
    expect(motivoCanonico('Decisão interna do cliente')).toBe('Desistiu da compra');
    expect(motivoCanonico('Produto não atende')).toBe('Desistiu da compra');
  });

  it('ignora caixa, acento e espacos', () => {
    expect(motivoCanonico('  preco ')).toBe('Valor');
    expect(motivoCanonico('ATENDIMENTO')).toBe('Atendimento');
  });

  it('mantem o motivo novo como esta', () => {
    for (const m of MOTIVOS_DE_PERDA) expect(motivoCanonico(m)).toBe(m);
  });

  it('nao apaga valor desconhecido: devolve o proprio texto', () => {
    expect(motivoCanonico('Outro')).toBe('Outro');
    expect(motivoCanonico(' cliente mudou de ramo ')).toBe('cliente mudou de ramo');
  });

  it('vazio nao vira categoria', () => {
    expect(motivoCanonico(null)).toBeNull();
    expect(motivoCanonico('   ')).toBeNull();
  });
});

describe('validarRegistroDePerda', () => {
  it('motivo e obrigatorio', () => {
    const v = validarRegistroDePerda({ motivo: '' });
    expect(v.valido).toBe(false);
    expect(v.erros.motivo).toBeDefined();
  });

  it('recusa motivo fora da lista do dono, inclusive os antigos', () => {
    expect(validarRegistroDePerda({ motivo: 'caro demais' }).valido).toBe(false);
    expect(validarRegistroDePerda({ motivo: 'Preço' }).valido).toBe(false);
    expect(validarRegistroDePerda({ motivo: 'Outro' }).valido).toBe(false);
  });

  it('aceita cada motivo da lista sem campo extra', () => {
    for (const motivo of MOTIVOS_DE_PERDA) {
      expect(validarRegistroDePerda({ motivo })).toEqual({ valido: true, erros: {} });
    }
  });
});

describe('montarAtualizacao', () => {
  it('loss_reason guarda o motivo da lista; texto livre vai para a nota', () => {
    const a = montarAtualizacao({
      motivo: 'Atendimento',
      observacao: 'demorou a responder',
    });
    expect(a.loss_reason).toBe('Atendimento');
    expect(a.notes).toContain('demorou a responder');
  });

  it('grava o concorrente quando informado, com qualquer motivo', () => {
    expect(
      montarAtualizacao({ motivo: 'Valor', concorrente: ' Alfa ' }).competitor_name
    ).toBe('Alfa');
    expect(montarAtualizacao({ motivo: 'Prazo' }).competitor_name).toBeNull();
  });

  it('a nota montada sempre passa do limiar de 10 caracteres do analyze-win-loss', () => {
    for (const motivo of MOTIVOS_DE_PERDA) {
      const a = montarAtualizacao({ motivo });
      expect(a.notes.length).toBeGreaterThanOrEqual(10);
    }
  });

  it('acrescenta a nota sem apagar a anterior', () => {
    const a = montarAtualizacao(
      { motivo: 'Valor' },
      'Cliente pediu desconto em outubro.'
    );
    expect(a.notes.startsWith('Cliente pediu desconto em outubro.')).toBe(true);
    expect(a.notes).toContain('motivo: Valor');
  });

  it('nota anterior vazia nao deixa quebra de linha sobrando', () => {
    expect(
      montarAtualizacao({ motivo: 'Valor' }, '   ').notes.startsWith('Perda registrada')
    ).toBe(true);
  });

  it('junta concorrente e observacao na mesma nota', () => {
    const a = montarAtualizacao({
      motivo: 'Valor',
      concorrente: 'Beta',
      observacao: 'Fechou por indicação do sócio.',
    });
    expect(a.notes).toContain('Concorrente: Beta.');
    expect(a.notes).toContain('Fechou por indicação do sócio.');
    expect(a.competitor_name).toBe('Beta');
  });
});
