import { describe, expect, it } from 'vitest';
import { resumirVersao } from './CadenceVersionHistoryDialog';
import { horaParaInput } from '@/hooks/cadences/useCadenceVersions';

describe('resumirVersao', () => {
  it('conta as etapas e a janela de envio do retrato gravado', () => {
    const resumo = resumirVersao({
      cadencia: { is_active: true, allowed_start: '08:00:00', allowed_end: '18:00:00' },
      passos: [{ ordem: 1 }, { ordem: 2 }],
    });

    expect(resumo).toEqual({ passos: 2, ativa: true, janela: '08:00 às 18:00' });
  });

  it('aguenta retrato incompleto sem quebrar', () => {
    expect(resumirVersao(null)).toEqual({ passos: 0, ativa: false, janela: null });
  });
});

describe('horaParaInput', () => {
  it('converte o horario do Postgres para o formato do campo', () => {
    expect(horaParaInput('09:15:00', '08:00')).toBe('09:15');
  });

  it('usa o padrao quando a cadencia ainda nao tem horario', () => {
    expect(horaParaInput(null, '08:00')).toBe('08:00');
  });
});
