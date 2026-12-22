import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { fmtCurrency } from './pricing-ui';
import { CompetitorPriceEntryDialog } from './CompetitorPriceEntryDialog';
import type { PricingIntelligenceResponse } from '@/hooks/usePricingIntelligence';

interface CompetitorRadarCardProps {
  threats: PricingIntelligenceResponse['competitor_threats'];
}

/**
 * Radar de concorrência.
 *
 * POR QUE ISSO EXISTE ASSIM: quando `threats` vinha vazio, este card exibia
 * quatro produtos INVENTADOS com preço ("Advanced Analytics Suite" a
 * R$ 12.500 contra R$ 9.800 da concorrência, "CRM Integration Module",
 * "Priority Support SLA", "Security Hardening Kit"), com selo "Crítico" e
 * delta percentual calculado em cima deles. Nenhum desses produtos existe no
 * catálogo — e o dono olha esta tela para decidir preço.
 *
 * A edge function `pricing-intelligence` (index.ts:291) monta a lista a partir
 * de `competitors_pricing` cruzado com `products` e `competitors_registry`, e
 * devolve lista vazia quando não há registro. Vazio aqui significa "ninguém
 * cadastrou preço de concorrente", e é isso que a tela passa a dizer.
 *
 * O nome da tabela estava errado aqui e no texto do vazio (`competitor_prices`,
 * que não existe no banco); o certo é `competitors_pricing`.
 *
 * Até 18/12/2026 não existia NENHUM caminho para registrar esse preço — a
 * tabela tinha leitor e nenhum escritor, e a própria RLS só tinha policy de
 * SELECT. O botão "Registrar preço" (CompetitorPriceEntryDialog) é esse
 * produtor; sem ele o card ficaria em "Sem ameaça" para sempre e `price_alerts`
 * nunca receberia `competitor_threat` (trigger `on_competitor_price_update`).
 */
export function CompetitorRadarCard({ threats }: CompetitorRadarCardProps) {
  const items = threats ?? [];
  const temAmeaca = items.length > 0;

  return (
    <Card
      className={cn(
        'glass overflow-hidden',
        temAmeaca ? 'border-destructive/20' : 'border-border/40'
      )}
    >
      <CardHeader
        className={cn(
          'border-b border-white/5',
          temAmeaca ? 'bg-destructive/5' : 'bg-muted/20'
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {temAmeaca ? (
              <AlertTriangle className="h-5 w-5 text-destructive animate-pulse" />
            ) : (
              <ShieldCheck className="h-5 w-5 text-muted-foreground" />
            )}
            <div>
              <CardTitle
                className={cn(
                  'text-section-title font-sora',
                  temAmeaca ? 'text-destructive' : 'text-foreground'
                )}
              >
                Radar de Concorrência
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                {temAmeaca
                  ? `${items.length} ${items.length === 1 ? 'produto' : 'produtos'} com preço de concorrente abaixo do nosso`
                  : 'Comparação com preços de concorrente cadastrados'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {temAmeaca ? (
              <Badge className="bg-destructive text-white border-none text-[10px] font-black uppercase">
                Crítico
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] uppercase">
                Sem ameaça
              </Badge>
            )}
            <CompetitorPriceEntryDialog />
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {!temAmeaca ? (
          <div className="p-6 text-center space-y-1">
            <p className="text-sm font-medium">
              Nenhum preço de concorrente abaixo do nosso
            </p>
            <p className="text-xs text-muted-foreground">
              Ou nenhum concorrente foi cadastrado ainda. O radar compara o preço dos seus
              produtos com os preços registrados em{' '}
              <code className="text-[10px]">competitors_pricing</code>; sem registro, não
              há comparação a mostrar. Use <strong>Registrar preço</strong>, acima, para
              cadastrar o primeiro.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {items.map((threat, i) => (
              <div
                key={`${threat.product_name}-${i}`}
                className="flex items-center justify-between p-4 hover:bg-white/5 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'w-1.5 h-10 rounded-full',
                      threat.threat_level === 'high'
                        ? 'bg-destructive shadow-[0_0_10px_rgba(239,68,68,0.5)]'
                        : 'bg-warning shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                    )}
                  />
                  <div>
                    <div className="font-bold text-sm group-hover:text-destructive transition-colors">
                      {threat.product_name}
                    </div>
                    <div className="text-[10px] text-muted-foreground uppercase font-black tracking-tighter">
                      Delta: -
                      {Math.round((1 - threat.competitor_price / threat.our_price) * 100)}
                      %
                      {threat.competitor_name
                        ? ` vs ${threat.competitor_name}`
                        : ' vs Concorrência'}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-foreground">
                    {fmtCurrency(threat.our_price)}
                    <span className="text-[10px] text-muted-foreground mx-1">vs</span>
                    <span className="text-destructive">
                      {fmtCurrency(threat.competitor_price)}
                    </span>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      'mt-1 text-[9px] py-0 px-1.5 font-black uppercase',
                      threat.threat_level === 'high'
                        ? 'border-destructive/30 text-destructive bg-destructive/5'
                        : 'border-warning/30 text-warning bg-warning/5'
                    )}
                  >
                    Risco {threat.threat_level === 'high' ? 'Crítico' : 'Médio'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
