/**
 * Trilha de uma exceção comercial (`comercial_excecao_historico`).
 *
 * O trigger `trg_comercial_excecao_historico` grava uma linha a cada decisão, alteração
 * ou exclusão de exceção, e a tabela é append-only por trigger. Nenhuma tela lia essa
 * trilha: aprovar ou recusar uma exceção de prazo não deixava rastro visível de quem
 * decidiu e do que mudou.
 */
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { History } from 'lucide-react';
import {
  useHistoricoDaExcecao,
  type HistoricoExcecao,
} from '@/hooks/comercial/useComercialPoliticas';

const ACAO_LABEL: Record<HistoricoExcecao['acao'], string> = {
  decidida: 'Decidida',
  alterada: 'Alterada',
  excluida: 'Excluída',
};

/** Campos que interessam ao gestor; o resto do jsonb é ruído de auditoria. */
const CAMPOS_VISIVEIS: ReadonlyArray<{ chave: string; rotulo: string }> = [
  { chave: 'decisao', rotulo: 'Decisão' },
  { chave: 'observacao', rotulo: 'Observação' },
  { chave: 'motivo', rotulo: 'Motivo' },
  { chave: 'decidido_em', rotulo: 'Decidido em' },
];

function valorLegivel(valor: unknown): string {
  if (valor == null || valor === '') return '—';
  if (typeof valor === 'boolean') return valor ? 'sim' : 'não';
  return String(valor);
}

/** Só os campos que realmente mudaram entre antes e depois. */
function mudancas(linha: HistoricoExcecao) {
  return CAMPOS_VISIVEIS.map(campo => {
    const antes = linha.antes?.[campo.chave];
    const depois = linha.depois?.[campo.chave];
    return { ...campo, antes, depois };
  }).filter(c => valorLegivel(c.antes) !== valorLegivel(c.depois));
}

function LinhaDaTrilha({ linha }: { linha: HistoricoExcecao }) {
  const diffs = mudancas(linha);
  return (
    <li className="border-b py-3 last:border-b-0">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{ACAO_LABEL[linha.acao] ?? linha.acao}</Badge>
        <span className="text-xs text-muted-foreground">
          {new Date(linha.em).toLocaleString('pt-BR')}
        </span>
        <span className="text-xs text-muted-foreground">
          · por {linha.autor ?? 'usuário fora da equipe de vendas'}
        </span>
      </div>
      {diffs.length === 0 ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Sem mudança nos campos acompanhados.
        </p>
      ) : (
        <dl className="mt-2 space-y-1 text-sm">
          {diffs.map(d => (
            <div key={d.chave} className="flex flex-wrap gap-1">
              <dt className="text-muted-foreground">{d.rotulo}:</dt>
              <dd>
                <span className="line-through text-muted-foreground">
                  {valorLegivel(d.antes)}
                </span>{' '}
                → <span className="font-medium">{valorLegivel(d.depois)}</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  );
}

export function HistoricoDaExcecao({
  excecaoId,
  rotuloDaExcecao,
}: {
  excecaoId: string;
  rotuloDaExcecao: string;
}) {
  const historico = useHistoricoDaExcecao(excecaoId);
  const linhas = historico.data ?? [];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant="ghost"
          aria-label={`Histórico da exceção: ${rotuloDaExcecao}`}
        >
          <History className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Histórico da exceção</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">{rotuloDaExcecao}</p>
        {historico.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : historico.isError ? (
          <div role="alert" className="space-y-2 py-4 text-center">
            <p className="text-sm text-destructive">
              Não foi possível carregar o histórico.
            </p>
            <Button variant="outline" size="sm" onClick={() => historico.refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : linhas.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            Nenhuma movimentação registrada: a exceção ainda não foi decidida nem
            alterada.
          </p>
        ) : (
          <ul className="max-h-80 overflow-y-auto">
            {linhas.map(l => (
              <LinhaDaTrilha key={l.id} linha={l} />
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
