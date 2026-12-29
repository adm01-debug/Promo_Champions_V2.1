import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import {
  BUCKET_PROVAS_DE_APROVACAO,
  MENSAGENS_ERRO_APROVACAO,
  caminhoDaProva,
  codigoDoErroDeAprovacao,
  mimeDaProva,
  sha256Hex,
  validarArquivoDeProva,
  type ClassificacaoSugerida,
} from '@/lib/quotes/emailDeAprovacao';

/**
 * RN-24 (fase 1): provas de aprovação do orçamento (e-mail do cliente).
 * Tabela `quote_client_approval_evidence` + bucket privado
 * `quote-approval-evidence` + RPCs `register_quote_client_approval` e
 * `override_quote_approval_free_email` (migration 20261219640000).
 */
export type QuoteApprovalEvidence = Tables<'quote_client_approval_evidence'>;

export const quoteApprovalEvidenceKey = (quoteId: string) =>
  ['quote-approval-evidence', quoteId] as const;

export class ErroDeAprovacao extends Error {
  constructor(public readonly codigo: ReturnType<typeof codigoDoErroDeAprovacao>) {
    super(MENSAGENS_ERRO_APROVACAO[codigo]);
    this.name = 'ErroDeAprovacao';
  }
}

function erroDeAprovacao(erro: { message?: string; code?: string }): ErroDeAprovacao {
  return new ErroDeAprovacao(codigoDoErroDeAprovacao(erro));
}

export function useQuoteApprovalEvidences(quoteId: string | null | undefined) {
  return useQuery({
    queryKey: quoteApprovalEvidenceKey(quoteId ?? ''),
    enabled: Boolean(quoteId),
    queryFn: async (): Promise<QuoteApprovalEvidence[]> => {
      const { data, error } = await supabase
        .from('quote_client_approval_evidence')
        .select('*')
        .eq('quote_id', quoteId as string)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export interface NovaProvaManual {
  quoteId: string;
  arquivo: File;
  remetenteEmail: string;
  remetenteNome?: string | null;
  assunto?: string | null;
  recebidoEm?: string | null;
  messageId?: string | null;
  inReplyTo?: string | null;
  dkim?: string | null;
  spf?: string | null;
  dmarc?: string | null;
  classificacao: ClassificacaoSugerida;
}

/**
 * Vendedor anexa o e-mail do cliente: sobe o arquivo original para o bucket
 * privado (pasta = id do orçamento) e grava a prova com o sha256 do arquivo.
 */
export function useUploadQuoteApprovalEvidence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: NovaProvaManual): Promise<QuoteApprovalEvidence> => {
      const invalido = validarArquivoDeProva(p.arquivo);
      if (invalido) throw new Error(invalido);

      const bytes = await p.arquivo.arrayBuffer();
      const sha = await sha256Hex(bytes);
      const caminho = caminhoDaProva(p.quoteId, sha, p.arquivo.name);
      const mime = mimeDaProva(p.arquivo.name);

      const { error: upErr } = await supabase.storage
        .from(BUCKET_PROVAS_DE_APROVACAO)
        .upload(caminho, new Blob([bytes], { type: mime }), {
          contentType: mime,
          upsert: false,
        });
      // Mesmo arquivo já enviado antes (mesmo hash = mesmo caminho): segue para
      // a linha da prova, que acusa a duplicidade pelo índice único.
      if (upErr && !/exists|duplicate/i.test(upErr.message)) throw upErr;

      const { data, error } = await supabase
        .from('quote_client_approval_evidence')
        .insert({
          quote_id: p.quoteId,
          source: 'manual_upload',
          sender_email: p.remetenteEmail.trim().toLowerCase(),
          sender_name: p.remetenteNome ?? null,
          subject: p.assunto ?? null,
          received_at: p.recebidoEm ?? null,
          message_id: p.messageId ?? null,
          in_reply_to: p.inReplyTo ?? null,
          auth_dkim: p.dkim ?? null,
          auth_spf: p.spf ?? null,
          auth_dmarc: p.dmarc ?? null,
          storage_path: caminho,
          file_name: p.arquivo.name,
          mime_type: mime,
          file_size: p.arquivo.size,
          file_sha256: sha,
          suggested_classification: p.classificacao,
        })
        .select('*')
        .single();
      if (error) throw erroDeAprovacao(error);
      return data;
    },
    onSuccess: (_d, p) => {
      qc.invalidateQueries({ queryKey: quoteApprovalEvidenceKey(p.quoteId) });
      toast.success('E-mail do cliente anexado como prova');
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

/** Vendedor (ou gestão) confirma que a prova é a aprovação do cliente. */
export function useRegisterQuoteClientApproval() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      quoteId,
      evidenceId,
    }: {
      quoteId: string;
      evidenceId: string;
    }) => {
      const { data, error } = await supabase.rpc('register_quote_client_approval', {
        p_quote_id: quoteId,
        p_evidence_id: evidenceId,
      });
      if (error) throw erroDeAprovacao(error);
      return data;
    },
    onSuccess: (resposta, { quoteId }) => {
      qc.invalidateQueries({ queryKey: ['quotes'] });
      qc.invalidateQueries({ queryKey: ['quotes-summary'] });
      qc.invalidateQueries({ queryKey: quoteApprovalEvidenceKey(quoteId) });
      const status = (resposta as { status?: string } | null)?.status;
      if (status === 'aguardando_valor') {
        toast.info(
          'Aprovação registrada. O pedido nasce quando o valor dos itens for confirmado.'
        );
      } else if (status === 'aprovar_de_novo') {
        toast.error(
          'O orçamento mudou depois da aprovação. O cliente precisa aprovar de novo.'
        );
      } else {
        toast.success('Aprovação do cliente registrada');
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

/** Coordenador libera prova de e-mail gratuito com justificativa. */
export function useOverrideQuoteApprovalFreeEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      evidenceId,
      justificativa,
    }: {
      quoteId: string;
      evidenceId: string;
      justificativa: string;
    }) => {
      const { data, error } = await supabase.rpc('override_quote_approval_free_email', {
        p_evidence_id: evidenceId,
        p_justificativa: justificativa.trim(),
      });
      if (error) throw erroDeAprovacao(error);
      return data;
    },
    onSuccess: (_d, { quoteId }) => {
      qc.invalidateQueries({ queryKey: quoteApprovalEvidenceKey(quoteId) });
      toast.success('E-mail gratuito liberado com justificativa');
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
