import { useEffect, useState } from 'react';
import { Loader2, Send, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useInviteUser, type InviteRole } from '@/hooks/admin/useInviteUser';

const ROLE_OPTIONS: { value: InviteRole; label: string }[] = [
  { value: 'salesperson', label: 'Vendedor' },
  { value: 'manager', label: 'Gestor' },
  { value: 'admin', label: 'Administrador' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Convite de acesso ao sistema — o substituto do autocadastro público.
 * Sem isso, fechar "Allow new users to sign up" no Supabase tiraria da
 * empresa a forma de admitir gente (etapa 001 do plano de QA).
 */
export function InviteUserDialog() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<InviteRole>('salesperson');
  const invite = useInviteUser();

  useEffect(() => {
    if (!open) {
      setEmail('');
      setFullName('');
      setRole('salesperson');
      invite.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const emailValido = EMAIL_RE.test(email.trim());

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!emailValido || invite.isPending) return;
    invite.mutate(
      { email: email.trim(), fullName: fullName.trim() || undefined, role },
      { onSuccess: () => setOpen(false) }
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <UserPlus className="h-4 w-4" />
          Convidar
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Convidar para o sistema</DialogTitle>
          <DialogDescription>
            O convidado recebe um e-mail para definir a senha. O acesso vale imediatamente
            após a confirmação.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="invite-email">E-mail</Label>
            <Input
              id="invite-email"
              type="email"
              autoComplete="off"
              placeholder="nome@empresa.com.br"
              value={email}
              onChange={e => setEmail(e.target.value)}
              aria-invalid={email.length > 0 && !emailValido}
              required
            />
            {email.length > 0 && !emailValido && (
              <p className="text-xs text-destructive">Informe um e-mail válido.</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-name">Nome (opcional)</Label>
            <Input
              id="invite-name"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="Como aparece no ranking"
              maxLength={120}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-role">Papel</Label>
            <select
              id="invite-role"
              value={role}
              onChange={e => setRole(e.target.value as InviteRole)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {ROLE_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!emailValido || invite.isPending}
              className="gap-2"
            >
              {invite.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Enviar convite
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
