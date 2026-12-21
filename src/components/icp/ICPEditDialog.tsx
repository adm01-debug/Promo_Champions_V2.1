import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Target } from 'lucide-react';

export type ICPMatchOverride = 'auto' | 'sim' | 'nao';

interface ICPEditForm {
  ramo_atividade: string;
  grupo_nicho: string;
  capital_social: string;
  num_colaboradores: string;
  match_override: ICPMatchOverride;
}

interface ICPEditDialogProps {
  open: boolean;
  onClose: () => void;
  form: ICPEditForm;
  onFormChange: (form: ICPEditForm) => void;
  onSave: () => void;
  isPending: boolean;
  /** Clientes ainda sem linha de ICP: quando vem preenchido, o dialogo cria a linha. */
  clientOptions?: { value: string; label: string }[];
  clientId?: string;
  onClientIdChange?: (clientId: string) => void;
}

export const ICPEditDialog = React.memo(function ICPEditDialog({
  open,
  onClose,
  form,
  onFormChange,
  onSave,
  isPending,
  clientOptions,
  clientId,
  onClientIdChange,
}: ICPEditDialogProps) {
  const isCreate = !!clientOptions;
  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-section-title flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            {isCreate ? 'Incluir Cliente no ICP' : 'Editar Dados ICP'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {isCreate && (
            <div className="space-y-2">
              <Label htmlFor="cliente-icp">Cliente</Label>
              <Select value={clientId} onValueChange={v => onClientIdChange?.(v)}>
                <SelectTrigger id="cliente-icp">
                  <SelectValue placeholder="Escolha um cliente sem ICP" />
                </SelectTrigger>
                <SelectContent>
                  {clientOptions.length === 0 ? (
                    <SelectItem value="__vazio__" disabled>
                      Todos os clientes ativos ja estao no ICP
                    </SelectItem>
                  ) : (
                    clientOptions.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="ramo">Ramo de Atividade</Label>
            <Input
              id="ramo"
              value={form.ramo_atividade}
              onChange={e => onFormChange({ ...form, ramo_atividade: e.target.value })}
              placeholder="Ex: Tecnologia, Varejo, Indústria..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nicho">Grupo/Nicho</Label>
            <Input
              id="nicho"
              value={form.grupo_nicho}
              onChange={e => onFormChange({ ...form, grupo_nicho: e.target.value })}
              placeholder="Ex: E-commerce, B2B, SaaS..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="capital">Capital Social (R$)</Label>
            <Input
              id="capital"
              type="number"
              value={form.capital_social}
              onChange={e => onFormChange({ ...form, capital_social: e.target.value })}
              placeholder="Ex: 500000"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="colaboradores">Número de Colaboradores</Label>
            <Input
              id="colaboradores"
              type="number"
              value={form.num_colaboradores}
              onChange={e => onFormChange({ ...form, num_colaboradores: e.target.value })}
              placeholder="Ex: 50"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="match">Match ICP</Label>
            <Select
              value={form.match_override}
              onValueChange={value =>
                onFormChange({ ...form, match_override: value as ICPMatchOverride })
              }
            >
              <SelectTrigger id="match">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Automático (pelo score)</SelectItem>
                <SelectItem value="sim">Sim, é match</SelectItem>
                <SelectItem value="nao">Não é match</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Automático recalcula pelo score a cada mudança de ramo, capital ou
              parâmetros; Sim/Não fixa a decisão manualmente.
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={onSave} disabled={isPending || (isCreate && !clientId)}>
            {isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
});
