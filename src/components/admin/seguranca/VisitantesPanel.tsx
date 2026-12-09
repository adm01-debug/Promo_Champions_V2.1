import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Eye } from 'lucide-react';

import { EstadoConsulta } from '@/components/security/EstadoConsulta';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  LIMITE_VISITANTES,
  useVisitantesIdentificados,
} from '@/hooks/security/useAdminSeguranca';
import { rotuloBaseLegal, situacaoRetencao } from '@/lib/security/visitorPrivacy';

function dataCurta(valor: string | null): string {
  if (!valor) return '—';
  const d = new Date(valor);
  return Number.isNaN(d.getTime())
    ? '—'
    : format(d, 'dd/MM/yyyy HH:mm', { locale: ptBR });
}

function Retencao({
  expiraEm,
  baseLegal,
}: {
  expiraEm: string | null;
  baseLegal: string;
}) {
  const s = situacaoRetencao(expiraEm, baseLegal);
  switch (s.tipo) {
    case 'expirado':
      return <Badge variant="destructive">Expirou há {s.dias} d — eliminar</Badge>;
    case 'vigente':
      return <Badge variant="secondary">Expira em {s.dias} d</Badge>;
    case 'consentimento':
      return <Badge variant="info">Enquanto durar o consentimento</Badge>;
    default:
      return <Badge variant="warning">Sem prazo definido</Badge>;
  }
}

export function VisitantesPanel() {
  const { data, isLoading, error } = useVisitantesIdentificados();
  const lista = data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Eye className="h-5 w-5 text-primary" />
          Visitantes identificados do site
        </CardTitle>
        <CardDescription>
          Empresas identificadas pelo acesso ao site. Somente leitura.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertTitle>Dado pessoal (LGPD)</AlertTitle>
          <AlertDescription>
            O IP aparece parcialmente oculto e esta lista não pode ser exportada. Cada
            registro mostra a base legal e o prazo de retenção; registros expirados devem
            ser eliminados. Exibindo até {LIMITE_VISITANTES} registros mais recentes.
          </AlertDescription>
        </Alert>
        <EstadoConsulta
          isLoading={isLoading}
          error={error}
          vazio={lista.length === 0}
          textoVazio="Nenhum visitante identificado até agora."
          textoErro="Falha ao ler os visitantes. Só administradores e gestores têm acesso."
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead>
                <TableHead>Página</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Identificado em</TableHead>
                <TableHead>Base legal</TableHead>
                <TableHead>Retenção</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lista.map(v => (
                <TableRow key={v.id}>
                  <TableCell>
                    <div className="font-medium">{v.empresa ?? '—'}</div>
                    <div className="text-xs text-muted-foreground">{v.dominio ?? ''}</div>
                  </TableCell>
                  <TableCell>{v.pagina ?? '—'}</TableCell>
                  <TableCell>{v.origem ?? '—'}</TableCell>
                  <TableCell>{v.ipMascarado}</TableCell>
                  <TableCell>{dataCurta(v.identificadoEm)}</TableCell>
                  <TableCell>
                    {rotuloBaseLegal(v.baseLegal)}
                    {v.temConsentimento && (
                      <span className="block text-xs text-muted-foreground">
                        com registro de consentimento
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Retencao expiraEm={v.retencaoExpiraEm} baseLegal={v.baseLegal} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </EstadoConsulta>
      </CardContent>
    </Card>
  );
}
