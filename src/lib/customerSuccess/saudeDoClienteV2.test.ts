import { describe, expect, it } from 'vitest';
import { faixaDeSaude, fatoresDaSaude, lerSaudeV2 } from './saudeDoClienteV2';

const linha = {
  account_id: 'a1',
  health_score: 65,
  ticket_factor: 84,
  nps_factor: 50,
  csat_factor: 80,
  usage_factor: 40,
  renewal_factor: 80,
  recommended_action: 'Manter cadência regular',
};

describe('faixaDeSaude', () => {
  it('segue os limiares da função do banco', () => {
    expect(faixaDeSaude(29)).toBe('critica');
    expect(faixaDeSaude(30)).toBe('risco');
    expect(faixaDeSaude(50)).toBe('estavel');
    expect(faixaDeSaude(80)).toBe('estavel');
    expect(faixaDeSaude(81)).toBe('excelente');
  });
});

describe('lerSaudeV2', () => {
  it('aceita array de uma linha ou objeto', () => {
    expect(lerSaudeV2([linha])?.health_score).toBe(65);
    expect(lerSaudeV2(linha)?.recommended_action).toBe('Manter cadência regular');
  });

  it('retorno vazio ou inválido vira null', () => {
    expect(lerSaudeV2([])).toBeNull();
    expect(lerSaudeV2(null)).toBeNull();
    expect(lerSaudeV2({ health_score: 'x' })).toBeNull();
  });
});

describe('fatoresDaSaude', () => {
  it('ordena do mais fraco ao mais forte e calcula a contribuição', () => {
    const fatores = fatoresDaSaude(lerSaudeV2(linha)!);
    expect(fatores[0]).toMatchObject({
      chave: 'usage_factor',
      valor: 40,
      contribuicao: 10,
    });
    const soma = fatores.reduce((s, f) => s + f.contribuicao, 0);
    expect(Math.round(soma)).toBe(65);
  });
});
