import { useMemo } from 'react';
import {
  subDays,
  parseISO,
  isWithinInterval,
  startOfDay,
  endOfDay,
  isAfter,
} from 'date-fns';
import {
  CS360Response,
  CS360Order,
} from '@/hooks/customer-success/useCustomerSuccess360';

export interface WhitespaceCell {
  accountId: string;
  accountName: string;
  /** Categorias que a conta ja comprou no periodo filtrado. */
  bought: string[];
  /** Categorias do catalogo que a conta nunca comprou: lacuna de cross-sell. */
  gaps: string[];
  /** Receita da conta no periodo filtrado. */
  revenue: number;
  /** Receita que a conta perdeu por nao comprar as categorias do gap. */
  missingRevenue: number;
  /** Valor medio de um pedido da conta; 0 quando a conta nao comprou nada. */
  avgTicket: number;
}

export interface WhitespaceAnalysis {
  /** Todas as categorias vista no catalogo, ordenadas. */
  categories: string[];
  /** Matriz conta x categoria: a linha da conta na categoria com true = ja comprou. */
  matrix: Array<{
    accountId: string;
    accountName: string;
    bought: Record<string, boolean>;
  }>;
  rows: WhitespaceCell[];
  purchasedOrderCount: number;
  totalAccounts: number;
}

/**
 * F0083 — Whitespace analysis: quais categorias do catalogo a conta nunca
 * comprou. A conta vendida como "so compra brinde" e o alvo mais barato de
 * cross-sell, e ninguem no hub conseguia ver isso.
 *
 * Usa accounts para o universo de contas (mesma lista da aba Visao geral).
 * Quando a conta nao tem nenhuma compra no periodo, `bought` fica vazio e
 * `missingRevenue` estima pelo ticket medio geral.
 */
export function buildWhitespaceAnalysis(
  orders: CS360Order[],
  accounts: Array<{ id: string; name: string }>,
  catalogCategories: string[]
): WhitespaceAnalysis {
  const purchased = new Map<
    string,
    { name: string; categories: Set<string>; revenue: number; orders: number }
  >();
  for (const o of orders) {
    if (!o.account_id) continue;
    const acc = accounts.find(a => a.id === o.account_id);
    const entry = purchased.get(o.account_id) ?? {
      name: acc?.name ?? o.client_name ?? o.account_id,
      categories: new Set<string>(),
      revenue: 0,
      orders: 0,
    };
    entry.revenue += Number(o.total ?? 0);
    entry.orders += 1;
    for (const c of o.categories ?? []) entry.categories.add(c);
    purchased.set(o.account_id, entry);
  }

  const categoriasNoCatalogo = new Set(
    catalogCategories.map(c => c.trim()).filter(Boolean)
  );
  for (const entry of purchased.values()) {
    for (const c of entry.categories) categoriasNoCatalogo.add(c);
  }
  const categories = [...categoriasNoCatalogo].sort((a, b) =>
    a.localeCompare(b, 'pt-BR')
  );

  // Ticket medio geral (usado nas contas sem compra no periodo).
  const revenueTotal = [...purchased.values()].reduce((s, e) => s + e.revenue, 0);
  const ordersTotal = [...purchased.values()].reduce((s, e) => s + e.orders, 0);
  const ticketMedioGeral = ordersTotal > 0 ? revenueTotal / ordersTotal : 0;

  const universe =
    accounts.length > 0
      ? accounts
      : [...purchased.entries()].map(([id, e]) => ({ id, name: e.name }));

  const matrix = universe.map(a => {
    const entry = purchased.get(a.id);
    const bought: Record<string, boolean> = {};
    for (const c of categories) bought[c] = entry?.categories.has(c) ?? false;
    return { accountId: a.id, accountName: a.name ?? entry?.name ?? a.id, bought };
  });

  const rows: WhitespaceCell[] = matrix.map(m => {
    const entry = purchased.get(m.accountId);
    const bought = Object.entries(m.bought)
      .filter(([, v]) => v)
      .map(([c]) => c);
    const gaps = Object.entries(m.bought)
      .filter(([, v]) => !v)
      .map(([c]) => c);
    const avgTicket =
      entry && entry.orders > 0 ? entry.revenue / entry.orders : ticketMedioGeral;
    return {
      accountId: m.accountId,
      accountName: m.accountName,
      bought,
      gaps,
      revenue: entry?.revenue ?? 0,
      missingRevenue: Math.round(avgTicket * gaps.length),
      avgTicket,
    };
  });

  rows.sort((a, b) => b.missingRevenue - a.missingRevenue);

  return {
    categories,
    matrix: matrix.sort((a, b) => a.accountName.localeCompare(b.accountName, 'pt-BR')),
    rows,
    purchasedOrderCount: orders.length,
    totalAccounts: universe.length,
  };
}

export function useFilteredCS360Data(
  data: CS360Response | null | undefined,
  period: string,
  startDate: string,
  endDate: string
) {
  return useMemo(() => {
    if (!data) return null;
    const now = new Date();
    let start: Date;
    let end = now;

    if (period === 'custom') {
      start = startDate ? parseISO(startDate) : subDays(now, 30);
      end = endDate ? parseISO(endDate) : now;
      if (isAfter(start, end)) [start, end] = [end, start];
    } else if (period === '0') {
      start = new Date(0);
    } else {
      start = subDays(now, parseInt(period));
    }

    const filterByDate = (
      item: {
        created_at?: string | null;
        renewal_date?: string | null;
        responded_at?: string | null;
      },
      dateField: string = 'created_at'
    ) => {
      try {
        const dateStr = item[dateField as keyof typeof item];
        if (!dateStr) return true;
        const date = parseISO(dateStr);
        return isWithinInterval(date, { start: startOfDay(start), end: endOfDay(end) });
      } catch {
        return true;
      }
    };

    return {
      tickets: data.tickets.filter(t => filterByDate(t)),
      expansion: data.expansion.filter(e => filterByDate(e)),
      surveys: data.surveys.filter(s =>
        s.responded_at ? filterByDate(s, 'responded_at') : false
      ),
      renewals: data.renewals.filter(r => filterByDate(r, 'renewal_date')),
      orders: data.orders.filter(o => filterByDate(o)),
      whitespace: buildWhitespaceAnalysis(
        data.orders.filter(o => filterByDate(o)),
        data.accounts,
        data.catalog_categories ?? []
      ),
      start,
      end,
    };
  }, [data, period, startDate, endDate]);
}
