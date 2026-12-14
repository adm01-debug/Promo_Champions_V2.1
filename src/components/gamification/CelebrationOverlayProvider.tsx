import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { uniqueChannelTopic } from '@/lib/supabase/realtime';
import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  calculateLevelFromXP,
  getLevelInfo,
} from '@/hooks/gamification/useSalespersonXP';
import { useLevelUpCelebration } from '@/hooks/gamification/useLevelUpCelebration';
import { LevelUpOverlay, StreakMilestoneOverlay } from './LevelUpOverlay';
import {
  decidirGanhoDeXP,
  decidirLevelUp,
  decidirMarcoDeStreak,
} from './decidirCelebracao';
import { useXPToast } from './XPToast';
import { VictoryOverlay } from './VictoryOverlay';
import { useAuth } from '@/contexts/AuthContext';

interface LevelUpData {
  salespersonId: string;
  salespersonName: string;
  level: number;
  levelTitle: string;
  levelEmoji: string;
}

interface StreakData {
  salespersonId: string;
  salespersonName: string;
  streakDays: number;
  milestoneTitle?: string;
  milestoneIcon?: string;
  xpReward?: number;
}

interface VictoryData {
  salespersonId: string;
  salespersonName: string;
  title: string;
  description: string;
  eventType: 'sale' | 'achievement' | 'streak' | 'level_up';
  value?: number;
}

// A tabela de marcos virou MARCOS_DE_STREAK em ./decidirCelebracao. Aqui ela
// estava declarada com `_` de "não usada" — e de fato nada a usava, porque o
// provider nunca assinou `sales_streaks`. O StreakMilestoneOverlay e o
// triggerStreakMilestone existiam sem nenhum caminho que os acionasse.

export function CelebrationOverlayProvider() {
  const { salesperson } = useAuth();
  const { triggerLevelUp, triggerStreakMilestone } = useLevelUpCelebration();
  const xpToast = useXPToast();
  const salespersonNamesRef = useRef<Map<string, string>>(new Map());

  // Overlay state
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [levelUpData, setLevelUpData] = useState<LevelUpData | null>(null);
  const [showStreak, setShowStreak] = useState(false);
  const [streakData, setStreakData] = useState<StreakData | null>(null);
  const [showVictory, setShowVictory] = useState(false);
  const [victoryData, setVictoryData] = useState<VictoryData | null>(null);

  // Queue for celebrations
  const celebrationQueueRef = useRef<
    Array<
      | { type: 'levelUp'; data: LevelUpData }
      | { type: 'streak'; data: StreakData }
      | { type: 'victory'; data: VictoryData }
    >
  >([]);
  const isShowingRef = useRef(false);

  const processQueue = useCallback(() => {
    if (isShowingRef.current || celebrationQueueRef.current.length === 0) return;

    const next = celebrationQueueRef.current.shift();
    if (!next) return;

    isShowingRef.current = true;

    if (next.type === 'levelUp') {
      const data = next.data as LevelUpData;
      setLevelUpData(data);
      setShowLevelUp(true);
      triggerLevelUp({
        salespersonId: data.salespersonId,
        salespersonName: data.salespersonName,
        newLevel: data.level,
        levelTitle: data.levelTitle,
        levelEmoji: data.levelEmoji,
      });
    } else if (next.type === 'streak') {
      const data = next.data as StreakData;
      setStreakData(data);
      setShowStreak(true);
      triggerStreakMilestone({
        salespersonId: data.salespersonId,
        salespersonName: data.salespersonName,
        streakDays: data.streakDays,
      });
    } else if (next.type === 'victory') {
      const data = next.data as VictoryData;
      setVictoryData(data);
      setShowVictory(true);
    }
  }, [triggerLevelUp, triggerStreakMilestone]);

  const handleComplete = useCallback(() => {
    setShowLevelUp(false);
    setShowStreak(false);
    setShowVictory(false);
    setLevelUpData(null);
    setStreakData(null);
    setVictoryData(null);
    isShowingRef.current = false;
    setTimeout(() => processQueue(), 500);
  }, [processQueue]);

  useEffect(() => {
    const loadSalespersonNames = async () => {
      const { data, error } = await supabase
        .from('salespeople')
        .select('id, name')
        .eq('is_active', true);
      // error descartado aqui fazia o overlay de level-up/streak de um colega
      // mostrar o nome do próprio usuário (fallback), sem nenhum aviso da
      // falha de leitura. Não há tela dedicada para isto (cache em memória),
      // então registra no console em vez de preencher o mapa com dado velho.
      if (error) {
        console.error('Erro ao carregar nomes de vendedores para celebração:', error);
        return;
      }
      if (data) data.forEach(sp => salespersonNamesRef.current.set(sp.id, sp.name));
    };
    loadSalespersonNames();

    // Subscribe to victory_feed for current user
    let victoryChannel: RealtimeChannel | undefined;
    if (salesperson?.id) {
      victoryChannel = supabase
        .channel(uniqueChannelTopic('victory-celebrations'))
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'victory_feed',
            filter: `salesperson_id=eq.${salesperson.id}`,
          },
          payload => {
            const newItem = payload.new;
            celebrationQueueRef.current.push({
              type: 'victory',
              data: {
                salespersonId: salesperson.id,
                salespersonName: salesperson.name || 'Vendedor',
                title: newItem.title,
                description: newItem.description,
                eventType: newItem.event_type,
                value: newItem.value,
              },
            });
            processQueue();
          }
        )
        .subscribe();
    }

    // Subscribe to XP changes
    //
    // Dois consertos aqui:
    //
    //  • `filter` por salesperson_id. Sem ele o canal recebia o UPDATE de XP de
    //    TODOS os vendedores, e o overlay de level-up em tela cheia aparecia
    //    para o vendedor com o nome do colega.
    //  • a decisão saiu para `decidirLevelUp`, que FALHA FECHADA. O código
    //    anterior fazia `calculateLevelFromXP(oldRecord.total_xp ?? 0)`, e como
    //    `salesperson_xp` tinha REPLICA IDENTITY default o Realtime manda só a
    //    PK em `payload.old` — `total_xp` vinha undefined, o `?? 0` dizia
    //    "estava no nível 1" e o overlay disparava a cada ganho de XP.
    //    A migration 20261202160000 passa a tabela para FULL; a decisão nova
    //    não celebra quando o valor antigo falta, então a tela fica certa
    //    mesmo antes de a migration ser aplicada.
    let xpChannel: RealtimeChannel | undefined;
    let streakChannel: RealtimeChannel | undefined;
    if (salesperson?.id) {
      xpChannel = supabase
        .channel(uniqueChannelTopic('xp-celebrations-overlay'))
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'salesperson_xp',
            filter: `salesperson_id=eq.${salesperson.id}`,
          },
          payload => {
            const ganho = decidirGanhoDeXP(
              payload.old as { total_xp?: number; salesperson_id?: string } | null,
              payload.new as { total_xp?: number; salesperson_id?: string } | null
            );
            if (ganho) xpToast?.showXP(ganho.xp, 'XP creditado');
            const subida = decidirLevelUp(
              payload.old as { total_xp?: number; salesperson_id?: string } | null,
              payload.new as { total_xp?: number; salesperson_id?: string } | null,
              xp => calculateLevelFromXP(xp).level
            );
            if (!subida) return;
            const levelInfo = getLevelInfo(subida.nivel);
            celebrationQueueRef.current.push({
              type: 'levelUp',
              data: {
                salespersonId: subida.salespersonId,
                salespersonName:
                  salespersonNamesRef.current.get(subida.salespersonId) ||
                  salesperson.name ||
                  'Vendedor',
                level: subida.nivel,
                levelTitle: levelInfo.title,
                levelEmoji: levelInfo.emoji,
              },
            });
            processQueue();
          }
        )
        .subscribe();

      // Marco de sequência: o overlay e o trigger já existiam no repositório e
      // não tinham quem os acionasse — faltava justamente esta assinatura.
      streakChannel = supabase
        .channel(uniqueChannelTopic('streak-celebrations-overlay'))
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'sales_streaks',
            filter: `salesperson_id=eq.${salesperson.id}`,
          },
          payload => {
            const cruzou = decidirMarcoDeStreak(
              payload.old as { current_streak?: number; salesperson_id?: string } | null,
              payload.new as { current_streak?: number; salesperson_id?: string } | null
            );
            if (!cruzou) return;
            celebrationQueueRef.current.push({
              type: 'streak',
              data: {
                salespersonId: cruzou.salespersonId,
                salespersonName:
                  salespersonNamesRef.current.get(cruzou.salespersonId) ||
                  salesperson.name ||
                  'Vendedor',
                streakDays: cruzou.dias,
                milestoneTitle: cruzou.marco.titulo,
                milestoneIcon: cruzou.marco.icone,
                xpReward: cruzou.marco.xp,
              },
            });
            processQueue();
          }
        )
        .subscribe();
    }

    return () => {
      if (victoryChannel) supabase.removeChannel(victoryChannel);
      if (xpChannel) supabase.removeChannel(xpChannel);
      if (streakChannel) supabase.removeChannel(streakChannel);
    };
  }, [salesperson?.id, salesperson?.name, processQueue, xpToast]);

  return (
    <>
      <LevelUpOverlay
        isVisible={showLevelUp}
        level={levelUpData?.level || 1}
        levelTitle={levelUpData?.levelTitle || ''}
        levelEmoji={levelUpData?.levelEmoji || '🌟'}
        salespersonName={levelUpData?.salespersonName || ''}
        onComplete={handleComplete}
      />
      <StreakMilestoneOverlay
        isVisible={showStreak}
        streakDays={streakData?.streakDays || 0}
        salespersonName={streakData?.salespersonName || ''}
        milestoneTitle={streakData?.milestoneTitle}
        milestoneIcon={streakData?.milestoneIcon}
        xpReward={streakData?.xpReward}
        onComplete={handleComplete}
      />
      <VictoryOverlay
        isVisible={showVictory}
        title={victoryData?.title || ''}
        description={victoryData?.description || ''}
        eventType={victoryData?.eventType || 'achievement'}
        value={victoryData?.value}
        salespersonName={victoryData?.salespersonName || ''}
        onComplete={handleComplete}
      />
    </>
  );
}
