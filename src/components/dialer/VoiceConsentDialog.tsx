import { useEffect, useState } from 'react';
import { Mic, MicOff, ShieldCheck } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  useRegisterVoiceConsent,
  useRevokeVoiceConsent,
  useVoiceRecordingConsent,
} from '@/hooks/dialer/useVoiceConsent';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Telefone da parte remota — o mesmo que vai no Dial do Twilio. */
  telefone: string;
  /** Chamado quando o usuário decide discar (com ou sem gravação). */
  onDiscar: () => void;
}

/**
 * Pergunta pelo consentimento de gravação ANTES de discar.
 *
 * A gravação da chamada só é ligada pela twilio-call-twiml quando o telefone
 * tem consentimento ativo (purpose='voice_recording'). Este diálogo é o único
 * lugar do sistema que registra esse consentimento — sem ele a gravação nunca
 * acontece. Também é por aqui que se revoga, porque a LGPD exige a retirada ser
 * tão simples quanto o consentimento.
 *
 * Discar sem gravar é sempre permitido: a ligação acontece, só não é gravada.
 */
export const VoiceConsentDialog = ({ open, onOpenChange, telefone, onDiscar }: Props) => {
  const {
    data: consentido,
    isLoading,
    isError,
    refetch,
  } = useVoiceRecordingConsent(open ? telefone : null);
  const registrar = useRegisterVoiceConsent();
  const revogar = useRevokeVoiceConsent();
  const [confirmou, setConfirmou] = useState(false);
  const [evidencia, setEvidencia] = useState('');

  useEffect(() => {
    if (open) {
      setConfirmou(false);
      setEvidencia('');
    }
  }, [open]);

  const discarSemGravar = () => {
    onOpenChange(false);
    onDiscar();
  };

  const registrarEDiscar = async () => {
    await registrar.mutateAsync({
      telefone,
      evidencia: evidencia.trim() || undefined,
    });
    onOpenChange(false);
    onDiscar();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mic className="h-4 w-4" /> Gravar esta chamada?
          </DialogTitle>
          <DialogDescription>
            A gravação de voz só é permitida com consentimento do titular (LGPD, art. 7º).
            Sem consentimento registrado a ligação acontece normalmente, apenas sem
            gravação.
          </DialogDescription>
        </DialogHeader>

        {isLoading && (
          <p className="text-sm text-muted-foreground">Verificando consentimento…</p>
        )}

        {isError && (
          <div className="space-y-2">
            <p className="text-sm text-destructive">
              Não foi possível verificar o consentimento deste telefone.
            </p>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}

        {!isLoading && !isError && consentido === true && (
          <div className="space-y-3">
            <p className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              Este telefone já tem consentimento ativo — a chamada será gravada.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => revogar.mutate(telefone)}
              disabled={revogar.isPending}
            >
              <MicOff className="h-4 w-4 mr-2" />
              {revogar.isPending ? 'Revogando…' : 'Revogar consentimento'}
            </Button>
          </div>
        )}

        {!isLoading && !isError && consentido === false && (
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <Checkbox
                id="consentimento-voz"
                checked={confirmou}
                onCheckedChange={v => setConfirmou(v === true)}
              />
              <Label
                htmlFor="consentimento-voz"
                className="text-sm font-normal leading-snug cursor-pointer"
              >
                O titular foi informado e autorizou a gravação desta chamada.
              </Label>
            </div>
            <div className="space-y-1">
              <Label
                htmlFor="evidencia-consentimento"
                className="text-xs text-muted-foreground"
              >
                Como o consentimento foi obtido (opcional, fica no registro)
              </Label>
              <Textarea
                id="evidencia-consentimento"
                value={evidencia}
                onChange={e => setEvidencia(e.target.value)}
                placeholder="Ex.: autorizou verbalmente no início da ligação de hoje"
                rows={2}
              />
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={discarSemGravar}>
            <MicOff className="h-4 w-4 mr-2" /> Ligar sem gravar
          </Button>
          {consentido === true ? (
            <Button onClick={discarSemGravar}>
              <Mic className="h-4 w-4 mr-2" /> Ligar e gravar
            </Button>
          ) : (
            <Button
              onClick={registrarEDiscar}
              disabled={!confirmou || registrar.isPending || isLoading || isError}
            >
              <Mic className="h-4 w-4 mr-2" />
              {registrar.isPending ? 'Registrando…' : 'Registrar consentimento e ligar'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
