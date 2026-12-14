import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth, endOfMonth } from 'date-fns';

export interface TopClientData {
  name: string;
  company: string | null;
  totalValue: number;
  ordersCount: number;
}

export interface SupplierSalesData {
  supplierName: string;
  totalValue: number;
  productsCount: number;
  itemsCount: number;
}

export interface TopCompanyData {
  company: string;
  totalValue: number;
  ordersCount: number;
}

interface BITopClientsData {
  topClients: TopClientData[];
  supplierSales: SupplierSalesData[];
  topCompanies: TopCompanyData[];
}

interface TopRow {
  tipo: string;
  rotulo: string;
  empresa: string | null;
  receita: number | string;
  pedidos: number | string;
}

interface CompraRow {
  fornecedor: string;
  receita: number | string;
  produtos: number | string;
  itens: number | string;
}

const TOP_LIMIT = 10;

export function useBITopClients() {
  return useQuery({
    queryKey: ['bi-top-clients'],
    queryFn: async (): Promise<BITopClientsData> => {
      const now = new Date();
      const monthStart = startOfMonth(now);
      const monthEnd = endOfMonth(now);

      // A soma da venda ganha do mes e das compras por fornecedor e feita no
      // banco (etapa 166): antes eram seis tabelas baixadas inteiras a cada
      // abertura do painel para montar tres rankings de dez linhas.
      const [topRes, comprasRes] = await Promise.all([
        supabase.rpc('bi_top_clientes_do_periodo', {
          p_desde: monthStart.toISOString(),
          p_ate: monthEnd.toISOString(),
          p_limit: TOP_LIMIT,
        }),
        supabase.rpc('bi_compras_por_fornecedor', { p_limit: TOP_LIMIT }),
      ]);
      if (topRes.error) throw topRes.error;
      if (comprasRes.error) throw comprasRes.error;

      const topRows = (topRes.data ?? []) as TopRow[];

      const topClients: TopClientData[] = topRows
        .filter(row => row.tipo === 'cliente')
        .map(row => ({
          name: row.rotulo,
          company: row.empresa,
          totalValue: Number(row.receita),
          ordersCount: Number(row.pedidos),
        }));

      const topCompanies: TopCompanyData[] = topRows
        .filter(row => row.tipo === 'empresa')
        .map(row => ({
          company: row.rotulo,
          totalValue: Number(row.receita),
          ordersCount: Number(row.pedidos),
        }));

      const supplierSales: SupplierSalesData[] = (
        (comprasRes.data ?? []) as CompraRow[]
      ).map(row => ({
        supplierName: row.fornecedor,
        totalValue: Number(row.receita),
        productsCount: Number(row.produtos),
        itemsCount: Number(row.itens),
      }));

      return { topClients, supplierSales, topCompanies };
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchInterval: false, // Optimize: manual/automatic refresh on stale, no forced polling every 60s unless necessary
  });
}
