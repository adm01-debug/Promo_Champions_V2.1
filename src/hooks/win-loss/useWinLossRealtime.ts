import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { uniqueChannelTopic } from '@/lib/supabase/realtime';
import { toast } from 'sonner';

export function useWinLossRealtime(opts?: { onNewPattern?: () => void }) {
  const qc = useQueryClient();
  const onNewPatternRef = useRef(opts?.onNewPattern);
  onNewPatternRef.current = opts?.onNewPattern;

  useEffect(() => {
    const channel = supabase
      .channel(uniqueChannelTopic('win-loss-rt'))
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'win_loss_analyses' },
        () => {
          qc.invalidateQueries({ queryKey: ['wl-analyses-filtered'] });
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'win_loss_patterns' },
        payload => {
          qc.invalidateQueries({ queryKey: ['win-loss-patterns'] });
          const p = payload.new as { label?: string } | null;
          const onNewPattern = onNewPatternRef.current;
          toast.success('Novo padrão detectado!', {
            description: p?.label ?? 'Padrão Win/Loss identificado pela IA.',
            action: onNewPattern
              ? { label: 'Ver', onClick: () => onNewPattern() }
              : undefined,
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'win_loss_patterns' },
        () => {
          qc.invalidateQueries({ queryKey: ['win-loss-patterns'] });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'win_loss_insights' },
        () => {
          qc.invalidateQueries({ queryKey: ['win-loss-insights'] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);
}
