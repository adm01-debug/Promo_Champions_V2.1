import { describe, expect, it } from 'vitest';
import {
  caminhoIsentoDeMfa,
  deveExigirCadastroDeFator,
  ROTAS_ISENTAS_DE_MFA,
} from './useMfaEnforcement';

const base = {
  exigido: true,
  carregando: false,
  temFatorVerificado: false,
  pathname: '/dashboard',
};

describe('deveExigirCadastroDeFator — guard de 2FA obrigatorio', () => {
  it('flag desligada nao exige nada, mesmo sem fator', () => {
    expect(deveExigirCadastroDeFator({ ...base, exigido: false })).toBe(false);
  });

  it('enquanto carrega NAO exige — dado incompleto nao pode tirar o sistema do ar', () => {
    expect(deveExigirCadastroDeFator({ ...base, carregando: true })).toBe(false);
    expect(deveExigirCadastroDeFator({ ...base, temFatorVerificado: undefined })).toBe(
      false
    );
  });

  it('com fator verificado nao redireciona', () => {
    expect(deveExigirCadastroDeFator({ ...base, temFatorVerificado: true })).toBe(false);
  });

  it('flag ligada, sem fator, em rota comum: exige o cadastro', () => {
    expect(deveExigirCadastroDeFator(base)).toBe(true);
  });

  it('nunca redireciona nas rotas isentas, senao o cadastro ficaria inalcancavel', () => {
    for (const rota of ROTAS_ISENTAS_DE_MFA) {
      expect(deveExigirCadastroDeFator({ ...base, pathname: rota })).toBe(false);
      expect(deveExigirCadastroDeFator({ ...base, pathname: `${rota}/sub` })).toBe(false);
    }
  });

  it('rota que apenas comeca com o mesmo texto NAO e isenta', () => {
    expect(deveExigirCadastroDeFator({ ...base, pathname: '/configuracoes-extra' })).toBe(
      true
    );
  });
});

describe('caminhoIsentoDeMfa', () => {
  it('cobre a rota exata e as filhas', () => {
    expect(caminhoIsentoDeMfa('/configuracoes')).toBe(true);
    expect(caminhoIsentoDeMfa('/configuracoes/abas')).toBe(true);
    expect(caminhoIsentoDeMfa('/auth')).toBe(true);
    expect(caminhoIsentoDeMfa('/seguranca')).toBe(true);
    expect(caminhoIsentoDeMfa('/acesso-negado')).toBe(true);
  });

  it('nao cobre rota de negocio', () => {
    expect(caminhoIsentoDeMfa('/dashboard')).toBe(false);
    expect(caminhoIsentoDeMfa('/')).toBe(false);
    expect(caminhoIsentoDeMfa('/configuracoesx')).toBe(false);
  });
});
