import { describe, expect, it } from 'vitest';
import {
  calcularProximaExecucao,
  lerHorario,
  listarEmails,
  montarLinkInterno,
  normalizarDominios,
  origemPermitida,
  resumoDaAgenda,
  situacaoDoLink,
  validarAgendamento,
  type FormularioDeAgendamento,
} from './reportSchedulePure';

// 2026-12-09 é quarta-feira. 12:00Z = 09:00 em São Paulo.
const agora = new Date('2026-12-09T12:00:00Z');
const regra = (p: Partial<Parameters<typeof calcularProximaExecucao>[0]>) => ({
  frequency: 'daily' as const,
  day_of_week: null,
  day_of_month: null,
  time_of_day: '08:00',
  ...p,
});

describe('calcularProximaExecucao', () => {
  it('diário: hoje se o horário ainda não passou, senão amanhã (fuso SP)', () => {
    expect(calcularProximaExecucao(regra({ time_of_day: '10:00' }), agora)).toBe(
      '2026-12-09T13:00:00.000Z'
    );
    expect(calcularProximaExecucao(regra({ time_of_day: '08:00' }), agora)).toBe(
      '2026-12-10T11:00:00.000Z'
    );
  });
  it('exatamente na hora já passou: vai para o próximo ciclo', () => {
    expect(calcularProximaExecucao(regra({ time_of_day: '09:00' }), agora)).toBe(
      '2026-12-10T12:00:00.000Z'
    );
  });
  it('semanal: próximo dia da semana; mesmo dia com hora passada pula 7 dias', () => {
    expect(
      calcularProximaExecucao(regra({ frequency: 'weekly', day_of_week: 5 }), agora)
    ).toBe('2026-12-11T11:00:00.000Z');
    expect(
      calcularProximaExecucao(regra({ frequency: 'weekly', day_of_week: 3 }), agora)
    ).toBe('2026-12-16T11:00:00.000Z');
    expect(
      calcularProximaExecucao(
        regra({ frequency: 'weekly', day_of_week: 3, time_of_day: '18:30' }),
        agora
      )
    ).toBe('2026-12-09T21:30:00.000Z');
  });
  it('mensal: dia futuro do mês, dia passado vira o mês seguinte', () => {
    expect(
      calcularProximaExecucao(regra({ frequency: 'monthly', day_of_month: 15 }), agora)
    ).toBe('2026-12-15T11:00:00.000Z');
    expect(
      calcularProximaExecucao(regra({ frequency: 'monthly', day_of_month: 5 }), agora)
    ).toBe('2027-01-05T11:00:00.000Z');
  });
  it('mensal dia 31 cai no último dia de mês curto', () => {
    const fev = new Date('2027-02-10T12:00:00Z');
    expect(
      calcularProximaExecucao(regra({ frequency: 'monthly', day_of_month: 31 }), fev)
    ).toBe('2027-02-28T11:00:00.000Z');
  });
  it('virada de ano no diário', () => {
    const ult = new Date('2026-12-31T23:30:00Z'); // 20:30 em SP
    expect(calcularProximaExecucao(regra({ time_of_day: '08:00' }), ult)).toBe(
      '2027-01-01T11:00:00.000Z'
    );
  });
  it('regra inválida devolve null', () => {
    expect(calcularProximaExecucao(regra({ time_of_day: '25:00' }), agora)).toBeNull();
    expect(
      calcularProximaExecucao(regra({ frequency: 'weekly', day_of_week: null }), agora)
    ).toBeNull();
    expect(
      calcularProximaExecucao(regra({ frequency: 'monthly', day_of_month: 32 }), agora)
    ).toBeNull();
  });
  it('aceita HH:MM:SS do banco', () => {
    expect(lerHorario('08:30:00')).toEqual({ h: 8, m: 30 });
    expect(lerHorario('8h')).toBeNull();
  });
});

describe('validarAgendamento', () => {
  const ok: FormularioDeAgendamento = {
    report_id: 'r1',
    frequency: 'weekly',
    day_of_week: 1,
    day_of_month: null,
    time_of_day: '08:00',
    recipients: ['a@b.com'],
    format: 'csv',
  };
  it('aceita formulário completo', () => {
    expect(validarAgendamento(ok)).toEqual([]);
  });
  it('lista todos os problemas', () => {
    const erros = validarAgendamento({
      ...ok,
      report_id: '',
      day_of_week: null,
      recipients: ['x', 'a@b.com'],
      time_of_day: '99',
    });
    expect(erros).toHaveLength(4);
    expect(erros.join(' ')).toContain('E-mail inválido: x');
  });
  it('mensal exige dia do mês e exige destinatário', () => {
    expect(
      validarAgendamento({ ...ok, frequency: 'monthly', recipients: [] })
    ).toHaveLength(2);
  });
});

describe('textos e links', () => {
  it('lista e-mails sem repetir', () => {
    expect(listarEmails('a@b.com, A@b.com;c@d.com\n')).toEqual(['a@b.com', 'c@d.com']);
  });
  it('resume a agenda', () => {
    expect(
      resumoDaAgenda(
        regra({ frequency: 'weekly', day_of_week: 1, time_of_day: '08:00:00' })
      )
    ).toBe('Toda segunda às 08:00');
  });
  it('situação do link', () => {
    expect(situacaoDoLink({ is_active: false, expires_at: null }, agora)).toBe(
      'revogado'
    );
    expect(
      situacaoDoLink({ is_active: true, expires_at: '2026-12-01T00:00:00Z' }, agora)
    ).toBe('expirado');
    expect(situacaoDoLink({ is_active: true, expires_at: null }, agora)).toBe('ativo');
  });
  it('normaliza domínios', () => {
    expect(
      normalizarDominios('https://App.Exemplo.com/x, exemplo.com ; lixo lixo')
    ).toContain('app.exemplo.com');
    expect(normalizarDominios('exemplo.com exemplo.com')).toEqual(['exemplo.com']);
  });
  it('restrição de domínio só vale dentro de iframe', () => {
    expect(origemPermitida([], 'https://x.com', true)).toBe(true);
    expect(origemPermitida(['a.com'], null, false)).toBe(true);
    expect(origemPermitida(['a.com'], 'https://app.a.com/p', true)).toBe(true);
    expect(origemPermitida(['a.com'], 'https://b.com', true)).toBe(false);
    expect(origemPermitida(['a.com'], null, true)).toBe(false);
  });
  it('monta o link interno', () => {
    expect(montarLinkInterno('https://app.test', 'tok')).toBe(
      'https://app.test/relatorios-custom/link/tok'
    );
  });
});
