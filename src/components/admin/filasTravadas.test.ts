import { describe, expect, it } from 'vitest';
import {
  erroCurto,
  linhasTravadas,
  ordenarPorUrgencia,
  rotuloDaSeveridade,
  severidadeDaLinha,
  type LinhaDeFila,
} from './filasTravadas';

const AGORA = Date.parse('2026-12-06T15:00:00Z');

function linha(p: Partial<LinhaDeFila>): LinhaDeFila {
  return {
    id: 'id-1',
    status: 'pending',
    attempts: 0,
    last_error: null,
    next_attempt_at: '2026-12-06T16:00:00Z',
    created_at: '2026-12-06T14:00:00Z',
    event: 'pedido.criado',
    referencia: 'ped-1',
    ...p,
  };
}

describe('severidadeDaLinha', () => {
  it('dead e a pior: o sistema desistiu', () => {
    expect(severidadeDaLinha(linha({ status: 'dead' }), AGORA)).toBe('morta');
  });

  it('pending com nova tentativa vencida esta atrasada, nao esperando', () => {
    expect(
      severidadeDaLinha(
        linha({ status: 'pending', next_attempt_at: '2026-12-06T14:59:00Z' }),
        AGORA
      )
    ).toBe('atrasada');
  });

  it('pending com nova tentativa no futuro e fila normal', () => {
    expect(
      severidadeDaLinha(
        linha({ status: 'pending', next_attempt_at: '2026-12-06T15:30:00Z' }),
        AGORA
      )
    ).toBe('na_fila');
  });

  it('processing aparece como em entrega', () => {
    expect(severidadeDaLinha(linha({ status: 'processing' }), AGORA)).toBe('processando');
  });

  it('delivered nao entra no painel', () => {
    expect(
      severidadeDaLinha(
        linha({ status: 'delivered', next_attempt_at: '2026-12-06T10:00:00Z' }),
        AGORA
      )
    ).toBe('na_fila');
  });
});

describe('linhasTravadas', () => {
  it('deixa de fora so a fila normal', () => {
    const entrada = [
      linha({ id: 'a', status: 'dead' }),
      linha({ id: 'b', status: 'pending', next_attempt_at: '2026-12-06T14:00:00Z' }),
      linha({ id: 'c', status: 'pending', next_attempt_at: '2026-12-06T18:00:00Z' }),
      linha({ id: 'd', status: 'delivered' }),
      linha({ id: 'e', status: 'processing' }),
    ];
    expect(linhasTravadas(entrada, AGORA).map(l => l.id)).toEqual(['a', 'b', 'e']);
  });

  it('fila inteira saudavel devolve vazio', () => {
    expect(linhasTravadas([linha({ status: 'delivered' })], AGORA)).toEqual([]);
  });
});

describe('ordenarPorUrgencia', () => {
  it('morta antes de atrasada antes de processando', () => {
    const entrada = [
      linha({ id: 'proc', status: 'processing' }),
      linha({
        id: 'atraso',
        status: 'pending',
        next_attempt_at: '2026-12-06T14:00:00Z',
      }),
      linha({ id: 'morta', status: 'dead' }),
    ];
    expect(ordenarPorUrgencia(entrada, AGORA).map(l => l.id)).toEqual([
      'morta',
      'atraso',
      'proc',
    ]);
  });

  it('na mesma severidade, a mais antiga primeiro', () => {
    const entrada = [
      linha({ id: 'nova', status: 'dead', created_at: '2026-12-06T14:00:00Z' }),
      linha({ id: 'velha', status: 'dead', created_at: '2026-12-01T09:00:00Z' }),
    ];
    expect(ordenarPorUrgencia(entrada, AGORA).map(l => l.id)).toEqual(['velha', 'nova']);
  });

  it('nao muda o array recebido', () => {
    const entrada = [
      linha({ id: 'a', status: 'processing' }),
      linha({ id: 'b', status: 'dead' }),
    ];
    ordenarPorUrgencia(entrada, AGORA);
    expect(entrada.map(l => l.id)).toEqual(['a', 'b']);
  });
});

describe('erroCurto', () => {
  it('sem erro devolve nulo', () => {
    expect(erroCurto(null)).toBeNull();
    expect(erroCurto('   ')).toBeNull();
  });

  it('junta quebras de linha e corta no limite', () => {
    expect(erroCurto('HTTP 500:\n  falha   no parceiro')).toBe(
      'HTTP 500: falha no parceiro'
    );
    expect(erroCurto('x'.repeat(200))).toHaveLength(160);
    expect(erroCurto('x'.repeat(200))?.endsWith('…')).toBe(true);
  });
});

describe('rotuloDaSeveridade', () => {
  it('fala a lingua do dono, nao o status do banco', () => {
    expect(rotuloDaSeveridade('morta')).toBe('Parada — desistiu');
    expect(rotuloDaSeveridade('atrasada')).toBe('Atrasada');
    expect(rotuloDaSeveridade('processando')).toBe('Em entrega');
    expect(rotuloDaSeveridade('na_fila')).toBe('Na fila');
  });
});
