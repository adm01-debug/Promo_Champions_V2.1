import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Settings,
  Activity,
  FileText,
  Bell,
  BarChart3,
  TrendingUp,
  AlertTriangle,
  Plug,
  Wallet,
  Target,
  Webhook,
  Gauge,
  Repeat,
  Zap,
  Palette,
  ShieldCheck,
  MailX,
  Percent,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDeadLettersCounts } from '@/hooks/win-loss/useDeadLettersCounts';

const QUICK_LINKS = [
  {
    to: '/admin/comercial',
    icon: TrendingUp,
    label: 'Gestão Comercial',
    color: 'text-emerald-500',
  },
  { to: '/admin/comissoes', icon: Wallet, label: 'Comissões', color: 'text-primary' },
  {
    to: '/admin/regras-comissao',
    icon: Percent,
    label: 'Regras de Comissão',
    color: 'text-primary',
  },
  { to: '/admin/telemetria', icon: Activity, label: 'Telemetria', color: 'text-chart-1' },
  { to: '/admin/conexoes', icon: Plug, label: 'Conexões', color: 'text-chart-2' },
  { to: '/admin/v4-callbacks', icon: Plug, label: 'Callbacks V4', color: 'text-warning' },
  {
    to: '/admin/analise-credito',
    icon: Wallet,
    label: 'Análise de Crédito',
    color: 'text-primary',
  },
  { to: '/times', icon: Activity, label: 'Atribuições SDR', color: 'text-chart-3' },
  { to: '/metas', icon: Target, label: 'Metas Atuais', color: 'text-chart-4' },
  { to: '/notificacoes', icon: Bell, label: 'Notificações', color: 'text-warning' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics Vendas', color: 'text-chart-5' },
  { to: '/audit-logs', icon: FileText, label: 'Audit Trail', color: 'text-primary' },
  { to: '/playbooks', icon: FileText, label: 'Playbooks', color: 'text-chart-2' },
  { to: '/icp', icon: TrendingUp, label: 'ICP / Persona', color: 'text-chart-3' },
  {
    to: '/configuracoes',
    icon: Settings,
    label: 'Configurações',
    color: 'text-muted-foreground',
  },
  {
    to: '/admin/webhooks-timeline',
    icon: Webhook,
    label: 'Webhooks',
    color: 'text-chart-4',
  },
  {
    to: '/admin/webhooks-alert-settings',
    icon: Bell,
    label: 'Alertas de Webhook',
    color: 'text-warning',
  },
  {
    to: '/admin/webhooks-alert-history',
    icon: AlertTriangle,
    label: 'Histórico de Alertas',
    color: 'text-chart-2',
  },
  {
    to: '/admin/solicitacoes-titular',
    icon: ShieldCheck,
    label: 'LGPD — Titular',
    color: 'text-emerald-500',
  },
  {
    to: '/admin/supressao-emails',
    icon: MailX,
    label: 'Supressão de E-mails',
    color: 'text-destructive',
  },
  {
    to: '/admin/platform-slo',
    icon: Gauge,
    label: 'Platform SLO',
    color: 'text-emerald-500',
  },
  {
    to: '/admin/saude-operacional',
    icon: Activity,
    label: 'Saúde operacional',
    color: 'text-emerald-500',
  },
  {
    to: '/admin/seguranca',
    icon: ShieldCheck,
    label: 'Segurança e acessos',
    color: 'text-chart-1',
  },
  {
    to: '/admin/quote-conversions',
    icon: Repeat,
    label: 'Conversões Quote→Sale',
    color: 'text-chart-1',
  },
  {
    to: '/admin/design-inbound',
    icon: Palette,
    label: 'Designs Recebidos',
    color: 'text-chart-3',
  },
  {
    to: '/admin/web-vitals',
    icon: Zap,
    label: 'Web Vitals',
    color: 'text-chart-2',
  },
  {
    to: '/usage-analytics',
    icon: BarChart3,
    label: 'Uso / Acessos',
    color: 'text-chart-5',
  },
];

export function AdminQuickLinks() {
  const { data: counts } = useDeadLettersCounts();
  const pending = counts?.pending ?? 0;

  return (
    <Card className="glass border-border/40">
      <CardHeader className="pb-3">
        <CardTitle className="text-section-title flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-linear-to-br from-primary/20 to-primary/5">
            <TrendingUp className="h-4 w-4 text-primary" />
          </div>
          Acesso Rápido
        </CardTitle>
        <CardDescription>Links para áreas administrativas</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {QUICK_LINKS.map(link => (
            <Button
              key={link.to}
              asChild
              variant="outline"
              className="h-auto flex-col gap-2 py-4 hover:bg-muted/50"
            >
              <Link to={link.to}>
                <link.icon className={`h-5 w-5 ${link.color}`} />
                <span className="text-xs">{link.label}</span>
              </Link>
            </Button>
          ))}
          <Button
            asChild
            variant="outline"
            className="h-auto flex-col gap-2 py-4 hover:bg-muted/50 relative"
          >
            <Link
              to="/admin/webhooks-dead-letters"
              aria-label={`Dead-Letters de Webhooks${pending > 0 ? ` (${pending} pendentes)` : ''}`}
            >
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <span className="text-xs">Dead-Letters</span>
              {pending > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 text-[10px] h-5 min-w-[20px] px-1 flex items-center justify-center"
                >
                  {pending > 99 ? '99+' : pending}
                </Badge>
              )}
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
