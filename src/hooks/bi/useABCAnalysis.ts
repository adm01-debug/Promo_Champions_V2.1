import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface ABCItem {
  name: string;
  revenue: number;
  percentage: number;
  cumulativePercentage: number;
  classification: 'A' | 'B' | 'C';
}

interface NeuralInsight {
  title: string;
  description: string;
  type: 'opportunity' | 'warning' | 'trend' | 'info';
}

interface ABCSummary {
  products: Record<'A' | 'B' | 'C', number>;
  clients: Record<'A' | 'B' | 'C', number>;
}

interface ABCAnalysisResult {
  products: ABCItem[];
  clients: ABCItem[];
  summary: ABCSummary;
  totalRevenue: number;
  neuralInsights: NeuralInsight[];
  /** Curva de clientes da janela mais recente (ver ABC_WINDOW_DAYS). */
  clientsRecentWindow: ABCItem[];
  /** Mesma curva na janela imediatamente anterior, para comparar classes. */
  clientsPreviousWindow: ABCItem[];
  /** Rotulo das duas janelas comparadas, derivado do dado. Vazio = sem janela. */
  windowLabel: string;
}

/**
 * Limiar de alerta de concentração: quando os até 3 maiores clientes somam mais
 * de 50% da receita ganha, metade do faturamento depende de poucos clientes e o
 * insight vira 'warning'. Abaixo (ou igual) disso, é só informativo ('info').
 */
export const CONCENTRATION_WARNING_THRESHOLD_PCT = 50;

/**
 * Tamanho de cada janela da comparacao de classe ABC. As janelas sao ancoradas
 * na venda ganha mais recente -- nao em `now()` -- porque a base pode nao ter
 * venda nos ultimos dias e uma janela vazia nao compara nada.
 */
export const ABC_WINDOW_DAYS = 365;

/** Linha de public.bi_abc_vendas (ver 20261220000100_bi_abc_agrega_no_banco.sql). */
interface ABCAgregado {
  eixo: 'produto' | 'cliente';
  rotulo: string;
  receita: number | null;
}

/** Linha de public.bi_abc_janelas (ver 20261220000200_bi_abc_janelas_por_periodo.sql). */
interface ABCJanela {
  janela: 'recente' | 'anterior';
  rotulo: string;
  receita: number | null;
  ancora: string | null;
}

function classifyABC(items: { name: string; revenue: number }[]): ABCItem[] {
  const sorted = [...items].sort((a, b) => b.revenue - a.revenue);
  const totalRevenue = sorted.reduce((sum, i) => sum + i.revenue, 0);
  if (totalRevenue === 0) return [];

  let cumulative = 0;
  return sorted.map(item => {
    cumulative += item.revenue;
    const percentage = (item.revenue / totalRevenue) * 100;
    const cumulativePercentage = (cumulative / totalRevenue) * 100;
    const classification: 'A' | 'B' | 'C' =
      cumulativePercentage <= 80 ? 'A' : cumulativePercentage <= 95 ? 'B' : 'C';

    return {
      name: item.name,
      revenue: item.revenue,
      percentage,
      cumulativePercentage,
      classification,
    };
  });
}

export const useABCAnalysis = () => {
  return useQuery<ABCAnalysisResult>({
    queryKey: ['abc-analysis'],
    queryFn: async (): Promise<ABCAnalysisResult> => {
      // A somatoria por produto e por cliente vem pronta do banco: antes o
      // gancho baixava toda venda ganha e somava aqui, ficando um passo do teto
      // de 1000 linhas do PostgREST (etapa 164, achado A-24).
      const [
        { data: agregado, error },
        { data: janelas, error: janelaError },
        { data: clientRows, error: clientError },
      ] = await Promise.all([
        supabase.from('bi_abc_vendas').select('eixo, rotulo, receita'),
        supabase.from('bi_abc_janelas').select('janela, rotulo, receita, ancora'),
        supabase.from('clients').select('id, name'),
      ]);

      if (error) throw error;
      if (janelaError) throw janelaError;
      if (clientError) throw clientError;

      // O tipo gerado descreve estas colunas de forma frouxa (`eixo` e `janela`
      // como string); o contrato real de cada view esta nas interfaces acima.
      const agregadoRows = (agregado ?? []) as ABCAgregado[];
      const janelaRows = (janelas ?? []) as ABCJanela[];

      // O rotulo do eixo cliente e a chave de identidade (client_id, ou
      // 'name:<nome>' quando a venda nao tem cadastro) — a mesma regra que o
      // banco usa. O nome de exibicao sai de `clients`.
      const clientNameById = new Map<string, string>(
        (clientRows || []).map(c => [c.id, c.name])
      );
      const labelDaChave = (key: string) =>
        clientNameById.get(key) ?? (key.startsWith('name:') ? key.slice(5) : key);

      const porEixo = (eixo: 'produto' | 'cliente') =>
        agregadoRows
          .filter(row => row.eixo === eixo && row.rotulo !== null)
          .map(row => ({
            name: eixo === 'cliente' ? labelDaChave(row.rotulo!) : row.rotulo!,
            revenue: row.receita ?? 0,
          }));

      const products = classifyABC(porEixo('produto'));
      const clients = classifyABC(porEixo('cliente'));

      const janela = (nome: 'recente' | 'anterior') =>
        classifyABC(
          janelaRows
            .filter(row => row.janela === nome && row.rotulo !== null)
            .map(row => ({ name: labelDaChave(row.rotulo!), revenue: row.receita ?? 0 }))
        );

      const clientsRecentWindow = janela('recente');
      const clientsPreviousWindow = janela('anterior');

      // A ancora publicada pela view e a venda ganha mais recente; o gancho
      // anterior somava +1 ms para medir a borda aberta da janela.
      const ancoraMs = janelaRows
        .map(row => (row.ancora ? Date.parse(row.ancora) : NaN))
        .find(t => Number.isFinite(t));
      const ancora = ancoraMs ?? null;

      // As duas janelas so ganham rotulo quando ambas tem dado — mesma regra
      // do gancho anterior, que so rotulava quando as duas vinham preenchidas.
      // A ancora e a venda ganha mais recente da base, publicada pela view.
      const windowLabel =
        clientsRecentWindow.length && clientsPreviousWindow.length && ancora
          ? `${ABC_WINDOW_DAYS} dias até ${new Date(ancora - 1).toLocaleDateString('pt-BR')}`
          : '';

      const countByClass = (items: ABCItem[]) => ({
        A: items.filter(i => i.classification === 'A').length,
        B: items.filter(i => i.classification === 'B').length,
        C: items.filter(i => i.classification === 'C').length,
      });

      // Receita total da curva de clientes. Venda sem produto e venda sem
      // cliente (nem nome) continuam fora, como antes.
      const totalRevenue = clients.reduce((sum, c) => sum + c.revenue, 0);
      // Único insight exibido: calculado a partir das vendas reais (concentração da receita).
      const neuralInsights: NeuralInsight[] = [];
      const topClients = clients.slice(0, 3);
      if (topClients.length > 0 && totalRevenue > 0) {
        const topShare =
          (topClients.reduce((s, i) => s + i.revenue, 0) / totalRevenue) * 100;
        neuralInsights.push({
          title: 'Concentração de Receita',
          description:
            topClients.length === 1
              ? `Seu principal cliente gera ${topShare.toFixed(1)}% da receita.`
              : `Seus ${topClients.length} principais clientes geram ${topShare.toFixed(1)}% da receita.`,
          type: topShare > CONCENTRATION_WARNING_THRESHOLD_PCT ? 'warning' : 'info',
        });
      }

      return {
        products,
        clients,
        summary: {
          products: countByClass(products),
          clients: countByClass(clients),
        },
        totalRevenue,
        neuralInsights,
        clientsRecentWindow,
        clientsPreviousWindow,
        windowLabel,
      };
    },
    staleTime: 1000 * 60 * 30,
  });
};
