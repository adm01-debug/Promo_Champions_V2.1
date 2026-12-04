import { Helmet } from 'react-helmet-async';
import { ObjectionsLibrary } from '@/components/analytics/ObjectionsLibrary';
import { PageTransition } from '@/components/transitions/PageTransition';
import { BookOpen, TrendingUp, Target } from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useUsoDaBiblioteca, useVendasPerdidas } from '@/hooks/useObjecoesCriticas';
import {
  concorrenteMaisCitado,
  motivosDePerda,
  usoDaBiblioteca,
} from './objecoesCriticas';

export default function ObjectionsLibraryPage() {
  /**
   * Os tres textos da lateral eram literais no JSX: "Responsavel por 45% das
   * perdas no ultimo mes", "Aumento de 12% em mencoes ao Player X" e
   * "conversao 18% superior". Nenhum vinha de query.
   *
   * Os dois primeiros agora saem de sales.loss_reason e sales.competitor_name
   * das vendas perdidas. O terceiro nao e mensuravel — nada liga o uso da
   * biblioteca a um negocio — entao a tela passou a mostrar o que a propria
   * biblioteca mede de si: itens, usos e efetividade media.
   */
  const { data: perdidas = [], isLoading: carregandoPerdas } = useVendasPerdidas();
  const { data: itensDaBiblioteca = [] } = useUsoDaBiblioteca();
  const agora = Date.now();
  const motivos = motivosDePerda(perdidas, agora);
  const concorrente = concorrenteMaisCitado(perdidas, agora);
  const uso = usoDaBiblioteca(itensDaBiblioteca);
  const motivoPrincipal = motivos[0];

  return (
    <>
      <Helmet>
        <title>Biblioteca de Objeções | Promo Champions</title>
        <meta
          name="description"
          content="Gestão inteligente de objeções e respostas recomendadas"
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
                <BookOpen className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-page-title gradient-text">Gestão de Objeções</h1>
                <p className="text-sm text-muted-foreground/80">
                  Repositório central de argumentos e contornos táticos
                </p>
              </div>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
            <div className="xl:col-span-3">
              <ObjectionsLibrary />
            </div>

            <div className="space-y-6">
              <Card className="glass border-border/40">
                <CardHeader>
                  <CardTitle className="text-section-title text-sm flex items-center gap-2">
                    <Target className="h-4 w-4 text-primary" />
                    Objeções Críticas
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {carregandoPerdas && (
                    <p className="text-xs text-muted-foreground">Medindo as perdas…</p>
                  )}
                  {!carregandoPerdas && !motivoPrincipal && !concorrente && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Nenhuma perda dos últimos 30 dias tem motivo ou concorrente
                      registrado. Preencher esses campos ao marcar a venda como perdida é
                      o que alimenta este painel.
                    </p>
                  )}
                  {motivoPrincipal && (
                    <div className="p-3 rounded-lg bg-status-error/10 border border-status-error/20">
                      <p className="text-xs font-semibold text-status-error uppercase mb-1">
                        {motivoPrincipal.motivo}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Responsável por {motivoPrincipal.percentual}% das perdas com
                        motivo registrado nos últimos 30 dias ({motivoPrincipal.perdas} de{' '}
                        {motivos.reduce((s, m) => s + m.perdas, 0)}).
                      </p>
                    </div>
                  )}
                  {motivos.slice(1, 3).map(m => (
                    <div
                      key={m.motivo}
                      className="flex items-center justify-between p-2 rounded-lg bg-muted/20"
                    >
                      <span className="text-xs font-medium">{m.motivo}</span>
                      <span className="text-xs text-muted-foreground">
                        {m.percentual}% · {m.perdas} perda(s)
                      </span>
                    </div>
                  ))}
                  {concorrente && (
                    <div className="p-3 rounded-lg bg-status-warning/10 border border-status-warning/20">
                      <p className="text-xs font-semibold text-status-warning uppercase mb-1">
                        Concorrência
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {concorrente.concorrente} é o concorrente mais citado nas perdas:{' '}
                        {concorrente.mencoes} menção(ões) nos últimos 30 dias
                        {concorrente.variacao === null
                          ? ' (sem menção no período anterior para comparar)'
                          : `, ${
                              concorrente.variacao >= 0
                                ? `${concorrente.variacao}% acima`
                                : `${Math.abs(concorrente.variacao)}% abaixo`
                            } dos 30 anteriores`}
                        .
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="glass border-primary/20 bg-primary/5">
                <CardHeader>
                  <CardTitle className="text-section-title text-sm flex items-center gap-2 text-primary">
                    <TrendingUp className="h-4 w-4" />
                    Uso da biblioteca
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {uso.itens === 0 ? (
                      'A biblioteca está vazia. Cadastre a primeira objeção para começar a medir uso e efetividade.'
                    ) : (
                      <>
                        <span className="text-foreground font-semibold">{uso.itens}</span>{' '}
                        objeção(ões) cadastrada(s), com{' '}
                        <span className="text-foreground font-semibold">{uso.usos}</span>{' '}
                        uso(s) registrado(s)
                        {uso.efetividadeMedia !== null && (
                          <>
                            {' '}
                            e efetividade média de{' '}
                            <span className="text-foreground font-semibold">
                              {uso.efetividadeMedia}
                            </span>
                          </>
                        )}
                        .
                        {uso.maisUsado && (
                          <>
                            {' '}
                            A mais usada é “{uso.maisUsado.objection}” (
                            {uso.maisUsado.usos} uso(s)).
                          </>
                        )}
                      </>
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
