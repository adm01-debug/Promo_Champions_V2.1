import { describe, it, expect } from 'vitest';
import {
  chanceReal,
  deixariaRodaSemPremio,
  formularioDoPremio,
  mensagemDeErroDoPremio,
  premioVazio,
  rodaGiravel,
  somaDosPesosAtivos,
  validarPremio,
  valorPadraoDoTipo,
  type PremioFormValores,
} from './premioForm';

const ok = (over: Partial<PremioFormValores> = {}): PremioFormValores => ({
  ...premioVazio(),
  label: '+75 XP',
  ...over,
});

const existentes = [
  { id: 'p1', label: '+50 XP', is_active: true, probability: 25 },
  { id: 'p2', label: 'Badge 🔥', is_active: true, probability: 75 },
];

describe('validarPremio', () => {
  it('aceita e normaliza', () => {
    expect(
      validarPremio(ok({ label: '  +75 XP ', prize_value: ' 75 ' }), existentes, null)
    ).toEqual({
      ok: true,
      payload: {
        label: '+75 XP',
        prize_type: 'xp',
        prize_value: 75,
        color: '#3B82F6',
        probability: 10,
        is_active: true,
      },
    });
  });

  it('exige nome e recusa repetido, exceto o próprio', () => {
    expect(validarPremio(ok({ label: ' ' }), [], null).ok).toBe(false);
    expect(validarPremio(ok({ label: '+50 xp' }), existentes, null).ok).toBe(false);
    expect(validarPremio(ok({ label: '+50 XP' }), existentes, 'p1').ok).toBe(true);
    expect(validarPremio(ok({ label: 'x'.repeat(41) }), [], null).ok).toBe(false);
  });

  it.each([
    ['xp', '0'],
    ['xp', '5001'],
    ['xp', 'abc'],
    ['xp', '-5'],
    ['xp', '1.5'],
    ['power_up', '1'],
    ['power_up', '6'],
    ['badge', '2'],
  ] as const)('recusa valor fora do limite: %s = "%s"', (tipo, valor) => {
    const r = validarPremio(ok({ prize_type: tipo, prize_value: valor }), [], null);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.prize_value).toBeTruthy();
  });

  it.each([
    ['xp', '5000'],
    ['xp', '1'],
    ['power_up', '2'],
    ['power_up', '5'],
    ['badge', '1'],
  ] as const)('aceita os extremos: %s = "%s"', (tipo, valor) => {
    expect(validarPremio(ok({ prize_type: tipo, prize_value: valor }), [], null).ok).toBe(
      true
    );
  });

  it('badge diz que o valor é sempre 1', () => {
    const r = validarPremio(ok({ prize_type: 'badge', prize_value: '3' }), [], null);
    if (!r.ok) expect(r.erros.prize_value).toBe('Para este tipo o valor é sempre 1');
  });

  it('valida cor e peso', () => {
    expect(validarPremio(ok({ color: 'azul' }), [], null).ok).toBe(false);
    expect(validarPremio(ok({ probability: '101' }), [], null).ok).toBe(false);
    expect(validarPremio(ok({ probability: '' }), [], null).ok).toBe(false);
    expect(validarPremio(ok({ probability: '0' }), [], null).ok).toBe(true);
    expect(validarPremio(ok({ probability: '100' }), [], null).ok).toBe(true);
  });
});

describe('roda sorteável', () => {
  it('rodaGiravel exige um ativo com peso > 0', () => {
    expect(rodaGiravel([])).toBe(false);
    expect(rodaGiravel([{ is_active: false, probability: 50 }])).toBe(false);
    expect(rodaGiravel([{ is_active: true, probability: 0 }])).toBe(false);
    expect(rodaGiravel([{ is_active: true, probability: 1 }])).toBe(true);
  });

  it('deixariaRodaSemPremio avisa antes de salvar/apagar o último sorteável', () => {
    const so = [{ id: 'p1', label: 'a', is_active: true, probability: 10 }];
    expect(deixariaRodaSemPremio(so, 'p1', null)).toBe(true); // apagar o único
    expect(deixariaRodaSemPremio(so, 'p1', { is_active: false, probability: 10 })).toBe(
      true
    );
    expect(deixariaRodaSemPremio(so, 'p1', { is_active: true, probability: 0 })).toBe(
      true
    );
    expect(deixariaRodaSemPremio(so, 'p1', { is_active: true, probability: 5 })).toBe(
      false
    );
    expect(deixariaRodaSemPremio(existentes, 'p1', null)).toBe(false);
    expect(deixariaRodaSemPremio(so, null, { is_active: true, probability: 5 })).toBe(
      false
    );
  });
});

describe('chance real', () => {
  const lista = [
    { is_active: true, probability: 25 },
    { is_active: true, probability: 75 },
    { is_active: false, probability: 50 },
  ];
  it('é peso / soma dos ativos', () => {
    expect(chanceReal(lista[0]!, lista)).toBe(25);
    expect(chanceReal(lista[1]!, lista)).toBe(75);
    expect(somaDosPesosAtivos(lista)).toBe(100);
  });
  it('normaliza quando a soma não é 100', () => {
    const l = [
      { is_active: true, probability: 10 },
      { is_active: true, probability: 20 },
    ];
    expect(chanceReal(l[0]!, l)).toBe(33.3);
    expect(somaDosPesosAtivos(l)).toBe(30);
  });
  it('inativo ou soma zero não tem chance', () => {
    expect(chanceReal(lista[2]!, lista)).toBeNull();
    expect(
      chanceReal({ is_active: true, probability: 0 }, [
        { is_active: true, probability: 0 },
      ])
    ).toBeNull();
  });
});

describe('utilitários', () => {
  it('formularioDoPremio converte e protege tipo desconhecido', () => {
    expect(
      formularioDoPremio({
        label: 'A',
        prize_type: 'xp',
        prize_value: 5,
        color: '#000000',
        probability: 0,
        is_active: false,
      })
    ).toEqual({
      label: 'A',
      prize_type: 'xp',
      prize_value: '5',
      color: '#000000',
      probability: '0',
      is_active: false,
    });
    expect(
      formularioDoPremio({
        label: 'A',
        prize_type: 'x',
        prize_value: 5,
        color: '#000000',
        probability: 0,
        is_active: true,
      }).prize_type
    ).toBe('xp');
  });
  it('valorPadraoDoTipo respeita os limites', () => {
    expect(valorPadraoDoTipo('xp')).toBe('50');
    expect(valorPadraoDoTipo('power_up')).toBe('2');
    expect(valorPadraoDoTipo('badge')).toBe('1');
  });
  it('mensagemDeErroDoPremio traduz', () => {
    expect(mensagemDeErroDoPremio({ code: '23514' })).toMatch(/limites/);
    expect(mensagemDeErroDoPremio({ code: '42501' })).toMatch(/administradores/);
    expect(mensagemDeErroDoPremio(new Error('x'))).toBe('x');
    expect(mensagemDeErroDoPremio(null)).toBe('Erro inesperado.');
  });
});
