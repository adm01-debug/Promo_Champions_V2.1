import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '@/contexts/I18nContext';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Package,
  Target,
  BarChart3,
  Settings,
  Trophy,
  Calendar,
  Bell,
  FileText,
  Zap,
  Search,
  Plus,
  Moon,
  Sun,
  Keyboard,
  Clock,
  Brain,
  Flame,
  Radar,
  Shield,
  Globe,
  Sparkles,
  Loader2,
  Gauge,
  HeartPulse,
  MessageSquare,
  Briefcase,
  TrendingUp,
} from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useSemanticSearch } from '@/hooks/semantic/useSemanticSearch';
import { requestNavigation } from '@/lib/navigationGuard';
import { useUserRoles } from '@/hooks/useUserRoles';
import { canAccessPath, type RouteAccess } from '@/routes/routeAccess';
import {
  ENTITY_META,
  type SemanticEntityType,
} from '@/components/semantic/semanticSearchHelpers';

interface CommandItemData {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  shortcut?: string;
  /** Destino do item, usado para validar o papel antes de exibir. */
  path?: string;
  action: () => void;
  group: 'navigation' | 'actions' | 'settings' | 'recent';
  keywords?: string[];
}

const RECENT_KEY = 'command-palette-recent';
const MAX_RECENT = 5;

function getRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch {
    return [];
  }
}

function addRecent(id: string) {
  const recent = getRecent().filter(r => r !== id);
  recent.unshift(id);
  localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  // Rotas da paleta passam pela guarda de formulário sujo (requestNavigation)
  // para não descartar alterações não salvas sem confirmação.
  const guardedNavigate = useCallback(
    (path: string) => {
      void requestNavigation(() => navigate(path));
    },
    [navigate]
  );
  const { isAdmin, isManager } = useUserRoles();
  const routeAccess = useMemo(
    (): RouteAccess => ({ isAdmin, isManager }),
    [isAdmin, isManager]
  );
  const { theme, setTheme } = useTheme();
  const { locale, setLocale } = useI18n();
  const {
    data: semanticData,
    loading: semanticLoading,
    search: semanticSearch,
    reset: resetSemantic,
  } = useSemanticSearch();

  useEffect(() => {
    if (!open) {
      setQuery('');
      resetSemantic();
    }
  }, [open, resetSemantic]);

  useEffect(() => {
    if (!open) return;
    if (query.trim().length >= 4) semanticSearch(query, undefined, false);
    else resetSemantic();
  }, [query, open, semanticSearch, resetSemantic]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(open => !open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const runCommand = useCallback((id: string, command: () => void) => {
    setOpen(false);
    addRecent(id);
    command();
  }, []);

  const navigationItems: CommandItemData[] = useMemo(
    () => [
      {
        id: 'dashboard-overview',
        label: 'Visão Geral',
        icon: LayoutDashboard,
        shortcut: '⌘D',
        path: '/dashboard/visao-geral',
        action: () => guardedNavigate('/dashboard/visao-geral'),
        group: 'navigation',
        keywords: ['home', 'início', 'painel', 'overview'],
      },
      {
        id: 'dashboard-performance',
        label: 'Performance',
        icon: Gauge,
        path: '/dashboard/performance',
        action: () => guardedNavigate('/dashboard/performance'),
        group: 'navigation',
        keywords: ['speedometer', 'velocidade', 'metas'],
      },
      {
        id: 'dashboard-analytics',
        label: 'Dashboard Analytics',
        icon: BarChart3,
        path: '/dashboard/analises',
        action: () => guardedNavigate('/dashboard/analises'),
        group: 'navigation',
        keywords: ['análises', 'gráficos', 'data'],
      },
      {
        id: 'dashboard-competition',
        label: 'Competição',
        icon: Trophy,
        path: '/dashboard/competicao',
        action: () => guardedNavigate('/dashboard/competicao'),
        group: 'navigation',
        keywords: ['ranking', 'arena', 'leaderboard'],
      },
      {
        id: 'dashboard-intelligence',
        label: 'Inteligência Hub',
        icon: Zap,
        path: '/inteligencia',
        action: () => guardedNavigate('/inteligencia'),
        group: 'navigation',
        keywords: ['ai', 'insight', 'preditivo'],
      },
      {
        id: 'revenue-intelligence',
        label: 'Revenue Intelligence',
        icon: TrendingUp,
        path: '/revenue-intelligence',
        action: () => guardedNavigate('/revenue-intelligence'),
        group: 'navigation',
        keywords: ['receita', 'forecast', 'vendas'],
      },
      {
        id: 'conversational-intelligence',
        label: 'Conversational Intelligence',
        icon: MessageSquare,
        path: '/conversational-intelligence',
        action: () => guardedNavigate('/conversational-intelligence'),
        group: 'navigation',
        keywords: ['transcrição', 'análise de voz', 'calls'],
      },
      {
        id: 'deal-intelligence',
        label: 'Deal Intelligence',
        icon: Briefcase,
        path: '/deal-intelligence',
        action: () => guardedNavigate('/deal-intelligence'),
        group: 'navigation',
        keywords: ['oportunidades', 'riscos', 'pipeline'],
      },
      {
        id: 'predictive-intelligence',
        label: 'Inteligência Preditiva',
        icon: Brain,
        path: '/inteligencia-preditiva',
        action: () => guardedNavigate('/inteligencia-preditiva'),
        group: 'navigation',
        keywords: ['previsão', 'machine learning'],
      },
      {
        id: 'dashboard-engagement',
        label: 'Engajamento',
        icon: HeartPulse,
        path: '/dashboard/engajamento',
        action: () => guardedNavigate('/dashboard/engajamento'),
        group: 'navigation',
        keywords: ['mood', 'pulse', 'feedback'],
      },
      {
        id: 'pipeline',
        label: 'Pipeline',
        icon: Zap,
        shortcut: '⌘P',
        path: '/pipeline',
        action: () => guardedNavigate('/pipeline'),
        group: 'navigation',
        keywords: ['funil', 'kanban'],
      },
      {
        id: 'vendas',
        label: 'Vendas',
        icon: ShoppingCart,
        shortcut: '⌘V',
        path: '/vendas',
        action: () => guardedNavigate('/vendas'),
        group: 'navigation',
        keywords: ['sales', 'deals', 'negócios'],
      },
      {
        id: 'clientes',
        label: 'Clientes',
        icon: Users,
        shortcut: '⌘C',
        path: '/clientes',
        action: () => guardedNavigate('/clientes'),
        group: 'navigation',
        keywords: ['customers', 'contacts'],
      },
      {
        id: 'produtos',
        label: 'Produtos',
        icon: Package,
        path: '/produtos',
        action: () => guardedNavigate('/produtos'),
        group: 'navigation',
        keywords: ['products', 'catalog'],
      },
      {
        id: 'metas',
        label: 'Metas',
        icon: Target,
        path: '/metas',
        action: () => guardedNavigate('/metas'),
        group: 'navigation',
        keywords: ['goals', 'objectives', 'targets'],
      },
      {
        id: 'analytics',
        label: 'Analytics',
        icon: BarChart3,
        path: '/analytics',
        action: () => guardedNavigate('/analytics'),
        group: 'navigation',
        keywords: ['análise', 'relatórios', 'gráficos', 'heatmap', 'radar'],
      },
      {
        id: 'ranking',
        label: 'Ranking Competitivo',
        icon: Trophy,
        path: '/ranking',
        action: () => guardedNavigate('/ranking'),
        group: 'navigation',
        keywords: ['leaderboard', 'competition'],
      },
      {
        id: 'desafios',
        label: 'Desafios Semanais',
        icon: Flame,
        path: '/desafios',
        action: () => guardedNavigate('/desafios'),
        group: 'navigation',
        keywords: ['challenges', 'weekly'],
      },
      {
        id: 'atividades',
        label: 'Atividades',
        icon: Calendar,
        path: '/atividades',
        action: () => guardedNavigate('/atividades'),
        group: 'navigation',
        keywords: ['activities', 'calls', 'meetings'],
      },
      {
        id: 'assistente',
        label: 'Assistente IA',
        icon: Brain,
        path: '/assistente',
        action: () => guardedNavigate('/assistente'),
        group: 'navigation',
        keywords: ['ai', 'copilot', 'chat', 'inteligência'],
      },
      {
        id: 'notificacoes',
        label: 'Notificações',
        icon: Bell,
        path: '/notificacoes',
        action: () => guardedNavigate('/notificacoes'),
        group: 'navigation',
        keywords: ['alerts', 'avisos'],
      },
      {
        id: 'relatorios',
        label: 'Relatórios',
        icon: FileText,
        path: '/relatorios',
        action: () => guardedNavigate('/relatorios'),
        group: 'navigation',
        keywords: ['reports', 'export'],
      },
      {
        id: 'bi-gestor',
        label: 'BI Gestão',
        icon: Radar,
        path: '/bi-gestor',
        action: () => guardedNavigate('/bi-gestor'),
        group: 'navigation',
        keywords: ['business intelligence', 'gestão'],
      },
      {
        id: 'seguranca',
        label: 'Segurança',
        icon: Shield,
        path: '/configuracoes',
        action: () => guardedNavigate('/configuracoes'),
        group: 'navigation',
        keywords: ['security', 'mfa', '2fa'],
      },
      {
        id: 'configuracoes',
        label: 'Configurações',
        icon: Settings,
        path: '/configuracoes',
        action: () => guardedNavigate('/configuracoes'),
        group: 'navigation',
        keywords: ['settings', 'preferences'],
      },
    ],
    [guardedNavigate]
  );

  const actionItems: CommandItemData[] = useMemo(
    () => [
      {
        id: 'new-sale',
        label: 'Nova Venda',
        icon: Plus,
        shortcut: '⌘N',
        action: () => guardedNavigate('/vendas?new=true'),
        group: 'actions',
        keywords: ['create', 'add', 'nova'],
      },
      {
        id: 'new-client',
        label: 'Novo Cliente',
        icon: Plus,
        action: () => guardedNavigate('/clientes?new=true'),
        group: 'actions',
        keywords: ['create', 'add', 'novo'],
      },
      {
        id: 'search',
        label: 'Busca Global',
        icon: Search,
        shortcut: '⌘/',
        action: () => {},
        group: 'actions',
      },
    ],
    [guardedNavigate]
  );

  const settingsItems: CommandItemData[] = useMemo(
    () => [
      {
        id: 'toggle-theme',
        label: theme === 'dark' ? 'Modo Claro' : 'Modo Escuro',
        icon: theme === 'dark' ? Sun : Moon,
        shortcut: '⌘T',
        action: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
        group: 'settings',
      },
      {
        id: 'toggle-language',
        label: locale === 'pt-BR' ? 'Switch to English' : 'Mudar para Português',
        icon: Globe,
        action: () => setLocale(locale === 'pt-BR' ? 'en' : 'pt-BR'),
        group: 'settings',
        keywords: ['idioma', 'language', 'english', 'português'],
      },
      {
        id: 'shortcuts',
        label: 'Atalhos do Teclado',
        icon: Keyboard,
        shortcut: '⌘?',
        action: () => {},
        group: 'settings',
      },
    ],
    [theme, setTheme, locale, setLocale]
  );

  // A paleta é um atalho para o menu: só oferece o destino que o papel abre de fato.
  const visibleNavigationItems = useMemo(
    () =>
      navigationItems.filter(item => !item.path || canAccessPath(item.path, routeAccess)),
    [navigationItems, routeAccess]
  );

  const allItems = useMemo(
    () => [...visibleNavigationItems, ...actionItems, ...settingsItems],
    [visibleNavigationItems, actionItems, settingsItems]
  );

  const recentIds = getRecent();
  const recentItems = useMemo(
    () =>
      recentIds
        .map(id => allItems.find(item => item.id === id))
        .filter(Boolean) as CommandItemData[],
    [recentIds, allItems]
  );

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder="Digite um comando ou pergunte em linguagem natural… (ex: clientes que falaram em desconto)"
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          {semanticLoading ? (
            <span className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Buscando…
            </span>
          ) : (
            'Nenhum resultado encontrado.'
          )}
        </CommandEmpty>

        {semanticData && semanticData.results.length > 0 && (
          <>
            <CommandGroup
              heading={
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3 text-primary" />
                  Busca Semântica IA
                </span>
              }
            >
              {semanticData.results.slice(0, 5).map(r => {
                const meta = ENTITY_META[r.entity_type as SemanticEntityType];
                const Icon = meta?.icon ?? Search;
                return (
                  <CommandItem
                    key={r.id}
                    onSelect={() => {
                      setOpen(false);
                      if (meta) guardedNavigate(meta.route(r.entity_id));
                    }}
                    className="flex items-start gap-3"
                  >
                    <Icon className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          {meta?.label ?? r.entity_type}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {Math.round(r.similarity * 100)}%
                        </span>
                      </div>
                      <p className="text-sm truncate">{r.content.slice(0, 110)}</p>
                    </div>
                  </CommandItem>
                );
              })}
              <CommandItem
                onSelect={() => {
                  setOpen(false);
                  guardedNavigate('/busca');
                }}
                className="flex items-center gap-3 text-primary"
              >
                <Sparkles className="h-4 w-4" />
                <span>Ver todos os resultados semânticos</span>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
          </>
        )}
        {recentItems.length > 0 && (
          <>
            <CommandGroup heading="Recentes">
              {recentItems.map(item => (
                <CommandItem
                  key={`recent-${item.id}`}
                  onSelect={() => runCommand(item.id, item.action)}
                  className="flex items-center gap-3"
                  keywords={item.keywords}
                >
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <item.icon className="h-4 w-4 text-muted-foreground" />
                  <span>{item.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Navegação">
          {visibleNavigationItems.map(item => (
            <CommandItem
              key={item.id}
              onSelect={() => runCommand(item.id, item.action)}
              className="flex items-center gap-3"
              keywords={item.keywords}
            >
              <item.icon className="h-4 w-4 text-muted-foreground" />
              <span>{item.label}</span>
              {item.shortcut && (
                <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                  {item.shortcut}
                </kbd>
              )}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Ações Rápidas">
          {actionItems.map(item => (
            <CommandItem
              key={item.id}
              onSelect={() => runCommand(item.id, item.action)}
              className="flex items-center gap-3"
              keywords={item.keywords}
            >
              <item.icon className="h-4 w-4 text-primary" />
              <span>{item.label}</span>
              {item.shortcut && (
                <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                  {item.shortcut}
                </kbd>
              )}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Configurações">
          {settingsItems.map(item => (
            <CommandItem
              key={item.id}
              onSelect={() => runCommand(item.id, item.action)}
              className="flex items-center gap-3"
              keywords={item.keywords}
            >
              <item.icon className="h-4 w-4 text-muted-foreground" />
              <span>{item.label}</span>
              {item.shortcut && (
                <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                  {item.shortcut}
                </kbd>
              )}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
