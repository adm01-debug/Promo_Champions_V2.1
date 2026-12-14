import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AlertCircle, Link2, Link2Off, UserPlus } from 'lucide-react';
import { useSalespeopleMin } from '@/hooks/sales/useSalespeopleMin';
import {
  useExternalSellerMap,
  useLinkExternalSeller,
  useUnlinkExternalSeller,
  useUnmappedInboundSellers,
} from '@/hooks/admin/useExternalSellerMap';

export function SellerMapPanel() {
  const mapa = useExternalSellerMap();
  const pendentes = useUnmappedInboundSellers();
  const { data: vendedores } = useSalespeopleMin();
  const link = useLinkExternalSeller();
  const unlink = useUnlinkExternalSeller();

  /** Vendedor escolhido por e-mail externo pendente. */
  const [escolha, setEscolha] = useState<Record<string, string>>({});

  const erro = mapa.error ?? pendentes.error;
  if (erro) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="p-6 text-center space-y-2">
          <AlertCircle className="h-10 w-10 mx-auto text-destructive" />
          <p className="text-sm text-muted-foreground">
            Erro ao carregar os vínculos de vendedor:{' '}
            {erro instanceof Error ? erro.message : 'falha desconhecida'}
          </p>
        </CardContent>
      </Card>
    );
  }

  const vincular = (email: string, source: string, externalId?: string) => {
    const salespersonId = escolha[`${source}::${email}`];
    if (!salespersonId) return;
    link.mutate(
      { externalEmail: email, externalSource: source, salespersonId, externalId },
      {
        onSuccess: () =>
          setEscolha(prev => {
            const copia = { ...prev };
            delete copia[`${source}::${email}`];
            return copia;
          }),
      }
    );
  };

  const seletorVendedor = (valor: string | undefined, onChange: (v: string) => void) => (
    <Select value={valor ?? ''} onValueChange={onChange}>
      <SelectTrigger className="w-56" aria-label="Vendedor do CRM">
        <SelectValue placeholder="Escolha o vendedor..." />
      </SelectTrigger>
      <SelectContent>
        {(vendedores ?? []).length === 0 ? (
          <SelectItem value="sem-vendedor" disabled>
            Nenhum vendedor disponível
          </SelectItem>
        ) : (
          (vendedores ?? []).map(v => (
            <SelectItem key={v.id} value={v.id}>
              {v.name}
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-section-title flex items-center gap-2">
            <UserPlus className="h-4 w-4" />
            E-mails sem vendedor vinculado
          </CardTitle>
          <CardDescription>
            Orçamentos que chegaram com um e-mail de vendedor que não existe no CRM. Sem
            vínculo, a venda não entra para ninguém.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {pendentes.isLoading ? (
            <Skeleton className="h-16 w-full" />
          ) : (pendentes.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Todos os e-mails recebidos já têm vendedor vinculado.
            </p>
          ) : (
            (pendentes.data ?? []).map(p => {
              const chave = `${p.external_source}::${p.external_email}`;
              return (
                <div
                  key={chave}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-md border p-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium font-mono text-sm">
                        {p.external_email}
                      </span>
                      <Badge variant="outline">{p.external_source}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {p.quotes} {p.quotes === 1 ? 'orçamento' : 'orçamentos'} recebidos
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {seletorVendedor(escolha[chave], v =>
                      setEscolha(prev => ({ ...prev, [chave]: v }))
                    )}
                    <Button
                      size="sm"
                      disabled={!escolha[chave] || link.isPending}
                      onClick={() =>
                        vincular(p.external_email, p.external_source, p.external_id)
                      }
                    >
                      <Link2 className="h-4 w-4 mr-2" />
                      Vincular
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-section-title">Vínculos ativos</CardTitle>
          <CardDescription>
            {(mapa.data ?? []).length} de-para entre o e-mail do sistema externo e o
            vendedor do CRM.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {mapa.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : (mapa.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum vínculo cadastrado ainda.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>E-mail externo</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Vendedor do CRM</TableHead>
                  <TableHead>Trocar para</TableHead>
                  <TableHead className="text-right">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(mapa.data ?? []).map(row => (
                  <TableRow key={row.id}>
                    <TableCell className="font-mono text-xs">
                      {row.external_email ?? row.external_id}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{row.external_source}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">{row.salesperson_name}</TableCell>
                    <TableCell>
                      {seletorVendedor(escolha[`troca::${row.id}`], v => {
                        setEscolha(prev => ({ ...prev, [`troca::${row.id}`]: v }));
                        link.mutate({
                          externalEmail: row.external_email ?? row.external_id,
                          externalSource: row.external_source,
                          salespersonId: v,
                          externalId: row.external_id,
                        });
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={unlink.isPending}
                        onClick={() => unlink.mutate(row.id)}
                      >
                        <Link2Off className="h-4 w-4 mr-2" />
                        Remover
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
