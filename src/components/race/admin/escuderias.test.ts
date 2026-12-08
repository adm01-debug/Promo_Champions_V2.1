import { describe, it, expect } from 'vitest';
import {
  carrosDisponiveis,
  escuderiaVazia,
  mensagemDeErroDaEscuderia,
  validarEscuderia,
  type EscuderiaValores,
} from './escuderias';

const valida = (over: Partial<EscuderiaValores> = {}): EscuderiaValores => ({
  ...escuderiaVazia(),
  name: 'Ferrari',
  ...over,
});

describe('validarEscuderia', () => {
  it('aceita e normaliza o nome', () => {
    const r = validarEscuderia(valida({ name: '  Ferrari ' }), [], null);
    expect(r).toEqual({
      ok: true,
      payload: {
        name: 'Ferrari',
        emoji: '🏎️',
        color_primary: '#dc2626',
        color_secondary: '#fbbf24',
      },
    });
  });

  it('exige nome', () => {
    const r = validarEscuderia(valida({ name: ' ' }), [], null);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.name).toBe('Informe o nome da escuderia');
  });

  it('recusa nome repetido na temporada, exceto o da própria equipe', () => {
    const existentes = [{ id: 't1', name: 'Ferrari' }];
    expect(validarEscuderia(valida({ name: 'ferrari' }), existentes, null).ok).toBe(
      false
    );
    expect(validarEscuderia(valida({ name: 'FERRARI' }), existentes, 't1').ok).toBe(true);
  });

  it('recusa nome longo demais', () => {
    expect(validarEscuderia(valida({ name: 'x'.repeat(41) }), [], null).ok).toBe(false);
  });

  it.each(['red', '#fff', '#12345g', ''])('recusa cor inválida "%s"', cor => {
    const r = validarEscuderia(valida({ color_primary: cor }), [], null);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.color_primary).toBe('Cor inválida');
  });

  it('aceita emoji vazio (coluna é opcional) e recusa emoji longo', () => {
    expect(validarEscuderia(valida({ emoji: '' }), [], null).ok).toBe(true);
    expect(validarEscuderia(valida({ emoji: 'abcdefghi' }), [], null).ok).toBe(false);
  });
});

describe('carrosDisponiveis', () => {
  const carros = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  it('tira os carros que já estão em alguma equipe da temporada', () => {
    const equipes = [{ member_car_ids: ['a'] }, { member_car_ids: ['c'] }];
    expect(carrosDisponiveis(carros, equipes)).toEqual([{ id: 'b' }]);
  });
  it('sem equipes, todos estão disponíveis', () => {
    expect(carrosDisponiveis(carros, [])).toEqual(carros);
  });
});

describe('mensagemDeErroDaEscuderia', () => {
  it('traduz códigos do banco e tem fallback', () => {
    expect(mensagemDeErroDaEscuderia({ code: '23505' })).toMatch(/repetido/);
    expect(mensagemDeErroDaEscuderia({ code: '42501' })).toMatch(/administradores/);
    expect(mensagemDeErroDaEscuderia(new Error('x'))).toBe('x');
    expect(mensagemDeErroDaEscuderia(undefined)).toBe('Erro inesperado.');
  });
});
