import { describe, expect, it } from 'vitest';
import {
  MARCOS_DO_CHECKIN,
  calcularSequencia,
  proximoMarco,
  recompensaDoMarco,
  somarDias,
  ultimosDias,
} from './checkinStreak';

describe('calcularSequencia', () => {
  it('conta dias seguidos terminando hoje', () => {
    expect(
      calcularSequencia(['2026-12-07', '2026-12-08', '2026-12-09'], '2026-12-09')
    ).toEqual({
      streak: 3,
      hojeFeito: true,
      viva: true,
    });
  });
  it('sem check-in hoje, segue viva contando de ontem', () => {
    expect(calcularSequencia(['2026-12-07', '2026-12-08'], '2026-12-09')).toEqual({
      streak: 2,
      hojeFeito: false,
      viva: true,
    });
  });
  it('um dia perdido quebra a sequência', () => {
    expect(calcularSequencia(['2026-12-06', '2026-12-09'], '2026-12-09').streak).toBe(1);
    expect(calcularSequencia(['2026-12-05', '2026-12-06'], '2026-12-09')).toEqual({
      streak: 0,
      hojeFeito: false,
      viva: false,
    });
  });
  it('cruza virada de mês e ano', () => {
    expect(calcularSequencia(['2026-12-31', '2027-01-01'], '2027-01-01').streak).toBe(2);
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('ignora datas duplicadas', () => {
    expect(calcularSequencia(['2026-12-09', '2026-12-09'], '2026-12-09').streak).toBe(1);
  });
});

describe('marcos e recompensa', () => {
  it('só concede XP no dia exato do marco', () => {
    expect(recompensaDoMarco(3)).toBe(10);
    expect(recompensaDoMarco(7)).toBe(30);
    expect(recompensaDoMarco(14)).toBe(75);
    expect(recompensaDoMarco(30)).toBe(200);
    expect(recompensaDoMarco(4)).toBe(0);
  });
  it('próximo marco e quanto falta', () => {
    expect(proximoMarco(0)).toEqual({ dias: 3, xp: 10, faltam: 3 });
    expect(proximoMarco(3)).toEqual({ dias: 7, xp: 30, faltam: 4 });
    expect(proximoMarco(30)).toBeNull();
  });
  it('marcos em ordem crescente (o CASE do SQL depende disso só por clareza)', () => {
    const dias = MARCOS_DO_CHECKIN.map(m => m.dias);
    expect([...dias].sort((a, b) => a - b)).toEqual(dias);
  });
});

describe('ultimosDias', () => {
  it('monta a faixa terminando hoje', () => {
    const r = ultimosDias(['2026-12-09', '2026-12-07'], '2026-12-09', 3);
    expect(r).toEqual([
      { data: '2026-12-07', feito: true },
      { data: '2026-12-08', feito: false },
      { data: '2026-12-09', feito: true },
    ]);
  });
});
