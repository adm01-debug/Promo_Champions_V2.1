/**
 * JsonbPiiScanPanel — varredura de PII em campos livres (JSONB) para o fluxo
 * LGPD do titular. Consome a RPC `anonymize_jsonb_pii`, que existia no banco
 * sem nenhuma tela.
 *
 * Fluxo obrigatório: prévia (p_dry_run=true) → confirmação → aplicar
 * (p_dry_run=false). O botão de aplicar só aparece depois de uma prévia que
 * encontrou linhas; sem prévia não há como apagar nada por engano.
 */
import { useState } from 'react';
import { toast } from 'sonner';
import {
  useJsonbPiiScan,
  mensagemDeErro,
  temIdentificador,
  porTabelaOrdenado,
  errosOrdenados,
  type JsonbPiiScanResult,
} from '@/hooks/admin/useJsonbPiiScan';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export function JsonbPiiScanPanel() {
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [ip, setIp] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [previa, setPrevia] = useState<JsonbPiiScanResult | null>(null);
  const [aplicado, setAplicado] = useState<JsonbPiiScanResult | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  const scan = useJsonbPiiScan();
  const identificadores = { email, telefone, ip, subjectId };
  const podeVarrer = temIdentificador(identificadores) && !scan.isPending;

  const limparResultados = () => {
    setPrevia(null);
    setAplicado(null);
  };

  const handlePrevia = async () => {
    limparResultados();
    try {
      const resultado = await scan.mutateAsync({ ...identificadores, dryRun: true });
      setPrevia(resultado);
      if (resultado.linhas_afetadas === 0) {
        toast.success('Nenhum dado do titular encontrado em campos livres.');
      }
    } catch (e) {
      toast.error(mensagemDeErro(e));
    }
  };

  const handleAplicar = async () => {
    setConfirmando(false);
    try {
      const resultado = await scan.mutateAsync({ ...identificadores, dryRun: false });
      setAplicado(resultado);
      setPrevia(null);
      toast.success(
        `${resultado.linhas_afetadas} registro(s) anonimizado(s) em campos livres.`
      );
    } catch (e) {
      toast.error(mensagemDeErro(e));
    }
  };

  const resultado = aplicado ?? previa;
  const linhas = porTabelaOrdenado(resultado);
  const erros = errosOrdenados(resultado);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Varredura de PII em campos livres</CardTitle>
        <CardDescription>
          A anonimização normal cobre as colunas comuns. Esta varredura procura o dado do
          titular dentro de campos livres (payload de integração, metadados, históricos)
          em todas as tabelas, e troca o valor por um apelido anônimo. Informe pelo menos
          um identificador.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="pii-email">E-mail do titular</Label>
            <Input
              id="pii-email"
              type="email"
              placeholder="pessoa@exemplo.com"
              value={email}
              onChange={e => {
                setEmail(e.target.value);
                limparResultados();
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pii-telefone">Telefone</Label>
            <Input
              id="pii-telefone"
              placeholder="(11) 90000-0000"
              value={telefone}
              onChange={e => {
                setTelefone(e.target.value);
                limparResultados();
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pii-ip">IP</Label>
            <Input
              id="pii-ip"
              placeholder="203.0.113.10"
              value={ip}
              onChange={e => {
                setIp(e.target.value);
                limparResultados();
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pii-subject">ID do usuário (opcional)</Label>
            <Input
              id="pii-subject"
              placeholder="uuid"
              value={subjectId}
              onChange={e => {
                setSubjectId(e.target.value);
                limparResultados();
              }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={handlePrevia} disabled={!podeVarrer} variant="outline">
            {scan.isPending ? 'Varrendo…' : 'Ver o que seria alterado'}
          </Button>
          {previa && previa.linhas_afetadas > 0 && (
            <Button
              variant="destructive"
              onClick={() => setConfirmando(true)}
              disabled={scan.isPending}
            >
              Anonimizar {previa.linhas_afetadas} registro(s)
            </Button>
          )}
          {!temIdentificador(identificadores) && (
            <span className="text-xs text-muted-foreground">
              Preencha um identificador para liberar a varredura.
            </span>
          )}
        </div>

        {resultado && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={aplicado ? 'destructive' : 'secondary'}>
                {aplicado ? 'Aplicado' : 'Prévia — nada foi alterado'}
              </Badge>
              <span className="text-sm">
                {resultado.linhas_afetadas} registro(s) em {linhas.length} tabela(s)
              </span>
            </div>

            {linhas.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum campo livre com dado desse titular.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tabela</TableHead>
                    <TableHead className="text-right">Registros</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {linhas.map(linha => (
                    <TableRow key={linha.tabela}>
                      <TableCell className="font-mono text-xs">{linha.tabela}</TableCell>
                      <TableCell className="text-right text-sm">{linha.linhas}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {erros.length > 0 && (
              <Alert variant="destructive">
                <AlertDescription>
                  <p className="mb-1 font-medium">
                    {erros.length} tabela(s) não puderam ser varridas:
                  </p>
                  <ul className="list-inside list-disc space-y-0.5 text-xs">
                    {erros.map(erro => (
                      <li key={erro.tabela}>
                        <span className="font-mono">{erro.tabela}</span>: {erro.erro}
                      </li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {resultado.chaves_varridas.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Campos procurados: {resultado.chaves_varridas.join(', ')}
              </p>
            )}
          </div>
        )}
      </CardContent>

      <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Anonimizar campos livres?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso troca o dado do titular por um apelido anônimo em{' '}
              {previa?.linhas_afetadas ?? 0} registro(s), sem volta. A prévia acima mostra
              exatamente onde.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={scan.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={e => {
                e.preventDefault();
                void handleAplicar();
              }}
              disabled={scan.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {scan.isPending ? 'Anonimizando…' : 'Anonimizar agora'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

export default JsonbPiiScanPanel;
