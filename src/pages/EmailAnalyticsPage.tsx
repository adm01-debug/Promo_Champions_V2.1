import { Helmet } from 'react-helmet-async';
import { EmailMetricsDashboard } from '@/components/analytics/EmailMetricsDashboard';
import {
  etapasDeEngajamento,
  mensagemDeErro,
} from '@/components/analytics/emailEngagementFunnel';
import { PageTransition } from '@/components/transitions/PageTransition';
import { Mail, BarChart3 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useEmailMetrics } from '@/hooks/useEmailMetrics';

const CORES_DAS_ETAPAS: Record<string, string> = {
  Entregues: 'bg-primary/60',
  Abertos: 'bg-status-info/60',
  Clicados: 'bg-status-success/60',
};

export default function EmailAnalyticsPage() {
  const { data: metricas, isLoading, error } = useEmailMetrics();
  const etapas = metricas ? etapasDeEngajamento(metricas) : [];

  return (
    <>
      <Helmet>
        <title>Email Analytics | Promo Champions</title>
        <meta
          name="description"
          content="Dashboard avançado de métricas de e-mail, taxas de abertura e análise A/B"
        />
      </Helmet>
      <PageTransition>
        <div className="space-y-6 p-6 lg:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <motion.div
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="p-2.5 rounded-xl bg-linear-to-br from-primary to-accent shadow-lg shadow-primary/20">
                <Mail className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-page-title gradient-text">Email Intelligence</h1>
                <p className="text-sm text-muted-foreground/80">
                  Monitoramento de engajamento, taxas de conversão e performance de
                  conteúdo
                </p>
              </div>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
            <div className="xl:col-span-3">
              <EmailMetricsDashboard />
            </div>

            <div className="space-y-6">
              <Card className="glass border-border/40">
                <CardHeader>
                  <CardTitle className="text-section-title text-sm flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    Funnel de Engajamento
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {isLoading && (
                    <div className="space-y-4">
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  )}
                  {!isLoading && error && (
                    <p className="text-xs text-destructive">{mensagemDeErro(error)}</p>
                  )}
                  {!isLoading && !error && metricas && metricas.totalSent === 0 && (
                    <p className="text-xs text-muted-foreground italic">
                      Nenhum e-mail enviado nos últimos 30 dias.
                    </p>
                  )}
                  {!isLoading &&
                    !error &&
                    metricas &&
                    metricas.totalSent > 0 &&
                    etapas.map(({ etapa, pct }) => (
                      <div key={etapa} className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{etapa}</span>
                          <span className="font-bold">{pct.toFixed(1)}%</span>
                        </div>
                        <div className="h-2 w-full bg-muted/20 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${CORES_DAS_ETAPAS[etapa] ?? 'bg-primary/60'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </PageTransition>
    </>
  );
}
