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

  // A view perdeu o GRANT de `anon` em producao: sem sessao a consulta volta
  // 42501 em vez de 0 linhas, e a tela passou a mostrar "nao foi possivel
  // carregar" no lugar do convite para entrar.
  it('visitante recusado por privilegio ve sem-acesso, nao erro', () => {
    expect(
      decidirEstadoEspectador({
        ...base,
        erro: 'permission denied for view race_spectator_view',
        erroDePermissao: true,
        autenticado: false,
      })
    ).toBe('sem-acesso');
  });

  it('recusa de privilegio COM sessao continua sendo erro', () => {
    expect(
      decidirEstadoEspectador({
        ...base,
        erro: 'permission denied for view race_spectator_view',
        erroDePermissao: true,
        autenticado: true,
      })
    ).toBe('erro');
  });

  it('falha que nao e de privilegio continua sendo erro, mesmo sem sessao', () => {
    expect(
      decidirEstadoEspectador({
        ...base,
        erro: 'network error',
        erroDePermissao: false,
        autenticado: false,
      })
    ).toBe('erro');
  });
});
