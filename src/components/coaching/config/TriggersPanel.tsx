import { useState } from 'react';
import { toast } from 'sonner';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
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
import {
  TIPOS_DE_ACAO,
  rotuloDaAcao,
  validarGatilho,
} from '@/components/conversational/coaching/coachingConfig';
import {
  useAtivosDeEnablement,
  useCallIntelligenceTriggers,
  useRemoverGatilho,
  useSalvarGatilho,
} from '@/hooks/coaching/useCoachingConfig';

export function TriggersPanel() {
  const gatilhos = useCallIntelligenceTriggers();
  const ativos = useAtivosDeEnablement();
  const salvar = useSalvarGatilho();
  const remover = useRemoverGatilho();
  const [palavra, setPalavra] = useState('');
  const [acao, setAcao] = useState<string>('battlecard');
  const [ativoId, setAtivoId] = useState<string>('');

  const tituloDoAtivo = (id: string | null) =>
    ativos.data?.find(a => a.id === id)?.title ?? 'Material indisponível';

  const adicionar = () => {
    const erro = validarGatilho(palavra, ativoId || null);
    if (erro) {
      toast.error(erro);
      return;
    }
    salvar.mutate(
      {
        trigger_keyword: palavra.trim(),
        action_type: acao,
        target_asset_id: ativoId,
        is_active: true,
      },
      {
        onSuccess: () => {
          setPalavra('');
          setAtivoId('');
        },
      }
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Gatilhos de inteligência de chamada</CardTitle>
        <CardDescription>
          Quando a palavra-chave aparece na transcrição ou no resumo da chamada, o
          material escolhido é sugerido ao vendedor na tela da chamada.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 md:grid-cols-4 items-end">
          <Input
            placeholder="Palavra-chave (ex.: concorrente, prazo)"
            aria-label="Palavra-chave"
            value={palavra}
            onChange={e => setPalavra(e.target.value)}
          />
          <Select value={acao} onValueChange={setAcao}>
            <SelectTrigger aria-label="Tipo de ação">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIPOS_DE_ACAO.map(t => (
                <SelectItem key={t.valor} value={t.valor}>
                  {t.rotulo}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={ativoId} onValueChange={setAtivoId} disabled={ativos.isLoading}>
            <SelectTrigger aria-label="Material sugerido">
              <SelectValue placeholder="Material sugerido" />
            </SelectTrigger>
            <SelectContent>
              {(ativos.data ?? []).map(a => (
                <SelectItem key={a.id} value={a.id}>
                  {a.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={adicionar} disabled={salvar.isPending}>
            Adicionar gatilho
          </Button>
        </div>
        {ativos.isError && (
          <p className="text-xs text-destructive">
            Não foi possível carregar os materiais de enablement.
          </p>
        )}
        {!ativos.isLoading && !ativos.isError && !ativos.data?.length && (
          <p className="text-xs text-muted-foreground">
            Nenhum material ativo em Sales Enablement. Cadastre um material para poder
            vinculá-lo a um gatilho.
          </p>
        )}

        {gatilhos.isLoading ? (
          <Skeleton className="h-32" />
        ) : gatilhos.isError ? (
          <p className="text-sm text-destructive">
            Não foi possível carregar os gatilhos:{' '}
            {gatilhos.error instanceof Error
              ? gatilhos.error.message
              : 'erro desconhecido'}
          </p>
        ) : !gatilhos.data?.length ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhum gatilho cadastrado.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Palavra-chave</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead>Material</TableHead>
                <TableHead>Ativo</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {gatilhos.data.map(g => (
                <TableRow key={g.id}>
                  <TableCell className="font-medium">{g.trigger_keyword}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{rotuloDaAcao(g.action_type)}</Badge>
                  </TableCell>
                  <TableCell>{tituloDoAtivo(g.target_asset_id)}</TableCell>
                  <TableCell>
                    <Switch
                      checked={g.is_active !== false}
                      aria-label={`Ativar gatilho ${g.trigger_keyword}`}
                      onCheckedChange={v =>
                        salvar.mutate({
                          id: g.id,
                          trigger_keyword: g.trigger_keyword,
                          action_type: g.action_type ?? 'battlecard',
                          target_asset_id: g.target_asset_id ?? '',
                          is_active: v,
                        })
                      }
                      disabled={!g.target_asset_id}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      disabled={remover.isPending}
                      onClick={() => remover.mutate(g.id)}
                    >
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
  );
}
