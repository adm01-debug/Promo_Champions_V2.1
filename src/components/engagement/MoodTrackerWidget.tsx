import React from 'react';
import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Heart, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTodayMood, useSubmitMood } from '@/hooks/engagement/useMoodEntry';
import { format } from 'date-fns';
import { toast } from 'sonner';

const MOODS = [
  {
    emoji: '😡',
    label: 'Péssimo',
    value: 1,
    color: 'bg-destructive/20 hover:bg-destructive/30 border-destructive/30',
  },
  {
    emoji: '😟',
    label: 'Ruim',
    value: 2,
    color: 'bg-streak/20 hover:bg-streak/30 border-streak/30',
  },
  {
    emoji: '😐',
    label: 'Neutro',
    value: 3,
    color: 'bg-muted hover:bg-muted/80 border-border',
  },
  {
    emoji: '😊',
    label: 'Bom',
    value: 4,
    color: 'bg-primary/20 hover:bg-primary/30 border-primary/30',
  },
  {
    emoji: '🤩',
    label: 'Excelente',
    value: 5,
    color: 'bg-success/20 hover:bg-success/30 border-success/30',
  },
];

function MoodTrackerWidgetImpl({ className }: { className?: string }) {
  const { salesperson } = useAuth();
  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const today = format(new Date(), 'yyyy-MM-dd');

  const { data: todayMood, isError, refetch } = useTodayMood(salesperson?.id, today);

  const submitMood = useSubmitMood(salesperson?.id, today);

  const currentMood = todayMood ?? selectedMood;
  const alreadySubmitted = typeof todayMood === 'number' || hasSubmitted;
  // `undefined` = ainda não se sabe (sem vendedor, carregando ou erro): não deixa
  // escolher, mas também não afirma que já está registrado.
  const bloqueado = todayMood === undefined || alreadySubmitted;

  // O AuthContext entrega `salesperson` nulo também enquanto o cadastro carrega,
  // por isso o texto não afirma que o usuário não tem vendedor.
  let aviso: string | null = null;
  if (!salesperson) aviso = 'O check-in precisa do seu cadastro de vendedor.';
  else if (todayMood === undefined) {
    aviso = isError
      ? 'Não foi possível verificar o check-in de hoje.'
      : 'Verificando o check-in de hoje...';
  }

  const handleSelect = useCallback(
    (value: number) => {
      if (bloqueado) return;
      setSelectedMood(value);
      submitMood.mutate(value, {
        onSuccess: () => {
          setHasSubmitted(true);
          toast.success('Humor registrado! 💪');
        },
        // O toast de erro vem do onError global das mutations (App.tsx); aqui só
        // se desfaz a marcação otimista, para não parecer que o humor foi salvo.
        onError: () => setSelectedMood(null),
      });
    },
    [bloqueado, submitMood]
  );

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-section-title text-sm flex items-center gap-2">
          <Heart className="h-4 w-4 text-primary" />
          Como você está hoje?
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className="flex items-center justify-between gap-1.5"
          role="radiogroup"
          aria-label="Selecione seu humor de hoje"
        >
          {MOODS.map(mood => (
            <motion.button
              key={mood.value}
              whileHover={{ scale: bloqueado ? 1 : 1.15 }}
              whileTap={{ scale: bloqueado ? 1 : 0.9 }}
              onClick={() => handleSelect(mood.value)}
              disabled={bloqueado}
              aria-label={`Humor: ${mood.label}`}
              aria-checked={currentMood === mood.value}
              role="radio"
              className={cn(
                'flex flex-col items-center gap-1 p-2 rounded-xl border transition-all flex-1',
                mood.color,
                currentMood === mood.value && 'ring-2 ring-primary shadow-md scale-110',
                bloqueado && currentMood !== mood.value && 'opacity-40'
              )}
            >
              <span className="text-xl sm:text-2xl">{mood.emoji}</span>
              <span className="text-[10px] font-medium text-foreground/70">
                {mood.label}
              </span>
            </motion.button>
          ))}
        </div>

        {aviso && (
          <div role="status" className="mt-3 text-center text-xs text-muted-foreground">
            <p>{aviso}</p>
            {isError && todayMood === undefined && (
              <Button variant="link" size="sm" onClick={() => void refetch()}>
                Tentar de novo
              </Button>
            )}
          </div>
        )}

        <AnimatePresence>
          {alreadySubmitted && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 text-center"
            >
              <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                <Sparkles className="h-3 w-3 text-primary" />
                Registrado! Volte amanhã para novo check-in.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}

export const MoodTrackerWidget = React.memo(MoodTrackerWidgetImpl);
