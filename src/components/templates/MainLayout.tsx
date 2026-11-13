// MainLayout - primary layout wrapper (performance-optimized)
import { useRef, lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import { SmartSkeleton } from '@/components/skeletons/SmartSkeleton';
import { SearchTrigger } from '@/components/atoms/SearchTrigger';
import { ThemeToggle } from '@/components/atoms/ThemeToggle';
import { Sparkles } from 'lucide-react';
import { MobilePageHeader } from '@/components/mobile/MobilePageHeader';
import { useMobileNavigation } from '@/hooks/useMobileNavigation';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { SkipLinks } from '@/components/accessibility/SkipLinks';
import { FocusModeBreakReminder } from '@/components/focus/FocusModeToggle';
import { DesktopTopBar } from '@/components/organisms/DesktopTopBar';
import { ErrorBoundary } from '@/components/errors/ErrorBoundary';
import { DevOnly } from '@/components/auth/DevOnly';
import { ScrollToTop } from '@/components/ui/ScrollToTop';
import { cn } from '@/lib/utils';
import type { GlobalSearchHandle } from '@/components/molecules/GlobalSearch';
import { useLocation } from 'react-router-dom';
import { useScrollRestoration } from '@/hooks/useScrollRestoration';
import { NavigationGuardBridge } from '@/components/navigation/NavigationGuard';
import { useVoiceNavigation } from '@/hooks/useVoiceNavigation';
import { useFeatureGate } from '@/hooks/useFeatureFlags';
import { CyberArenaBackground } from '@/components/effects/CyberArenaBackground';

// Lazy load non-critical components
const GlobalSearch = lazy(() =>
  import('@/components/molecules/GlobalSearch').then(m => ({ default: m.GlobalSearch }))
);
const RoleAwareSidebar = lazy(() =>
  import('@/components/organisms/RoleAwareSidebar').then(m => ({
    default: m.RoleAwareSidebar,
  }))
);
const LayoutRealtimeEffects = lazy(() =>
  import('@/components/organisms/LayoutRealtimeEffects').then(m => ({
    default: m.LayoutRealtimeEffects,
  }))
);
const CelebrationOverlayProvider = lazy(() =>
  import('@/components/gamification/CelebrationOverlayProvider').then(m => ({
    default: m.CelebrationOverlayProvider,
  }))
);
const MobileNavigation = lazy(() =>
  import('@/components/mobile/MobileNavigation').then(m => ({
    default: m.MobileNavigation,
  }))
);
const PersonalAssistantDrawer = lazy(() =>
  import('@/components/assistant/PersonalAssistantDrawer').then(m => ({
    default: m.PersonalAssistantDrawer,
  }))
);

const RouteTracker = lazy(() =>
  import('@/components/analytics/RouteTracker').then(m => ({ default: m.RouteTracker }))
);

const PerformanceMonitor = lazy(() =>
  import('@/components/admin/PerformanceMonitor').then(m => ({
    default: m.PerformanceMonitor,
  }))
);
const SemanticSearchMount = lazy(() =>
  import('@/components/semantic/SemanticSearchMount').then(m => ({
    default: m.SemanticSearchMount,
  }))
);

interface MainLayoutProps {
  children: React.ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  useVoiceNavigation(); // Enable futuristic voice control
  const isMobile = useIsMobile();
  const searchRef = useRef<GlobalSearchHandle | null>(null);
  const { currentPageInfo } = useMobileNavigation();
  const location = useLocation();
  const aiCopilotEnabled = useFeatureGate('ai_copilot');

  const smartSkeleton = useMemo(() => <SmartSkeleton />, []);

  // Scroll: POP restaura posição salva; PUSH/REPLACE sobe ao topo
  useScrollRestoration();

  // A11y: anuncia a troca de rota e leva o foco ao conteúdo (leitores de tela)
  const [routeAnnouncement, setRouteAnnouncement] = useState('');
  useEffect(() => {
    const main = document.getElementById('main-content');
    main?.focus({ preventScroll: true });
    // currentPageInfo vem do mapa de rotas (determinístico) — document.title
    // ainda seria o da página anterior neste ponto do render.
    const pageTitle = currentPageInfo.title ?? document.title.split('|')[0]?.trim() ?? '';
    setRouteAnnouncement(`Você está em ${pageTitle}`);
  }, [location.pathname, currentPageInfo.title]);

  // Dynamic Title Sync for excellence
  useEffect(() => {
    const baseTitle = 'Promo Champions';
    const pageTitle = currentPageInfo.title;
    const pageSubtitle = currentPageInfo.subtitle;

    if (pageTitle && pageTitle !== baseTitle) {
      document.title = `${pageTitle}${pageSubtitle ? ` | ${pageSubtitle}` : ''} | ${baseTitle}`;
    } else {
      document.title = baseTitle;
    }
  }, [currentPageInfo]);

  const sidebarFallback = (
    <nav
      id="main-navigation"
      className="hidden md:block"
      aria-label="Navegação principal"
    >
      <div className="w-72 min-h-screen border-r border-border bg-sidebar px-4 pt-6">
        <div className="space-y-3 pt-14">
          {Array.from({ length: 7 }).map((_, index) => (
            <div key={index} className="h-10 rounded-xl bg-muted/70 animate-pulse" />
          ))}
        </div>
      </div>
    </nav>
  );

  return (
    <SidebarProvider>
      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <LayoutRealtimeEffects />
        </Suspense>
      </ErrorBoundary>

      <Suspense fallback={null}>
        <RouteTracker />
      </Suspense>

      <NavigationGuardBridge />
      <SkipLinks />
      <div aria-live="polite" role="status" className="sr-only">
        {routeAnnouncement}
      </div>
      <CyberArenaBackground />
      <div className="min-h-screen flex w-full bg-background/50">
        <ErrorBoundary fallback={sidebarFallback}>
          <Suspense fallback={sidebarFallback}>
            <nav
              id="main-navigation"
              className="hidden md:block"
              aria-label="Navegação principal"
            >
              <RoleAwareSidebar />
            </nav>
          </Suspense>
        </ErrorBoundary>

        <main
          id="main-content"
          tabIndex={-1}
          className={cn(
            'flex-1 relative flex flex-col bg-background/40 backdrop-blur-[2px]',
            isMobile && 'pb-[calc(5rem+env(safe-area-inset-bottom,0px))]'
          )}
          role="main"
          aria-label="Conteúdo principal"
        >
          {/* Mobile Header */}
          <MobilePageHeader
            title={currentPageInfo.title}
            subtitle={currentPageInfo.subtitle}
            rightAction={
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() =>
                    window.dispatchEvent(new CustomEvent('semantic-search:open'))
                  }
                  className="h-10 w-10 flex items-center justify-center rounded-full bg-primary/10 text-primary border border-primary/20 active:scale-90 transition-all touch-none"
                  aria-label="Busca IA"
                >
                  <Sparkles className="h-5 w-5" />
                </button>
                <SearchTrigger onClick={() => searchRef.current?.open()} />
                <ThemeToggle />
              </div>
            }
          />

          {/* Desktop Top Bar — clean, grouped */}
          <DesktopTopBar searchRef={searchRef} />

          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <GlobalSearch ref={searchRef} />
            </Suspense>
          </ErrorBoundary>

          {/* Main content area */}
          <div className="flex-1">{children}</div>
        </main>

        <Suspense fallback={null}>
          <MobileNavigation />
        </Suspense>

        <Suspense fallback={null}>
          <CelebrationOverlayProvider />
        </Suspense>

        <FocusModeBreakReminder />

        {aiCopilotEnabled && (
          <Suspense fallback={null}>
            <PersonalAssistantDrawer />
          </Suspense>
        )}

        <ScrollToTop />

        <DevOnly>
          <Suspense fallback={smartSkeleton}>
            <PerformanceMonitor />
          </Suspense>
        </DevOnly>

        <Suspense fallback={smartSkeleton}>
          <SemanticSearchMount />
        </Suspense>
      </div>
    </SidebarProvider>
  );
}
