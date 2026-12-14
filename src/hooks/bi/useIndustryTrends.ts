import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** Minimo de empresas no ramo para a media setorial dizer algo. */
const MIN_EMPRESAS_SETOR = 3;

export const useIndustryTrends = (clientId?: string, ramoAtividade?: string) => {
  return useQuery({
    queryKey: ['bi-tool-industry-trends', clientId, ramoAtividade],
    enabled: !!ramoAtividade,
    queryFn: async () => {
      if (!ramoAtividade) return [];

      // O ramo e resolvido no banco (etapa 166): antes a carteira inteira de
      // `clients` descia para o navegador so para montar a lista de ids.
      const { data: qtdEmpresas, error: erroEmpresas } = await supabase.rpc(
        'bi_empresas_do_ramo',
        { p_ramo: ramoAtividade, p_cliente: clientId ?? undefined }
      );
      if (erroEmpresas) throw erroEmpresas;
      if (Number(qtdEmpresas ?? 0) < MIN_EMPRESAS_SETOR) return [];

      const { data: industryProducts, error: erroProdutos } = await supabase.rpc(
        'bi_top_produtos_do_ramo',
        {
          p_ramo: ramoAtividade,
          p_cliente: clientId ?? undefined,
          p_days: 90,
          p_limit: 5,
        }
      );
      if (erroProdutos) throw erroProdutos;

      if (!industryProducts || industryProducts.length === 0) return [];

      type IndustryProduct = {
        product_name: string;
        growth_rate: number | string;
        total_sales: number | string;
      };
      return (industryProducts as IndustryProduct[]).map(p => ({
        name: p.product_name,
        growth: `+${p.growth_rate}%`,
        sales: Number(p.total_sales),
      }));
    },
  });
};

export const useClientSeasonality = (clientId?: string, ramoAtividade?: string) => {
  return useQuery({
    queryKey: ['bi-tool-seasonality', clientId, ramoAtividade],
    enabled: !!clientId,
    queryFn: async () => {
      const { data: qtdEmpresas } = ramoAtividade
        ? await supabase.rpc('bi_empresas_do_ramo', {
            p_ramo: ramoAtividade,
            p_cliente: clientId!,
          })
        : { data: 0 };
      const temBaseSetorial = Number(qtdEmpresas ?? 0) >= MIN_EMPRESAS_SETOR;

      const [{ data: clientSeasonalityRes }, { data: industrySeasonalityRes }] =
        await Promise.all([
          supabase.rpc('get_client_seasonality', { _client_id: clientId!, _months: 24 }),
          temBaseSetorial
            ? supabase.rpc('bi_sazonalidade_do_ramo', {
                p_ramo: ramoAtividade!,
                p_cliente: clientId!,
                p_months: 24,
              })
            : Promise.resolve({ data: [] }),
        ]);

      type SeasonRow = {
        month: number | string;
        quotes_count?: number | string;
        avg_quotes_per_company?: number | string;
      };
      const clientSeasonality = (clientSeasonalityRes ?? []) as SeasonRow[];
      const industrySeasonality = (industrySeasonalityRes ?? []) as SeasonRow[];

      const hasEnoughClientData = clientSeasonality.length >= 3;
      const hasEnoughIndustryData = industrySeasonality.length >= 3;

      const normalizeIntensity = (data: SeasonRow[]) => {
        if (!data || data.length === 0) return [];
        const maxVal = Math.max(
          ...data.map(d => Number(d.quotes_count ?? d.avg_quotes_per_company ?? 0))
        );
        return data.map(d => ({
          ...d,
          month: Number(d.month),
          quotes_count: d.quotes_count !== undefined ? Number(d.quotes_count) : undefined,
          avg_quotes_per_company:
            d.avg_quotes_per_company !== undefined
              ? Number(d.avg_quotes_per_company)
              : undefined,
          intensity:
            maxVal > 0
              ? (Number(d.quotes_count ?? d.avg_quotes_per_company ?? 0) / maxVal) * 100
              : 0,
        }));
      };

      const today = new Date();
      const next12Months = [];
      for (let i = 1; i <= 12; i++) {
        const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
        next12Months.push({
          month: d.getMonth() + 1,
          name: d.toLocaleString('pt-BR', { month: 'long' }),
        });
      }

      const dataSource = hasEnoughClientData ? clientSeasonality : industrySeasonality;
      const monthMap = new Map(
        dataSource.map(d => [
          Number(d.month),
          Number(d.quotes_count || d.avg_quotes_per_company || 0),
        ])
      );

      let bestMonth = next12Months[0];
      let maxVal = -1;
      next12Months.forEach(m => {
        const val = monthMap.get(m.month) || 0;
        if (val > maxVal) {
          maxVal = val;
          bestMonth = m;
        }
      });

      return {
        hasData: hasEnoughClientData || hasEnoughIndustryData,
        months: [
          'Jan',
          'Fev',
          'Mar',
          'Abr',
          'Mai',
          'Jun',
          'Jul',
          'Ago',
          'Set',
          'Out',
          'Nov',
          'Dez',
        ],
        clientIntensity: normalizeIntensity(clientSeasonality),
        industryIntensity: normalizeIntensity(industrySeasonality),
        nextPeak: {
          month: bestMonth.name.charAt(0).toUpperCase() + bestMonth.name.slice(1),
          insight: hasEnoughClientData
            ? `Historicamente, seu cliente apresenta demanda alta em ${bestMonth.name}.`
            : hasEnoughIndustryData
              ? `Empresas deste setor costumam ter pico de demanda em ${bestMonth.name}.`
              : 'Sem dados de sazonalidade suficientes para determinar o próximo pico.',
        },
      };
    },
  });
};
