import { useState, type FormEvent } from 'react';
import { Globe2 } from 'lucide-react';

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
import {
  useConsultaPais,
  useRegioesBloqueadas,
} from '@/hooks/security/useAdminSeguranca';
import { normalizarCodigoPais } from '@/lib/security/securityEvent';

export function BloqueioPaisPanel() {
  const [entrada, setEntrada] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [codigo, setCodigo] = useState<string | null>(null);
  const regioes = useRegioesBloqueadas();
  const consulta = useConsultaPais(codigo);

  function consultar(e: FormEvent) {
    e.preventDefault();
    const normalizado = normalizarCodigoPais(entrada);
    if (!normalizado) {
      setErro('Use o código de 2 letras do país (ex.: BR, US).');
      return;
    }
    setErro(null);
    setCodigo(normalizado);
  }

  const lista = regioes.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe2 className="h-5 w-5 text-primary" />
          Cadastro de países
        </CardTitle>
        <CardDescription>
          Somente cadastro: o sistema não identifica o país no login e nada é bloqueado.
          Para incluir ou remover países, use a aba Países em Configurações.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={consultar} className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="pais-codigo">Código do país</Label>
            <Input
              id="pais-codigo"
              maxLength={2}
              className="w-28 uppercase"
              value={entrada}
              onChange={e => setEntrada(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={consulta.isLoading}>
            Consultar
          </Button>
        </form>
        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}
        {codigo && (
          <EstadoConsulta
            isLoading={consulta.isLoading}
            error={consulta.error}
            vazio={false}
            textoVazio=""
            textoErro="Falha ao consultar o país. Tente novamente."
          >
            {consulta.data && (
              <div
                className="flex items-center gap-2 text-sm"
                data-testid="resultado-pais"
              >
                <span>{consulta.data.codigo}:</span>
                <Badge variant="outline">
                  {consulta.data.bloqueado ? 'No cadastro' : 'Fora do cadastro'}
                </Badge>
              </div>
            )}
          </EstadoConsulta>
        )}

        <div className="space-y-2">
          <h3 className="text-sm font-medium">Países cadastrados</h3>
          <EstadoConsulta
            isLoading={regioes.isLoading}
            error={regioes.error}
            vazio={lista.length === 0}
            textoVazio="Nenhum país cadastrado."
            textoErro="Falha ao ler os países cadastrados."
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>País</TableHead>
                  <TableHead>Motivo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lista.map(r => (
                  <TableRow key={r.country_code}>
                    <TableCell>{r.country_code}</TableCell>
                    <TableCell>{r.country_name}</TableCell>
                    <TableCell>{r.reason ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </EstadoConsulta>
        </div>
      </CardContent>
    </Card>
  );
}
