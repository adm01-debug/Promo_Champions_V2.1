import { describe, expect, it } from 'vitest';
import { mensagemDeErro } from './mensagemDeErro';

describe('mensagemDeErro', () => {
  it('lê Error, objeto estilo PostgrestError e string', () => {
    expect(mensagemDeErro(new Error('boom'))).toBe('boom');
    expect(mensagemDeErro({ message: 'permission denied', code: '42501' })).toBe(
      'permission denied'
    );
    expect(mensagemDeErro('texto')).toBe('texto');
  });

  it('cai no texto padrão quando não há mensagem', () => {
    expect(mensagemDeErro(null)).toBe('erro desconhecido');
    expect(mensagemDeErro({})).toBe('erro desconhecido');
    expect(mensagemDeErro(new Error(''))).toBe('erro desconhecido');
  });
});
