import { AlertCircle, Loader2 } from 'lucide-react';
import { useBulkJobSummary, mensagemDeErro } from '@/hooks/engagement/useBulkJobSummary';

interface ResumoDoLoteProps {
  jobId: string;
}

const CAIXAS = [
  { chave: 'total', rotulo: 'Gerados' },
  { chave: 'aprovados', rotulo: 'Aprovados' },
  { chave: 'enviados', rotulo: 'Enviados' },
  { chave: 'pendentes', rotulo: 'Aguardando envio' },
  { chave: 'comErro', rotulo: 'Com erro' },
] as const;

export function ResumoDoLote({ jobId }: ResumoDoLoteProps) {
  const { data, isLoading, error } = useBulkJobSummary(jobId);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-3 pb-3 text-xs text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" /> Carregando resumo…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 px-3 pb-3 text-xs text-destructive">
        <AlertCircle className="h-3 w-3" /> {mensagemDeErro(error)}
      </div>
    );
  }

  if (!data || data.total === 0) {
    return (
      <div className="px-3 pb-3 text-xs text-muted-foreground">
        Este lote ainda não gerou nenhum rascunho.
      </div>
    );
  }

  return (
    <dl className="grid grid-cols-2 gap-2 px-3 pb-3 sm:grid-cols-5">
      {CAIXAS.map(caixa => (
        <div key={caixa.chave} className="rounded-md border bg-muted/30 px-2 py-1.5">
          <dt className="text-[11px] text-muted-foreground">{caixa.rotulo}</dt>
          <dd
            className={
              caixa.chave === 'comErro' && data.comErro > 0
                ? 'text-sm font-semibold text-destructive'
                : 'text-sm font-semibold'
            }
          >
            {data[caixa.chave]}
          </dd>
        </div>
      ))}
    </dl>
  );
}
