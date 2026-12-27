import { useState } from 'react';
import { CheckCircle2, Mail, Paperclip, ShieldAlert } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/hooks/usePermissions';
import {
  useOverrideQuoteApprovalFreeEmail,
  useQuoteApprovalEvidences,
  useRegisterQuoteClientApproval,
  useUploadQuoteApprovalEvidence,
  type QuoteApprovalEvidence,
} from '@/hooks/useQuoteApprovalEvidence';
import {
  ROTULO_CLASSIFICACAO,
  emailValido,
  extensaoDoArquivo,
  lerCabecalhosDoEml,
  sugerirClassificacao,
  validarArquivoDeProva,
  type ClassificacaoSugerida,
} from '@/lib/quotes/emailDeAprovacao';

interface Props {
  quoteId: string;
  titulo: string;
  /**
   * Quem usa a prova para outra coisa que não aprovar o orçamento (alteração de
   * pedido formalizado) recebe o id dela aqui, em vez do registro padrão.
   */
  confirmacao?: {
    rotulo: string;
    pendente: boolean;
    onConfirmar: (evidenceId: string, fechar: () => void) => void;
  };
}

interface Formulario {
  remetenteEmail: string;
  remetenteNome: string | null;
  assunto: string;
  recebidoEm: string;
  messageId: string | null;
  inReplyTo: string | null;
  dkim: string | null;
  spf: string | null;
  dmarc: string | null;
  classificacao: ClassificacaoSugerida;
}

const FORMULARIO_VAZIO: Formulario = {
  remetenteEmail: '',
  remetenteNome: null,
  assunto: '',
  recebidoEm: '',
  messageId: null,
  inReplyTo: null,
  dkim: null,
  spf: null,
  dmarc: null,
  classificacao: 'indefinida',
};

function paraInputLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return format(d, "yyyy-MM-dd'T'HH:mm");
}

function ProvaItem({
  prova,
  quoteId,
  podeLiberar,
  confirmando,
  onConfirmar,
}: {
  prova: QuoteApprovalEvidence;
  quoteId: string;
  podeLiberar: boolean;
  confirmando?: boolean;
  onConfirmar?: (evidenceId: string) => void;
}) {
  const [justificativa, setJustificativa] = useState('');
  const registrar = useRegisterQuoteClientApproval();
  const liberar = useOverrideQuoteApprovalFreeEmail();
  const registrando = registrar.isPending || Boolean(confirmando);
  const gratuito = Boolean(prova.is_free_email);
  const liberado = Boolean(prova.override_by);
  const bloqueado = gratuito && !liberado;
  const classificacao = prova.suggested_classification as ClassificacaoSugerida;

  return (
    <li className="rounded-md border p-3 space-y-2" data-testid="prova-de-aprovacao">
      <div className="flex flex-wrap items-center gap-2">
        <Mail className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-sm font-medium break-all">{prova.sender_email}</span>
        <Badge variant="outline" className="text-[10px]">
          {ROTULO_CLASSIFICACAO[classificacao] ?? ROTULO_CLASSIFICACAO.indefinida}
        </Badge>
        {gratuito && (
          <Badge
            variant="outline"
            className="text-[10px] text-status-warning border-status-warning/40"
          >
            E-mail gratuito{liberado ? ' — liberado' : ''}
          </Badge>
        )}
      </div>
      {prova.subject && (
        <p className="text-xs text-muted-foreground line-clamp-1">{prova.subject}</p>
      )}
      <p className="text-[11px] text-muted-foreground">
        {prova.received_at
          ? `Recebido em ${format(new Date(prova.received_at), "dd MMM yyyy 'às' HH:mm", { locale: ptBR })}`
          : 'Data de recebimento não informada'}
        {prova.file_name ? ` · ${prova.file_name}` : ''}
      </p>
      {liberado && prova.override_reason && (
        <p className="text-[11px] italic text-muted-foreground">
          Liberado pelo coordenador: “{prova.override_reason}”
        </p>
      )}

      {bloqueado && (
        <div className="flex items-start gap-2 rounded bg-status-warning/10 p-2 text-xs">
          <ShieldAlert className="h-3.5 w-3.5 mt-0.5 shrink-0 text-status-warning" />
          <span>
            E-mail gratuito não formaliza aprovação (RN-24). Só o coordenador pode
            liberar, com justificativa.
          </span>
        </div>
      )}

      {bloqueado && podeLiberar && (
        <div className="space-y-1">
          <Label htmlFor={`justificativa-${prova.id}`} className="text-xs">
            Justificativa da liberação (coordenador)
          </Label>
          <Textarea
            id={`justificativa-${prova.id}`}
            value={justificativa}
            onChange={e => setJustificativa(e.target.value)}
            placeholder="Ex.: cliente MEI sem domínio próprio; confirmado por telefone"
            rows={2}
          />
          <Button
            size="sm"
            variant="outline"
            disabled={justificativa.trim().length < 10 || liberar.isPending}
            onClick={() =>
              liberar.mutate({ quoteId, evidenceId: prova.id, justificativa })
            }
          >
            {liberar.isPending ? 'Liberando…' : 'Liberar e-mail gratuito'}
          </Button>
        </div>
      )}

      <Button
        size="sm"
        className="gap-1"
        disabled={bloqueado || registrando}
        onClick={() =>
          onConfirmar
            ? onConfirmar(prova.id)
            : registrar.mutate({ quoteId, evidenceId: prova.id })
        }
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        {registrando ? 'Registrando…' : 'Confirmar: este e-mail é a aprovação'}
      </Button>
    </li>
  );
}

/**
 * "Registrar aprovação (e-mail do cliente)" — RN-24, fase 1.
 *
 * A aprovação só vale com prova por e-mail corporativo do cliente; WhatsApp não
 * formaliza. Enquanto o Fuxico (fase 2) não entrega o e-mail sozinho, o
 * vendedor anexa a resposta do cliente (.eml, .msg ou PDF do e-mail) e confirma
 * que é a aprovação. E-mail gratuito fica bloqueado até o coordenador liberar.
 */
export const RegistrarAprovacaoDialog = ({ quoteId, titulo, confirmacao }: Props) => {
  const [aberto, setAberto] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [erroArquivo, setErroArquivo] = useState<string | null>(null);
  const [form, setForm] = useState<Formulario>(FORMULARIO_VAZIO);
  const { isAdmin, isManager } = usePermissions();
  const podeLiberar = isAdmin || isManager;
  const provas = useQuoteApprovalEvidences(aberto ? quoteId : null);
  const anexar = useUploadQuoteApprovalEvidence();

  const limpar = () => {
    setArquivo(null);
    setErroArquivo(null);
    setForm(FORMULARIO_VAZIO);
  };

  const escolherArquivo = async (f: File | null) => {
    setArquivo(f);
    setErroArquivo(f ? validarArquivoDeProva(f) : null);
    if (!f || extensaoDoArquivo(f.name) !== '.eml') return;
    try {
      const cab = lerCabecalhosDoEml(await f.text());
      setForm(atual => ({
        ...atual,
        remetenteEmail: cab.remetenteEmail ?? atual.remetenteEmail,
        remetenteNome: cab.remetenteNome,
        assunto: cab.assunto ?? atual.assunto,
        recebidoEm: paraInputLocal(cab.recebidoEm) || atual.recebidoEm,
        messageId: cab.messageId,
        inReplyTo: cab.inReplyTo,
        dkim: cab.dkim,
        spf: cab.spf,
        dmarc: cab.dmarc,
        classificacao: sugerirClassificacao(cab.corpo),
      }));
    } catch {
      // Cabeçalho ilegível: o vendedor preenche à mão.
    }
  };

  const podeAnexar =
    Boolean(arquivo) &&
    !erroArquivo &&
    emailValido(form.remetenteEmail) &&
    !anexar.isPending;

  const enviar = () => {
    if (!arquivo || !podeAnexar) return;
    anexar.mutate(
      {
        quoteId,
        arquivo,
        remetenteEmail: form.remetenteEmail,
        remetenteNome: form.remetenteNome,
        assunto: form.assunto.trim() || null,
        recebidoEm: form.recebidoEm ? new Date(form.recebidoEm).toISOString() : null,
        messageId: form.messageId,
        inReplyTo: form.inReplyTo,
        dkim: form.dkim,
        spf: form.spf,
        dmarc: form.dmarc,
        classificacao: form.classificacao,
      },
      { onSuccess: limpar }
    );
  };

  const lista = provas.data ?? [];

  return (
    <Dialog
      open={aberto}
      onOpenChange={a => {
        setAberto(a);
        if (a) limpar();
      }}
    >
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="gap-1 text-xs text-status-success border-status-success/30"
        >
          <CheckCircle2 className="h-3 w-3" />
          {confirmacao?.rotulo ?? 'Registrar aprovação (e-mail do cliente)'}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar aprovação do cliente</DialogTitle>
          <DialogDescription>
            "{titulo}": a aprovação só vale com o e-mail corporativo do cliente
            respondendo ao seu e-mail. WhatsApp não formaliza.
          </DialogDescription>
        </DialogHeader>

        <section className="space-y-2" aria-label="Provas anexadas">
          <h4 className="text-sm font-medium">E-mails do cliente neste orçamento</h4>
          {provas.isLoading && <Skeleton className="h-16 w-full" />}
          {provas.isError && (
            <p className="text-xs text-destructive" role="alert">
              Não foi possível carregar as provas. Feche e abra de novo.
            </p>
          )}
          {!provas.isLoading && !provas.isError && lista.length === 0 && (
            <p className="text-xs text-muted-foreground">
              Nenhum e-mail anexado ainda. Anexe abaixo a resposta do cliente.
            </p>
          )}
          {lista.length > 0 && (
            <ul className="space-y-2">
              {lista.map(p => (
                <ProvaItem
                  key={p.id}
                  prova={p}
                  quoteId={quoteId}
                  podeLiberar={podeLiberar}
                  confirmando={confirmacao?.pendente}
                  onConfirmar={
                    confirmacao &&
                    (id => confirmacao.onConfirmar(id, () => setAberto(false)))
                  }
                />
              ))}
            </ul>
          )}
        </section>

        <section
          className="space-y-2 border-t pt-3"
          aria-label="Anexar e-mail do cliente"
        >
          <h4 className="text-sm font-medium flex items-center gap-1">
            <Paperclip className="h-3.5 w-3.5" /> Anexar e-mail do cliente
          </h4>
          <div className="space-y-1">
            <Label htmlFor="prova-arquivo">Arquivo (.eml, .msg ou PDF do e-mail)</Label>
            <Input
              id="prova-arquivo"
              type="file"
              accept=".eml,.msg,.pdf,message/rfc822,application/vnd.ms-outlook,application/pdf"
              onChange={e => void escolherArquivo(e.target.files?.[0] ?? null)}
            />
            {erroArquivo && (
              <p className="text-xs text-destructive" role="alert">
                {erroArquivo}
              </p>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="prova-remetente">E-mail de quem aprovou (obrigatório)</Label>
            <Input
              id="prova-remetente"
              type="email"
              value={form.remetenteEmail}
              onChange={e => setForm(f => ({ ...f, remetenteEmail: e.target.value }))}
              placeholder="compras@empresa.com.br"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="prova-assunto">Assunto</Label>
              <Input
                id="prova-assunto"
                value={form.assunto}
                onChange={e => setForm(f => ({ ...f, assunto: e.target.value }))}
                placeholder="RE: Sua proposta … [ORC-…]"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="prova-recebido">Recebido em</Label>
              <Input
                id="prova-recebido"
                type="datetime-local"
                value={form.recebidoEm}
                onChange={e => setForm(f => ({ ...f, recebidoEm: e.target.value }))}
              />
            </div>
          </div>
          {form.classificacao !== 'indefinida' && (
            <p className="text-xs text-muted-foreground">
              Sugestão do sistema: {ROTULO_CLASSIFICACAO[form.classificacao]}. Quem
              confirma é você.
            </p>
          )}
          <Button size="sm" variant="outline" disabled={!podeAnexar} onClick={enviar}>
            {anexar.isPending ? 'Anexando…' : 'Anexar prova'}
          </Button>
        </section>
      </DialogContent>
    </Dialog>
  );
};
