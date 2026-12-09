import { describe, expect, it } from 'vitest';
import {
  QUALIFICACAO_VAZIA,
  paraEntrada,
  paraPayload,
  pontuarBant,
  sugerirStatus,
  textoParaLista,
  validarQualificacao,
  type Qualificacao,
} from './qualificacaoMql';

const completa = {
  ...QUALIFICACAO_VAZIA,
  budget_range: 'R$ 50-100 mil',
  authority_level: 'Diretor',
  need_urgency: 'Alta',
  timeline: 'Q1',
};

describe('textoParaLista', () => {
  it('separa por linha/vírgula, apara e remove duplicados sem diferenciar caixa', () => {
    expect(textoParaLista('Preço, prazo\nPreço;  Qualidade ')).toEqual([
      'Preço',
      'prazo',
      'Qualidade',
    ]);
  });
});

describe('pontuarBant', () => {
  it('conta as dimensões respondidas', () => {
    expect(pontuarBant(QUALIFICACAO_VAZIA).pontos).toBe(0);
    expect(
      pontuarBant({ ...QUALIFICACAO_VAZIA, budget_range: 'x', timeline: 'y' }).pontos
    ).toBe(2);
    expect(pontuarBant(completa).pontos).toBe(4);
  });
});

describe('validarQualificacao', () => {
  it('qualificado exige ao menos 3 dimensões', () => {
    expect(
      validarQualificacao({ ...QUALIFICACAO_VAZIA, qualification_status: 'qualified' })
    ).toHaveLength(1);
    expect(
      validarQualificacao({ ...completa, qualification_status: 'qualified' })
    ).toEqual([]);
  });

  it('desqualificado e nutrição exigem motivo', () => {
    expect(
      validarQualificacao({ ...QUALIFICACAO_VAZIA, qualification_status: 'unqualified' })
    ).toHaveLength(1);
    expect(
      validarQualificacao({ ...QUALIFICACAO_VAZIA, qualification_status: 'nurture' })
    ).toHaveLength(1);
    expect(
      validarQualificacao({
        ...QUALIFICACAO_VAZIA,
        qualification_status: 'nurture',
        nurture_reason: 'Sem orçamento este ano',
      })
    ).toEqual([]);
  });
});

describe('sugerirStatus', () => {
  it('mapeia pontos BANT em status', () => {
    expect(sugerirStatus(pontuarBant(completa))).toBe('qualified');
    expect(sugerirStatus(pontuarBant({ ...QUALIFICACAO_VAZIA, timeline: 'x' }))).toBe(
      'nurture'
    );
    expect(sugerirStatus(pontuarBant(QUALIFICACAO_VAZIA))).toBe('pending');
  });
});

describe('paraPayload', () => {
  it('só mantém o motivo do status correspondente', () => {
    const p = paraPayload({
      ...completa,
      qualification_status: 'qualified',
      unqualified_reason: 'resto',
      nurture_reason: 'resto',
    });
    expect(p.unqualified_reason).toBeNull();
    expect(p.nurture_reason).toBeNull();
    expect(p.budget_range).toBe('R$ 50-100 mil');
  });

  it('listas viram arrays e vazios viram null', () => {
    const p = paraPayload({ ...QUALIFICACAO_VAZIA, pain_points: 'a\nb' });
    expect(p.pain_points).toEqual(['a', 'b']);
    expect(p.budget_range).toBeNull();
  });
});

describe('paraEntrada', () => {
  it('status desconhecido volta para pendente', () => {
    const q = {
      qualification_status: 'xyz',
      pain_points: ['a', 'b'],
    } as Partial<Qualificacao> as Qualificacao;
    const e = paraEntrada(q);
    expect(e.qualification_status).toBe('pending');
    expect(e.pain_points).toBe('a\nb');
  });
});
