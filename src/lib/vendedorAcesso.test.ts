import { describe, it, expect } from 'vitest';
import { decidirAcessoPainelVendedor } from './vendedorAcesso';
import { isUuid } from './validators/uuid';

const EU = 'aaaaaaaa-1111-4111-8111-111111111111';
const OUTRO = 'bbbbbbbb-2222-4222-8222-222222222222';

describe('isUuid', () => {
  it('aceita uuid v4 e v7, e ignora espaços nas pontas', () => {
    expect(isUuid(EU)).toBe(true);
    expect(isUuid('0190a5c1-7c3e-7abc-9def-0123456789ab')).toBe(true);
    expect(isUuid(` ${EU} `)).toBe(true);
  });

  it('recusa texto que tenta virar operador PostgREST', () => {
    expect(isUuid(`${EU},salesperson_id.neq.${OUTRO}`)).toBe(false);
    expect(isUuid('*')).toBe(false);
    expect(isUuid('')).toBe(false);
    expect(isUuid(undefined)).toBe(false);
    expect(isUuid('abc')).toBe(false);
  });
});

describe('decidirAcessoPainelVendedor', () => {
  it('admin/gestor abre qualquer painel', () => {
    expect(
      decidirAcessoPainelVendedor({
        id: OUTRO,
        meuSalespersonId: EU,
        isAdminOrManager: true,
      })
    ).toBe('ok');
  });

  it('vendedor abre o próprio painel', () => {
    expect(
      decidirAcessoPainelVendedor({
        id: EU,
        meuSalespersonId: EU,
        isAdminOrManager: false,
      })
    ).toBe('ok');
  });

  it('vendedor não abre o painel de outro', () => {
    expect(
      decidirAcessoPainelVendedor({
        id: OUTRO,
        meuSalespersonId: EU,
        isAdminOrManager: false,
      })
    ).toBe('sem-acesso');
  });

  it('usuário logado sem cadastro de vendedor não abre painel alheio', () => {
    expect(
      decidirAcessoPainelVendedor({
        id: OUTRO,
        meuSalespersonId: null,
        isAdminOrManager: false,
      })
    ).toBe('sem-acesso');
  });

  it('id fora do formato UUID é recusado antes de qualquer decisão de papel', () => {
    expect(
      decidirAcessoPainelVendedor({
        id: `${EU},salesperson_id.neq.${OUTRO}`,
        meuSalespersonId: EU,
        isAdminOrManager: true,
      })
    ).toBe('id-invalido');
    expect(
      decidirAcessoPainelVendedor({
        id: undefined,
        meuSalespersonId: EU,
        isAdminOrManager: false,
      })
    ).toBe('id-invalido');
  });
});
