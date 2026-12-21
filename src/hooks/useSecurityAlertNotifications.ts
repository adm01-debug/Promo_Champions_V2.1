import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { uniqueChannelTopic } from '@/lib/supabase/realtime';
import { useToast } from '@/hooks/use-toast';
import { useUserRoles } from '@/hooks/useUserRoles';
import { useSecurityAlertSoundSettings } from '@/hooks/useSecurityAlertSoundSettings';
import { sendLocalPushNotification } from '@/hooks/usePushPreferences';

export function useSecurityAlertNotifications() {
  const { toast } = useToast();
  const { isAdmin, isManager } = useUserRoles();
  const { playSound } = useSecurityAlertSoundSettings();

  useEffect(() => {
    // Only subscribe if user is admin or manager
    if (!isAdmin && !isManager) return;

    const channel = supabase
      .channel(uniqueChannelTopic('security-alerts-realtime'))
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'security_alert_history',
        },
        payload => {
          const newAlert = payload.new as {
            access_count: number;
            threshold_used: number;
            time_window_hours: number;
          };

          toast({
            title: '🛡️ Alerta de Segurança',
            description: `Detectado pico de ${newAlert.access_count} acessos negados (threshold: ${newAlert.threshold_used}) nas últimas ${newAlert.time_window_hours}h`,
            variant: 'destructive',
            duration: 10000,
          });

          // Play customizable alert sound
          playSound();

          // Push do navegador: o gate aplica categoria + horário de silêncio,
          // a mesma regra que a edge function usa no envio pelo servidor.
          sendLocalPushNotification('security', 'Alerta de Segurança', {
            body: `Pico de ${newAlert.access_count} acessos negados detectado`,
            icon: '/favicon.ico',
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin, isManager, toast, playSound]);
}
