import { useState, useEffect, useRef } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { knownDeviceService } from '@/services/knownDeviceService';
import { useAuth } from '@/contexts/AuthContext';
import {
  Monitor,
  Smartphone,
  Globe,
  Shield,
  ShieldCheck,
  Trash2,
  Clock,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

interface KnownDevice {
  id: string;
  device_fingerprint: string;
  device_name: string | null;
  browser: string | null;
  os: string | null;
  ip_address: string | null;
  location: string | null;
  first_seen_at: string | null;
  last_seen_at: string | null;
  is_trusted: boolean | null;
}

export const KnownDevices = () => {
  const { user } = useAuth();
  const [devices, setDevices] = useState<KnownDevice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const fetchGen = useRef(0);
  // Ref com o usuário ATUAL: um fetchDevices tardio (ex.: disparado por
  // toggleTrust iniciado antes da troca de usuário) lê daqui, não do
  // closure do render antigo — senão buscaria devices do usuário anterior.
  const userRef = useRef(user);
  userRef.current = user;

  const fetchDevices = async () => {
    const gen = ++fetchGen.current;
    const currentUser = userRef.current;

    if (!currentUser) {
      setDevices([]);
      setLoadError(false);
      setIsLoading(false);
      return;
    }

    const uid = currentUser.id;
    // Geracao + identidade do sujeito: uma resposta tardia so escreve se
    // ainda for o fetch mais recente E do mesmo usuario.
    const isCurrent = () => gen === fetchGen.current && userRef.current?.id === uid;

    try {
      const data = await knownDeviceService.listForUser(uid);
      if (isCurrent()) {
        setDevices(data);
        setLoadError(false);
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error fetching devices:', error);
      }
      if (isCurrent()) setLoadError(true);
    } finally {
      if (isCurrent()) setIsLoading(false);
    }
  };

  useEffect(() => {
    // Troca de usuário: esvazia a lista e volta ao skeleton — jamais exibe
    // devices do usuário anterior durante o fetch do novo.
    setDevices([]);
    setLoadError(false);
    setIsLoading(true);
    fetchGen.current++;
    fetchDevices();
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- incrementar fetchGen.current no cleanup e o mecanismo de invalidacao da resposta em voo; ler o valor corrente ali e proposital
      fetchGen.current++;
    };
  }, [user]);

  const toggleTrust = async (deviceId: string, currentTrust: boolean) => {
    try {
      await knownDeviceService.setTrusted(deviceId, !currentTrust);

      toast.success(
        currentTrust
          ? 'Dispositivo removido dos confiáveis'
          : 'Dispositivo marcado como confiável'
      );
      fetchDevices();
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error updating device:', error);
      }
      toast.error('Erro ao atualizar dispositivo');
    }
  };

  const removeDevice = async (deviceId: string) => {
    try {
      await knownDeviceService.remove(deviceId);

      toast.success('Dispositivo removido');
      fetchDevices();
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error removing device:', error);
      }
      toast.error('Erro ao remover dispositivo');
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-72 mt-2" />
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2].map(i => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <CardTitle>Dispositivos Conhecidos</CardTitle>
          </div>
          <CardDescription>
            Gerencie os dispositivos que acessaram sua conta. Você receberá um email
            quando um novo dispositivo for detectado.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert className="mb-4">
            <ShieldCheck className="h-4 w-4" />
            <AlertTitle>Proteção Ativa</AlertTitle>
            <AlertDescription>
              Você será notificado por email sempre que um login ocorrer de um dispositivo
              novo. Localização não é monitorada: o sistema não coleta geolocalização.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {devices.map(device => (
          <Card key={device.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                    {device.os?.toLowerCase().includes('android') ||
                    device.os?.toLowerCase().includes('ios') ? (
                      <Smartphone className="h-5 w-5" />
                    ) : (
                      <Monitor className="h-5 w-5" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">
                        {device.device_name || `${device.browser} em ${device.os}`}
                      </p>
                      {device.is_trusted && (
                        <Badge variant="default" className="text-xs bg-success">
                          <ShieldCheck className="h-3 w-3 mr-1" />
                          Confiável
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                      {device.ip_address && (
                        <span className="flex items-center gap-1">
                          <Globe className="h-3 w-3" />
                          {device.ip_address}
                        </span>
                      )}
                      {device.location && <span>{device.location}</span>}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Primeiro acesso:{' '}
                        {device.first_seen_at
                          ? formatDistanceToNow(new Date(device.first_seen_at), {
                              addSuffix: true,
                              locale: ptBR,
                            })
                          : 'N/A'}
                      </span>
                      <span>
                        Último acesso:{' '}
                        {device.last_seen_at
                          ? formatDistanceToNow(new Date(device.last_seen_at), {
                              addSuffix: true,
                              locale: ptBR,
                            })
                          : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant={device.is_trusted ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => toggleTrust(device.id, !!device.is_trusted)}
                  >
                    {device.is_trusted ? (
                      <Shield className="h-4 w-4" />
                    ) : (
                      <ShieldCheck className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeDevice(device.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {loadError && (
        <Alert variant="destructive">
          <Shield className="h-4 w-4" />
          <AlertTitle>Erro ao carregar dispositivos</AlertTitle>
          <AlertDescription>
            Não foi possível buscar seus dispositivos. Tente novamente.
          </AlertDescription>
        </Alert>
      )}

      {!loadError && devices.length === 0 && (
        <Alert>
          <Monitor className="h-4 w-4" />
          <AlertTitle>Nenhum dispositivo registrado</AlertTitle>
          <AlertDescription>
            Dispositivos serão registrados automaticamente quando você fizer login.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};
