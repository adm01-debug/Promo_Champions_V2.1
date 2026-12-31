import { describe, it, expect } from 'vitest';
import { erroLegivel } from './erroLegivel';

describe('erroLegivel', () => {
  it('objeto do Supabase vira Error com mensagem, c?digo e detalhe', () => {
    const erro = erroLegivel({
      message: 'permission denied for table sales',
      code: '42501',
      details: 'role authenticated',
      hint: 'GRANT SELECT',
    });
    expect(erro).toBeInstanceOf(Error);
    expect(erro.message).toContain('permission denied for table sales');
    expect(erro.message).toContain('42501');
    expect(erro.message).toContain('role authenticated');
    expect(erro.message).toContain('GRANT SELECT');
  });

  it('nunca devolve o texto in?til [object Object]', () => {
    expect(erroLegivel({ message: 'falhou' }).message).toBe('falhou');
    expect(erroLegivel({}).message).toBe('erro sem mensagem');
    expect(erroLegivel({}).message).not.toContain('[object Object]');
  });

  it('Error continua igual e texto puro vira Error', () => {
    const original = new Error('j? era Error');
    expect(erroLegivel(original)).toBe(original);
    expect(erroLegivel('rede caiu').message).toBe('rede caiu');
  });
});
