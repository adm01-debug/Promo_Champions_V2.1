import { describe, expect, it } from 'vitest';
import {
  acharGatilhos,
  dentroDaMeta,
  faixaDoBenchmark,
  normalizarPesos,
  notaPonderada,
  pesosDaEmpresa,
  validarBenchmark,
  validarGatilho,
  validarPesos,
  type GatilhoDeChamada,
} from './coachingConfig';

const linha = (nome: string, peso: number, ativo = true) => ({ nome, peso, ativo });

describe('validarPesos', () => {
  it('aceita soma 100 das ativas e ignora as inativas', () => {
    const r = validarPesos([
      linha('talk', 60),
      linha('questions', 40),
      linha('moments', 50, false),
    ]);
    expect(r).toEqual({ soma: 100, valido: true, mensagem: null });
  });
  it('recusa soma diferente de 100 e diz quanto somou', () => {
    const r = validarPesos([linha('talk', 60), linha('questions', 30)]);
    expect(r.valido).toBe(false);
    expect(r.soma).toBe(90);
    expect(r.mensagem).toContain('90');
  });
  it('recusa peso fracionado ou negativo', () => {
    expect(validarPesos([linha('talk', 50.5), linha('questions', 49.5)]).valido).toBe(
      false
    );
    expect(validarPesos([linha('talk', 120), linha('questions', -20)]).valido).toBe(
      false
    );
  });
  it('recusa configuração sem dimensão ativa', () => {
    expect(validarPesos([linha('talk', 100, false)]).valido).toBe(false);
  });
});

describe('normalizarPesos', () => {
  it('fecha em 100 por maior resto e zera as inativas', () => {
    const r = normalizarPesos([
      linha('talk', 1),
      linha('questions', 1),
      linha('moments', 1),
      linha('sentiment', 9, false),
    ]);
    expect(r.filter(l => l.ativo).reduce((a, l) => a + l.peso, 0)).toBe(100);
    expect(r[3]!.peso).toBe(0);
    expect(
      r
        .map(l => l.peso)
        .slice(0, 3)
        .sort()
    ).toEqual([33, 33, 34]);
  });
  it('divide igualmente quando todas as ativas estão em 0', () => {
    const r = normalizarPesos([linha('talk', 0), linha('questions', 0)]);
    expect(r.map(l => l.peso)).toEqual([50, 50]);
  });
});

describe('notaPonderada', () => {
  const notas = {
    talk: 80,
    questions: 60,
    objections: null,
    sentiment: 40,
    moments: null,
  };
  it('pondera e reescala os pesos sobre o que foi medido', () => {
    const r = notaPonderada(notas, { talk: 50, questions: 30, objections: 20 });
    // medidos: talk(50) + questions(30) => (80*50 + 60*30) / 80 = 72.5 -> 73
    expect(r?.nota).toBe(73);
    expect(r?.cobertura).toBeCloseTo(0.8);
  });
  it('devolve null quando nada com peso foi medido', () => {
    expect(notaPonderada(notas, { objections: 100 })).toBeNull();
  });
});

describe('benchmarks', () => {
  const b = { p25: 30, p50: 40, p75: 55, target_min: 35, target_max: 50 };
  it('valida ordem dos percentis e das metas', () => {
    expect(validarBenchmark(b)).toBeNull();
    expect(validarBenchmark({ ...b, p25: 60 })).toMatch(/p25/);
    expect(validarBenchmark({ ...b, target_min: 60 })).toMatch(/Meta/);
    expect(validarBenchmark({ ...b, p50: Number.NaN })).toMatch(/números/);
    expect(validarBenchmark({ ...b, p25: -1 })).toMatch(/negativos/);
  });
  it('classifica o valor na faixa e confere a meta', () => {
    expect(faixaDoBenchmark(10, b)).toBe('abaixo_p25');
    expect(faixaDoBenchmark(30, b)).toBe('p25_p50');
    expect(faixaDoBenchmark(54, b)).toBe('p50_p75');
    expect(faixaDoBenchmark(55, b)).toBe('acima_p75');
    expect(dentroDaMeta(35, b)).toBe(true);
    expect(dentroDaMeta(51, b)).toBe(false);
  });
});

describe('gatilhos', () => {
  const g = (
    id: string,
    kw: string,
    asset: string | null,
    ativo = true
  ): GatilhoDeChamada => ({
    id,
    trigger_keyword: kw,
    action_type: 'battlecard',
    target_asset_id: asset,
    is_active: ativo,
  });
  it('valida palavra-chave e material', () => {
    expect(validarGatilho('ab', 'x')).toMatch(/3 caracteres/);
    expect(validarGatilho('preço', null)).toMatch(/material/);
    expect(validarGatilho('preço', 'x')).toBeNull();
  });
  it('casa sem acento/caixa, por palavra inteira, e ignora inativos', () => {
    const r = acharGatilhos('O cliente achou o PREÇO alto. Concorrência cobra menos.', [
      g('1', 'preco', 'a1'),
      g('2', 'concorrencia', 'a2'),
      g('3', 'prazo', 'a3'),
      g('4', 'alto', 'a4', false),
    ]);
    expect(r.map(x => x.gatilho.id).sort()).toEqual(['1', '2']);
  });
  it('não casa pedaço de palavra', () => {
    expect(acharGatilhos('precocidade', [g('1', 'preco', 'a1')])).toEqual([]);
  });
  it('sugere o mesmo material uma vez só, vencendo quem tem mais ocorrências', () => {
    const r = acharGatilhos('desconto desconto desconto e preço', [
      g('1', 'preco', 'a1'),
      g('2', 'desconto', 'a1'),
    ]);
    expect(r).toHaveLength(1);
    expect(r[0]!.gatilho.id).toBe('2');
    expect(r[0]!.ocorrencias).toBe(3);
  });
  it('texto vazio não aciona nada', () => {
    expect(acharGatilhos('   ', [g('1', 'preco', 'a1')])).toEqual([]);
  });
});

describe('pesosDaEmpresa', () => {
  const r = (
    dimension_name: string,
    weight: number | null,
    is_active: boolean | null = true
  ) => ({
    dimension_name,
    weight,
    is_active,
  });
  it('devolve os pesos ativos quando fecham 100', () => {
    expect(
      pesosDaEmpresa([r('talk', 70), r('questions', 30), r('moments', 40, false)])
    ).toEqual({
      talk: 70,
      questions: 30,
    });
  });
  it('devolve null quando não fecha 100 ou nada foi configurado', () => {
    expect(pesosDaEmpresa([r('talk', 70)])).toBeNull();
    expect(pesosDaEmpresa([])).toBeNull();
  });
  it('ignora dimensão que o scorecard não conhece', () => {
    expect(pesosDaEmpresa([r('talk', 100), r('desconhecida', 50)])).toEqual({
      talk: 100,
    });
  });
});
