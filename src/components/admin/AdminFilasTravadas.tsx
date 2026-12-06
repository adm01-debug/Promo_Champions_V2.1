import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertTriangle, CheckCircle2, Clock, Inbox, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useFilasTravadas, type FalhaDeEdge } from '@/hooks/admin/useFilasTravadas';
import {
  erroCurto,
  linhasTravadas,
  rotuloDaSeveridade,
  severidadeDaLinha,
  type LinhaDeFila,
  type Severidade,
} from './filasTravadas';

function corDaSeveridade(s: Severidade): string {
  switch (s) {
    case 'morta':
      return 'bg-destructive/10 text-destructive border-destructive/20';
    case 'atrasada':
      return 'bg-warning/10 text-warning border-warning/20';
    default:
      return 'bg-muted text-muted-foreground';
  }
}

function IconeDaSeveridade({ severidade }: { severidade: Severidade }) {
  if (severidade === 'morta') return <XCircle className="h-4 w-4 text-destructive" />;
  if (severidade === 'atrasada')
    return <AlertTriangle className="h-4 w-4 text-warning" />;
  return <Clock className="h-4 w-4 text-muted-foreground" />;
}

function quando(iso: string): string {
  return format(new Date(iso), 'dd/MM/yyyy HH:mm', { locale: ptBR });
}

function Fila({
  titulo,
  explicacao,
  linhas,
  rotuloReferencia,
  agoraMs,
}: {
  titulo: string;
  explicacao: string;
  linhas: LinhaDeFila[];
  rotuloReferencia: string;
  agoraMs: number;
}) {
  const travadas = linhasTravadas(linhas, agoraMs);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-medium">{titulo}</h4>
        {travadas.length === 0 ? (
          <Badge
            variant="outline"
            className="bg-success/10 text-success border-success/20 text-xs"
          >
            Em dia
          </Badge>
        ) : (
          <Badge variant="destructive" className="text-xs">
            {travadas.length} parada(s)
          </Badge>
        )}
      </div>
      {travadas.length === 0 ? (
        <p className="text-xs text-muted-foreground">{explicacao}</p>
      ) : (
        <div className="space-y-2">
          {travadas.map(linha => {
            const severidade = severidadeDaLinha(linha, agoraMs);
            const erro = erroCurto(linha.last_error);
            return (
              <div
                key={linha.id}
                className="flex items-start gap-3 p-3 rounded-lg border bg-card"
              >
                <IconeDaSeveridade severidade={severidade} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium">{linha.event}</span>
                    <Badge
                      variant="outline"
                      className={`text-xs ${corDaSeveridade(severidade)}`}
                    >
                      {rotuloDaSeveridade(severidade)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {linha.attempts} tentativa(s)
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 truncate">
                    {rotuloReferencia} {linha.referencia}
                  </p>
                  {erro && <p className="text-xs text-destructive mt-1">{erro}</p>}
                  <span className="text-xs text-muted-foreground">
                    Na fila desde {quando(linha.created_at)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FalhasDeEdge({ falhas }: { falhas: FalhaDeEdge[] }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-medium">Chamadas internas que falharam</h4>
        {falhas.length === 0 ? (
          <Badge
            variant="outline"
            className="bg-success/10 text-success border-success/20 text-xs"
          >
            Nenhuma
          </Badge>
        ) : (
          <Badge variant="destructive" className="text-xs">
            {falhas.length}
          </Badge>
        )}
      </div>
      {falhas.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Nenhuma automação deixou de chamar outra nas últimas execuções.
        </p>
      ) : (
        <div className="space-y-2">
          {falhas.map(f => (
            <div
              key={f.id}
              className="flex items-start gap-3 p-3 rounded-lg border bg-card"
            >
              <XCircle className="h-4 w-4 text-destructive" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {f.function_name}
                  {f.target_function ? ` → ${f.target_function}` : ''}
                </p>
                {erroCurto(f.error_message) && (
                  <p className="text-xs text-destructive mt-1">
                    {erroCurto(f.error_message)}
                  </p>
                )}
                <span className="text-xs text-muted-foreground">
                  {quando(f.created_at)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Painel das entregas que o sistema deve ao mundo de fora.
 *
 * Mostra o pedido que não chegou ao fornecedor, o aviso de ganho/perda que não
 * chegou ao parceiro e a automação que deixou de chamar outra — tudo isso
 * ficava só no banco, sem tela, até agora.
 */
export function AdminFilasTravadas() {
  const { data, isLoading, isError, error } = useFilasTravadas();
  const agoraMs = Date.now();

  const totalParado =
    data === undefined
      ? 0
      : linhasTravadas(data.supply, agoraMs).length +
        linhasTravadas(data.winloss, agoraMs).length +
        data.edgeFalhas.length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-section-title flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Inbox className="h-4 w-4 text-primary" />
            Entregas para fora travadas
          </span>
          {data !== undefined &&
            (totalParado === 0 ? (
              <Badge
                variant="outline"
                className="bg-success/10 text-success border-success/20 text-xs"
              >
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Tudo entregue
              </Badge>
            ) : (
              <Badge variant="destructive" className="text-xs">
                {totalParado} precisa(m) de ação
              </Badge>
            ))}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-sm text-muted-foreground py-4 text-center">
            Carregando filas...
          </div>
        ) : isError ? (
          <div className="text-sm text-destructive py-4 text-center">
            Não foi possível ler as filas de saída
            {error instanceof Error && error.message ? `: ${error.message}` : '.'}
          </div>
        ) : (
          <ScrollArea className="h-[340px] pr-3">
            <div className="space-y-5">
              <Fila
                titulo="Pedidos para o fornecedor"
                explicacao="Todo pedido enviado ao fornecedor foi entregue."
                linhas={data?.supply ?? []}
                rotuloReferencia="Pedido"
                agoraMs={agoraMs}
              />
              <Fila
                titulo="Avisos de ganho/perda para o parceiro"
                explicacao="Todo aviso de ganho ou perda chegou ao parceiro."
                linhas={data?.winloss ?? []}
                rotuloReferencia="Venda"
                agoraMs={agoraMs}
              />
              <FalhasDeEdge falhas={data?.edgeFalhas ?? []} />
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
