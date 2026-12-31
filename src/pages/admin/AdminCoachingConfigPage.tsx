/**
 * AdminCoachingConfigPage — configuração de coaching de chamadas (admin).
 *
 * Pesos do scorecard (coaching_scorecard_config), benchmarks das métricas
 * (call_metric_benchmarks) e gatilhos palavra-chave → material
 * (call_intelligence_triggers). Consumidos pela tela de resumo da chamada.
 */
import { Helmet } from 'react-helmet-async';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScorecardWeightsPanel } from '@/components/coaching/config/ScorecardWeightsPanel';
import { BenchmarksPanel } from '@/components/coaching/config/BenchmarksPanel';
import { TriggersPanel } from '@/components/coaching/config/TriggersPanel';
import { PageHeader } from '@/components/shared/PageHeader';

export default function AdminCoachingConfigPage() {
  return (
    <div className="container mx-auto max-w-5xl space-y-6 p-6">
      <Helmet>
        <title>Configuração de Coaching | Promo Champions</title>
      </Helmet>
      <PageHeader
        title="Configuração de Coaching"
        subtitle="Defina como a nota das chamadas é ponderada, as referências da equipe e quais materiais sugerir quando um tema aparece na conversa."
      />
      <Tabs defaultValue="scorecard">
        <TabsList>
          <TabsTrigger value="scorecard">Scorecard</TabsTrigger>
          <TabsTrigger value="benchmarks">Benchmarks</TabsTrigger>
          <TabsTrigger value="gatilhos">Gatilhos</TabsTrigger>
        </TabsList>
        <TabsContent value="scorecard">
          <ScorecardWeightsPanel />
        </TabsContent>
        <TabsContent value="benchmarks">
          <BenchmarksPanel />
        </TabsContent>
        <TabsContent value="gatilhos">
          <TriggersPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
