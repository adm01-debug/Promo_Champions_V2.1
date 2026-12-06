import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { StatusSmsMfa } from '@/hooks/security/useMfaSmsStatus';

interface EnvioDeCodigoSmsProps {
  status?: StatusSmsMfa;
  telefone: string;
  onTelefoneChange: (valor: string) => void;
  onEnviar: () => void;
}

/**
 * Pede o telefone e dispara o código. Só habilita o envio quando a RPC
 * mfa_sms_status confirma canal ativo e janela de reenvio liberada.
 */
export function EnvioDeCodigoSms({
  status,
  telefone,
  onTelefoneChange,
  onEnviar,
}: EnvioDeCodigoSmsProps) {
  const semCanal = status ? !status.canalPronto : false;
  const segundos = status?.segundosParaReenvio ?? 0;
  const bloqueado = semCanal || segundos > 0;

  return (
    <>
      {semCanal && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Envio de SMS indisponível</AlertTitle>
          <AlertDescription>
            Não há canal de SMS ativo nesta conta, então nenhum código chegaria ao seu
            telefone. Use o autenticador (TOTP) ou peça ao administrador para ativar o
            canal.
          </AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label>Número de telefone</Label>
        <div className="flex gap-2">
          <Input
            type="tel"
            placeholder="+55 11 99999-9999"
            value={telefone}
            onChange={e => onTelefoneChange(e.target.value)}
            disabled={semCanal}
          />
          <Button onClick={onEnviar} disabled={bloqueado}>
            {segundos > 0 ? `Aguarde ${segundos}s` : 'Enviar código'}
          </Button>
        </div>
      </div>
    </>
  );
}
