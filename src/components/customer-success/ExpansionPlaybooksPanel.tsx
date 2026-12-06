import { useState } from 'react';
import { AlertCircle, AlertTriangle, Pencil, Plus, Trash2 } from 'lucide-react';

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { Json } from '@/integrations/supabase/types';
import {
  EXPANSION_TYPES,
  EXPANSION_TYPE_LABELS,
  TRIGGER_HINTS,
  TRIGGER_LABELS,
  TRIGGER_TYPES,
  descreverConfig,
  gatilhoInerte,
  useAccountTiers,
  useDeletePlaybook,
  useExpansionPlaybooks,
  useSavePlaybook,
  useTogglePlaybook,
  type ExpansionPlaybook,
  type ExpansionType,
  type TriggerType,
} from '@/hooks/customer-success/useExpansionPlaybooks';

interface FormState {
  name: string;
  description: string;
  triggerType: TriggerType;
  expansionType: ExpansionType;
  recommendedAction: string;
  tiers: string;
  minScore: string;
  minAdoption: string;
  isActive: boolean;
}

const FORM_VAZIO: FormState = {
  name: '',
  description: '',
  triggerType: 'health_score',
  expansionType: 'upsell',
  recommendedAction: '',
  tiers: '',
  minScore: '70',
  minAdoption: '60',
  isActive: true,
};

function formDoPlaybook(p: ExpansionPlaybook): FormState {
  const cfg = (p.trigger_config ?? {}) as Record<string, unknown>;
  const triggerType = (TRIGGER_TYPES as readonly string[]).includes(p.trigger_type)
    ? (p.trigger_type as TriggerType)
    : 'health_score';
  return {
    name: p.name,
    description: p.description ?? '',
    triggerType,
    expansionType: p.expansion_type,
    recommendedAction: p.recommended_action ?? '',
    tiers: Array.isArray(cfg.tiers) ? (cfg.tiers as unknown[]).join(', ') : '',
    minScore: String(cfg.min_score ?? 70),
    minAdoption: String(cfg.min_adoption ?? 60),
    isActive: p.is_active,
  };
}

/** Monta o `trigger_config` no formato exato que o detector lê. */
function configDoForm(form: FormState): NonNullable<Json> {
  switch (form.triggerType) {
    case 'tier':
      return {
        tiers: form.tiers
          .split(',')
          .map(t => t.trim())
          .filter(Boolean),
      };
    case 'health_score':
      return { min_score: Number(form.minScore) || 0 };
    case 'usage_threshold':
      return { min_adoption: Number(form.minAdoption) || 0 };
  }
}

export function ExpansionPlaybooksPanel() {
  const { data, isLoading, error } = useExpansionPlaybooks();
  const { data: tiersExistentes } = useAccountTiers();
  const salvar = useSavePlaybook();
  const alternar = useTogglePlaybook();
  const excluir = useDeletePlaybook();

  const [aberto, setAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(FORM_VAZIO);
  const [paraExcluir, setParaExcluir] = useState<ExpansionPlaybook | null>(null);

  const playbooks = data ?? [];

  const abrirNovo = () => {
    setEditandoId(null);
    setForm(FORM_VAZIO);
    setAberto(true);
  };

  const abrirEdicao = (p: ExpansionPlaybook) => {
    setEditandoId(p.id);
    setForm(formDoPlaybook(p));
    setAberto(true);
  };

  const submeter = () => {
    if (!form.name.trim()) return;
    salvar.mutate(
      {
        id: editandoId ?? undefined,
        input: {
          name: form.name.trim(),
          description: form.description.trim() || null,
          trigger_type: form.triggerType,
          trigger_config: configDoForm(form),
          recommended_action: form.recommendedAction.trim() || null,
          expansion_type: form.expansionType,
          is_active: form.isActive,
        },
      },
      { onSuccess: () => setAberto(false) }
    );
  };

  if (error) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="p-6 text-center space-y-2">
          <AlertCircle className="h-10 w-10 mx-auto text-destructive" />
          <p className="text-sm text-muted-foreground">
            Erro ao carregar os playbooks de expansão:{' '}
            {error instanceof Error ? error.message : 'falha desconhecida'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass border-border/50">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="text-section-title text-sm">
            Playbooks de expansão
          </CardTitle>
          <CardDescription>
            As regras que geram as oportunidades acima. Só playbook ativo é avaliado pela
            detecção.
          </CardDescription>
        </div>
        <Button size="sm" onClick={abrirNovo}>
          <Plus className="h-4 w-4 mr-2" />
          Novo playbook
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : playbooks.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhum playbook cadastrado — sem playbook ativo, a detecção não cria nenhuma
            oportunidade.
          </p>
        ) : (
          playbooks.map(p => (
            <div
              key={p.id}
              className="border border-border/40 rounded-lg p-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm">{p.name}</span>
                  <Badge variant="outline" className="text-[10px] uppercase">
                    {EXPANSION_TYPE_LABELS[p.expansion_type]}
                  </Badge>
                  {!p.is_active && (
                    <Badge variant="outline" className="text-[10px]">
                      Inativo
                    </Badge>
                  )}
                  {gatilhoInerte(p.trigger_type) && (
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-status-warning/15 text-status-warning border-status-warning/40 flex items-center gap-1"
                    >
                      <AlertTriangle className="h-3 w-3" />
                      Gatilho não reconhecido: nunca dispara
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {(TRIGGER_LABELS[p.trigger_type as TriggerType] ?? p.trigger_type) +
                    ' · ' +
                    descreverConfig(p)}
                </p>
                {p.recommended_action && (
                  <p className="text-xs text-muted-foreground">
                    Ação sugerida: {p.recommended_action}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Switch
                  checked={p.is_active}
                  disabled={alternar.isPending}
                  aria-label={`Ativar ${p.name}`}
                  onCheckedChange={valor =>
                    alternar.mutate({ id: p.id, isActive: valor })
                  }
                />
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Editar ${p.name}`}
                  onClick={() => abrirEdicao(p)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Excluir ${p.name}`}
                  onClick={() => setParaExcluir(p)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))
        )}
      </CardContent>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editandoId ? 'Editar playbook' : 'Novo playbook de expansão'}
            </DialogTitle>
            <DialogDescription>
              A detecção roda este playbook em todas as contas e cria uma oportunidade
              para cada conta que bater na regra.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="pb-nome">Nome</Label>
              <Input
                id="pb-nome"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="Contas premium prontas para upsell"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="pb-descricao">Descrição</Label>
              <Textarea
                id="pb-descricao"
                rows={2}
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Tipo de expansão</Label>
                <Select
                  value={form.expansionType}
                  onValueChange={valor =>
                    setForm({ ...form, expansionType: valor as ExpansionType })
                  }
                >
                  <SelectTrigger aria-label="Tipo de expansão">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPANSION_TYPES.map(t => (
                      <SelectItem key={t} value={t}>
                        {EXPANSION_TYPE_LABELS[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Gatilho</Label>
                <Select
                  value={form.triggerType}
                  onValueChange={valor =>
                    setForm({ ...form, triggerType: valor as TriggerType })
                  }
                >
                  <SelectTrigger aria-label="Gatilho">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TRIGGER_TYPES.map(t => (
                      <SelectItem key={t} value={t}>
                        {TRIGGER_LABELS[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              {TRIGGER_HINTS[form.triggerType]}
            </p>

            {form.triggerType === 'tier' && (
              <div className="space-y-1">
                <Label htmlFor="pb-tiers">Faixas, separadas por vírgula</Label>
                <Input
                  id="pb-tiers"
                  value={form.tiers}
                  onChange={e => setForm({ ...form, tiers: e.target.value })}
                  placeholder="enterprise, mid_market"
                />
                {(tiersExistentes ?? []).length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Faixas encontradas nas contas: {(tiersExistentes ?? []).join(', ')}
                  </p>
                )}
              </div>
            )}

            {form.triggerType === 'health_score' && (
              <div className="space-y-1">
                <Label htmlFor="pb-min-score">Nota de saúde mínima</Label>
                <Input
                  id="pb-min-score"
                  type="number"
                  value={form.minScore}
                  onChange={e => setForm({ ...form, minScore: e.target.value })}
                />
              </div>
            )}

            {form.triggerType === 'usage_threshold' && (
              <div className="space-y-1">
                <Label htmlFor="pb-min-adoption">Adoção mínima</Label>
                <Input
                  id="pb-min-adoption"
                  type="number"
                  value={form.minAdoption}
                  onChange={e => setForm({ ...form, minAdoption: e.target.value })}
                />
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="pb-acao">Ação sugerida ao vendedor</Label>
              <Textarea
                id="pb-acao"
                rows={2}
                value={form.recommendedAction}
                onChange={e => setForm({ ...form, recommendedAction: e.target.value })}
                placeholder="Ligar oferecendo o combo de fim de ano"
              />
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="pb-ativo"
                checked={form.isActive}
                onCheckedChange={valor => setForm({ ...form, isActive: valor })}
              />
              <Label htmlFor="pb-ativo">Ativo</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button disabled={!form.name.trim() || salvar.isPending} onClick={submeter}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={paraExcluir !== null}
        onOpenChange={aberta => !aberta && setParaExcluir(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir playbook?</AlertDialogTitle>
            <AlertDialogDescription>
              {paraExcluir?.name} deixa de gerar novas oportunidades. As oportunidades já
              criadas continuam na lista, só perdem o vínculo com o playbook. Não tem
              volta.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (paraExcluir) excluir.mutate(paraExcluir.id);
                setParaExcluir(null);
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
