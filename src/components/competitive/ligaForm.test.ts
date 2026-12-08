import { describe, it, expect } from 'vitest';
import {
  formularioDaLiga,
  formularioVazio,
  mensagemDeErroDaLiga,
  tiersLivres,
  validarLiga,
  type LigaExistente,
  type LigaFormValores,
} from './ligaForm';

const bronze: LigaExistente = { id: 'l1', name: 'Bronze', tier: 1 };
const prata: LigaExistente = { id: 'l2', name: 'Prata', tier: 2 };

const valido = (over: Partial<LigaFormValores> = {}): LigaFormValores => ({
  ...formularioVazio(),
  name: 'Ouro',
  tier: 3,
  ...over,
});

describe('tiersLivres', () => {
  it('lista os níveis sem liga', () => {
    expect(tiersLivres([bronze, prata], null)).toEqual([3, 4, 5]);
  });
  it('ao editar, o nível da própria liga continua livre', () => {
    expect(tiersLivres([bronze, prata], 'l2')).toEqual([2, 3, 4, 5]);
  });
  it('sem ligas, todos os cinco níveis estão livres', () => {
    expect(tiersLivres([], null)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('validarLiga', () => {
  it('aceita liga válida e normaliza o payload', () => {
    const r = validarLiga(
      valido({ name: '  Ouro  ', promotion_slots: ' 4 ' }),
      [bronze],
      null
    );
    expect(r).toEqual({
      ok: true,
      payload: {
        name: 'Ouro',
        icon: '🏅',
        tier: 3,
        promotion_slots: 4,
        demotion_slots: 3,
      },
    });
  });

  it('exige nome', () => {
    const r = validarLiga(valido({ name: '   ' }), [], null);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.name).toBe('Informe o nome da liga');
  });

  it('recusa nome repetido sem diferenciar maiúsculas, exceto da própria liga', () => {
    const repetido = validarLiga(valido({ name: 'bronze' }), [bronze], null);
    expect(repetido.ok).toBe(false);
    const propria = validarLiga(valido({ name: 'BRONZE', tier: 1 }), [bronze], 'l1');
    expect(propria.ok).toBe(true);
  });

  it('recusa nível já ocupado e nível não escolhido', () => {
    const ocupado = validarLiga(valido({ tier: 1 }), [bronze], null);
    expect(ocupado.ok).toBe(false);
    if (!ocupado.ok) expect(ocupado.erros.tier).toBe('Já existe uma liga neste nível');
    const vazio = validarLiga(valido({ tier: null }), [], null);
    expect(vazio.ok).toBe(false);
  });

  it('recusa nível fora de 1 a 5', () => {
    expect(validarLiga(valido({ tier: 6 }), [], null).ok).toBe(false);
    expect(validarLiga(valido({ tier: 0 }), [], null).ok).toBe(false);
  });

  it.each(['', 'abc', '-1', '1.5', '21'])('recusa vagas inválidas: "%s"', texto => {
    const r = validarLiga(valido({ promotion_slots: texto }), [], null);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.promotion_slots).toBeTruthy();
  });

  it('aceita zero vagas', () => {
    const r = validarLiga(
      valido({ promotion_slots: '0', demotion_slots: '0' }),
      [],
      null
    );
    expect(r.ok).toBe(true);
  });

  it('exige ícone', () => {
    const r = validarLiga(valido({ icon: ' ' }), [], null);
    expect(r.ok).toBe(false);
  });
});

describe('formularioDaLiga', () => {
  it('converte os números para texto', () => {
    expect(
      formularioDaLiga({
        name: 'A',
        icon: 'x',
        tier: 2,
        promotion_slots: 5,
        demotion_slots: 0,
      })
    ).toEqual({
      name: 'A',
      icon: 'x',
      tier: 2,
      promotion_slots: '5',
      demotion_slots: '0',
    });
  });
});

describe('mensagemDeErroDaLiga', () => {
  it('traduz os códigos do banco', () => {
    expect(mensagemDeErroDaLiga({ code: '23505' })).toMatch(/neste nível/);
    expect(mensagemDeErroDaLiga({ code: '23514' })).toMatch(/Nível inválido/);
    expect(mensagemDeErroDaLiga({ code: '42501' })).toMatch(/permissão/);
  });
  it('repassa a mensagem de erro desconhecido e tem fallback', () => {
    expect(mensagemDeErroDaLiga(new Error('x'))).toBe('x');
    expect(mensagemDeErroDaLiga(null)).toBe('Erro inesperado.');
  });
});
