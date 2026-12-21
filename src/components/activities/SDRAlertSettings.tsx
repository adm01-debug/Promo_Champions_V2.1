import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Bell, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useSDRAlertConfigs } from '@/hooks/activities/useSDRAlertConfigs';
import {
  CONFIGS_PADRAO,
  type ConfigDeAlerta,
  type MetricaDeAlertaSDR,
} from '@/hooks/activities/sdrAlertConfigsHelpers';
import { FalhaDeLeituraDoPainel } from './FalhaDeLeituraDoPainel';

export function SDRAlertSettings() {
  const {
    configs: configsSalvas,
    isLoading,
    isError,
    refetch,
    salvar,
  } = useSDRAlertConfigs();
  const [loading, setLoading] = useState(false);
  const [configs, setConfigs] =
    useState<Record<MetricaDeAlertaSDR, ConfigDeAlerta>>(CONFIGS_PADRAO);

  // A tela usava só literais: o que o gestor salvava não voltava na próxima
  // visita. Agora o estado parte do que está gravado em sdr_alert_configs.
  const configsSalvasJson = JSON.stringify(configsSalvas);
  useEffect(() => {
    if (isLoading || isError) return;
    setConfigs(
      JSON.parse(configsSalvasJson) as Record<MetricaDeAlertaSDR, ConfigDeAlerta>
    );
  }, [isLoading, isError, configsSalvasJson]);

  const handleSave = async () => {
    setLoading(true);
    try {
      await salvar.mutateAsync(configs);

      toast.success(
        'Configurações salvas: Seus alertas automáticos foram atualizados com sucesso.'
      );
    } catch (error) {
      console.error(error);
      toast.error('Erro ao salvar: Ocorreu um erro ao tentar salvar suas configurações.');
    } finally {
      setLoading(false);
    }
  };

  // Limiar não lido não pode virar limiar de fábrica na tela: o gestor acharia
  // que o alerta está valendo 40% quando pode ter salvo outro valor.
  if (isError) {
    return (
      <FalhaDeLeituraDoPainel
        titulo="Alertas Automáticos SDR"
        icone={<Bell className="h-4 w-4 text-primary" />}
      >
        <AlertTriangle className="h-8 w-8 mx-auto text-destructive/50" />
        <p className="text-xs font-medium text-destructive">
          Não foi possível carregar seus limiares de alerta
        </p>
        <p className="text-[10px] text-muted-foreground">
          A leitura falhou agora. Os limiares não são os de fábrica — não foram lidos, e
          salvar sobrescreveria o que está gravado.
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </FalhaDeLeituraDoPainel>
    );
  }

  return (
    <Card className="glass border-border/40 dark:border-glow">
      <CardHeader>
        <CardTitle className="text-section-title text-sm font-medium flex items-center gap-2">
          <Bell className="h-4 w-4 text-primary" />
          Alertas Automáticos SDR
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-xs font-bold uppercase tracking-wider">
                Taxa de Rejeição Crítica
              </Label>
              <p className="text-[10px] text-muted-foreground">
                Alerta quando "Sem Interesse" supera este %
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Input
                type="number"
                className="w-16 h-8 text-xs text-center"
                value={configs.rejection_rate.threshold}
                onChange={e =>
                  setConfigs({
                    ...configs,
                    rejection_rate: {
                      ...configs.rejection_rate,
                      threshold: Number(e.target.value),
                    },
                  })
                }
              />
              <Switch
                checked={configs.rejection_rate.active}
                onCheckedChange={checked =>
                  setConfigs({
                    ...configs,
                    rejection_rate: { ...configs.rejection_rate, active: checked },
                  })
                }
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-xs font-bold uppercase tracking-wider">
                Taxa de "Não Atendeu"
              </Label>
              <p className="text-[10px] text-muted-foreground">
                Alerta quando a produtividade de voz cai
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Input
                type="number"
                className="w-16 h-8 text-xs text-center"
                value={configs.no_answer_rate.threshold}
                onChange={e =>
                  setConfigs({
                    ...configs,
                    no_answer_rate: {
                      ...configs.no_answer_rate,
                      threshold: Number(e.target.value),
                    },
                  })
                }
              />
              <Switch
                checked={configs.no_answer_rate.active}
                onCheckedChange={checked =>
                  setConfigs({
                    ...configs,
                    no_answer_rate: { ...configs.no_answer_rate, active: checked },
                  })
                }
              />
            </div>
          </div>
        </div>

        <p className="text-[10px] text-muted-foreground">
          Os limiares valem para o painel "Efetividade SDR", na aba Performance: a taxa
          acima do limiar aparece marcada como fora do limite.
        </p>

        <Button
          className="w-full h-9 text-xs font-bold gap-2"
          onClick={handleSave}
          disabled={loading || isLoading}
        >
          <Save className="h-3 w-3" />
          {isLoading ? 'Carregando...' : loading ? 'Salvando...' : 'Salvar Configurações'}
        </Button>
      </CardContent>
    </Card>
  );
}
