import { useQuery } from '@tanstack/react-query';
import { WON_SALE_STATUSES } from '@/constants';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth, endOfMonth, subMonths } from 'date-fns';

interface ClientInsight {
  name: string;
  company: string | null;
  avgTicket: number;
  totalOrders: number;
  totalValue: number;
}

interface RepurchaseInsight {
  name: string;
  company: string | null;
  purchaseCount: number;
  totalValue: number;
  repurchaseRate: number;
}

interface SalesInsightsData {
  avgTicketGlobal: number;
  avgTicketPrevMonth: number;
  avgTicketChange: number;
  repurchaseRateGlobal: number;
  repurchaseRatePrevMonth: number;
  repurchaseRateChange: number;
  topByAvgTicket: ClientInsight[];
  topByRepurchase: RepurchaseInsight[];
  totalUniqueClients: number;
  totalRepurchaseClients: number;
}

interface GanhasPorCliente {
  cliente: string;
  vendedor_id: string | null;
  compras: number;
  valor: number;
}

interface AgregadoCliente {
  cliente: string;
  compras: number;
  valor: number;
}

export function useSalesInsights() {
  return useQuery({
    queryKey: ['sales-insights'],
    queryFn: async (): Promise<SalesInsightsData> => {
      const now = new Date();
      const monthStart = startOfMonth(now);
      const monthEnd = endOfMonth(now);
      const prevMonthStart = startOfMonth(subMonths(now, 1));
      const prevMonthEnd = endOfMonth(subMonths(now, 1));

      // Etapa 165 (A-24): o banco devolve uma linha por (cliente, vendedor) ganho.
      // Antes descia a venda linha a linha — e o historico inteiro sem filtro.
      // O PostgREST corta a resposta em 1000 linhas; o historico por (cliente,
      // vendedor) passa disso, entao pagina com ordem estavel.
      const ganhasPorCliente = async (periodo: { p_desde?: string; p_ate?: string }) => {
        const linhas: GanhasPorCliente[] = [];
        for (let de = 0; ; de += 1000) {
          const { data, error } = await supabase
            .rpc('bi_vendas_ganhas_por_cliente', {
              ...periodo,
              p_statuses: [...WON_SALE_STATUSES],
            })
            .order('cliente')
            .order('vendedor_id')
            .range(de, de + 999);
          if (error) throw error;
          linhas.push(...(data ?? []));
          if ((data?.length ?? 0) < 1000) return linhas;
        }
      };

      const [currentRows, prevRows, allRows, untilPrevRows, clientsRes] =
        await Promise.all([
          ganhasPorCliente({
            p_desde: monthStart.toISOString(),
            p_ate: monthEnd.toISOString(),
          }),
          ganhasPorCliente({
            p_desde: prevMonthStart.toISOString(),
            p_ate: prevMonthEnd.toISOString(),
          }),
          ganhasPorCliente({}),
          ganhasPorCliente({ p_ate: prevMonthEnd.toISOString() }),
          supabase.from('clients').select('name, company'),
        ]);

      const clients = clientsRes.data || [];

      const clientCompanyMap = new Map<string, string | null>();
      clients.forEach(c => clientCompanyMap.set(c.name.toLowerCase(), c.company));

      const somarPorCliente = (rows: GanhasPorCliente[]): AgregadoCliente[] => {
        const mapa = new Map<string, AgregadoCliente>();
        rows.forEach(r => {
          const atual = mapa.get(r.cliente) ?? {
            cliente: r.cliente,
            compras: 0,
            valor: 0,
          };
          atual.compras += Number(r.compras);
          atual.valor += Number(r.valor);
          mapa.set(r.cliente, atual);
        });
        return Array.from(mapa.values());
      };

      const current = somarPorCliente(currentRows);
      const previous = somarPorCliente(prevRows);
      const allTime = somarPorCliente(allRows);
      const allTimeUntilPrevMonth = somarPorCliente(untilPrevRows);

      // --- Ticket Medio ---
      const calcAvgTicket = (rows: AgregadoCliente[]) => {
        const compras = rows.reduce((acc, r) => acc + r.compras, 0);
        const total = rows.reduce((acc, r) => acc + r.valor, 0);
        return compras > 0 ? total / compras : 0;
      };

      const avgTicketGlobal = calcAvgTicket(current);
      const avgTicketPrevMonth = calcAvgTicket(previous);
      const avgTicketChange =
        avgTicketPrevMonth > 0
          ? ((avgTicketGlobal - avgTicketPrevMonth) / avgTicketPrevMonth) * 100
          : 0;

      // Top clients by avg ticket (current month)
      const topByAvgTicket: ClientInsight[] = current
        .map(r => ({
          name: r.cliente,
          company: clientCompanyMap.get(r.cliente.toLowerCase()) || null,
          avgTicket: r.valor / r.compras,
          totalOrders: r.compras,
          totalValue: r.valor,
        }))
        .sort((a, b) => b.avgTicket - a.avgTicket)
        .slice(0, 8);

      // --- Taxa de Recompra ---
      // "vs mes anterior" compara a mesma medida (historico acumulado) hoje e no
      // fechamento do mes passado.
      const taxaDeRecompra = (rows: AgregadoCliente[]) =>
        rows.length > 0
          ? (rows.filter(r => r.compras >= 2).length / rows.length) * 100
          : 0;

      const totalUniqueClients = allTime.length;
      const totalRepurchaseClients = allTime.filter(r => r.compras >= 2).length;
      const repurchaseRateGlobal = taxaDeRecompra(allTime);
      const repurchaseRatePrevMonth = taxaDeRecompra(allTimeUntilPrevMonth);
      const repurchaseRateChange =
        repurchaseRatePrevMonth > 0
          ? ((repurchaseRateGlobal - repurchaseRatePrevMonth) / repurchaseRatePrevMonth) *
            100
          : 0;

      // Top repurchase clients
      const topByRepurchase: RepurchaseInsight[] = allTime
        .filter(r => r.compras >= 2)
        .map(r => ({
          name: r.cliente,
          company: clientCompanyMap.get(r.cliente.toLowerCase()) || null,
          purchaseCount: r.compras,
          totalValue: r.valor,
          repurchaseRate: 100,
        }))
        .sort((a, b) => b.purchaseCount - a.purchaseCount)
        .slice(0, 8);

      return {
        avgTicketGlobal,
        avgTicketPrevMonth,
        avgTicketChange,
        repurchaseRateGlobal,
        repurchaseRatePrevMonth,
        repurchaseRateChange,
        topByAvgTicket,
        topByRepurchase,
        totalUniqueClients,
        totalRepurchaseClients,
      };
    },
    staleTime: 60000,
    refetchInterval: 60000,
  });
}
