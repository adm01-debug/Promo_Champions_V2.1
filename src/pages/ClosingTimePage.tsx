import { Helmet } from 'react-helmet-async';
import { ClosingTimeChart } from '@/components/analytics/ClosingTimeChart';
import { PageTransition } from '@/components/transitions/PageTransition';
import { Timer, AlertTriangle, CheckCircle2, Info, TrendingDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useClosingTime } from '@/hooks/useClosingTime';
import { comparativoDeEstagios, gargalo, mediaDoPipeline } from './cicloDeVendas';

export default function ClosingTimePage() {
  /**
   * Os dois cartoes da lateral vinham de texto fixo: um array `benchmarks` com
   * 2/5/7/10 dias e status literais (Negociacao sempre em vermelho), e um
   * alerta afirmando que "Negociacao esta levando 40% a mais que a media
   * historica". Nao existe fonte de benchmark de industria no sistema, e o
   * nome do estagio no alerta era fixo — apontava Negociacao mesmo quando o
   * gargalo era outro.
   *
   * Agora os dois saem do que o `useClosingTime` ja mede em
   * `deal_stage_history`: dias medios e numero de negocios por estagio.
   */
  const { data: estagios = [], isLoading } = useClosingTime();
  const media = mediaDoPipeline(estagios);
  const comparados = comparativoDeEstagios(estagios);
  const pior = gargalo(estagios);

  return (
    <>
      <Helmet>
        <title>Tempo de Fechamento | Promo Champions</title>
        <meta
          name="description"
          content="Análise detalhada do ciclo de vendas e tempo por estágio"
        />
      </Helmet>
      <PageTransition>
        <div className="space-y-6 p-6 lg:p-8">
          <motion.div
            className="flex items-center gap-3"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="p-2.5 rounded-xl bg-linear-to-br from-primary to-accent shadow-lg shadow-primary/20">
              <Timer className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-page-title gradient-text">Ciclo de Vendas</h1>
              <p className="text-sm text-muted-foreground/80">
                Tempo medido por estágio e o gargalo do pipeline
              </p>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
            <div className="xl:col-span-3">
              <ClosingTimeChart />
            </div>

            <div className="space-y-6">
              <Card className="glass border-border/40">
                <CardHeader>
                  <CardTitle className="text-section-title text-sm flex items-center gap-2">
                    <Info className="h-4 w-4 text-primary" />
                    Tempo médio por estágio
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isLoading && (
                    <p className="text-xs text-muted-foreground">Medindo os estágios…</p>
                  )}
                  {!isLoading && comparados.length === 0 && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Nenhum negócio concluiu um estágio ainda. O tempo por estágio
                      aparece quando houver histórico em deal_stage_history.
                    </p>
                  )}
                  {comparados.map(e => (
                    <div
                      key={e.stage}
                      className="flex items-center justify-between p-2 rounded-lg bg-muted/20"
                    >
                      <span className="text-xs font-medium">{e.stage}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {e.avgDays} dia(s) · {e.deals} negócio(s)
                        </span>
                        {e.situacao === 'abaixo' && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                        )}
                        {e.situacao === 'na_media' && (
                          <span className="text-[10px] text-muted-foreground">
                            na média
                          </span>
                        )}
                        {e.situacao === 'acima' && (
                          <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                        )}
                      </div>
                    </div>
                  ))}
                  {media !== null && (
                    <p className="text-[10px] text-muted-foreground">
                      Média do pipeline: {media} dia(s). O sinal compara cada estágio com
                      essa média, com faixa de 15% para ruído.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className="glass border-primary/20 bg-primary/5">
                <CardHeader>
                  <CardTitle className="text-section-title text-sm flex items-center gap-2 text-primary">
                    {pior ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <TrendingDown className="h-4 w-4" />
                    )}
                    {pior ? 'Alerta de gargalo' : 'Sem gargalo no período'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {pior ? (
                      <>
                        O estágio de{' '}
                        <span className="text-foreground font-semibold">
                          {pior.stage}
                        </span>{' '}
                        está levando {pior.avgDays} dia(s) em média —{' '}
                        <span className="text-foreground font-semibold">
                          {pior.acimaDaMedia}% acima
                        </span>{' '}
                        da média do pipeline, em {pior.deals} negócio(s) medido(s).
                      </>
                    ) : comparados.length < 2 ? (
                      'Ainda não há estágios suficientes medidos para comparar um com os outros.'
                    ) : (
                      'Nenhum estágio está relevantemente acima da média do pipeline.'
                    )}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </PageTransition>
    </>
  );
}
