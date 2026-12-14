import { describe, expect, it } from 'vitest';
import {
  CHAVE_LTV_ROI,
  CHAVE_SALARIO_ROI,
  PADRAO_PREMISSAS_ROI,
  descreverPremissas,
  lerPremissasROI,
} from './roiPremissas';

describe('lerPremissasROI', () => {
  it('sem configuracao usa o padrao e diz que e padrao', () => {
    const lidas = lerPremissasROI(null);
    expect(lidas.premissas).toEqual({
      salarioBaseMensal: PADRAO_PREMISSAS_ROI.salarioBaseMensal,
      multiplicadorLtv: PADRAO_PREMISSAS_ROI.multiplicadorLtv,
    });
    expect(lidas.origemSalario).toBe('padrao');
    expect(lidas.origemLtv).toBe('padrao');
  });

  it('usa os dois valores configurados quando existem', () => {
    const lidas = lerPremissasROI([
      { key: CHAVE_SALARIO_ROI, value: 4200 },
      { key: CHAVE_LTV_ROI, value: 4 },
    ]);
    expect(lidas.premissas).toEqual({ salarioBaseMensal: 4200, multiplicadorLtv: 4 });
    expect(lidas.origemSalario).toBe('configurado');
    expect(lidas.origemLtv).toBe('configurado');
  });

  it('aceita string numerica com virgula e com ponto', () => {
    const virgula = lerPremissasROI([{ key: CHAVE_SALARIO_ROI, value: '4500,50' }]);
    const ponto = lerPremissasROI([{ key: CHAVE_LTV_ROI, value: '3.2' }]);
    expect(virgula.premissas.salarioBaseMensal).toBe(4500.5);
    expect(ponto.premissas.multiplicadorLtv).toBe(3.2);
  });

  it('valor invalido cai no padrao em vez de zerar o ROI', () => {
    const lidas = lerPremissasROI([
      { key: CHAVE_SALARIO_ROI, value: 0 },
      { key: CHAVE_LTV_ROI, value: 'abc' },
    ]);
    expect(lidas.premissas.salarioBaseMensal).toBe(
      PADRAO_PREMISSAS_ROI.salarioBaseMensal
    );
    expect(lidas.premissas.multiplicadorLtv).toBe(PADRAO_PREMISSAS_ROI.multiplicadorLtv);
    expect(lidas.origemSalario).toBe('padrao');
    expect(lidas.origemLtv).toBe('padrao');
  });

  it('uma chave configurada nao contamina a outra', () => {
    const lidas = lerPremissasROI([{ key: CHAVE_LTV_ROI, value: 3 }]);
    expect(lidas.premissas.salarioBaseMensal).toBe(
      PADRAO_PREMISSAS_ROI.salarioBaseMensal
    );
    expect(lidas.premissas.multiplicadorLtv).toBe(3);
    expect(lidas.origemSalario).toBe('padrao');
    expect(lidas.origemLtv).toBe('configurado');
  });
});

describe('chaves de app_config', () => {
  it('aponta para o prefixo roi. e nao para chaves de outro cadastro', () => {
    expect(CHAVE_SALARIO_ROI).toBe('roi.base_salary_monthly');
    expect(CHAVE_LTV_ROI).toBe('roi.ltv_multiplier');
  });
});

describe('descreverPremissas', () => {
  it('compoe texto com salario, fator e origem', () => {
    const texto = descreverPremissas(
      lerPremissasROI([{ key: CHAVE_LTV_ROI, value: 2.5 }])
    );
    expect(texto).toContain('3.500');
    expect(texto).toContain('x 2,5');
    expect(texto).toContain('padrao do sistema');
    expect(texto).toContain('configurado');
  });
});
