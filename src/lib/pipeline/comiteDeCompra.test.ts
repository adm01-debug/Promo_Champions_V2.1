import { describe, expect, it } from 'vitest';
import {
  MEMBRO_VAZIO,
  paraPayload,
  resumirComite,
  validarMembro,
  type MembroDoComite,
} from './comiteDeCompra';

const membro = (over: Partial<MembroDoComite>): MembroDoComite => ({
  id: 'm1',
  sale_id: 's1',
  contact_name: 'Ana',
  role: 'influencer',
  sentiment: 'neutral',
  influence_level: 3,
  notes: null,
  created_at: null,
  updated_at: null,
  ...over,
});

describe('validarMembro', () => {
  it('aceita um membro completo', () => {
    expect(validarMembro({ ...MEMBRO_VAZIO, contact_name: 'Ana Souza' })).toEqual([]);
  });

  it('rejeita nome curto, papel, sentimento e influência inválidos', () => {
    const erros = validarMembro({
      contact_name: ' A ',
      role: 'rei',
      sentiment: 'feliz',
      influence_level: 9,
      notes: '',
    });
    expect(erros).toHaveLength(4);
  });
});

describe('paraPayload', () => {
  it('apara espaços e converte nota vazia em null', () => {
    expect(
      paraPayload({ ...MEMBRO_VAZIO, contact_name: '  Ana  ', notes: '   ' })
    ).toMatchObject({ contact_name: 'Ana', notes: null });
  });
});

describe('resumirComite', () => {
  it('comitê vazio é single-threaded sem cobertura', () => {
    const r = resumirComite([]);
    expect(r).toMatchObject({ total: 0, singleThreaded: true, cobertura: 'vazio' });
    expect(r.influenciaMedia).toBeNull();
    expect(r.sentimentoPredominante).toBeNull();
  });

  it('um contato é single-threaded e cobertura fraca', () => {
    expect(resumirComite([membro({ role: 'decision_maker' })])).toMatchObject({
      singleThreaded: true,
      temDecisor: true,
      cobertura: 'fraca',
    });
  });

  it('três contatos com decisor têm cobertura forte', () => {
    const r = resumirComite([
      membro({
        id: '1',
        role: 'decision_maker',
        influence_level: 5,
        sentiment: 'positive',
      }),
      membro({ id: '2', role: 'champion', influence_level: 4, sentiment: 'positive' }),
      membro({ id: '3', role: 'blocker', influence_level: 3, sentiment: 'negative' }),
    ]);
    expect(r).toMatchObject({
      cobertura: 'forte',
      singleThreaded: false,
      temBloqueador: true,
      influenciaMedia: 4,
      sentimentoPredominante: 'positive',
    });
  });

  it('sem decisor a cobertura é fraca mesmo com vários contatos', () => {
    const r = resumirComite([
      membro({ id: '1' }),
      membro({ id: '2' }),
      membro({ id: '3' }),
    ]);
    expect(r.cobertura).toBe('fraca');
  });

  it('empate de sentimento favorece o pior caso', () => {
    const r = resumirComite([
      membro({ id: '1', sentiment: 'positive' }),
      membro({ id: '2', sentiment: 'negative' }),
    ]);
    expect(r.sentimentoPredominante).toBe('negative');
  });
});
