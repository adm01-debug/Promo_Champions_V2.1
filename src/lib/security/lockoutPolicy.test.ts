import { describe, expect, it } from 'vitest';
import {
  POLITICA_LOGIN_PADRAO,
  agruparFalhasPorEmail,
  avaliarTentativas,
  validarPolitica,
} from './lockoutPolicy';

const AGORA = new Date('2026-12-09T12:00:00.000Z');
const minAtras = (m: number) => new Date(AGORA.getTime() - m * 60_000).toISOString();

describe('validarPolitica', () => {
  it('aceita a política padrão', () => {
    expect(validarPolitica(POLITICA_LOGIN_PADRAO)).toBeNull();
  });

  it('recusa limiar e janela inválidos', () => {
    expect(validarPolitica({ limiar: 0, janelaMinutos: 15 })).toMatch(/limiar/i);
    expect(validarPolitica({ limiar: 2.5, janelaMinutos: 15 })).toMatch(/limiar/i);
    expect(validarPolitica({ limiar: 5, janelaMinutos: 0 })).toMatch(/janela/i);
    expect(validarPolitica({ limiar: 5, janelaMinutos: 1441 })).toMatch(/24 horas/i);
  });
});

describe('avaliarTentativas', () => {
  it('fica normal abaixo da metade do limiar', () => {
    expect(avaliarTentativas(1)).toMatchObject({ nivel: 'normal', restantes: 4 });
    expect(avaliarTentativas(0)).toMatchObject({ nivel: 'normal', bloqueado: false });
  });

  it('entra em atenção perto do limiar', () => {
    expect(avaliarTentativas(3).nivel).toBe('atencao');
    expect(avaliarTentativas(4)).toMatchObject({ nivel: 'atencao', restantes: 1 });
  });

  it('bloqueia a partir do limiar', () => {
    expect(avaliarTentativas(5)).toMatchObject({
      nivel: 'bloqueado',
      bloqueado: true,
      restantes: 0,
    });
    expect(avaliarTentativas(40).bloqueado).toBe(true);
  });

  it('respeita limiar customizado e valores inválidos', () => {
    expect(avaliarTentativas(2, { limiar: 2, janelaMinutos: 5 }).bloqueado).toBe(true);
    expect(avaliarTentativas(Number.NaN).falhas).toBe(0);
    expect(avaliarTentativas(-3).falhas).toBe(0);
  });
});

describe('agruparFalhasPorEmail', () => {
  it('conta só as falhas dentro da janela e ordena por quantidade', () => {
    const linhas = agruparFalhasPorEmail(
      [
        {
          email: 'A@x.com',
          success: false,
          created_at: minAtras(1),
          ip_address: '1.1.1.1',
        },
        {
          email: 'a@x.com',
          success: false,
          created_at: minAtras(2),
          ip_address: '2.2.2.2',
        },
        { email: 'a@x.com', success: false, created_at: minAtras(60) },
        { email: 'b@x.com', success: false, created_at: minAtras(3) },
        { email: 'b@x.com', success: false, created_at: minAtras(4) },
        { email: 'b@x.com', success: false, created_at: minAtras(5) },
      ],
      POLITICA_LOGIN_PADRAO,
      AGORA
    );
    expect(linhas.map(l => [l.email, l.falhas])).toEqual([
      ['b@x.com', 3],
      ['a@x.com', 2],
    ]);
    expect(linhas[1]!.ips).toBe(2);
    expect(linhas[0]!.ultimaFalha).toBe(minAtras(3));
  });

  it('zera a contagem anterior a um login bem-sucedido', () => {
    const linhas = agruparFalhasPorEmail(
      [
        { email: 'a@x.com', success: false, created_at: minAtras(10) },
        { email: 'a@x.com', success: false, created_at: minAtras(9) },
        { email: 'a@x.com', success: true, created_at: minAtras(8) },
        { email: 'a@x.com', success: false, created_at: minAtras(2) },
      ],
      POLITICA_LOGIN_PADRAO,
      AGORA
    );
    expect(linhas).toHaveLength(1);
    expect(linhas[0]!.falhas).toBe(1);
  });

  it('omite e-mails sem falha e ignora datas inválidas ou futuras', () => {
    const linhas = agruparFalhasPorEmail(
      [
        { email: 'ok@x.com', success: true, created_at: minAtras(1) },
        { email: 'x@x.com', success: false, created_at: null },
        { email: 'x@x.com', success: false, created_at: 'nao-e-data' },
        { email: 'x@x.com', success: false, created_at: minAtras(-30) },
        { email: '  ', success: false, created_at: minAtras(1) },
      ],
      POLITICA_LOGIN_PADRAO,
      AGORA
    );
    expect(linhas).toEqual([]);
  });

  it('marca bloqueado ao atingir o limiar', () => {
    const tentativas = Array.from({ length: 5 }, (_, i) => ({
      email: 'alvo@x.com',
      success: false,
      created_at: minAtras(i + 1),
    }));
    const [linha] = agruparFalhasPorEmail(tentativas, POLITICA_LOGIN_PADRAO, AGORA);
    expect(linha?.nivel).toBe('bloqueado');
  });
});
