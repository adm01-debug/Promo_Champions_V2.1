import { describe, it, expect } from 'vitest';
import { rejeicaoValida } from './rejeicaoDeOrcamento';
import { MOTIVOS_DE_PERDA } from '@/components/pipeline/motivoDePerda';

describe('rejeicaoValida', () => {
  it('rejeitar sem motivo falha', () => {
    expect(rejeicaoValida('rejected', undefined)).toBe(false);
    expect(rejeicaoValida('rejected', null)).toBe(false);
    expect(rejeicaoValida('rejected', '  ')).toBe(false);
  });

  it('rejeitar com texto fora da lista do dono falha', () => {
    expect(rejeicaoValida('rejected', 'caro')).toBe(false);
    expect(rejeicaoValida('rejected', 'Preço')).toBe(false);
  });

  it('rejeitar com motivo da lista passa', () => {
    for (const m of MOTIVOS_DE_PERDA) expect(rejeicaoValida('rejected', m)).toBe(true);
  });

  it('outros status nao pedem motivo', () => {
    expect(rejeicaoValida('approved', undefined)).toBe(true);
    expect(rejeicaoValida('sent', undefined)).toBe(true);
  });
});
