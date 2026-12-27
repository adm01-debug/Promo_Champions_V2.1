import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import {
  Loader2,
  Save,
  MessageCircle,
  Clock,
  Zap,
  History,
  RotateCcw,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { useUserRoles } from '@/hooks/useUserRoles';
import { useFollowUpSettings } from '@/hooks/follow-up/useFollowUpData';

const REQUIRED_VARIABLES = ['{{client_name}}', '{{product_name}}', '{{status}}'];

export function FollowUpSettings() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { isAdmin } = useUserRoles();
  const [whatsappTemplate, setWhatsappTemplate] = useState('');
  const [cadenceDays, setCadenceDays] = useState('');
  const [autoReactivate, setAutoReactivate] = useState(false);
  const [cadenceAlerts, setCadenceAlerts] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const { data: settings, isLoading } = useFollowUpSettings();

  useEffect(() => {
    if (settings) {
      setWhatsappTemplate(settings.whatsapp_template || '');
      setCadenceDays(settings.cadence_days?.join(', ') || '');
      setAutoReactivate(settings.auto_reactivate_class_a || false);
      setCadenceAlerts(settings.cadence_alerts_enabled || false);
    }
  }, [settings]);

  const { data: versions = [] } = useQuery({
    queryKey: ['template-versions', settings?.id],
    queryFn: async () => {
      if (!settings?.id) return [];
      const { data, error } = await supabase
        .from('whatsapp_template_versions')
        .select('*')
        .eq('template_id', settings.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!settings?.id,
  });

  const missingVariables = useMemo(() => {
    return REQUIRED_VARIABLES.filter(v => !whatsappTemplate.includes(v));
  }, [whatsappTemplate]);

  const updateSettings = useMutation({
    mutationFn: async (newTemplate?: string) => {
      if (!isAdmin)
        throw new Error('Apenas administradores podem alterar as configurações.');

      const targetTemplate = newTemplate !== undefined ? newTemplate : whatsappTemplate;
      const days = cadenceDays
        .split(',')
        .map(d => parseInt(d.trim()))
        .filter(d => d > 0);

      // 1. Create a version record if template changed
      if (settings?.whatsapp_template && settings.whatsapp_template !== targetTemplate) {
        await supabase.from('whatsapp_template_versions').insert({
          template_id: settings.id,
          body: settings.whatsapp_template,
          version_number: (versions[0]?.version_number || 0) + 1,
          created_by: user?.id,
        });
      }

      // 2. Update settings
      const { error } = await supabase
        .from('follow_up_settings')
        .update({
          whatsapp_template: targetTemplate,
          cadence_days: days,
          auto_reactivate_class_a: autoReactivate,
          cadence_alerts_enabled: cadenceAlerts,
          updated_at: new Date().toISOString(),
        })
        .eq('id', settings?.id || '');

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Configurações atualizadas com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['follow-up-settings'] });
      queryClient.invalidateQueries({ queryKey: ['template-versions'] });
      setIsPreviewOpen(false);
    },
    onError: (error: unknown) => {
      toast.error(
        'Erro ao atualizar configurações: ' +
          (error instanceof Error ? error.message : String(error))
      );
    },
  });

  const handleRevert = (versionBody: string) => {
    setWhatsappTemplate(versionBody);
    toast.info('Template restaurado do histórico. Salve para aplicar.');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const previewMessage = whatsappTemplate
    .replace('{{client_name}}', 'João Silva')
    .replace('{{product_name}}', 'Plano Premium')
    .replace('{{status}}', 'Negociação');

  return (
    <div className="space-y-6">
      {!isAdmin && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg flex items-start gap-3 text-amber-800">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p className="text-sm">
            Você está em modo de visualização. Apenas usuários com perfil{' '}
            <strong>Administrador</strong> podem alterar estas configurações.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-section-title flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-green-500" />
                Template do WhatsApp
              </CardTitle>
              <CardDescription>
                Personalize a mensagem padrão enviada para os leads.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label htmlFor="template">Mensagem</Label>
                  {missingVariables.length > 0 && (
                    <Badge
                      variant="destructive"
                      className="text-[10px] uppercase font-black px-1 h-5"
                    >
                      Faltam Variáveis
                    </Badge>
                  )}
                </div>
                <Textarea
                  id="template"
                  value={whatsappTemplate}
                  onChange={e => setWhatsappTemplate(e.target.value)}
                  placeholder="Ex: Olá {{client_name}}..."
                  className={`min-h-[120px] ${missingVariables.length > 0 ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                  disabled={!isAdmin}
                />

                {missingVariables.length > 0 && (
                  <p className="text-[10px] text-destructive flex items-center gap-1 font-medium">
                    <AlertCircle className="h-3 w-3" />
                    Variáveis obrigatórias ausentes: {missingVariables.join(', ')}
                  </p>
                )}

                <p className="text-[10px] text-muted-foreground">
                  Variáveis disponíveis:{' '}
                  {REQUIRED_VARIABLES.map(v => (
                    <code key={v} className="bg-muted px-1 rounded mx-0.5">
                      {v}
                    </code>
                  ))}
                </p>
              </div>

              <div className="flex justify-between items-center">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => setIsPreviewOpen(true)}
                >
                  <Eye className="h-4 w-4" />
                  Revisar Preview
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-section-title flex items-center gap-2">
                <Clock className="h-5 w-5 text-blue-500" />
                Cadências de Follow-up
              </CardTitle>
              <CardDescription>
                Defina os dias de inatividade para disparar alertas.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="cadence">Dias de Cadência (separados por vírgula)</Label>
                <Input
                  id="cadence"
                  value={cadenceDays}
                  onChange={e => setCadenceDays(e.target.value)}
                  placeholder="Ex: 3, 5, 15"
                  disabled={!isAdmin}
                />
                <div className="flex gap-2 mt-2">
                  {cadenceDays.split(',').map(
                    (d, i) =>
                      d.trim() && (
                        <Badge key={i} variant="secondary">
                          D+{d.trim()}
                        </Badge>
                      )
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 p-4 rounded-xl border">
                <div className="space-y-0.5">
                  <Label htmlFor="cadence-alerts" className="text-sm font-bold">
                    Avisar nos dias de cadência
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Aviso no app ao vendedor, 1x por dia, quando um negócio aberto
                    completa esses dias sem movimento. O que passou antes de ligar não é
                    avisado.
                  </p>
                </div>
                <Switch
                  id="cadence-alerts"
                  checked={cadenceAlerts}
                  onCheckedChange={setCadenceAlerts}
                  disabled={!isAdmin}
                />
              </div>

              <div className="flex items-center justify-between gap-4 p-4 bg-primary/5 rounded-xl border border-primary/10">
                <div className="space-y-0.5">
                  <Label className="text-sm font-bold flex items-center gap-2">
                    <Zap className="h-4 w-4 text-amber-500" />
                    Reativação Automática (Classe A)
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Gerar tarefa automaticamente para leads Classe A congelados.
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Lead Score 80+ e 15 dias sem movimento. Roda 1x por dia e vale para
                    quem congelar depois de ligado. Se a tarefa automática de negócio
                    parado ainda estiver pendente, ela vira prioridade alta em vez de
                    duplicar.
                  </p>
                </div>
                <Switch
                  checked={autoReactivate}
                  onCheckedChange={setAutoReactivate}
                  disabled={!isAdmin}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="h-full">
          <CardHeader>
            <CardTitle className="text-section-title flex items-center gap-2">
              <History className="h-5 w-5 text-muted-foreground" />
              Histórico de Versões
            </CardTitle>
            <CardDescription>
              Acompanhe e reverta para versões anteriores do template.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-4">
                {versions.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    Nenhuma versão anterior registrada.
                  </p>
                )}
                {versions.map(v => (
                  <div
                    key={v.id}
                    className="p-3 border rounded-lg hover:border-primary/30 transition-colors group"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <Badge variant="outline" className="text-[10px] mb-1">
                          Versão {v.version_number}
                        </Badge>
                        <p className="text-[10px] text-muted-foreground">
                          {format(new Date(v.created_at), "dd/MM/yyyy 'às' HH:mm", {
                            locale: ptBR,
                          })}
                        </p>
                      </div>
                      {isAdmin && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleRevert(v.body)}
                          title="Restaurar esta versão"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-3 italic">
                      "{v.body}"
                    </p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {isAdmin && (
        <div className="flex justify-end">
          <Button
            onClick={() => updateSettings.mutate(undefined)}
            disabled={updateSettings.isPending || missingVariables.length > 0}
            className="gap-2"
          >
            {updateSettings.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Salvar Configurações
          </Button>
        </div>
      )}

      {/* Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-section-title flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-green-500" />
              Preview do Template
            </DialogTitle>
            <DialogDescription>
              Veja como a mensagem será exibida para o cliente antes de salvar.
            </DialogDescription>
          </DialogHeader>
          <div className="py-6 px-4 bg-muted/30 rounded-lg border border-dashed border-primary/20 relative">
            <div className="absolute top-2 right-2">
              <Badge variant="outline" className="text-[10px] font-bold">
                WHATSAPP MOCKUP
              </Badge>
            </div>
            <div className="space-y-4">
              <div className="flex justify-start">
                <div className="bg-white dark:bg-zinc-800 p-3 rounded-2xl rounded-tl-none shadow-sm max-w-[85%] border border-border/50">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {previewMessage}
                  </p>
                  <span className="text-[10px] text-muted-foreground mt-1 block text-right">
                    10:45
                  </span>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>
              Fechar
            </Button>
            {isAdmin && (
              <Button
                onClick={() => updateSettings.mutate(undefined)}
                disabled={updateSettings.isPending || missingVariables.length > 0}
              >
                {updateSettings.isPending ? 'Salvando...' : 'Confirmar e Salvar'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
