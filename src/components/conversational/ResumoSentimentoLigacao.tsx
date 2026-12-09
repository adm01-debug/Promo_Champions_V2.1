import { cn } from '@/lib/utils';
import { useCallSentimentSummary } from '@/hooks/conversational/useSentimentTimeline';
import {
  ROTULO_DO_TOM,
  formatarScore,
  percentualDeJanelas,
  tomDoScore,
  type TomDoSentimento,
} from './resumoSentimento';

const COR_DO_TOM: Record<TomDoSentimento, string> = {
  positivo: 'text-success',
  neutro: 'text-muted-foreground',
  negativo: 'text-destructive',
  sem_dados: 'text-muted-foreground',
};

function Indicador({ titulo, score }: { titulo: string; score: number | null }) {
  const tom = tomDoScore(score);
  return (
    <div className="rounded-lg border bg-muted/20 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {titulo}
      </div>
      <div className={cn('text-sm font-semibold', COR_DO_TOM[tom])}>
        {formatarScore(score)}
        <span className="ml-1.5 text-[10px] font-normal">{ROTULO_DO_TOM[tom]}</span>
      </div>
    </div>
  );
}

export const ResumoSentimentoLigacao = ({ recordingId }: { recordingId: string }) => {
  const { data, isLoading, isError } = useCallSentimentSummary(recordingId);

  if (isLoading) return null;
  if (isError) {
    return (
      <p className="mt-3 text-xs text-destructive">
        Não foi possível carregar o resumo de sentimento.
      </p>
    );
  }
  // Sem janelas analisadas a view não devolve linha: o estado vazio já é
  // coberto pela mensagem "Sem curva ainda" do gráfico.
  if (!data || !data.segments_count) return null;

  return (
    <div className="mt-3 space-y-2" data-testid="resumo-sentimento">
      <div className="grid grid-cols-3 gap-2">
        <Indicador titulo="Geral" score={data.avg_score} />
        <Indicador titulo="Cliente" score={data.avg_score_client} />
        <Indicador titulo="Vendedor" score={data.avg_score_salesperson} />
      </div>
      <p className="text-[11px] text-muted-foreground">
        {data.segments_count} janelas analisadas ·{' '}
        <span className="text-success">
          {percentualDeJanelas(data.positive_count, data.segments_count)}% positivas
        </span>{' '}
        ·{' '}
        <span className="text-destructive">
          {percentualDeJanelas(data.negative_count, data.segments_count)}% negativas
        </span>
      </p>
    </div>
  );
};
