import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  TAMANHO_PAGINA_MFA,
  useStatusMfaUsuarios,
} from '@/hooks/security/useAdminSeguranca';

export function MfaUsuariosPanel() {
  const [pagina, setPagina] = useState(0);
  const { data, isLoading, error } = useStatusMfaUsuarios(pagina);
  const usuarios = data?.usuarios ?? [];
  const total = data?.total ?? 0;
  const ultimaPagina = Math.max(0, Math.ceil(total / TAMANHO_PAGINA_MFA) - 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          Segundo fator por usuário
        </CardTitle>
        <CardDescription>
          Mostra quem tem TOTP ou SMS registrado no sistema. Fatores do MFA nativo do
          Supabase Auth não são visíveis por esta consulta.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <EstadoConsulta
          isLoading={isLoading}
          error={error}
          vazio={usuarios.length === 0}
          textoVazio="Nenhum usuário com login encontrado."
          textoErro="Falha ao ler os usuários. Tente recarregar a página."
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuário</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Conta</TableHead>
                <TableHead>2º fator</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usuarios.map(u => (
                <TableRow key={u.id}>
                  <TableCell>{u.nome}</TableCell>
                  <TableCell>{u.email ?? '—'}</TableCell>
                  <TableCell>
                    <Badge variant={u.ativo ? 'secondary' : 'outline'}>
                      {u.ativo ? 'Ativa' : 'Inativa'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {u.mfa === null ? (
                      <Badge variant="warning">Não consultado</Badge>
                    ) : (
                      <Badge variant={u.mfa ? 'success' : 'destructive'}>
                        {u.mfa ? 'Ativo' : 'Sem 2º fator'}
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Página {pagina + 1} de {ultimaPagina + 1} · {total} usuário
              {total === 1 ? '' : 's'}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagina === 0}
                onClick={() => setPagina(p => Math.max(0, p - 1))}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagina >= ultimaPagina}
                onClick={() => setPagina(p => p + 1)}
              >
                Próxima
              </Button>
            </div>
          </div>
        </EstadoConsulta>
      </CardContent>
    </Card>
  );
}
