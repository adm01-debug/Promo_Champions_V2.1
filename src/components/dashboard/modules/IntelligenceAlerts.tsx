import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Zap, BrainCircuit } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface Alert {
  id: string | number;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  impact: string;
  category: string;
  type?: 'insight' | 'system';
}

interface IntelligenceAlertsProps {
  customAlerts?: Alert[];
}

export const IntelligenceAlerts = React.memo(
  ({ customAlerts }: IntelligenceAlertsProps) => {
    // Antes isto concatenava `staticAlerts` — tres alertas com valores em R$
    // inventados — e os mostrava mesmo quando o chamador tinha dado real.
    // Agora o cartao mostra EXATAMENTE o que foi medido, e nada quando nao ha
    // medicao.
    const displayAlerts = useMemo(() => (customAlerts ?? []).slice(0, 5), [customAlerts]);

    return (
      <Card className="h-full border-white/5 bg-black/40 backdrop-blur-xl overflow-hidden group">
        <CardHeader className="pb-2 border-b border-white/5">
          <div className="flex items-center justify-between">
            <CardTitle className="text-section-title text-xs font-mono uppercase tracking-[0.3em] flex items-center gap-2 text-primary">
              <div className="p-1.5 rounded-lg bg-primary/10 border border-primary/20">
                <BrainCircuit className="h-3.5 w-3.5" />
              </div>
              Intelligence Hub Alerts
            </CardTitle>
            {displayAlerts.length > 0 && (
              <Badge
                variant="outline"
                className="bg-primary/5 text-primary border-primary/20"
              >
                {displayAlerts.length} {displayAlerts.length === 1 ? 'alerta' : 'alertas'}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          {displayAlerts.length === 0 && (
            <p className="text-[11px] text-muted-foreground leading-relaxed py-6 text-center">
              Nenhum alerta de inteligência para este cliente.
            </p>
          )}
          <AnimatePresence>
            {displayAlerts.map((alert, index) => (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative p-3 rounded-xl bg-white/2 border border-white/5 hover:border-primary/30 hover:bg-white/4 transition-all group/item overflow-hidden"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded',
                          alert.priority === 'high'
                            ? 'bg-destructive/20 text-destructive border border-destructive/30'
                            : 'bg-warning/20 text-warning border border-warning/30'
                        )}
                      >
                        {alert.category}
                      </span>
                      <h4 className="text-xs font-bold text-foreground/90">
                        {alert.title}
                      </h4>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {alert.description}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <div className="flex items-center gap-1 text-[10px] font-mono text-primary font-bold">
                        <Zap className="h-3 w-3" />
                        IMPACTO: {alert.impact}
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  className={cn(
                    'absolute left-0 top-0 bottom-0 w-[2px]',
                    alert.priority === 'high' ? 'bg-destructive' : 'bg-warning'
                  )}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </CardContent>
      </Card>
    );
  }
);

IntelligenceAlerts.displayName = 'IntelligenceAlerts';
