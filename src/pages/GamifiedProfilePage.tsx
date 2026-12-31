import { Helmet } from 'react-helmet-async';
import { PageTransition } from '@/components/transitions/PageTransition';
import { useAuth } from '@/contexts/AuthContext';
import {
  type GamifiedProfile,
  useGamifiedProfile,
} from '@/hooks/gamification/useGamifiedProfile';
import {
  LEVEL_THRESHOLDS,
  calculateLevelFromXP,
  useSalespersonXP,
} from '@/hooks/gamification/useSalespersonXP';
import { BadgesGallery } from '@/components/competitive/BadgesGallery';
import { LeagueHistoryCard } from '@/components/gamification/LeagueHistoryCard';
import { XPHistoryCompact } from '@/components/gamification/XPHistoryTimeline';
import { EditarMeuPerfilDialog } from '@/components/profile/EditarMeuPerfilDialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Trophy,
  Flame,
  Star,
  Target,
  Swords,
  Heart,
  Crown,
  Award,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function GamifiedProfilePage() {
  // O perfil, o XP e as conquistas sao indexados por salespeople.id. user.id e
  // auth.users.id: sao chaves diferentes (salespeople.auth_user_id liga as
  // duas), e passar a de auth deixava a tela inteira vazia. O vendedor do
  // usuario logado ja vem resolvido por auth_user_id no AuthContext.
  const { salesperson, isLoading: carregandoVendedor } = useAuth();
  const salespersonId = salesperson?.id;
  const { data: profile, isLoading, isError } = useGamifiedProfile(salespersonId);

  if (carregandoVendedor || isLoading)
    return (
      <div className="p-8 animate-pulse space-y-4">
        <div className="h-40 bg-muted rounded-xl" />
        <div className="h-80 bg-muted rounded-xl" />
      </div>
    );

  // Sem vendedor vinculado nao existe perfil gamer de ninguem para mostrar —
  // e o perfil em branco diria "voce nao tem nada", que e outra coisa. Aqui o
  // motivo e a conta, nao a falta de progresso.
  if (!salespersonId)
    return (
      <>
        <Helmet>
          <title>Perfil Gamer | Promo Champions</title>
        </Helmet>
        <PageTransition>
          <div className="p-6 lg:p-8">
            <Card className="glass border-border/40">
              <CardHeader>
                <CardTitle className="text-section-title flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-primary" />
                  Perfil Gamer
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
                <Target className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-medium">
                  Sua conta não está ligada a um vendedor
                </p>
                <p className="text-xs text-muted-foreground max-w-sm">
                  Ranking, sequência, liga, XP e conquistas são calculados por vendedor.
                  Peça ao administrador para vincular seu acesso a um cadastro de
                  vendedor.
                </p>
              </CardContent>
            </Card>
          </div>
        </PageTransition>
      </>
    );

  if (isError)
    return (
      <p role="alert" className="p-8 text-sm text-destructive">
        Não foi possível carregar o perfil gamer. Recarregue a página.
      </p>
    );

  return (
    <>
      <Helmet>
        <title>Perfil Gamer | Promo Champions</title>
      </Helmet>
      <PageTransition>
        <div className="space-y-6 p-6 lg:p-8">
          {/* Hero Header */}
          <ProfileHero profile={profile} salespersonId={salespersonId} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Stats Sidebar */}
            <div className="space-y-6">
              <Card className="glass border-border/40 overflow-hidden group">
                <CardHeader className="pb-2 border-b border-border/30 bg-muted/20">
                  <CardTitle className="text-section-title text-sm flex items-center gap-2">
                    <Target className="h-4 w-4 text-primary" />
                    Atributos de Combate
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                  {[
                    {
                      label: 'Volume de Vendas',
                      value: `R$ ${(profile?.totalSales || 0) / 1000}k`,
                      icon: Award,
                      color: 'text-primary',
                    },
                    {
                      label: 'Taxa de Win (H2H)',
                      value: `${profile?.h2hWins} - ${profile?.h2hLosses}`,
                      icon: Swords,
                      color: 'text-status-error',
                    },
                    {
                      label: 'Kudos Recebidos',
                      value: profile?.kudosReceived,
                      icon: Heart,
                      color: 'text-pink-500',
                    },
                    {
                      label: 'Maior Streak',
                      value: `${profile?.longestStreak} dias`,
                      icon: Flame,
                      color: 'text-orange-500',
                    },
                  ].map((stat, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 rounded-xl bg-card/50 border border-border/30 group-hover:border-primary/20 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn('p-2 rounded-lg bg-muted/50', stat.color)}>
                          <stat.icon className="h-4 w-4" />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground">
                          {stat.label}
                        </span>
                      </div>
                      <span className="text-sm font-bold">{stat.value}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* O hero mostra o total de XP; aqui fica de onde vieram os
                  ultimos pontos, no formato curto de 5 linhas. */}
              <Card className="glass border-border/40">
                <CardHeader className="pb-2 border-b border-border/30 bg-muted/20">
                  <CardTitle className="text-section-title text-sm flex items-center gap-2">
                    <Zap className="h-4 w-4 text-xp" />
                    Últimos XP
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3">
                  <XPHistoryCompact salespersonId={salespersonId} />
                </CardContent>
              </Card>

              <LeagueHistoryCard />

              <Card className="glass border-border/40 bg-linear-to-br from-coins/10 to-transparent">
                <CardHeader>
                  <CardTitle className="text-section-title text-sm flex items-center gap-2">
                    <Award className="h-4 w-4 text-coins" />
                    Elite Showcase
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center gap-4">
                  {[...Array(3)].map((_, i) => (
                    <div
                      key={i}
                      className="h-16 w-16 rounded-2xl border-2 border-dashed border-coins/30 flex items-center justify-center bg-coins/5 group cursor-pointer hover:border-coins/60 transition-all"
                    >
                      <Plus className="h-6 w-6 text-coins/40 group-hover:scale-110 transition-transform" />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Main Content: Badges */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="h-6 w-6 text-primary" />
                  <h2 className="text-section-title gradient-text">
                    Galeria de Conquistas
                  </h2>
                </div>
                <Badge variant="outline" className="glass border-primary/30 text-primary">
                  {profile?.badgeCount} Desbloqueadas
                </Badge>
              </div>

              <BadgesGallery salespersonId={salespersonId} />
            </div>
          </div>
        </div>
      </PageTransition>
    </>
  );
}

function Plus({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  );
}
function ProfileHero({
  profile,
  salespersonId,
}: {
  profile: GamifiedProfile | null | undefined;
  salespersonId?: string;
}) {
  const { data: registroXP } = useSalespersonXP(salespersonId);
  const totalXP = registroXP?.total_xp ?? profile?.totalXp ?? 0;
  const faixa = calculateLevelFromXP(totalXP);
  const isMaxLevel = faixa.level >= LEVEL_THRESHOLDS.length;
  const nivel = registroXP?.current_level ?? faixa.level;
  return (
    <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-primary/20 via-accent/10 to-primary/5 border border-primary/20 p-8 shadow-2xl">
      <div className="absolute top-0 right-0 p-8 opacity-10">
        <Crown className="h-40 w-40 text-primary rotate-12" />
      </div>

      <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
        <div className="relative">
          <Avatar className="h-32 w-32 border-4 border-primary shadow-xl shadow-primary/20 ring-4 ring-primary/10">
            <AvatarImage src={profile?.avatar_url || undefined} />
            <AvatarFallback className="text-4xl font-bold bg-primary/20">
              {profile?.name?.[0]}
            </AvatarFallback>
          </Avatar>
          <div className="absolute -bottom-2 -right-2 bg-linear-to-br from-rank-gold to-coins p-2 rounded-xl shadow-lg border border-white/20">
            <Trophy className="h-6 w-6 text-primary-foreground" />
          </div>
        </div>

        <div className="flex-1 text-center md:text-left space-y-2">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
            <h1 className="text-page-title gradient-text">{profile?.name}</h1>
            <Badge
              variant="outline"
              className="bg-primary/20 text-primary border-primary/30 font-bold uppercase tracking-widest px-3"
            >
              LVL {nivel}
            </Badge>
            <EditarMeuPerfilDialog
              nomeAtual={profile?.name ?? ''}
              avatarAtual={profile?.avatar_url ?? null}
            />
          </div>
          <p className="text-muted-foreground font-medium flex items-center justify-center md:justify-start gap-2">
            <Crown className="h-4 w-4 text-rank-gold" />
            {profile?.role || 'Vendedor Elite'} • {profile?.league || 'Sem liga'}
          </p>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 pt-2">
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 text-accent animate-pulse" />
              <span className="text-xl font-bold font-display">{totalXP} XP</span>
            </div>
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-status-error" />
              <span className="text-xl font-bold font-display">
                {profile?.currentStreak}d Streak
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-rank-gold" />
              <span className="text-xl font-bold font-display">
                Rank #{profile?.rank}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 relative z-10 max-w-2xl">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-muted-foreground font-semibold">
            {isMaxLevel ? 'Nível máximo' : 'Próximo Nível'}
          </span>
          {!isMaxLevel && (
            <span className="text-primary font-bold">
              {faixa.xpInLevel} / {faixa.xpToNext} XP
            </span>
          )}
        </div>
        <Progress value={faixa.progress} className="h-3 bg-primary/10" />
      </div>
    </div>
  );
}
