import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ShieldAlert } from 'lucide-react';

import { EstadoConsulta } from '@/components/security/EstadoConsulta';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useFalhasDeLogin } from '@/hooks/security/useAdminSeguranca';
import {
  POLITICA_LOGIN_PADRAO,
  validarPolitica,
  type NivelRisco,
  type PoliticaBloqueio,
} from '@/lib/security/lockoutPolicy';

const ROTULO_NIVEL: Record<NivelRisco, string> = {
  normal: 'Normal',
  atencao: 'Atenção',
  bloqueado: 'Bloqueado',
};

const VARIANTE_NIVEL: Record<NivelRisco, 'secondary' | 'warning' | 'destructive'> = {
  normal: 'secondary',
  atencao: 'warning',
  bloqueado: 'destructive',
};

function ultimaFalhaFormatada(valor: string | null): string {
  if (!valor) return '—';
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? '—' : format(d, 'dd/MM HH:mm:ss', { locale: ptBR });
}

export function FalhasDeLoginPanel() {
  const [politica, setPolitica] = useState<PoliticaBloqueio>({
    ...POLITICA_LOGIN_PADRAO,
  });
  const [limiar, setLimiar] = useState(String(POLITICA_LOGIN_PADRAO.limiar));
  const [janela, setJanela] = useState(String(POLITICA_LOGIN_PADRAO.janelaMinutos));
  const [erroPolitica, setErroPolitica] = useState<string | null>(null);
  const { data, isLoading, error } = useFalhasDeLogin(politica);

  function aplicar() {
    const candidata = { limiar: Number(limiar), janelaMinutos: Number(janela) };
    const msg = validarPolitica(candidata);
    setErroPolitica(msg);
    if (!msg) setPolitica(candidata);
  }

  const linhas = data?.linhas ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-primary" />
          Falhas de login por e-mail
        </CardTitle>
        <CardDescription>
          Tentativas malsucedidas dentro da janela. O bloqueio real é aplicado pelo banco
          no login; aqui você simula limiares para enxergar quem estaria bloqueado ou
          perto disso.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="politica-limiar">Limiar (falhas)</Label>
            <Input
              id="politica-limiar"
              type="number"
              min={1}
              className="w-28"
              value={limiar}
              onChange={e => setLimiar(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="politica-janela">Janela (minutos)</Label>
            <Input
              id="politica-janela"
              type="number"
              min={1}
              max={1440}
              className="w-28"
              value={janela}
              onChange={e => setJanela(e.target.value)}
            />
          </div>
          <Button type="button" variant="outline" onClick={aplicar}>
            Aplicar
          </Button>
        </div>
        {erroPolitica && (
          <p role="alert" className="text-sm text-destructive">
            {erroPolitica}
          </p>
        )}

        <EstadoConsulta
          isLoading={isLoading}
          error={error}
          vazio={linhas.length === 0}
          textoVazio={`Nenhuma falha de login nos últimos ${politica.janelaMinutos} minutos.`}
          textoErro="Falha ao ler as tentativas de login. Só administradores têm acesso a esta lista."
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>E-mail</TableHead>
                <TableHead>Falhas</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead>IPs distintos</TableHead>
                <TableHead>Última falha</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map(l => (
                <TableRow key={l.email}>
                  <TableCell>{l.email}</TableCell>
                  <TableCell>
                    {l.falhas} de {politica.limiar}
                  </TableCell>
                  <TableCell>
                    <Badge variant={VARIANTE_NIVEL[l.nivel]}>
                      {ROTULO_NIVEL[l.nivel]}
                    </Badge>
                  </TableCell>
                  <TableCell>{l.ips}</TableCell>
                  <TableCell>{ultimaFalhaFormatada(l.ultimaFalha)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {data?.truncado && (
            <p className="mt-2 text-xs text-muted-foreground">
              Mostrando só as tentativas mais recentes: havia mais registros do que o
              limite de leitura.
            </p>
          )}
        </EstadoConsulta>
      </CardContent>
    </Card>
  );
}
