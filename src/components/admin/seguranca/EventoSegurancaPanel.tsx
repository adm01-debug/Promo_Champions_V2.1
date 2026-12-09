import { useState, type FormEvent } from 'react';
import { ClipboardPen } from 'lucide-react';

import { SecurityEventsPanel } from '@/components/security/SecurityEventsPanel';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
import { useRegistrarEventoSeguranca } from '@/hooks/security/useAdminSeguranca';
import {
  LIMITE_DESCRICAO_EVENTO,
  LIMITE_TIPO_EVENTO,
  ROTULO_SEVERIDADE,
  SEVERIDADES_EVENTO,
  validarEventoManual,
  type EventoManual,
} from '@/lib/security/securityEvent';

export function EventoSegurancaPanel() {
  const registrar = useRegistrarEventoSeguranca();
  const [tipo, setTipo] = useState('');
  const [severidade, setSeveridade] = useState('');
  const [descricao, setDescricao] = useState('');
  const [erros, setErros] = useState<Partial<Record<keyof EventoManual, string>>>({});

  function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validarEventoManual({ tipo, severidade, descricao });
    if (!r.ok) {
      setErros(r.erros);
      return;
    }
    setErros({});
    registrar.mutate(r.evento, {
      onSuccess: () => {
        setTipo('');
        setSeveridade('');
        setDescricao('');
      },
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardPen className="h-5 w-5 text-primary" />
            Registrar evento de segurança
          </CardTitle>
          <CardDescription>
            Para incidentes percebidos fora do sistema (ex.: aparelho perdido, e-mail
            suspeito). O evento fica gravado com o seu usuário. Não inclua senhas nem
            códigos na descrição.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={enviar} className="space-y-4" noValidate>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="evento-tipo">Tipo do evento</Label>
                <Input
                  id="evento-tipo"
                  maxLength={LIMITE_TIPO_EVENTO}
                  value={tipo}
                  onChange={e => setTipo(e.target.value)}
                  placeholder="ex.: aparelho_perdido"
                />
                {erros.tipo && <p className="text-xs text-destructive">{erros.tipo}</p>}
              </div>
              <div className="space-y-1">
                <Label htmlFor="evento-severidade">Severidade</Label>
                <Select value={severidade} onValueChange={setSeveridade}>
                  <SelectTrigger id="evento-severidade">
                    <SelectValue placeholder="Escolha a severidade" />
                  </SelectTrigger>
                  <SelectContent>
                    {SEVERIDADES_EVENTO.map(s => (
                      <SelectItem key={s} value={s}>
                        {ROTULO_SEVERIDADE[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {erros.severidade && (
                  <p className="text-xs text-destructive">{erros.severidade}</p>
                )}
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="evento-descricao">Descrição</Label>
              <Textarea
                id="evento-descricao"
                rows={4}
                maxLength={LIMITE_DESCRICAO_EVENTO}
                value={descricao}
                onChange={e => setDescricao(e.target.value)}
              />
              {erros.descricao && (
                <p className="text-xs text-destructive">{erros.descricao}</p>
              )}
            </div>
            <Button type="submit" disabled={registrar.isPending}>
              {registrar.isPending ? 'Registrando…' : 'Registrar evento'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <SecurityEventsPanel />
    </div>
  );
}
