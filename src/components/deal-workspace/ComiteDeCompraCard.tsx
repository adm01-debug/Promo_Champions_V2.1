import { useState } from 'react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  useBuyingCommittee,
  useDeleteCommitteeMember,
  useSaveCommitteeMember,
} from '@/hooks/deal-workspace/useBuyingCommittee';
import {
  INFLUENCIA_MAX,
  INFLUENCIA_MIN,
  MEMBRO_VAZIO,
  PAPEIS_DO_COMITE,
  ROTULO_DA_COBERTURA,
  ROTULO_DO_PAPEL,
  ROTULO_DO_SENTIMENTO,
  SENTIMENTOS,
  paraEntrada,
  resumirComite,
  type EntradaDeMembro,
  type MembroDoComite,
  type PapelDoComite,
  type SentimentoDoMembro,
} from '@/lib/pipeline/comiteDeCompra';
import { EstadoDaConsulta } from './EstadoDaConsulta';

const COR_DO_SENTIMENTO: Record<string, string> = {
  positive: 'bg-success/15 text-success border-success/30',
  neutral: 'bg-muted text-muted-foreground border-border',
  negative: 'bg-destructive/15 text-destructive border-destructive/30',
};

export function ComiteDeCompraCard({ saleId }: { saleId: string }) {
  const { data, isLoading, error, refetch } = useBuyingCommittee(saleId);
  const salvar = useSaveCommitteeMember(saleId);
  const remover = useDeleteCommitteeMember(saleId);
  const [editando, setEditando] = useState<string | 'novo' | null>(null);
  const [form, setForm] = useState<EntradaDeMembro>(MEMBRO_VAZIO);

  const membros = data ?? [];
  const resumo = resumirComite(membros);

  const abrir = (membro?: MembroDoComite) => {
    setForm(membro ? paraEntrada(membro) : MEMBRO_VAZIO);
    setEditando(membro ? membro.id : 'novo');
  };

  const enviar = () => {
    salvar.mutate(
      { id: editando && editando !== 'novo' ? editando : undefined, entrada: form },
      { onSuccess: () => setEditando(null) }
    );
  };

  return (
    <Card className="glass border-border/40">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-section-title">
            <Users className="h-4 w-4 text-primary" />
            Comitê de compra
          </CardTitle>
          {!isLoading && !error && (
            <p className="mt-1 text-xs text-muted-foreground">
              {ROTULO_DA_COBERTURA[resumo.cobertura]}
              {resumo.influenciaMedia !== null &&
                ` · influência média ${resumo.influenciaMedia}`}
              {resumo.singleThreaded && ' · single-threaded'}
              {!resumo.temDecisor && resumo.total > 0 && ' · sem decisor mapeado'}
              {resumo.temBloqueador && ' · há bloqueador'}
            </p>
          )}
        </div>
        <Button size="sm" onClick={() => abrir()} disabled={editando !== null}>
          <Plus className="mr-1 h-4 w-4" /> Adicionar contato
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {editando !== null && (
          <form
            className="grid gap-3 rounded-lg border border-border/50 p-3 md:grid-cols-2"
            onSubmit={e => {
              e.preventDefault();
              enviar();
            }}
            aria-label="Formulário do contato do comitê"
          >
            <div className="space-y-1">
              <Label htmlFor="comite-nome">Nome do contato</Label>
              <Input
                id="comite-nome"
                value={form.contact_name}
                onChange={e => setForm({ ...form, contact_name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Papel</Label>
              <Select
                value={form.role}
                onValueChange={v => setForm({ ...form, role: v })}
              >
                <SelectTrigger aria-label="Papel no comitê">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAPEIS_DO_COMITE.map(p => (
                    <SelectItem key={p} value={p}>
                      {ROTULO_DO_PAPEL[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Sentimento</Label>
              <Select
                value={form.sentiment}
                onValueChange={v => setForm({ ...form, sentiment: v })}
              >
                <SelectTrigger aria-label="Sentimento">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SENTIMENTOS.map(s => (
                    <SelectItem key={s} value={s}>
                      {ROTULO_DO_SENTIMENTO[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Nível de influência</Label>
              <Select
                value={String(form.influence_level)}
                onValueChange={v => setForm({ ...form, influence_level: Number(v) })}
              >
                <SelectTrigger aria-label="Nível de influência">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from(
                    { length: INFLUENCIA_MAX - INFLUENCIA_MIN + 1 },
                    (_, i) => INFLUENCIA_MIN + i
                  ).map(n => (
                    <SelectItem key={n} value={String(n)}>
                      {n}{' '}
                      {n === INFLUENCIA_MIN
                        ? '(baixa)'
                        : n === INFLUENCIA_MAX
                          ? '(alta)'
                          : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="comite-notas">Observações</Label>
              <Textarea
                id="comite-notas"
                rows={2}
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2 md:col-span-2">
              <Button type="button" variant="ghost" onClick={() => setEditando(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={salvar.isPending}>
                {salvar.isPending ? 'Salvando...' : 'Salvar contato'}
              </Button>
            </div>
          </form>
        )}

        <EstadoDaConsulta
          isLoading={isLoading}
          error={error}
          isEmpty={membros.length === 0}
          textoVazio="Nenhum contato mapeado neste negócio. Adicione quem decide, influencia e usa."
          onRetry={() => refetch()}
        >
          <ul className="space-y-2">
            {membros.map(m => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/40 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{m.contact_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {ROTULO_DO_PAPEL[m.role as PapelDoComite] ?? m.role} · influência{' '}
                    {m.influence_level ?? '—'}
                  </p>
                  {m.notes && (
                    <p className="mt-1 text-xs text-muted-foreground">{m.notes}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge
                    variant="outline"
                    className={COR_DO_SENTIMENTO[m.sentiment ?? 'neutral']}
                  >
                    {ROTULO_DO_SENTIMENTO[
                      (m.sentiment ?? 'neutral') as SentimentoDoMembro
                    ] ?? m.sentiment}
                  </Badge>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Editar ${m.contact_name}`}
                    onClick={() => abrir(m)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Remover ${m.contact_name}`}
                    disabled={remover.isPending}
                    onClick={() => remover.mutate(m.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </EstadoDaConsulta>
        <p className="text-[11px] text-muted-foreground">
          O cálculo de risco do negócio lê o mapa de stakeholders
          (buying_committee_members), não este cadastro simples.
        </p>
      </CardContent>
    </Card>
  );
}
