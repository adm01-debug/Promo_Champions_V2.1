import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Brain,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  MessageSquare,
  Zap,
} from 'lucide-react';
import { SentimentTimelineChart } from './SentimentTimelineChart';
import { TalkRatioBar } from './TalkRatioBar';
import { DiarizationTimeline } from './DiarizationTimeline';
import { useCallRecordings } from '@/hooks/conversational/useCallRecordings';
import { useCriticalMoments } from '@/hooks/conversational/useCriticalMoments';
import { useCompetitorMentions } from '@/hooks/conversational/useCompetitorMentions';
import { type DiarizationTurn } from './diarizationHelpers';
import { type Objection } from './meetingSummaryHelpers';
import { type Intent } from './IntentTracker';
import { derivarIntents, formatarInstante } from './intentHelpers';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

// O que dizer em cada tipo de objecao. A categoria vem de
// `objections_summary` (Objection.category); antes a tela repetia a mesma
// recomendacao financeira ("plano trimestral com 12% off") para qualquer
// objecao, inclusive prazo e concorrencia (N006 da auditoria de 05/12).
const RECOMENDACAO_POR_CATEGORIA: Record<Objection['category'], string> = {
  preço:
    'Objeção de preço. Reforce o retorno esperado e a comparação com o custo de não resolver o problema antes de mexer no valor.',
  timing:
    'Objeção de prazo. Combine uma data concreta para retomar e deixe registrado o que precisa acontecer até lá.',
  autoridade:
    'Objeção de autoridade. Peça o nome de quem decide junto e proponha uma conversa com essa pessoa.',
  necessidade:
    'Objeção de necessidade. Volte ao problema que o cliente descreveu e ao custo de continuar assim.',
  concorrência:
    'Objeção de concorrência. Peça o que pesa na escolha e responda só nos pontos em que você ganha.',
  outro: 'Registre a objeção com as palavras do cliente e combine o próximo passo.',
};

interface Props {
  recordingId: string;
}

export const NeuralSentimentTimeline = ({ recordingId }: Props) => {
  const { data: recordings } = useCallRecordings();
  const rec = recordings?.find(r => r.id === recordingId) ?? null;
  const { data: moments } = useCriticalMoments(recordingId);

  const { data: mencoes } = useCompetitorMentions(recordingId);

  const derivedIntents: Intent[] = useMemo(
    () =>
      derivarIntents({
        objections: (rec?.objections_summary as Objection[]) ?? null,
        momentos: moments ?? null,
        mencoes: mencoes ?? null,
      }),
    [rec, moments, mencoes]
  );

  if (!rec) return null;

  return (
    <Card className="glass border-white/5 shadow-2xl overflow-hidden group relative">
      <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.07] transition-opacity pointer-events-none">
        <Brain className="size-48" />
      </div>

      <CardHeader className="pb-6 border-b border-white/5 bg-linear-to-r from-primary/10 via-transparent to-transparent">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-section-title font-black uppercase tracking-widest flex items-center gap-2">
              <Zap className="size-5 text-primary animate-pulse" />
              Neural Sentiment Timeline
            </CardTitle>
            <p className="text-xs text-muted-foreground font-medium">
              Oscilação emocional e detecção de objeções em tempo real
            </p>
          </div>
          <div className="flex gap-2">
            <Badge
              variant="outline"
              className="bg-primary/5 border-primary/20 text-primary font-black text-[10px]"
            >
              AI POWERED
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-8 space-y-8">
        {/* Curva de Sentimento Principal */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
              <TrendingUp className="size-3" />
              Humor Detalhado (Score -1 a +1)
            </h4>
          </div>
          <div className="p-4 rounded-2xl bg-white/2 border border-white/5 shadow-inner">
            <SentimentTimelineChart
              recordingId={recordingId}
              moments={moments ?? []}
              intents={derivedIntents}
              hideTitle
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Talk Ratio & Diarização */}
          <div className="space-y-6">
            <div className="space-y-4">
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2 px-1">
                <MessageSquare className="size-3" />
                Diarização & Talk Ratio
              </h4>
              <div className="p-5 rounded-2xl bg-white/2 border border-white/5 space-y-6">
                <TalkRatioBar
                  seller={rec.talk_ratio_seller}
                  client={rec.talk_ratio_client}
                />
                <DiarizationTimeline
                  turns={rec.diarization as DiarizationTurn[]}
                  totalSeconds={rec.duration_seconds}
                />
              </div>
            </div>
          </div>

          {/* Objeções e Insights Críticos */}
          <div className="space-y-4">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2 px-1">
              <ShieldCheck className="size-3" />
              Marcadores de Objeção
            </h4>
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {derivedIntents.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-white/10 text-center">
                  <p className="text-xs text-muted-foreground italic">
                    Nenhuma objeção crítica mapeada na timeline.
                  </p>
                </div>
              ) : (
                derivedIntents.map((intent, i) => (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    key={i}
                    className={cn(
                      'p-3 rounded-xl border transition-all flex items-start gap-3 group/item relative overflow-hidden shadow-lg',
                      intent.type === 'objection'
                        ? 'bg-warning/5 border-warning/20 hover:bg-warning/10'
                        : 'bg-primary/5 border-primary/20 hover:bg-primary/10'
                    )}
                  >
                    <div
                      className={cn(
                        'absolute top-0 left-0 w-1 h-full',
                        intent.type === 'objection' ? 'bg-warning' : 'bg-primary'
                      )}
                    />

                    <div
                      className={cn(
                        'mt-0.5 size-6 rounded-lg flex items-center justify-center border shrink-0',
                        intent.type === 'objection'
                          ? 'bg-warning/10 border-warning/20 text-warning'
                          : 'bg-primary/10 border-primary/20 text-primary'
                      )}
                    >
                      {intent.type === 'objection' ? (
                        <AlertTriangle className="size-3" />
                      ) : (
                        <Sparkles className="size-3" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-black uppercase tracking-widest truncate group-hover/item:text-primary transition-colors">
                          {intent.label}
                        </span>
                        <span className="text-[9px] font-mono text-muted-foreground bg-white/5 px-1.5 py-0.5 rounded border border-white/5">
                          {formatarInstante(intent.timestamp_sec)}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground italic line-clamp-2 leading-relaxed">
                        "{intent.excerpt}"
                      </p>

                      {intent.type === 'objection' && (
                        <div className="mt-3 p-2 rounded-lg bg-black/40 border border-warning/10 space-y-2">
                          <p className="text-[9px] font-black text-warning uppercase tracking-widest flex items-center gap-1">
                            <Zap className="size-2.5" /> Neural Recommendation
                          </p>
                          <p className="text-[10px] text-white/80 font-medium">
                            {
                              RECOMENDACAO_POR_CATEGORIA[
                                intent.objection_category ?? 'outro'
                              ]
                            }
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
