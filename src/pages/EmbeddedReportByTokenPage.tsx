/**
 * EmbeddedReportByTokenPage — abre um relatório pelo link gerado em
 * "Relatórios Personalizados > Links" (tabela embedded_report_tokens).
 *
 * A rota exige login: get_embedded_report_by_token só tem EXECUTE para
 * authenticated e service_role (anon NÃO tem, de propósito), e o relatório roda
 * com a permissão do usuário logado. Para compartilhamento sem login existe o
 * embed público (/embed/report/:token, edge function report-embed-public).
 */
import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { AlertCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmbeddedReportView } from '@/components/reporting/EmbeddedReportView';
import type { EmbeddedReportPayload } from '@/components/reporting/embedHelpers';
import { useRelatorioPorToken } from '@/hooks/reporting/useLinksInternosDeRelatorio';
import { useReportExecution } from '@/hooks/reporting/useReportExecution';

function Aviso({ titulo, detalhe }: { titulo: string; detalhe?: string }) {
  return (
    <Card className="p-12 border-destructive/40 text-center">
      <AlertCircle className="h-10 w-10 mx-auto text-destructive mb-3" />
      <h2 className="font-display text-lg">{titulo}</h2>
      {detalhe && <p className="text-sm text-muted-foreground mt-1">{detalhe}</p>}
    </Card>
  );
}

export default function EmbeddedReportByTokenPage() {
  const { token } = useParams<{ token: string }>();
  const link = useRelatorioPorToken(token);
  const valido = link.data?.is_valid ? link.data : null;
  const execucao = useReportExecution(valido?.report_id ?? undefined, undefined, 1, 500);

  useEffect(() => {
    if (valido?.report_name) document.title = valido.report_name;
  }, [valido?.report_name]);

  const rows = execucao.data?.rows ?? [];
  const payload: EmbeddedReportPayload | null =
    valido && execucao.data?.ok !== false && execucao.data
      ? {
          ok: true,
          name: valido.report_name ?? 'Relatório',
          viz_type: execucao.data.viz_type ?? 'table',
          columns: rows.length > 0 ? Object.keys(rows[0] ?? {}) : [],
          rows,
          generated_at: new Date().toISOString(),
        }
      : null;

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Relatório compartilhado | Promo Champions</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <main className="mx-auto w-full max-w-6xl space-y-4 p-4 sm:p-6">
        {link.isLoading || (valido && execucao.isLoading) ? (
          <>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-[400px] w-full" />
          </>
        ) : link.isError ? (
          <Aviso
            titulo="Não foi possível abrir o link"
            detalhe={
              link.error instanceof Error ? link.error.message : 'Erro desconhecido'
            }
          />
        ) : !valido ? (
          <Aviso
            titulo="Link indisponível"
            detalhe={link.data?.reason ?? 'Link inválido'}
          />
        ) : execucao.isError || execucao.data?.ok === false ? (
          <Aviso
            titulo="Não foi possível carregar o relatório"
            detalhe={
              execucao.data?.error ??
              (execucao.error instanceof Error ? execucao.error.message : undefined)
            }
          />
        ) : payload ? (
          <>
            <header>
              <h1 className="text-page-title">{payload.name}</h1>
              <p className="text-xs text-muted-foreground mt-1">
                {payload.rows.length} registros
                {execucao.data &&
                execucao.data.total !== null &&
                execucao.data.total > payload.rows.length
                  ? ` de ${execucao.data.total}`
                  : ''}
              </p>
            </header>
            {payload.rows.length === 0 ? (
              <Card className="p-12 text-center text-sm text-muted-foreground">
                Este relatório não retornou linhas.
              </Card>
            ) : (
              <EmbeddedReportView payload={payload} />
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
