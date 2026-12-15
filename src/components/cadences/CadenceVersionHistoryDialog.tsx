import { History, UserRound } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useCadenceVersions,
  type CadenceChangeKind,
} from '@/hooks/cadences/useCadenceVersions';

const ROTULO_MUDANCA: Record<CadenceChangeKind, string> = {
  criacao: 'Criação',
  edicao: 'Edição',
  duplicacao: 'Duplicação',
  ativacao: 'Ativação',
  desativacao: 'Desativação',
};

const COR_MUDANCA: Record<CadenceChangeKind, string> = {
  criacao: 'bg-status-green/15 text-status-green border-status-green/30',
  edicao: 'bg-primary/15 text-primary border-primary/30',
  duplicacao: 'bg-status-purple/15 text-status-purple border-status-purple/30',
  ativacao: 'bg-status-green/15 text-status-green border-status-green/30',
  desativacao: 'bg-muted text-muted-foreground border-border',
};

interface CadenceVersionHistoryDialogProps {
  cadenceId: string;
  cadenceName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ResumoVersao {
  passos: number;
  ativa: boolean;
  janela: string | null;
}

/** Resume o retrato gravado na versão para o coordenador ver o que mudou. */
export function resumirVersao(snapshot: unknown): ResumoVersao {
  const bruto = (snapshot ?? {}) as {
    cadencia?: { is_active?: boolean; allowed_start?: string; allowed_end?: string };
    passos?: unknown[];
  };
  const cadencia = bruto.cadencia;
  const janela =
    cadencia?.allowed_start && cadencia?.allowed_end
      ? `${String(cadencia.allowed_start).slice(0, 5)} às ${String(cadencia.allowed_end).slice(0, 5)}`
      : null;

  return {
    passos: Array.isArray(bruto.passos) ? bruto.passos.length : 0,
    ativa: Boolean(cadencia?.is_active),
    janela,
  };
}

export function CadenceVersionHistoryDialog({
  cadenceId,
  cadenceName,
  open,
  onOpenChange,
}: CadenceVersionHistoryDialogProps) {
  const {
    data: versoes,
    isLoading,
    isError,
  } = useCadenceVersions(open ? cadenceId : null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            Histórico de versões
          </DialogTitle>
          <DialogDescription>
            {cadenceName} — cada edição gera uma versão nova. O histórico só cresce, nada
            é apagado.
          </DialogDescription>
        </DialogHeader>

        {isLoading && (
          <div className="space-y-2" aria-busy="true">
            {[0, 1, 2].map(i => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        )}

        {isError && (
          <p className="text-sm text-destructive">
            Não foi possível carregar o histórico desta cadência.
          </p>
        )}

        {!isLoading && !isError && (versoes?.length ?? 0) === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhuma versão registrada ainda. A próxima edição cria a primeira.
          </p>
        )}

        <ol className="relative space-y-3 border-l border-border/60 pl-4">
          {versoes?.map(versao => {
            const resumo = resumirVersao(versao.snapshot);
            return (
              <li key={versao.id} className="relative">
                <span className="absolute -left-[21px] top-2 h-2.5 w-2.5 rounded-full bg-primary" />
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-[10px]">
                    v{versao.version}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={`text-[10px] ${COR_MUDANCA[versao.change_kind]}`}
                  >
                    {ROTULO_MUDANCA[versao.change_kind]}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(versao.created_at), "dd/MM/yyyy 'às' HH:mm", {
                      locale: ptBR,
                    })}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <UserRound className="h-3 w-3" />
                    {versao.changed_by_name ?? 'sistema'}
                  </span>
                  <span>{resumo.passos} etapa(s)</span>
                  <span>{resumo.ativa ? 'ativa' : 'inativa'}</span>
                  {resumo.janela && <span>envio {resumo.janela}</span>}
                </p>
              </li>
            );
          })}
        </ol>
      </DialogContent>
    </Dialog>
  );
}
