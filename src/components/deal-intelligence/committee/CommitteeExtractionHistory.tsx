import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ChevronDown, Mic, Sparkles } from 'lucide-react';
import {
  useCommitteeExtractionRuns,
  type CommitteeExtractionRun,
} from '@/hooks/deal-intelligence/useCommitteeCoverage';
import { dmuRoleLabel, type DMURole } from '../committeeHelpers';

interface Props {
  saleId: string;
}

/** Stakeholder como a IA devolveu em raw_output.stakeholders. */
interface StakeholderBruto {
  name?: string;
  job_title?: string | null;
  dmu_role?: DMURole;
  confidence?: number;
  evidence_quote?: string | null;
}

const plural = (n: number, singular: string, plural_: string) =>
  `${n} ${n === 1 ? singular : plural_}`;

const stakeholdersDaSaida = (raw: unknown): StakeholderBruto[] => {
  if (!raw || typeof raw !== 'object') return [];
  const lista = (raw as { stakeholders?: unknown }).stakeholders;
  return Array.isArray(lista) ? (lista as StakeholderBruto[]) : [];
};

function LinhaDeExtracao({ run }: { run: CommitteeExtractionRun }) {
  const [aberto, setAberto] = useState(false);
  const stakeholders = stakeholdersDaSaida(run.raw_output);

  return (
    <div className="rounded-md border border-border/50 p-2.5 space-y-1.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium truncate flex items-center gap-1.5">
            <Mic className="h-3 w-3 shrink-0 text-muted-foreground" />
            <span className="truncate">
              {run.call_recordings?.title ?? 'Gravação não disponível'}
            </span>
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {new Date(run.created_at).toLocaleString('pt-BR')}
          </p>
        </div>
        <Badge variant="outline" className="text-[10px] shrink-0">
          {Math.round((Number(run.confidence) || 0) * 100)}% de confiança
        </Badge>
      </div>

      <div className="flex flex-wrap gap-1.5 text-[10px]">
        <Badge variant="secondary" className="text-[10px]">
          {plural(run.extracted_count, 'extraído', 'extraídos')}
        </Badge>
        <Badge variant="secondary" className="text-[10px]">
          {plural(run.created_count, 'novo', 'novos')}
        </Badge>
        <Badge variant="secondary" className="text-[10px]">
          {plural(run.updated_count, 'atualizado', 'atualizados')}
        </Badge>
      </div>

      <Collapsible open={aberto} onOpenChange={setAberto}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="h-6 px-1 text-[10px] gap-1">
            <ChevronDown
              className={`h-3 w-3 transition-transform ${aberto ? 'rotate-180' : ''}`}
            />
            {aberto ? 'Ocultar saída da IA' : 'Ver saída da IA'}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-1.5 space-y-1.5">
          {stakeholders.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              A IA não devolveu nenhum stakeholder nesta execução.
            </p>
          ) : (
            stakeholders.map((s, i) => (
              <div
                key={`${s.name ?? 'sem-nome'}-${i}`}
                className="text-[11px] border-l-2 border-primary/30 pl-2"
              >
                <p className="font-medium">
                  {s.name ?? 'Sem nome'}
                  {s.dmu_role ? ` — ${dmuRoleLabel(s.dmu_role)}` : ''}
                  {typeof s.confidence === 'number'
                    ? ` (${Math.round(s.confidence * 100)}%)`
                    : ''}
                </p>
                {s.evidence_quote && (
                  <p className="italic text-muted-foreground">"{s.evidence_quote}"</p>
                )}
              </div>
            ))
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

/**
 * Histórico das extrações de comitê por IA da venda. Lê committee_extraction_runs,
 * a linha de prestação de contas que extract-committee-from-call já gravava e
 * nenhuma tela exibia: sem ela ninguém via quantos stakeholders cada call
 * rendeu, com que confiança, nem conseguia reconferir a saída bruta.
 */
export function CommitteeExtractionHistory({ saleId }: Props) {
  const { data, isLoading, isError, error, refetch } = useCommitteeExtractionRuns(saleId);

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
        <Sparkles className="h-3 w-3" />
        Extrações por IA
      </p>

      {isLoading ? (
        <Skeleton className="h-16 w-full" />
      ) : isError ? (
        <QueryErrorState
          error={error}
          onRetry={() => refetch()}
          message="Não foi possível carregar o histórico de extrações desta venda. Isso não quer dizer que nenhuma extração rodou."
        />
      ) : !data || data.length === 0 ? (
        <p className="text-xs text-muted-foreground py-2 text-center">
          Nenhuma extração de comitê por IA registrada nesta venda.
        </p>
      ) : (
        <div className="space-y-1.5">
          {data.map(run => (
            <LinhaDeExtracao key={run.id} run={run} />
          ))}
        </div>
      )}
    </div>
  );
}
