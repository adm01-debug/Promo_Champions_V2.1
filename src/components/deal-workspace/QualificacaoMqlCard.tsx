import { useEffect, useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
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
  useMqlQualifications,
  useSaveMqlQualification,
} from '@/hooks/deal-workspace/useMqlQualification';
import {
  QUALIFICACAO_VAZIA,
  ROTULO_DO_STATUS,
  STATUS_DA_QUALIFICACAO,
  paraEntrada,
  pontuarBant,
  sugerirStatus,
  type EntradaDeQualificacao,
  type StatusDaQualificacao,
} from '@/lib/pipeline/qualificacaoMql';
import { EstadoDaConsulta } from './EstadoDaConsulta';

type CampoDeTexto = keyof Omit<EntradaDeQualificacao, 'qualification_status'>;

const CAMPOS_BANT: Array<{ chave: CampoDeTexto; rotulo: string; dica: string }> = [
  { chave: 'budget_range', rotulo: 'Budget (orçamento)', dica: 'Ex.: R$ 50 a 100 mil' },
  {
    chave: 'authority_level',
    rotulo: 'Authority (autoridade)',
    dica: 'Ex.: Diretor comercial',
  },
  {
    chave: 'need_urgency',
    rotulo: 'Need (necessidade/urgência)',
    dica: 'Ex.: Alta, evento em 30 dias',
  },
  { chave: 'timeline', rotulo: 'Timeline (prazo)', dica: 'Ex.: decisão no 1º trimestre' },
];

export function QualificacaoMqlCard({ saleId }: { saleId: string }) {
  const { data, isLoading, error, refetch } = useMqlQualifications(saleId);
  const salvar = useSaveMqlQualification(saleId);
  const atual = data?.[0];
  const [form, setForm] = useState<EntradaDeQualificacao>(QUALIFICACAO_VAZIA);

  useEffect(() => {
    setForm(atual ? paraEntrada(atual) : QUALIFICACAO_VAZIA);
  }, [atual]);

  const bant = pontuarBant(form);
  const sugerido = sugerirStatus(bant);
  const set = (chave: CampoDeTexto, valor: string) =>
    setForm(f => ({ ...f, [chave]: valor }));

  return (
    <Card className="glass border-border/40">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="flex items-center gap-2 text-section-title">
          <ClipboardCheck className="h-4 w-4 text-primary" />
          Qualificação MQL (BANT)
        </CardTitle>
        <Badge variant="outline">BANT {bant.pontos}/4</Badge>
      </CardHeader>
      <CardContent>
        <EstadoDaConsulta
          isLoading={isLoading}
          error={error}
          isEmpty={false}
          textoVazio=""
          onRetry={() => refetch()}
        >
          {!atual && (
            <p className="mb-3 text-xs text-muted-foreground">
              Este negócio ainda não foi qualificado. Preencha o BANT e salve.
            </p>
          )}
          <form
            className="grid gap-3 md:grid-cols-2"
            onSubmit={e => {
              e.preventDefault();
              salvar.mutate({ id: atual?.id, entrada: form });
            }}
            aria-label="Formulário de qualificação MQL"
          >
            {CAMPOS_BANT.map(c => (
              <div key={c.chave} className="space-y-1">
                <Label htmlFor={`mql-${c.chave}`}>{c.rotulo}</Label>
                <Input
                  id={`mql-${c.chave}`}
                  placeholder={c.dica}
                  value={form[c.chave]}
                  onChange={e => set(c.chave, e.target.value)}
                />
              </div>
            ))}
            <div className="space-y-1">
              <Label htmlFor="mql-pain_points">Dores (uma por linha)</Label>
              <Textarea
                id="mql-pain_points"
                rows={2}
                value={form.pain_points}
                onChange={e => set('pain_points', e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="mql-competitors">Concorrentes (um por linha)</Label>
              <Textarea
                id="mql-competitors"
                rows={2}
                value={form.competitors}
                onChange={e => set('competitors', e.target.value)}
              />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="mql-decision_process">Processo de decisão</Label>
              <Textarea
                id="mql-decision_process"
                rows={2}
                value={form.decision_process}
                onChange={e => set('decision_process', e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Status</Label>
              <Select
                value={form.qualification_status}
                onValueChange={v =>
                  setForm(f => ({
                    ...f,
                    qualification_status: v as StatusDaQualificacao,
                  }))
                }
              >
                <SelectTrigger aria-label="Status da qualificação">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_DA_QUALIFICACAO.map(s => (
                    <SelectItem key={s} value={s}>
                      {ROTULO_DO_STATUS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {sugerido !== form.qualification_status && (
                <p className="text-[11px] text-muted-foreground">
                  Pelo BANT, o status sugerido é{' '}
                  {ROTULO_DO_STATUS[sugerido].toLowerCase()}.
                </p>
              )}
            </div>
            {form.qualification_status === 'unqualified' && (
              <div className="space-y-1">
                <Label htmlFor="mql-unqualified_reason">Motivo da desqualificação</Label>
                <Input
                  id="mql-unqualified_reason"
                  value={form.unqualified_reason}
                  onChange={e => set('unqualified_reason', e.target.value)}
                />
              </div>
            )}
            {form.qualification_status === 'nurture' && (
              <div className="space-y-1">
                <Label htmlFor="mql-nurture_reason">Motivo da nutrição</Label>
                <Input
                  id="mql-nurture_reason"
                  value={form.nurture_reason}
                  onChange={e => set('nurture_reason', e.target.value)}
                />
              </div>
            )}
            <div className="flex justify-end md:col-span-2">
              <Button type="submit" disabled={salvar.isPending}>
                {salvar.isPending ? 'Salvando...' : 'Salvar qualificação'}
              </Button>
            </div>
          </form>
        </EstadoDaConsulta>
      </CardContent>
    </Card>
  );
}
