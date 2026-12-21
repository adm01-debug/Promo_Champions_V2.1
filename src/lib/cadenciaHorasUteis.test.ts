import { describe, expect, it } from 'vitest';
import {
  inicioDoExpediente,
  PRIORIDADES_FOLLOW_UP,
  prioridadeOuPadrao,
  quandoVence,
  rotuloDaPrioridade,
  rotuloDoPrazo,
} from './cadenciaHorasUteis';

describe('rotuloDoPrazo', () => {
  it('mostra horas úteis quando o passo tem prazo em horas', () => {
    expect(rotuloDoPrazo({ day_number: 1, offset_hours: 4 })).toBe('+4 h úteis');
    expect(rotuloDoPrazo({ day_number: 3, offset_hours: '24.00' })).toBe('+24 h úteis');
    expect(rotuloDoPrazo({ day_number: 1, offset_hours: 1.5 }, true)).toBe('1,5h');
  });

  it('mantém "Dia N" para passo em dia', () => {
    expect(rotuloDoPrazo({ day_number: 7, offset_hours: null })).toBe('Dia 7');
    expect(rotuloDoPrazo({ day_number: 5 }, true)).toBe('D5');
  });
});

describe('prioridadeOuPadrao', () => {
  it('sem prioridade (ou inválida) vale Média', () => {
    expect(prioridadeOuPadrao(null)).toBe('media');
    expect(prioridadeOuPadrao('urgente')).toBe('media');
    expect(prioridadeOuPadrao('alta')).toBe('alta');
  });

  it('as três prioridades seguem a régua 4/24/48 h do dono', () => {
    expect(PRIORIDADES_FOLLOW_UP.map(p => p.valor)).toEqual(['alta', 'media', 'baixa']);
  });
});

describe('rotuloDaPrioridade', () => {
  it('traduz o valor do banco para o rótulo da régua', () => {
    expect(rotuloDaPrioridade('alta')).toBe('Alta');
    expect(rotuloDaPrioridade('baixa')).toBe('Baixa');
  });

  it('nulo ou desconhecido mostra Média, não o valor cru', () => {
    expect(rotuloDaPrioridade(null)).toBe('Média');
    expect(rotuloDaPrioridade(undefined)).toBe('Média');
    expect(rotuloDaPrioridade('urgente')).toBe('Média');
  });
});

describe('quandoVence', () => {
  it('passo em horas já agendado mostra dia e hora', () => {
    // 17:00Z = 14:00 em São Paulo; o teste roda com TZ do ambiente, então só
    // conferimos o formato com "às".
    expect(
      quandoVence({
        scheduled_date: '2026-12-07',
        scheduled_at: '2026-12-07T17:00:00.000Z',
      })
    ).toMatch(/^\d{2} \w{3} 2026 às \d{2}:\d{2}$/);
  });

  it('passo em horas ainda sem instante avisa que está calculando', () => {
    expect(
      quandoVence({
        scheduled_date: '2026-12-07',
        scheduled_at: null,
        step: { day_number: 1, offset_hours: 4 },
      })
    ).toBe('Calculando o horário (horas úteis)…');
  });

  it('passo em dia mostra só a data', () => {
    expect(
      quandoVence({
        scheduled_date: '2026-12-11',
        step: { day_number: 5, offset_hours: null },
      })
    ).toBe('11 dez 2026');
  });
});

describe('inicioDoExpediente', () => {
  it('reagendar para um dia grava 08:00 de São Paulo', () => {
    expect(inicioDoExpediente('2026-12-08')).toBe('2026-12-08T11:00:00.000Z');
  });
});
