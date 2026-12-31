import { describe, it, expect } from 'vitest';
import {
  WON_SALE_STATUSES,
  LOST_SALE_STATUSES,
  isWonSaleStatus,
  isLostSaleStatus,
  isOpenSaleStatus,
} from '../constants';
import * as edge from '../../supabase/functions/_shared/sale-statuses';

// Todos os status aceitos pelo CHECK sales_status_check, mais o legado 'open'.
const CLASSIFICACAO: Record<string, 'ganho' | 'perdido' | 'aberto' | 'arquivado'> = {
  completed: 'ganho',
  won: 'ganho',
  closed: 'ganho',
  lost: 'perdido',
  cancelled: 'perdido',
  lead: 'aberto',
  prospecting: 'aberto',
  qualified: 'aberto',
  proposal: 'aberto',
  negotiation: 'aberto',
  pending: 'aberto',
  open: 'aberto',
  archived: 'arquivado',
};

describe('sale status helpers', () => {
  it('treats manual and integration successful statuses as won', () => {
    expect(WON_SALE_STATUSES).toEqual(['completed', 'won', 'closed']);
    for (const s of WON_SALE_STATUSES) {
      expect(isWonSaleStatus(s)).toBe(true);
      expect(isOpenSaleStatus(s)).toBe(false);
      expect(isLostSaleStatus(s)).toBe(false);
    }
  });

  it('recognises lost statuses', () => {
    for (const s of LOST_SALE_STATUSES) {
      expect(isLostSaleStatus(s)).toBe(true);
      expect(isWonSaleStatus(s)).toBe(false);
      expect(isOpenSaleStatus(s)).toBe(false);
    }
  });

  it('treats pipeline stages as open (neither won nor lost)', () => {
    for (const s of ['pending', 'qualified', 'proposal', 'negotiation']) {
      expect(isOpenSaleStatus(s)).toBe(true);
      expect(isWonSaleStatus(s)).toBe(false);
      expect(isLostSaleStatus(s)).toBe(false);
    }
  });

  it.each(Object.entries(CLASSIFICACAO))(
    'classifica %s como %s, igual no front e nas edge functions',
    (status, classe) => {
      for (const helpers of [
        { isWonSaleStatus, isLostSaleStatus, isOpenSaleStatus },
        edge,
      ]) {
        expect(helpers.isWonSaleStatus(status)).toBe(classe === 'ganho');
        expect(helpers.isLostSaleStatus(status)).toBe(classe === 'perdido');
        expect(helpers.isOpenSaleStatus(status)).toBe(classe === 'aberto');
      }
    }
  );

  it('handles null/undefined/empty safely', () => {
    for (const s of [null, undefined, '']) {
      expect(isWonSaleStatus(s)).toBe(false);
      expect(isLostSaleStatus(s)).toBe(false);
      expect(isOpenSaleStatus(s)).toBe(false);
    }
  });
});
