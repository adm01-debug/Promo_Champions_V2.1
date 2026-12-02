import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSalesData } from '@/hooks/sales/useSalesData';
import { Brain, TrendingUp, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';

import { formatBRL } from '@/lib/money';
import { insightsDeDesempenho, type Insight } from './insightsDeDesempenho';

/** Cor e ícone por tipo de insight; o cálculo vem de insightsDeDesempenho.ts. */
const ESTILO: Record<
  Insight['tipo'],
  { icon: typeof TrendingUp; color: string; bg: string }
> = {
  growth: { icon: TrendingUp, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  success: { icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-500/10' },
  warning: { icon: AlertCircle, color: 'text-orange-500', bg: 'bg-orange-500/10' },
  neutral: { icon: Brain, color: 'text-muted-foreground', bg: 'bg-muted/30' },
};

export const AIPerformanceInsights = React.memo(function AIPerformanceInsights() {
  const { data: sales } = useSalesData();

  const insights = useMemo(() => {
    if (!sales) return [];
    // Antes daqui existiam tres frases com numero literal ("15% acima da
    // projecao", "aumentou 12%", "subiu para 45%") sob o titulo "Insights de
    // IA". Agora os tres saem das proprias vendas, comparando periodo com
    // periodo — ver insightsDeDesempenho.ts.
    return insightsDeDesempenho(sales, formatBRL, Date.now());
  }, [sales]);

  return (
    <Card className="border-none bg-linear-to-br from-card/50 to-card/30 backdrop-blur-md shadow-xl overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-section-title text-sm flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary animate-pulse" />
            Leitura do período
          </CardTitle>
          <div className="px-2 py-0.5 rounded-full bg-primary/10 text-[10px] font-black text-primary uppercase tracking-tighter">
            Últimos 30 dias
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {insights.map((insight, index) => (
          <motion.div
            key={insight.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="group relative p-4 rounded-2xl bg-accent/20 border border-white/5 hover:border-primary/20 transition-all cursor-default overflow-hidden"
          >
            <div className="absolute inset-y-0 left-0 w-1 bg-linear-to-b from-transparent via-primary/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

            <div className="flex gap-4">
              <div className={`mt-1 p-2 rounded-xl ${ESTILO[insight.tipo].bg} shrink-0`}>
                {(() => {
                  const Icone = ESTILO[insight.tipo].icon;
                  return <Icone className={`h-4 w-4 ${ESTILO[insight.tipo].color}`} />;
                })()}
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold tracking-tight text-foreground">
                  {insight.titulo}
                </h4>
                <p className="text-[11px] leading-relaxed text-muted-foreground font-medium">
                  {insight.texto}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
});

AIPerformanceInsights.displayName = 'AIPerformanceInsights';
