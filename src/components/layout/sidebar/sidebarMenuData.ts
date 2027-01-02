import {
  Dices,
  SlidersHorizontal,
  FlaskConical,
  Percent,
  LayoutDashboard,
  ShoppingCart,
  Users,
  BarChart3,
  Bell,
  Trophy,
  Kanban,
  Phone,
  Activity,
  KeyRound,
  Handshake,
  Target,
  Bot,
  TrendingUp,
  Settings,
  LucideIcon,
  ShieldCheck,
  ShieldAlert,
  LineChart,
  Truck,
  Building2,
  Sparkles,
  FileText,
  Calendar,
  Zap,
  MailSearch,
  LayoutGrid,
  Columns,
  MailCheck,
  MailX,
  DollarSign,
  Swords,
  MapPin,
  Briefcase,
  Search,
  Gauge,
  MessageSquare,
  Package,
  Upload,
  Merge,
  Rocket,
  Filter,
  PartyPopper,
  Flag,
  Shield,
  Crown,
  ArrowUpDown,
  PieChart,
  Flame,
  Timer,
  HeartPulse,
  Rss,
  Wallet,
  CalendarClock,
  Webhook,
  ScrollText,
  Route,
  Workflow,
  Brain,
  BookOpen,
  Star,
  Gamepad2,
  CalendarCheck,
  AlertTriangle,
} from 'lucide-react';

export interface MenuItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

export interface MenuGroup {
  label: string;
  icon: LucideIcon;
  items: MenuItem[];
}

export type ViewMode = 'sdr' | 'closer' | 'gestao';

const sdrMainItems: MenuItem[] = [
  { title: 'Neural Dashboard', url: '/sdr', icon: Star },
  { title: 'Pipeline', url: '/pipeline', icon: Kanban },
  { title: 'Atividades', url: '/atividades', icon: Activity },
  { title: 'Clientes', url: '/clientes', icon: Users },
  { title: 'Agenda', url: '/agenda', icon: CalendarClock },
  { title: 'Ranking', url: '/ranking', icon: Trophy },
  { title: 'Circuito', url: '/arena', icon: Swords },
  { title: 'Race Circuito 🏎️', url: '/race-arena', icon: Flag },
];

const closerMainItems: MenuItem[] = [
  { title: 'Neural Dashboard', url: '/closer', icon: Star },
  { title: 'Pipeline', url: '/pipeline', icon: Kanban },
  { title: 'Orçamentos', url: '/orcamentos', icon: FileText },
  { title: 'Cadências de Orçamento', url: '/cadencias-orcamentos', icon: FileText },
  { title: 'Vendas', url: '/vendas', icon: ShoppingCart },
  { title: 'Acompanhamento', url: '/acompanhamento-pedidos', icon: Package },
  { title: 'Alterações de pedido', url: '/alteracoes-de-pedido', icon: FileText },
  { title: 'Devoluções e trocas', url: '/devolucoes', icon: FileText },
  { title: 'Comissões', url: '/comissoes', icon: Wallet },
  { title: 'Agenda', url: '/agenda', icon: CalendarClock },
  { title: 'Clientes', url: '/clientes', icon: Users },
  { title: 'Circuito', url: '/arena', icon: Swords },
  { title: 'Race Circuito 🏎️', url: '/race-arena', icon: Flag },
];

const gestaoMainItems: MenuItem[] = [
  { title: 'Pipeline', url: '/pipeline', icon: Kanban },
  { title: 'Vendedores', url: '/vendedores', icon: Users },
  { title: 'Alterações de pedido', url: '/alteracoes-de-pedido', icon: FileText },
  { title: 'Devoluções e trocas', url: '/devolucoes', icon: FileText },
  { title: 'Metas', url: '/metas', icon: Target },
  { title: 'Alcada de desconto', url: '/admin/alcada-desconto', icon: Percent },
  { title: 'Regras do orçamento', url: '/admin/regras-do-orcamento', icon: FileText },
  { title: 'Analytics', url: '/analytics', icon: BarChart3 },
  { title: 'Relatórios', url: '/relatorios', icon: LineChart },
  { title: 'Envios parciais', url: '/admin/envios-parciais', icon: Package },
  { title: 'Política de frete', url: '/politica-frete', icon: Truck },
  { title: 'Política de prazo', url: '/politica-prazo', icon: CalendarClock },
  { title: 'Race Circuito 🏎️', url: '/race-arena', icon: Flag },
];

const sdrGroupedItems: MenuGroup[] = [
  {
    label: 'Prospecção',
    icon: Search,
    items: [
      { title: 'Cadências', url: '/cadencias', icon: Activity },
      { title: 'Sequências', url: '/sequences', icon: Activity },
      { title: 'Composer IA (massa)', url: '/engagement/bulk-composer', icon: Sparkles },
      { title: 'Send Time IA', url: '/engagement/send-time', icon: CalendarClock },
      { title: 'Email Scoring', url: '/engagement/email-scoring', icon: Flame },
      { title: 'ABM (Contas)', url: '/engagement/abm', icon: Building2 },
      { title: 'Contas ABM (gestão)', url: '/abm', icon: Building2 },
      { title: 'Power Dialer', url: '/engagement/dialer', icon: Phone },
      { title: 'Automações', url: '/automacoes', icon: Zap },
      { title: 'Sales Enablement', url: '/sales-enablement', icon: BookOpen },
    ],
  },
  {
    label: 'CRM',
    icon: Briefcase,
    items: [
      { title: 'Kanban Clientes', url: '/kanban-clientes', icon: Columns },
      { title: 'Mapa Clientes', url: '/mapa-clientes', icon: MapPin },
      { title: 'Calendário', url: '/calendario', icon: Calendar },
      { title: 'Tarefas', url: '/tarefas', icon: Target },
      { title: 'Produtos', url: '/produtos', icon: Package },
      { title: 'Follow-up Inteligente', url: '/follow-up', icon: CalendarCheck },
    ],
  },
  {
    label: 'Comunidade & Elite',
    icon: PartyPopper,
    items: [
      { title: 'Vitórias (Feed)', url: '/victory-feed', icon: Trophy },
      { title: 'Equipe (Activity)', url: '/team-activity', icon: Rss },
      { title: 'Ranking Global', url: '/ranking', icon: Trophy },
      { title: 'Circuito de Duelos', url: '/arena', icon: Swords },
      { title: 'Coleção de Badges', url: '/gamificacao/badges', icon: Trophy },
      { title: 'Perfil Gamer', url: '/perfil-gamer', icon: Gamepad2 },
      { title: 'Histórico de Desafios', url: '/desafios-diarios', icon: CalendarCheck },
    ],
  },
  {
    label: 'Análises',
    icon: Gauge,
    items: [
      { title: 'Competências', url: '/competencias', icon: Brain },
      {
        title: 'Inteligência de Chamadas',
        url: '/conversational-intelligence',
        icon: Phone,
      },
      {
        title: 'Insights de Conversas',
        url: '/conversational-intelligence/insights',
        icon: MessageSquare,
      },
      { title: 'Momentos Críticos', url: '/momentos-criticos', icon: ShieldAlert },
      { title: 'BI SDR (Neural)', url: '/bi-sdr', icon: Sparkles },
      { title: 'Meu BI', url: '/bi-vendedor', icon: BarChart3 },
      { title: 'Lead Scoring', url: '/lead-scoring', icon: Target },
      { title: 'Meu Dashboard', url: '/dashboard-custom', icon: LayoutGrid },
      { title: 'Desafios', url: '/desafios', icon: Sparkles },
      { title: 'Meu Assistente', url: '/meu-assistente', icon: Bot },
      { title: 'Minhas Premiações', url: '/minhas-premiacoes', icon: Trophy },
      { title: 'Assistente IA', url: '/assistente', icon: Bot },
      { title: 'Perguntar à IA', url: '/perguntar', icon: Sparkles },
      { title: 'Busca Inteligente', url: '/busca-inteligente', icon: Sparkles },
      { title: 'Busca Semântica', url: '/busca', icon: Sparkles },
      { title: 'Agentes IA', url: '/agentes', icon: Bot },
    ],
  },
];

const closerGroupedItems: MenuGroup[] = [
  {
    label: 'Vendas',
    icon: DollarSign,
    items: [
      { title: 'Aprovações', url: '/aprovacoes', icon: ShieldCheck },
      { title: 'Multichannel', url: '/multichannel', icon: MessageSquare },
      { title: 'Email Tracking', url: '/email-tracking', icon: MailSearch },
      { title: 'Automações', url: '/automacoes', icon: Zap },
      { title: 'Sales Enablement', url: '/sales-enablement', icon: BookOpen },
    ],
  },
  {
    label: 'Prospecção (SDR)',
    icon: Search,
    items: [
      { title: 'Cadências', url: '/cadencias', icon: Activity },
      { title: 'Sequências', url: '/sequences', icon: Activity },
      { title: 'Composer IA (massa)', url: '/engagement/bulk-composer', icon: Sparkles },
      { title: 'Power Dialer', url: '/engagement/dialer', icon: Phone },
      { title: 'Email Scoring', url: '/engagement/email-scoring', icon: Flame },
      { title: 'ABM (Contas)', url: '/engagement/abm', icon: Building2 },
      { title: 'Contas ABM (gestão)', url: '/abm', icon: Building2 },
    ],
  },
  {
    label: 'Comunidade & Elite',
    icon: PartyPopper,
    items: [
      { title: 'Vitórias (Feed)', url: '/victory-feed', icon: Trophy },
      { title: 'Equipe (Activity)', url: '/team-activity', icon: Rss },
      { title: 'Ranking Global', url: '/ranking', icon: Trophy },
      { title: 'Circuito de Duelos', url: '/arena', icon: Swords },
      { title: 'Coleção de Badges', url: '/gamificacao/badges', icon: Trophy },
      { title: 'Perfil Gamer', url: '/perfil-gamer', icon: Gamepad2 },
      { title: 'Histórico de Desafios', url: '/desafios-diarios', icon: CalendarCheck },
    ],
  },
  {
    label: 'CRM',
    icon: Briefcase,
    items: [
      { title: 'Atividades', url: '/atividades', icon: Activity },
      { title: 'Kanban Clientes', url: '/kanban-clientes', icon: Columns },
      { title: 'Mapa Clientes', url: '/mapa-clientes', icon: MapPin },
      { title: 'Calendário', url: '/calendario', icon: Calendar },
      { title: 'Tarefas', url: '/tarefas', icon: Target },
      { title: 'Produtos', url: '/produtos', icon: Package },
      { title: 'Follow-up Inteligente', url: '/follow-up', icon: CalendarCheck },
    ],
  },
  {
    label: 'Análises',
    icon: Gauge,
    items: [
      { title: 'Competências', url: '/competencias', icon: Brain },
      {
        title: 'Inteligência de Chamadas',
        url: '/conversational-intelligence',
        icon: Phone,
      },
      {
        title: 'Insights de Conversas',
        url: '/conversational-intelligence/insights',
        icon: MessageSquare,
      },
      { title: 'Momentos Críticos', url: '/momentos-criticos', icon: ShieldAlert },
      { title: 'BI Closer (Neural)', url: '/bi-closer', icon: Sparkles },
      { title: 'Meu BI', url: '/bi-vendedor', icon: BarChart3 },
      { title: 'Lead Scoring', url: '/lead-scoring', icon: Target },
      { title: 'Meu Dashboard', url: '/dashboard-custom', icon: LayoutGrid },
      { title: 'Desafios', url: '/desafios', icon: Sparkles },
      { title: 'Meu Assistente', url: '/meu-assistente', icon: Bot },
      { title: 'Minhas Premiações', url: '/minhas-premiacoes', icon: Trophy },
      { title: 'Assistente IA', url: '/assistente', icon: Bot },
      { title: 'Agentes IA', url: '/agentes', icon: Bot },
    ],
  },
];

const gestaoGroupedItems: MenuGroup[] = [
  {
    label: 'Gestão HUD',
    icon: LayoutDashboard,
    items: [
      { title: 'Visão Geral', url: '/dashboard/visao-geral', icon: LayoutDashboard },
      { title: 'Performance', url: '/dashboard/performance', icon: Gauge },
      { title: 'Análises', url: '/dashboard/analises', icon: BarChart3 },
      { title: 'Competição', url: '/dashboard/competicao', icon: Trophy },
      { title: 'Inteligência', url: '/dashboard/inteligencia', icon: Zap },
      { title: 'Engajamento', url: '/dashboard/engajamento', icon: HeartPulse },
    ],
  },
  {
    label: 'Análises',
    icon: Gauge,
    items: [
      { title: 'Competências', url: '/competencias', icon: Brain },
      {
        title: 'Inteligência de Chamadas',
        url: '/conversational-intelligence',
        icon: Phone,
      },
      {
        title: 'Insights de Conversas',
        url: '/conversational-intelligence/insights',
        icon: MessageSquare,
      },
      { title: 'Momentos Críticos', url: '/momentos-criticos', icon: ShieldAlert },
      { title: 'BI Gestão (Neural)', url: '/bi-gestor', icon: Sparkles },
      { title: 'BI Cliente 360', url: '/ferramentas/bi', icon: PieChart },
      { title: 'Perguntar à IA', url: '/perguntar', icon: Sparkles },
      { title: 'Busca Semântica', url: '/busca', icon: Sparkles },
      { title: 'Agentes IA', url: '/agentes', icon: Bot },
      { title: 'Análise de Funil', url: '/funil', icon: Filter },
      { title: 'Relatório de Funil', url: '/relatorios/funil', icon: Filter },
      { title: 'Cohort Heatmap', url: '/relatorios/cohort', icon: LayoutGrid },
      { title: 'Relatório de Atividades', url: '/relatorio-atividades', icon: Activity },
      { title: 'Lead Scoring', url: '/lead-scoring', icon: Target },
      { title: 'Neural Forecast Hub', url: '/revenue-forecast', icon: Brain },
      { title: 'Revenue Forecast v2', url: '/revenue-forecast-v2', icon: Brain },
      { title: 'Forecast Ponderado', url: '/forecast', icon: TrendingUp },
      { title: 'Inteligência Preditiva', url: '/inteligencia-preditiva', icon: Brain },
      { title: 'Inteligência de Compras', url: '/inteligencia-compras', icon: Flame },
      { title: 'Saúde dos Deals', url: '/deal-intelligence', icon: HeartPulse },
      { title: 'Win/Loss Intelligence', url: '/win-loss-intelligence', icon: Crown },
      { title: 'Win/Loss Analysis', url: '/analytics/win-loss', icon: Trophy },
      { title: 'RevOps Hub', url: '/revops', icon: Gauge },
      { title: 'Pricing Intelligence', url: '/pricing-intelligence', icon: DollarSign },
      { title: 'Territory Optimization', url: '/territory-optimization', icon: MapPin },
      { title: 'ROI Vendedores', url: '/roi', icon: DollarSign },
      { title: 'Top Produtos', url: '/top-produtos', icon: Crown },
      { title: 'Métricas Categoria', url: '/metricas-categoria', icon: PieChart },
      { title: 'Evolução Preços', url: '/evolucao-precos', icon: ArrowUpDown },
      { title: 'Comparador de Preços', url: '/comparador-precos', icon: DollarSign },
      { title: 'Benchmarking', url: '/benchmarking', icon: BarChart3 },
      { title: 'Meu Dashboard', url: '/dashboard-custom', icon: LayoutGrid },
      { title: 'Relatórios Email', url: '/relatorios-email', icon: MailCheck },
      { title: 'Relatórios Agendados', url: '/relatorios-agendados', icon: Calendar },
      { title: 'Previsão de Demanda', url: '/previsao-demanda', icon: TrendingUp },
      { title: 'Relatórios Executivos', url: '/relatorios-executivos', icon: FileText },
      { title: 'Relatório de Vendas', url: '/relatorios/vendas', icon: LineChart },
      { title: 'Intelligence Cockpit', url: '/inteligencia', icon: Zap },
    ],
  },
  {
    label: 'CRM',
    icon: Briefcase,
    items: [
      { title: 'Kanban Clientes', url: '/kanban-clientes', icon: Columns },
      { title: 'Mapa Clientes', url: '/mapa-clientes', icon: MapPin },
      { title: 'Calendário', url: '/calendario', icon: Calendar },
      { title: 'Deals Esquecidos', url: '/deals-esquecidos', icon: AlertTriangle },
      { title: 'Portfólio', url: '/portfolio', icon: Target },
      { title: 'Estoque', url: '/estoque', icon: Package },
      { title: 'NPS', url: '/nps', icon: MessageSquare },
      { title: 'Deduplicação', url: '/deduplicacao', icon: Merge },
      { title: 'Import/Export', url: '/importar-exportar', icon: Upload },
      { title: 'Onboarding', url: '/onboarding-tracking', icon: Rocket },
      { title: 'Health Score', url: '/health-score', icon: HeartPulse },
      { title: 'Alertas de Churn', url: '/admin/alertas-churn', icon: ShieldAlert },
      { title: 'Customer Success', url: '/customer-success', icon: HeartPulse },
      { title: 'Customer Success 360', url: '/customer-success-360', icon: HeartPulse },
      { title: 'Produtos', url: '/produtos', icon: Package },
      { title: 'Fornecedores', url: '/fornecedores', icon: Building2 },
      { title: 'Assinatura Digital', url: '/assinatura-digital', icon: ScrollText },
      { title: 'Follow-up Inteligente', url: '/follow-up', icon: CalendarCheck },
    ],
  },
  {
    label: 'Social & Gamificação',
    icon: PartyPopper,
    items: [
      { title: 'Vitórias (Feed)', url: '/victory-feed', icon: Trophy },
      { title: 'Equipe (Activity)', url: '/team-activity', icon: Rss },
      { title: 'Circuito Competitivo', url: '/arena', icon: Swords },
      { title: 'Temporadas', url: '/competitive-seasons', icon: Flame },
      { title: 'Perfil Gamer', url: '/perfil-gamer', icon: Gamepad2 },
      { title: 'Histórico de Desafios', url: '/desafios-diarios', icon: CalendarCheck },
      { title: 'Multichannel', url: '/multichannel', icon: MessageSquare },
      { title: 'Race TV', url: '/race-arena/tv', icon: Flag },
      { title: 'Carreira do Piloto', url: '/race-arena/career', icon: Gamepad2 },
    ],
  },
  {
    label: 'Gestão de Equipe',
    icon: Building2,
    items: [
      { title: 'Times', url: '/times', icon: Building2 },
      { title: 'Metas Atividades', url: '/metas-atividades', icon: Target },
      { title: 'Coaching Inteligente', url: '/coaching-inteligente', icon: Brain },
      { title: 'Automação Inteligente', url: '/automacao-inteligente', icon: Sparkles },
      { title: 'Automações', url: '/automacoes', icon: Zap },
      {
        title: 'Fila de Tarefas Automáticas',
        url: '/admin/fila-tarefas-automaticas',
        icon: CalendarClock,
      },
      { title: 'Workflow Builder', url: '/workflow-builder', icon: Workflow },
      { title: 'Email Tracking', url: '/email-tracking', icon: MailSearch },
      { title: 'Email Analytics', url: '/analytics/emails', icon: MailSearch },
      { title: 'Feed Equipe', url: '/team-activity', icon: Rss },
      { title: 'Inatividade', url: '/gatilhos-inatividade', icon: Timer },
      { title: 'Regras de Inatividade', url: '/admin/regras-inatividade', icon: Timer },
      { title: 'Territórios', url: '/territorios', icon: MapPin },
    ],
  },
  {
    label: 'Prospecção',
    icon: Search,
    items: [
      { title: 'ICP', url: '/icp', icon: Users },
      { title: 'Playbooks', url: '/playbooks', icon: Target },
      { title: 'Fonte de Leads', url: '/fonte-leads', icon: Target },
    ],
  },
];

export const systemItems: MenuItem[] = [
  { title: 'Configurações', url: '/configuracoes', icon: Settings },
  { title: 'Notificações', url: '/notificacoes', icon: Bell },
];

export const adminOnlyItems: MenuItem[] = [
  { title: 'Admin', url: '/admin', icon: ShieldCheck },
  { title: 'Admin Race Circuito 🏎️', url: '/admin/race-arena', icon: Flag },
  { title: 'Comissões (Admin)', url: '/admin/comissoes', icon: Wallet },
  { title: 'Premiações & Bônus', url: '/admin/premiacoes', icon: Trophy },
  {
    title: 'Auditoria de Premiações',
    url: '/admin/premiacoes/auditoria',
    icon: ScrollText,
  },
  { title: 'Telemetria', url: '/admin/telemetria', icon: Activity },
  { title: 'Saúde dos secrets', url: '/admin/saude-secrets', icon: ShieldCheck },
  { title: 'Playground da API', url: '/admin/ranking-api', icon: KeyRound },
  { title: 'Console de Tarefas & XP', url: '/admin/tarefas', icon: ScrollText },
  { title: 'Audit Trail', url: '/audit-logs', icon: ScrollText },
  { title: 'SLA Tracking', url: '/sla-tracking', icon: Timer },
  { title: 'Lead Routing', url: '/lead-routing', icon: Route },
  { title: 'Workflows', url: '/workflows', icon: Workflow },
  { title: 'Usage Analytics', url: '/usage-analytics', icon: BarChart3 },
  { title: 'Feature Flags', url: '/feature-flags', icon: Flag },
  { title: 'Webhooks', url: '/webhooks', icon: Webhook },
  { title: 'Sync V4 Inbound', url: '/admin/quote-sync-inbound', icon: Webhook },
  { title: 'Segurança', url: '/seguranca', icon: Shield },
  {
    title: 'LGPD — Solicitações do Titular',
    url: '/admin/solicitacoes-titular',
    icon: ShieldCheck,
  },
  { title: 'Supressão de E-mails', url: '/admin/supressao-emails', icon: MailX },
  { title: 'Análise de Crédito', url: '/admin/analise-credito', icon: DollarSign },
  { title: 'Conexões & Integrações', url: '/admin/conexoes', icon: Webhook },
  { title: 'SLO da Plataforma', url: '/admin/platform-slo', icon: Gauge },
  { title: 'Saúde operacional', url: '/admin/saude-operacional', icon: Activity },
  { title: 'Regras de preço', url: '/admin/regras-de-preco', icon: Percent },
  { title: 'Calendário de feriados', url: '/admin/calendario-feriados', icon: Calendar },
  { title: 'Experimentos', url: '/admin/experimentos', icon: FlaskConical },
  {
    title: 'Configuração de Coaching',
    url: '/admin/coaching-config',
    icon: SlidersHorizontal,
  },
  { title: 'Apostas de Performance', url: '/admin/apostas', icon: Dices },
  { title: 'Segurança e acessos', url: '/admin/seguranca', icon: ShieldAlert },
  { title: 'Conversões de Orçamento', url: '/admin/quote-conversions', icon: FileText },
  { title: 'Web Vitals', url: '/admin/web-vitals', icon: Activity },
  { title: 'Callbacks V4', url: '/admin/v4-callbacks', icon: Webhook },
  { title: 'Design Inbound', url: '/admin/design-inbound', icon: Sparkles },
  {
    title: 'Webhooks — Histórico de Alertas',
    url: '/admin/webhooks-alert-history',
    icon: ScrollText,
  },
  {
    title: 'Webhooks — Regras de Alerta',
    url: '/admin/webhooks-alert-settings',
    icon: Settings,
  },
  {
    title: 'Webhooks — Dead Letters',
    url: '/admin/webhooks-dead-letters',
    icon: ShieldAlert,
  },
];

export const viewModes: {
  mode: ViewMode;
  label: string;
  icon: LucideIcon;
  color: string;
}[] = [
  { mode: 'sdr', label: 'SDR / Prospect', icon: Phone, color: 'text-info' },
  { mode: 'closer', label: 'Closer / Vendas', icon: Handshake, color: 'text-success' },
  { mode: 'gestao', label: 'Gestão / Admin', icon: Building2, color: 'text-primary' },
];

/** Coordenação sem o menu de gestão: a fila de pedido abaixo do mínimo. */
export const itemDaCoordenacao: MenuItem = {
  title: 'Autorizações de pedido mínimo',
  url: '/admin/regras-do-orcamento',
  icon: FileText,
};

export function getMainItems(viewMode: ViewMode): MenuItem[] {
  switch (viewMode) {
    case 'sdr':
      return sdrMainItems;
    case 'closer':
      return closerMainItems;
    case 'gestao':
      return gestaoMainItems;
  }
}

export function getGroupedItems(viewMode: ViewMode): MenuGroup[] {
  switch (viewMode) {
    case 'sdr':
      return sdrGroupedItems;
    case 'closer':
      return closerGroupedItems;
    case 'gestao':
      return gestaoGroupedItems;
  }
}
