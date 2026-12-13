import { describe, it, expect } from 'vitest';
import { decidirEstadoEspectador } from './raceSpectator';

const base = { carregando: false, erro: null, totalLinhas: 0, autenticado: true };

describe('decidirEstadoEspectador', () => {
  it('erro de consulta vence qualquer outro estado', () => {
    expect(
      decidirEstadoEspectador({ ...base, carregando: true, erro: 'permission denied' })
    ).toBe('erro');
  });

  it('primeira consulta em andamento e carregando', () => {
    expect(decidirEstadoEspectador({ ...base, carregando: true, totalLinhas: 5 })).toBe(
      'carregando'
    );
  });

  it('anonimo com view vazia e sem-acesso, nao pista vazia', () => {
    expect(decidirEstadoEspectador({ ...base, autenticado: false })).toBe('sem-acesso');
  });

  it('anonimo que recebeu pilotos ve a corrida', () => {
    expect(decidirEstadoEspectador({ ...base, totalLinhas: 8, autenticado: false })).toBe(
      'pronto'
    );
  });

  it('autenticado sem pilotos e pista realmente vazia', () => {
    expect(decidirEstadoEspectador({ ...base, totalLinhas: 0 })).toBe('pronto');
  });
});
