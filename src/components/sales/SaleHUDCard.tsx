import { useState, memo } from 'react';
import {
  ShoppingCart,
  History,
  BrainCircuit,
  MessageCircle,
  Mail,
  TrendingUp,
  DollarSign,
  GitBranch,
} from 'lucide-react';
import { Sale } from '@/types/sales';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ActivityLogForm } from '@/components/activities/ActivityLogForm';
import { AIEmailDialog } from '@/components/sales/AIEmailDialog';
import { WhatsAppDialog } from '@/components/sales/WhatsAppDialog';
import { EnrollCadenceDialog } from '@/components/cadences/EnrollCadenceDialog';
import { CorrigirNegocioDialog } from '@/components/sales/CorrigirNegocioDialog';
import { DeleteSaleDialog } from '@/components/sales/DeleteSaleDialog';
import {
  classifyMarkup,
  formatMarkupPct,
  formatBRL,
  COST_SOURCE_LABELS,
} from '@/lib/markupHelpers';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const statusColors: Record<string, string> = {
  completed: 'bg-status-success/20 text-status-success border-status-success/30',
  pending: 'bg-warning/20 text-warning border-warning/30',
  lost: 'bg-destructive/20 text-destructive border-destructive/30',
  qualified: 'bg-primary/20 text-primary border-primary/30',
  proposal: 'bg-secondary/20 text-secondary border-secondary/30',
  negotiation: 'bg-accent/20 text-accent border-accent/30',
};

export const SaleHUDCard = memo(({ sale, index }: { sale: Sale; index: number }) => {
  const [showLog, setShowLog] = useState(false);
  const [showAIInsights, setShowAIInsights] = useState(false);
  const [showAIEmail, setShowAIEmail] = useState(false);
  const [showWhatsApp, setShowWhatsApp] = useState(false);
  const [showRentabilidade, setShowRentabilidade] = useState(false);
  const markupInfo = classifyMarkup(sale.markup_pct);

  const getPredictionColor = (score: number) => {
    if (score >= 80) return 'text-emerald-500';
    if (score >= 50) return 'text-amber-500';
    return 'text-rose-500';
  };

  return (
    <div
      className="group relative overflow-hidden bg-linear-to-r from-card/80 to-card/40 border border-border/20 shadow-xl backdrop-blur-md rounded-2xl p-5 transition-all duration-300 hover:scale-[1.01] hover:border-primary/30"
      style={{ animationDelay: `${200 + index * 30}ms` }}
    >
      <div className="absolute top-0 left-0 w-1 h-full bg-primary/40 group-hover:bg-primary transition-colors" />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-[300px]">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-primary font-mono tracking-widest uppercase">
              ID: {sale.id}
            </span>
            <h3 className="font-display font-black text-lg uppercase tracking-tighter truncate group-hover:text-primary transition-colors">
              {sale.cliente}
            </h3>
          </div>
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-accent/20 border border-white/5">
              <ShoppingCart className="h-4 w-4 text-muted-foreground/70" />
            </div>
            <div>
              <p className="text-[10px] font-black text-muted-foreground/50 uppercase tracking-widest">
                Produto / SKU
              </p>
              <p className="text-sm font-bold truncate">
                {sale.produto}{' '}
                <span className="text-[10px] font-mono text-muted-foreground ml-2 opacity-60">
                  [{sale.sku || 'NO-SKU'}]
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-8 min-w-[250px]">
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-black text-muted-foreground/50 uppercase tracking-widest mb-1">
              Status
            </span>
            <Badge
              variant="outline"
              className={cn(
                'px-3 py-1 text-[10px] font-black uppercase tracking-widest',
                statusColors[sale.status] || statusColors.pending
              )}
            >
              {sale.statusLabel || sale.status}
            </Badge>
          </div>
          <div className="flex flex-col items-end min-w-[100px]">
            <span className="text-[10px] font-black text-muted-foreground/50 uppercase tracking-widest mb-1">
              Criado em
            </span>
            <span className="text-sm font-bold text-muted-foreground">{sale.data}</span>
          </div>
          <div className="flex flex-col items-end min-w-[110px]">
            <span className="text-[10px] font-black text-muted-foreground/50 uppercase tracking-widest mb-1">
              Markup %
            </span>
            <MarkupChip sale={sale} />
          </div>
        </div>

        <div className="flex items-center justify-end min-w-[180px] gap-4">
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-black text-muted-foreground/50 uppercase tracking-widest mb-1">
              Volume Bruto
            </span>
            <span className="text-2xl font-display font-black tracking-tighter text-primary">
              {formatBRL(sale.valor)}
            </span>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/20 group-hover:scale-110 transition-all"
              onClick={() => setShowAIEmail(true)}
              title="Hyper-Personalização Email"
              aria-label="Hyper-Personalização Email"
            >
              <Mail className="h-4 w-4 text-blue-500" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 group-hover:scale-110 transition-all"
              onClick={() => setShowWhatsApp(true)}
              title="Integrar WhatsApp"
              aria-label="Integrar WhatsApp"
            >
              <MessageCircle className="h-4 w-4 text-emerald-500" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/20 hover:bg-purple-500/20 group-hover:scale-110 transition-all"
              onClick={() => setShowAIInsights(true)}
              title="Predição de IA"
              aria-label="Predição de IA"
            >
              <BrainCircuit className="h-4 w-4 text-purple-500" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 group-hover:scale-110 transition-all"
              onClick={() => setShowRentabilidade(true)}
              title="Rentabilidade"
              aria-label="Rentabilidade"
            >
              <DollarSign className="h-4 w-4 text-amber-500" />
            </Button>
            <CorrigirNegocioDialog
              saleId={sale.fullId ?? sale.id}
              cliente={sale.cliente}
              produto={sale.produto}
            />
            <EnrollCadenceDialog
              saleId={sale.fullId ?? sale.id}
              clientName={sale.cliente || ''}
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 group-hover:scale-110 transition-all"
                  title="Inscrever em cadência"
                  aria-label="Inscrever em cadência"
                >
                  <GitBranch className="h-4 w-4 text-indigo-500" />
                </Button>
              }
            />
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 hover:bg-primary/20 group-hover:scale-110 transition-all"
              onClick={() => setShowLog(true)}
              title="Registrar Atividade"
              aria-label="Registrar Atividade"
            >
              <History className="h-4 w-4 text-primary" />
            </Button>
            <DeleteSaleDialog
              saleId={sale.fullId ?? sale.id}
              cliente={sale.cliente}
              produto={sale.produto}
            />
          </div>
        </div>
      </div>

      <Dialog open={showLog} onOpenChange={setShowLog}>
        <DialogContent className="max-w-md bg-background/95 backdrop-blur-xl border-primary/20 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-section-title font-black uppercase tracking-tighter italic">
              Registrar Atividade Tática
            </DialogTitle>
            <DialogDescription className="sr-only">
              Formulário para registrar atividades de vendas.
            </DialogDescription>
          </DialogHeader>
          <ActivityLogForm
            saleId={sale.fullId}
            clientId={sale.client_id || ''}
            onSuccess={() => setShowLog(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={showAIInsights} onOpenChange={setShowAIInsights}>
        <DialogContent className="max-w-md bg-background/95 backdrop-blur-xl border-purple-500/20 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-section-title font-black uppercase tracking-tighter italic flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-purple-500" />
              Inteligência Preditiva (IA)
            </DialogTitle>
            <DialogDescription className="sr-only">
              Detalhes da predição de IA para esta venda.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-4 rounded-2xl bg-purple-500/5 border border-purple-500/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">
                  Score de Fechamento
                </span>
                <span
                  className={cn(
                    'text-2xl font-black font-display',
                    getPredictionColor(sale.ai_prediction_score || 0)
                  )}
                >
                  {sale.ai_prediction_score || 0}%
                </span>
              </div>
              <div className="w-full bg-muted/30 h-2 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-500 transition-all duration-1000"
                  style={{ width: `${sale.ai_prediction_score || 0}%` }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">
                Análise de Comportamento
              </span>
              <p className="text-sm leading-relaxed text-muted-foreground/80">
                {sale.ai_prediction_reasoning ||
                  'A IA está processando os dados deste lead para gerar uma predição precisa.'}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AIEmailDialog open={showAIEmail} onOpenChange={setShowAIEmail} sale={sale} />

      <WhatsAppDialog open={showWhatsApp} onOpenChange={setShowWhatsApp} sale={sale} />

      <Dialog open={showRentabilidade} onOpenChange={setShowRentabilidade}>
        <DialogContent className="max-w-md bg-background/95 backdrop-blur-xl border-amber-500/20 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-section-title font-black uppercase tracking-tighter italic flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-amber-500" />
              Rentabilidade
            </DialogTitle>
            <DialogDescription className="sr-only">
              Detalhamento de preço, custo, margem e markup desta venda.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <RentabilidadeRow label="Preço de venda" value={formatBRL(sale.valor)} />
            {sale.unit_cost != null && (
              <RentabilidadeRow
                label="Custo unitário"
                value={formatBRL(sale.unit_cost)}
              />
            )}
            {sale.total_cost != null && (
              <RentabilidadeRow label="Custo total" value={formatBRL(sale.total_cost)} />
            )}
            {sale.margin_amount != null && (
              <RentabilidadeRow
                label="Margem (R$)"
                value={formatBRL(sale.margin_amount)}
                highlight
              />
            )}
            <div className="flex items-center justify-between rounded-xl border border-border/30 bg-muted/20 px-3 py-2">
              <span className="text-xs font-black uppercase tracking-widest text-muted-foreground/70">
                Markup %
              </span>
              <Badge
                variant="outline"
                className={cn(
                  'gap-1 px-2 py-0.5 text-[11px] font-black uppercase tracking-widest',
                  markupInfo.className
                )}
              >
                <TrendingUp className="h-3 w-3" />
                {formatMarkupPct(markupInfo.value)}
              </Badge>
            </div>
            <RentabilidadeRow
              label="Fonte do custo"
              value={
                sale.cost_source
                  ? (COST_SOURCE_LABELS[sale.cost_source] ?? sale.cost_source)
                  : '—'
              }
            />
            {sale.unit_cost == null && sale.total_cost == null && (
              <p className="text-xs text-muted-foreground italic pt-1">
                Custo ainda não sincronizado com o Promo Gifts. Valores de custo ficam
                visíveis apenas para perfis autorizados.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
});

SaleHUDCard.displayName = 'SaleHUDCard';

function MarkupChip({ sale }: { sale: Sale }) {
  const info = classifyMarkup(sale.markup_pct);
  const hasCostDetail =
    (sale.unit_cost !== null && sale.unit_cost !== undefined) ||
    (sale.total_cost !== null && sale.total_cost !== undefined);

  const chip = (
    <Badge
      variant="outline"
      className={cn(
        'gap-1 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest',
        info.className
      )}
    >
      <TrendingUp className="h-3 w-3" />
      <span>
        {info.tier === 'unknown' ? 'Sem custo' : `Markup ${formatMarkupPct(info.value)}`}
      </span>
    </Badge>
  );

  if (!hasCostDetail && info.tier === 'unknown') {
    return chip;
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">{chip}</span>
        </TooltipTrigger>
        <TooltipContent side="left" className="text-xs space-y-1">
          <div className="font-bold uppercase tracking-widest text-[10px] text-muted-foreground">
            Rentabilidade
          </div>
          <div>
            Preço: <span className="font-semibold">{formatBRL(sale.valor)}</span>
          </div>
          {sale.total_cost != null && (
            <div>
              Custo total:{' '}
              <span className="font-semibold">{formatBRL(sale.total_cost)}</span>
            </div>
          )}
          {sale.margin_amount != null && (
            <div>
              Margem:{' '}
              <span className="font-semibold">{formatBRL(sale.margin_amount)}</span>
            </div>
          )}
          <div>
            Markup: <span className="font-semibold">{formatMarkupPct(info.value)}</span>
          </div>
          {sale.cost_source && (
            <div className="text-muted-foreground">
              Fonte: {COST_SOURCE_LABELS[sale.cost_source] ?? sale.cost_source}
            </div>
          )}
          {info.tier === 'unknown' && (
            <div className="text-muted-foreground italic">
              Custo ainda não sincronizado com o Promo Gifts.
            </div>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function RentabilidadeRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border/30 bg-muted/10 px-3 py-2">
      <span className="text-xs font-black uppercase tracking-widest text-muted-foreground/70">
        {label}
      </span>
      <span
        className={cn(
          'text-sm font-bold',
          highlight ? 'text-primary' : 'text-foreground'
        )}
      >
        {value}
      </span>
    </div>
  );
}
