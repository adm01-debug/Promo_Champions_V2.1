import React, { useMemo } from 'react';
import { OPEN_SALE_STATUSES } from '@/constants';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Info, Radio, Zap } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { motion } from 'framer-motion';

import { formatBRL } from '@/lib/money';
import { fetchStageProbabilities } from '@/lib/stageProbabilities';
import { confiancaPelaAcuracia, projecaoPonderada } from './salesForecast';

const SEM_APURACAO = {
  color: 'bg-muted',
  textColor: 'text-muted-foreground',
  label: 'SEM HISTÓRICO',
  description:
    'Nenhuma apuração de acurácia registrada ainda. O número aparece depois que compute-forecast-accuracy rodar sobre um snapshot fechado.',
};

const getConfidenceConfig = (confidence: number | null) => {
  if (confidence === null) return SEM_APURACAO;
  if (confidence >= 80)
    return {
      color: 'bg-success',
      textColor: 'text-success',
      label: 'ALTA',
      description: 'Erro médio das últimas apurações abaixo de 20 pontos.',
    };
  if (confidence >= 60)
    return {
      color: 'bg-warning',
      textColor: 'text-warning',
      label: 'MÉDIA',
      description: 'Erro médio das últimas apurações entre 20 e 40 pontos.',
    };
  return {
    color: 'bg-destructive',
    textColor: 'text-destructive',
    label: 'BAIXA',
    description: 'Erro médio das últimas apurações acima de 40 pontos.',
  };
};

export const SalesForecast = React.memo(() => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['sales-forecast-weighted'],
    queryFn: async () => {
      const { data: openDeals, error } = await supabase
        .from('sales')
        .select('amount, status')
        .in('status', [...OPEN_SALE_STATUSES]);
      if (error) throw error;

      const { data: apuracoes, error: erroAcuracia } = await supabase
        .from('forecast_accuracy')
        .select('mape')
        .order('computed_at', { ascending: false })
        .limit(3);
      if (erroAcuracia) throw erroAcuracia;

      const stageProbabilities = await fetchStageProbabilities();

      return {
        forecast: Math.round(projecaoPonderada(openDeals || [], stageProbabilities)),
        confidence: confiancaPelaAcuracia((apuracoes || []).map(a => a.mape)),
      };
    },
    staleTime: 120_000,
  });

  const config = useMemo(
    () => getConfidenceConfig(data?.confidence ?? null),
    [data?.confidence]
  );

  if (isLoading) {
    return (
      <Card className="h-full bg-black/40 border-white/5 backdrop-blur-md">
        <div className="p-10 flex flex-col items-center justify-center gap-4">
          <Radio className="h-8 w-8 text-primary/40 animate-pulse" />
          <span className="text-[9px] font-mono uppercase tracking-[0.3em] text-primary/40 animate-pulse">
            Running Neural Forecast
          </span>
        </div>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card className="h-full bg-black/40 border-white/5 backdrop-blur-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-section-title text-xs font-mono uppercase tracking-[0.3em] flex items-center gap-2 text-primary">
            <div className="p-1.5 rounded-lg bg-primary/10 border border-primary/20">
              <TrendingUp className="h-3.5 w-3.5" />
            </div>
            Projeção de fechamento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-destructive">
            Não foi possível calcular a projeção do pipeline.
          </p>
        </CardContent>
      </Card>
    );
  }

  const forecast = data.forecast;
  const confidence = data.confidence;

  return (
    <Card className="h-full relative overflow-hidden bg-black/40 border-white/5 backdrop-blur-md group">
      {/* Decorative corners */}
      <div className="absolute top-0 right-0 w-8 h-8 pointer-events-none">
        <div className="absolute top-2 right-2 w-1.5 h-1.5 border-t border-r border-primary/20 group-hover:border-primary/40 transition-colors" />
      </div>

      <CardHeader className="pb-4 relative z-10">
        <CardTitle className="text-section-title text-xs font-mono uppercase tracking-[0.3em] flex items-center gap-2 text-primary">
          <div className="p-1.5 rounded-lg bg-primary/10 border border-primary/20">
            <TrendingUp className="h-3.5 w-3.5" />
          </div>
          Projeção de fechamento
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-8 relative z-10">
        <div className="text-center py-2">
          <motion.p
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-3xl font-mono font-black tracking-tighter text-foreground tabular-nums"
            style={{ textShadow: '0 0 20px rgba(255,255,255,0.1)' }}
          >
            {formatBRL(forecast)}
          </motion.p>
          <div className="flex items-center justify-center gap-2 mt-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary/40" />
            <p className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-muted-foreground/60">
              Pipeline aberto ponderado pela probabilidade do estágio
            </p>
          </div>
        </div>

        <div className="space-y-4 p-5 rounded-xl bg-white/3 border border-white/5 shadow-inner">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground/80">
                Confiança medida
              </span>
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3.5 w-3.5 text-muted-foreground/40 cursor-help hover:text-primary transition-colors" />
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="bg-black/90 backdrop-blur-xl border border-white/10 max-w-[220px]"
                  >
                    <p className="text-[10px] font-mono font-black uppercase mb-1 text-primary">
                      CONFIANÇA {config.label}
                    </p>
                    <p className="text-[10px] font-mono text-muted-foreground">
                      {config.description}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <span
              className={cn(
                'text-xs font-mono font-black tabular-nums',
                config.textColor
              )}
            >
              {confidence === null ? '—' : `${confidence}%`}
            </span>
          </div>

          <div className="relative h-2 bg-black/50 rounded-full overflow-hidden border border-white/5 p-px">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${confidence ?? 0}%` }}
              transition={{ duration: 1.8, ease: 'circOut' }}
              className={cn(
                'h-full rounded-full transition-all duration-700 ease-out',
                config.color
              )}
              style={{
                boxShadow: `0 0 10px ${config.textColor.replace('text-', '') === 'success' ? 'rgba(34, 197, 94, 0.3)' : 'rgba(234, 179, 8, 0.3)'}`,
              }}
            />
          </div>

          <div className="flex items-center justify-center gap-2">
            <Zap className={cn('h-3 w-3', config.textColor)} />
            <p
              className={cn(
                'text-[9px] font-mono font-black uppercase tracking-[0.3em]',
                config.textColor
              )}
            >
              CONFIANÇA: {config.label}
            </p>
          </div>
        </div>
      </CardContent>

      {/* Decorative vertical scanline */}
      <motion.div
        className="absolute top-0 right-0 w-px h-full bg-primary/10"
        animate={{ opacity: [0.1, 0.4, 0.1] }}
        transition={{ duration: 4, repeat: Infinity }}
      />
    </Card>
  );
});

SalesForecast.displayName = 'SalesForecast';
