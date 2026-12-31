import { useState } from 'react';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Helmet } from 'react-helmet-async';
import { useFeatureFlags, useFeatureFlag } from '@/hooks/useFeatureFlags';
import {
  useCreateFeatureFlag,
  useUpdateFeatureFlag,
  useDeleteFeatureFlag,
} from '@/hooks/useFeatureFlagsAdmin';
import { PageTransition, itemVariants } from '@/components/transitions/PageTransition';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Flag, Plus, Trash2, Users, Percent } from 'lucide-react';
import { toast } from 'sonner';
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { PageHeader } from '@/components/shared/PageHeader';

const FeatureFlagsAdmin = () => {
  const [showAdd, setShowAdd] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const { flags, isLoading, isError, error, refetch } = useFeatureFlags();
  const testFlag = useFeatureFlag('experimental_ui');

  const updateFlag = useUpdateFeatureFlag();
  const createFlag = useCreateFeatureFlag();
  const deleteFlag = useDeleteFeatureFlag();

  const [flagToDelete, setFlagToDelete] = useState<{ id: string; key: string } | null>(
    null
  );

  const handleCreate = () => {
    if (!newKey.trim()) {
      toast.error('Key obrigatória');
      return;
    }
    createFlag.mutate(
      {
        key: newKey.trim().toLowerCase().replace(/\s+/g, '_'),
        description: newDesc || null,
        is_enabled: false,
        rollout_percentage: 100,
      },
      {
        onSuccess: () => {
          setNewKey('');
          setNewDesc('');
          setShowAdd(false);
          toast.success('Feature flag criada');
        },
      }
    );
  };

  return (
    <>
      <Helmet>
        <title>Feature Flags | Promo Champions</title>
        <meta
          name="description"
          content="Gerencie feature flags e rollout progressivo."
        />
      </Helmet>
      <PageTransition>
        <div className="container max-w-4xl mx-auto p-4 md:p-6 lg:p-8 space-y-6">
          <motion.div variants={itemVariants}>
            <PageHeader
              title="Feature Flags"
              titleClassName="font-display"
              subtitle={
                <>
                  <p>Controle de funcionalidades com rollout progressivo</p>
                  {testFlag && (
                    <Badge
                      variant="outline"
                      className="mt-2 bg-primary/10 border-primary/20 text-primary animate-pulse"
                    >
                      Modo Experimental Ativado
                    </Badge>
                  )}
                </>
              }
              actions={
                <Button onClick={() => setShowAdd(!showAdd)} size="sm" className="gap-2">
                  <Plus className="h-4 w-4" /> Nova Flag
                </Button>
              }
            />
          </motion.div>

          {showAdd && (
            <motion.div variants={itemVariants}>
              <Card className="p-4 glass border-border/40 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Input
                    placeholder="key_da_feature"
                    value={newKey}
                    onChange={e => setNewKey(e.target.value)}
                  />
                  <Input
                    placeholder="Descrição (opcional)"
                    value={newDesc}
                    onChange={e => setNewDesc(e.target.value)}
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" size="sm" onClick={() => setShowAdd(false)}>
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleCreate}
                    disabled={createFlag.isPending}
                  >
                    Criar
                  </Button>
                </div>
              </Card>
            </motion.div>
          )}

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
          ) : isError ? (
            <QueryErrorState error={error} onRetry={() => refetch()} />
          ) : !flags?.length ? (
            <Card className="p-8 text-center glass border-border/40">
              <Flag className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="font-display font-semibold">Nenhuma feature flag</p>
            </Card>
          ) : (
            <motion.div variants={itemVariants} className="space-y-3">
              {flags.map(flag => (
                <Card
                  key={flag.id}
                  className={cn(
                    'p-4 glass border-border/40',
                    !flag.is_enabled && 'opacity-60'
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={cn(
                        'p-2 rounded-lg',
                        flag.is_enabled ? 'bg-status-success/10' : 'bg-muted'
                      )}
                    >
                      <Flag
                        className={cn(
                          'h-4 w-4',
                          flag.is_enabled
                            ? 'text-status-success'
                            : 'text-muted-foreground'
                        )}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <code className="text-sm font-mono font-semibold">
                          {flag.key}
                        </code>
                        <Badge
                          variant={flag.is_enabled ? 'default' : 'secondary'}
                          className="text-[10px]"
                        >
                          {flag.is_enabled ? 'ON' : 'OFF'}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {flag.description && (
                          <p className="text-xs text-muted-foreground mr-2">
                            {flag.description}
                          </p>
                        )}
                        {flag.allowed_roles?.map((role: string) => (
                          <Badge
                            key={role}
                            variant="outline"
                            className="text-[9px] py-0 h-4 uppercase"
                          >
                            {role}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 min-w-[140px]">
                        <Percent className="h-3 w-3 text-muted-foreground" />
                        <Slider
                          value={[flag.rollout_percentage]}
                          onValueCommit={v =>
                            updateFlag.mutate(
                              { id: flag.id, patch: { rollout_percentage: v[0] } },
                              { onSuccess: () => toast.success('Rollout atualizado') }
                            )
                          }
                          max={100}
                          step={5}
                          className="w-20"
                        />
                        <span className="text-xs font-mono w-8 text-right">
                          {flag.rollout_percentage}%
                        </span>
                      </div>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              disabled={updateFlag.isPending}
                              onClick={() => {
                                const roles = prompt(
                                  'Cargos permitidos (separados por vírgula):',
                                  flag.allowed_roles?.join(', ') || ''
                                );
                                if (roles !== null) {
                                  updateFlag.mutate(
                                    {
                                      id: flag.id,
                                      patch: {
                                        allowed_roles: roles
                                          .split(',')
                                          .map(r => r.trim())
                                          .filter(Boolean),
                                      },
                                    },
                                    {
                                      onSuccess: () =>
                                        toast.success('Regras de acesso atualizadas'),
                                    }
                                  );
                                }
                              }}
                            >
                              <Users className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Restringir por Cargo</TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <Switch
                        checked={flag.is_enabled}
                        onCheckedChange={checked =>
                          updateFlag.mutate(
                            { id: flag.id, patch: { is_enabled: checked } },
                            { onSuccess: () => toast.success('Flag atualizada') }
                          )
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => setFlagToDelete({ id: flag.id, key: flag.key })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </motion.div>
          )}
        </div>
      </PageTransition>

      <AlertDialog
        open={!!flagToDelete}
        onOpenChange={open => !open && setFlagToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir a chave “{flagToDelete?.key}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Excluir é definitivo e afeta todos os usuários. Se o objetivo é só desligar
              a funcionalidade, desative em vez de excluir — desativar é reversível.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-muted text-foreground hover:bg-muted/80"
              onClick={() => {
                if (!flagToDelete) return;
                updateFlag.mutate(
                  { id: flagToDelete.id, patch: { is_enabled: false } },
                  {
                    onSuccess: () => {
                      toast.success(`Chave ${flagToDelete.key} desativada`);
                      setFlagToDelete(null);
                    },
                  }
                );
              }}
            >
              Desativar
            </AlertDialogAction>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (!flagToDelete) return;
                deleteFlag.mutate(flagToDelete.id, {
                  onSuccess: () => {
                    toast.success('Feature flag removida');
                    setFlagToDelete(null);
                  },
                });
              }}
            >
              Excluir definitivamente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default FeatureFlagsAdmin;
