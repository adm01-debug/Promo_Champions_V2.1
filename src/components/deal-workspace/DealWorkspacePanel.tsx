import { mensagemDeErro } from '@/lib/mensagemDeErro';
import { AlertTriangle, ClipboardCheck, Search, Sparkles, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ReindexEntityButton } from '@/components/semantic/ReindexEntityButton';
import { useNegocio } from '@/hooks/deal-workspace/useDealSale';
import { formatBRL } from '@/lib/money';
import { ComiteDeCompraCard } from './ComiteDeCompraCard';
import { InsightsDeIaCard } from './InsightsDeIaCard';
import { InspecoesDePipelineCard } from './InspecoesDePipelineCard';
import { QualificacaoMqlCard } from './QualificacaoMqlCard';
import { SinaisDeRiscoCard } from './SinaisDeRiscoCard';

/** Workspace de um negócio: comitê, qualificação MQL, inspeções, sinais de risco e insights de IA. */
export function DealWorkspacePanel({ saleId }: { saleId: string }) {
  const { data: negocio, isLoading, error } = useNegocio(saleId);

  if (isLoading)
    return <Skeleton className="h-24 w-full" data-testid="workspace-carregando" />;

  if (error || !negocio) {
    return (
      <Card role="alert">
        <CardContent className="py-6 text-center text-sm text-muted-foreground">
          {error
            ? `Não foi possível abrir o negócio: ${mensagemDeErro(error)}`
            : 'Negócio não encontrado ou sem acesso.'}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="glass border-border/40">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div>
            <h2 className="text-lg font-semibold">{negocio.client_name}</h2>
            <p className="text-sm text-muted-foreground">
              {negocio.product_name} · {formatBRL(negocio.amount)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{negocio.status}</Badge>
            <ReindexEntityButton tipo="deal" entityId={negocio.id} />
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="comite" className="w-full">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="comite" className="gap-2">
            <Users className="h-4 w-4" /> Comitê de compra
          </TabsTrigger>
          <TabsTrigger value="mql" className="gap-2">
            <ClipboardCheck className="h-4 w-4" /> Qualificação MQL
          </TabsTrigger>
          <TabsTrigger value="inspecoes" className="gap-2">
            <Search className="h-4 w-4" /> Inspeções
          </TabsTrigger>
          <TabsTrigger value="riscos" className="gap-2">
            <AlertTriangle className="h-4 w-4" /> Sinais de risco
          </TabsTrigger>
          <TabsTrigger value="insights" className="gap-2">
            <Sparkles className="h-4 w-4" /> Insights de IA
          </TabsTrigger>
        </TabsList>
        <TabsContent value="comite" className="mt-4">
          <ComiteDeCompraCard saleId={saleId} />
        </TabsContent>
        <TabsContent value="mql" className="mt-4">
          <QualificacaoMqlCard saleId={saleId} />
        </TabsContent>
        <TabsContent value="inspecoes" className="mt-4">
          <InspecoesDePipelineCard saleId={saleId} />
        </TabsContent>
        <TabsContent value="riscos" className="mt-4">
          <SinaisDeRiscoCard saleId={saleId} />
        </TabsContent>
        <TabsContent value="insights" className="mt-4">
          <InsightsDeIaCard saleId={saleId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
