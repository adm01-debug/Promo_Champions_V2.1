import { useState } from 'react';
import { Link2 } from 'lucide-react';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useColaboradoresDp,
  type ColaboradorDp,
  type LoginSemPar,
} from '@/hooks/admin/useColaboradoresDp';

const SITUACAO: Record<ColaboradorDp['situacao'], string> = {
  confirmado: 'Par confirmado',
  aguardando_par: 'Aguardando par',
  desligado_sem_par: 'Desligado e sem par',
  retirado_sem_par: 'Acesso retirado e sem par',
};

const chaveDoLogin = (l: Pick<LoginSemPar, 'vendedor_id' | 'login_id'>) =>
  `${l.vendedor_id ?? ''}|${l.login_id ?? ''}`;

const nomeDoLogin = (l: LoginSemPar) =>
  [l.nome, l.email !== l.nome && l.email].filter(Boolean).join(' · ');

function Pessoa({
  pessoa: p,
  logins,
  ocupado,
  aoConfirmar,
  aoDesfazer,
}: {
  pessoa: ColaboradorDp;
  logins: LoginSemPar[];
  ocupado: boolean;
  aoConfirmar: (vendedorId: string | null, loginId: string | null) => void;
  aoDesfazer: (motivo: string) => void;
}) {
  const sugerido = p.sugestao_forca
    ? chaveDoLogin({
        vendedor_id: p.sugestao_vendedor_id,
        login_id: p.sugestao_login_id,
      })
    : '';
  const [escolha, setEscolha] = useState(sugerido);
  const [motivo, setMotivo] = useState<string | null>(null);
  const nome = p.nome ?? p.email_corporativo ?? p.dp_colaborador_id;

  return (
    <li className="space-y-3 border-b border-border/40 pb-4 last:border-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{nome}</span>
        <Badge variant={p.situacao.endsWith('_sem_par') ? 'destructive' : 'outline'}>
          {SITUACAO[p.situacao]}
        </Badge>
        {!p.ativo && p.situacao !== 'desligado_sem_par' && (
          <Badge variant="outline">Desligado</Badge>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        {[p.cargo, p.email_corporativo].filter(Boolean).join(' · ') ||
          'Sem cargo nem e-mail'}
      </p>

      {p.situacao === 'confirmado' ? (
        <div className="space-y-2 text-sm">
          <p>Login aqui: {p.login_nome ?? 'vendedor sem login'}</p>
          {motivo === null ? (
            <Button size="sm" variant="outline" onClick={() => setMotivo('')}>
              Desfazer o par
            </Button>
          ) : (
            <div className="space-y-2">
              {!p.ativo && (
                <p className="text-muted-foreground">
                  O acesso que este par retirou volta para {p.login_nome ?? 'o login'}.
                </p>
              )}
              <div className="flex flex-wrap items-end gap-2">
                <div className="space-y-1">
                  <Label htmlFor={`motivo-${p.dp_colaborador_id}`}>
                    Por que o par está errado
                  </Label>
                  <Input
                    id={`motivo-${p.dp_colaborador_id}`}
                    value={motivo}
                    onChange={e => setMotivo(e.target.value)}
                  />
                </div>
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={ocupado || motivo.trim().length < 5}
                  onClick={() => aoDesfazer(motivo.trim())}
                >
                  Desfazer
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setMotivo(null)}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-sm">
            {p.sugestao_forca === 'email' &&
              `Sugestão: ${p.sugestao_nome}. O e-mail é igual.`}
            {p.sugestao_forca === 'nome' &&
              `Sugestão: ${p.sugestao_nome}. Só o nome é igual, confira se é a mesma pessoa.`}
            {!p.sugestao_forca && 'Nenhum login parecido.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={escolha} onValueChange={setEscolha}>
              <SelectTrigger className="w-72" aria-label={`Login de ${nome}`}>
                <SelectValue placeholder="Escolha o login" />
              </SelectTrigger>
              <SelectContent>
                {logins.map(l => (
                  <SelectItem key={chaveDoLogin(l)} value={chaveDoLogin(l)}>
                    {nomeDoLogin(l)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              disabled={ocupado || !escolha}
              onClick={() => {
                const [vendedor, login] = escolha.split('|');
                aoConfirmar(vendedor || null, login || null);
              }}
            >
              {p.ativo ? 'Confirmar o par' : 'Confirmar e retirar o acesso'}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

/** O Departamento Pessoal diz quem é a pessoa; aqui o administrador diz qual é o login dela. */
export function ColaboradoresDpCard() {
  const { pessoas, semPar, confirmar, desfazer } = useColaboradoresDp();
  const ocupado = confirmar.isPending || desfazer.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Link2 className="h-4 w-4" aria-hidden="true" />
          Pessoas do Departamento Pessoal
        </CardTitle>
        <CardDescription>
          Confirme o login de cada pessoa uma vez. Depois disso, quem for desligado lá
          perde o acesso aqui na hora. Nada é apagado.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {(pessoas.isLoading || semPar.isLoading) && <Skeleton className="h-24 w-full" />}
        {(pessoas.isError || semPar.isError) && (
          <div role="alert" className="space-y-2 text-sm">
            <p className="text-destructive">Não foi possível carregar as pessoas.</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void pessoas.refetch();
                void semPar.refetch();
              }}
            >
              Tentar de novo
            </Button>
          </div>
        )}
        {pessoas.data && semPar.data && pessoas.data.length === 0 && (
          <p className="text-sm text-muted-foreground">
            O Departamento Pessoal ainda não mandou ninguém. A lista chega na carga única.
          </p>
        )}
        {pessoas.data && semPar.data && pessoas.data.length > 0 && (
          <ul className="space-y-4">
            {pessoas.data.map(p => (
              <Pessoa
                key={`${p.dp_colaborador_id}-${p.situacao}`}
                pessoa={p}
                logins={semPar.data}
                ocupado={ocupado}
                aoConfirmar={(vendedorId, loginId) =>
                  confirmar.mutate({ pessoa: p.dp_colaborador_id, vendedorId, loginId })
                }
                aoDesfazer={motivo =>
                  desfazer.mutate({ pessoa: p.dp_colaborador_id, motivo })
                }
              />
            ))}
          </ul>
        )}
        {semPar.data && semPar.data.length > 0 && (
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer font-medium">
              Logins sem par: {semPar.data.length}. Continuam entrando.
            </summary>
            <ul className="mt-2 space-y-1 text-muted-foreground">
              {semPar.data.map(l => (
                <li key={chaveDoLogin(l)}>{nomeDoLogin(l)}</li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
