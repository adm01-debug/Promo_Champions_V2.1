import React, { FC } from 'react';
import { motion } from 'framer-motion';
import { Shield, TrendingUp, TrendingDown, LogIn } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useUserRoles } from '@/hooks/useUserRoles';
import { GerenciarLigas } from './GerenciarLigas';
import {
  useLeagues,
  useLeagueEnrollment,
  useJoinLeague,
  LEAGUE_CONFIG,
  LeagueTier,
} from '@/hooks/gamification/useLeagues';

interface LeagueSystemProps {
  className?: string;
}

const LEAGUE_ORDER: LeagueTier[] = ['legendary', 'diamond', 'gold', 'silver', 'bronze'];

const LeagueSystemComponent: FC<LeagueSystemProps> = ({ className }) => {
  const { data, isLoading, isError } = useLeagues();
  // useLeagues lista todos os vendedores ativos; só quem tem linha em league_members
  // (league_id NOT NULL) está de fato numa liga. Os demais não podem aparecer como "Bronze".
  const members = data?.filter(m => m.league_id !== null);
  const enrollment = useLeagueEnrollment();
  const joinLeague = useJoinLeague();
  const { isAdminOrManager } = useUserRoles();
  const salespersonId = enrollment.data?.salespersonId ?? null;
  const starterLeagueId = enrollment.data?.starterLeagueId ?? null;
  const isMember =
    !!salespersonId && !!members?.some(m => m.salesperson_id === salespersonId);

  const handleJoin = () => {
    if (!salespersonId || !starterLeagueId) return;
    joinLeague.mutate(
      { salespersonId, leagueId: starterLeagueId },
      {
        onSuccess: () => toast.success('Você entrou na liga!'),
        onError: err =>
          toast.error('Não foi possível entrar na liga', {
            description: err instanceof Error ? err.message : undefined,
          }),
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-20 rounded-xl bg-muted/30 animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <p className={cn('text-sm text-destructive text-center py-6', className)}>
        Não foi possível carregar as ligas. Tente novamente mais tarde.
      </p>
    );
  }

  const groupedByLeague = LEAGUE_ORDER.reduce(
    (acc, league) => {
      acc[league] = members?.filter(m => m.league === league) || [];
      return acc;
    },
    {} as Record<LeagueTier, typeof members>
  );

  return (
    <div className={cn('space-y-4', className)}>
      <Card className="border-none shadow-lg overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-section-title flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-linear-to-br from-accent to-info flex items-center justify-center">
              <Shield className="h-4 w-4 text-primary-foreground" />
            </div>
            Sistema de Ligas
            <Badge variant="outline" className="text-xs ml-auto">
              Promoção/Rebaixamento toda segunda às 00:00
            </Badge>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* League progression visual */}
          <div className="flex items-center gap-2 justify-center py-2">
            {LEAGUE_ORDER.slice()
              .reverse()
              .map((league, i) => {
                const config = LEAGUE_CONFIG[league];
                const count = groupedByLeague[league]?.length || 0;
                return (
                  <div key={league} className="flex flex-col items-center gap-1">
                    {i > 0 && <div className="hidden" />}
                    <div
                      className={cn(
                        'h-10 w-10 rounded-xl flex items-center justify-center bg-linear-to-br text-primary-foreground shadow-md text-lg',
                        config.color
                      )}
                    >
                      {config.emoji}
                    </div>
                    <span className="text-[10px] font-semibold text-muted-foreground">
                      {config.label}
                    </span>
                    <Badge variant="outline" className="text-[9px] h-4 px-1">
                      {count}
                    </Badge>
                  </div>
                );
              })}
          </div>

          {/* League groups */}
          {LEAGUE_ORDER.map(league => {
            const config = LEAGUE_CONFIG[league];
            const leagueMembers = groupedByLeague[league] || [];
            if (leagueMembers.length === 0) return null;

            const nextLeagueIdx = LEAGUE_ORDER.indexOf(league) - 1;
            const nextLeague = nextLeagueIdx >= 0 ? LEAGUE_ORDER[nextLeagueIdx] : null;
            const nextMinPoints = nextLeague ? LEAGUE_CONFIG[nextLeague].minPoints : null;

            return (
              <div key={league} className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm">{config.emoji}</span>
                  <h3 className="text-sm font-bold text-foreground">
                    Liga {config.label}
                  </h3>
                  <div
                    className={cn(
                      'h-0.5 flex-1 rounded bg-linear-to-r',
                      config.color,
                      'opacity-30'
                    )}
                  />
                </div>

                {leagueMembers.map((member, i) => (
                  <motion.div
                    key={member.salesperson_id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-muted/20 border border-border/20 hover:bg-muted/30 transition-colors"
                  >
                    <span className="text-xs font-bold text-muted-foreground w-5 text-center">
                      {i + 1}
                    </span>
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={member.avatar_url || undefined} />
                      <AvatarFallback className="text-[10px] font-bold bg-primary/10 text-primary">
                        {member.name
                          .split(' ')
                          .map(n => n[0])
                          .join('')
                          .slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-medium truncate text-foreground">
                          {member.name}
                        </span>
                        {member.promoted_at && (
                          <TrendingUp className="h-3 w-3 text-success shrink-0" />
                        )}
                        {member.demoted_at && (
                          <TrendingDown className="h-3 w-3 text-destructive shrink-0" />
                        )}
                      </div>
                      {nextMinPoints && (
                        <Progress
                          value={Math.min((member.points / nextMinPoints) * 100, 100)}
                          className="h-1 mt-1"
                        />
                      )}
                    </div>

                    <span className="text-xs font-bold text-primary">
                      {member.points} pts
                    </span>
                  </motion.div>
                ))}
              </div>
            );
          })}

          {!members?.length && (
            <div className="text-center py-6">
              <Shield className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
              <p className="text-sm text-muted-foreground">
                Nenhum vendedor participa de uma liga ainda
              </p>
            </div>
          )}

          {!isMember && salespersonId && (
            <div className="text-center space-y-2">
              {starterLeagueId ? (
                <Button
                  size="sm"
                  className="gap-2"
                  variant="outline"
                  onClick={handleJoin}
                  disabled={joinLeague.isPending}
                >
                  <LogIn className="h-4 w-4" />
                  {joinLeague.isPending ? 'Entrando...' : 'Entrar na Liga'}
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Nenhuma liga cadastrada ainda. A inscrição fica disponível quando um
                  administrador cadastrar as ligas.
                </p>
              )}
            </div>
          )}

          {enrollment.isError && (
            <p className="text-xs text-destructive text-center">
              Não foi possível verificar sua inscrição em ligas.
            </p>
          )}
        </CardContent>
      </Card>

      {isAdminOrManager && <GerenciarLigas />}
    </div>
  );
};

export const LeagueSystem = React.memo(LeagueSystemComponent);
