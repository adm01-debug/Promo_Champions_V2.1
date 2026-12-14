import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const upload = vi.fn();
const insertSingle = vi.fn();
const insert = vi.fn((_row: unknown) => ({ select: () => ({ single: insertSingle }) }));
const rpc = vi.fn();
const listar = vi.fn();
const storageFrom = vi.fn((_bucket: string) => ({ upload }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    storage: { from: (b: string) => storageFrom(b) },
    from: (tabela: string) => ({
      insert: (row: unknown) => insert(row),
      select: () => ({
        eq: (_c: string, v: string) => ({
          order: () => ({ limit: () => listar(tabela, v) }),
        }),
      }),
    }),
    rpc: (...a: unknown[]) => rpc(...a),
  },
}));

const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccess(...a),
    error: (...a: unknown[]) => toastError(...a),
  },
}));

import {
  useOverrideQuoteApprovalFreeEmail,
  useQuoteApprovalEvidences,
  useRegisterQuoteClientApproval,
  useUploadQuoteApprovalEvidence,
} from './useQuoteApprovalEvidence';

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

function arquivo(nome: string, conteudo: string): File {
  const f = new File([conteudo], nome);
  // jsdom não implementa Blob.arrayBuffer em todas as versões.
  Object.defineProperty(f, 'arrayBuffer', {
    value: async () => new TextEncoder().encode(conteudo).buffer,
  });
  return f;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useQuoteApprovalEvidences', () => {
  it('lista as provas do orçamento', async () => {
    listar.mockResolvedValue({ data: [{ id: 'ev-1' }], error: null });
    const { result } = renderHook(() => useQuoteApprovalEvidences('q-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listar).toHaveBeenCalledWith('quote_client_approval_evidence', 'q-1');
    expect(result.current.data).toEqual([{ id: 'ev-1' }]);
  });

  it('sem orçamento não consulta', () => {
    renderHook(() => useQuoteApprovalEvidences(null), { wrapper });
    expect(listar).not.toHaveBeenCalled();
  });
});

describe('useUploadQuoteApprovalEvidence', () => {
  it('sobe o arquivo na pasta do orçamento e grava a prova com o sha256', async () => {
    upload.mockResolvedValue({ data: {}, error: null });
    insertSingle.mockResolvedValue({ data: { id: 'ev-1' }, error: null });
    const { result } = renderHook(() => useUploadQuoteApprovalEvidence(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        quoteId: 'q-1',
        arquivo: arquivo('resposta.eml', 'abc'),
        remetenteEmail: ' Compras@ACME.com.br ',
        classificacao: 'aprovacao',
      });
    });

    const sha = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    expect(storageFrom).toHaveBeenCalledWith('quote-approval-evidence');
    expect(upload.mock.calls[0][0]).toBe(`q-1/${sha}-resposta.eml`);
    expect(upload.mock.calls[0][2]).toMatchObject({
      contentType: 'message/rfc822',
      upsert: false,
    });
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        quote_id: 'q-1',
        source: 'manual_upload',
        sender_email: 'compras@acme.com.br',
        storage_path: `q-1/${sha}-resposta.eml`,
        file_sha256: sha,
        suggested_classification: 'aprovacao',
      })
    );
  });

  it('arquivo inválido não chega ao storage', async () => {
    const { result } = renderHook(() => useUploadQuoteApprovalEvidence(), { wrapper });
    await act(async () => {
      await expect(
        result.current.mutateAsync({
          quoteId: 'q-1',
          arquivo: arquivo('print.png', 'x'),
          remetenteEmail: 'a@acme.com.br',
          classificacao: 'indefinida',
        })
      ).rejects.toThrow(/\.eml/);
    });
    expect(upload).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it('mesmo e-mail anexado de novo vira mensagem de duplicidade', async () => {
    upload.mockResolvedValue({
      data: null,
      error: { message: 'The resource already exists' },
    });
    insertSingle.mockResolvedValue({
      data: null,
      error: { code: '23505', message: 'duplicate key' },
    });
    const { result } = renderHook(() => useUploadQuoteApprovalEvidence(), { wrapper });
    await act(async () => {
      await expect(
        result.current.mutateAsync({
          quoteId: 'q-1',
          arquivo: arquivo('r.eml', 'abc'),
          remetenteEmail: 'a@acme.com.br',
          classificacao: 'indefinida',
        })
      ).rejects.toThrow('Este e-mail já foi anexado a este orçamento.');
    });
  });
});

describe('useRegisterQuoteClientApproval', () => {
  it('chama a RPC com orçamento e prova', async () => {
    rpc.mockResolvedValue({ data: { status: 'approved' }, error: null });
    const { result } = renderHook(() => useRegisterQuoteClientApproval(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ quoteId: 'q-1', evidenceId: 'ev-1' });
      expect(rpc).toHaveBeenCalledWith('register_quote_client_approval', {
        p_quote_id: 'q-1',
        p_evidence_id: 'ev-1',
      });
    });
    expect(toastSuccess).toHaveBeenCalledWith('Aprovação do cliente registrada');
  });

  it('e-mail gratuito sem liberação devolve a mensagem da RN-24', async () => {
    rpc.mockResolvedValue({
      data: null,
      error: {
        message: '[FREE_EMAIL_NEEDS_OVERRIDE] E-mail gratuito (gmail.com) não formaliza',
      },
    });
    const { result } = renderHook(() => useRegisterQuoteClientApproval(), { wrapper });
    await act(async () => {
      await expect(
        result.current.mutateAsync({ quoteId: 'q-1', evidenceId: 'ev-1' })
      ).rejects.toThrow(/coordenador/);
    });
  });

  it('outro vendedor recebe "não encontrado" (RLS no banco)', async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: '[QUOTE_NOT_FOUND] Orçamento não encontrado' },
    });
    const { result } = renderHook(() => useRegisterQuoteClientApproval(), { wrapper });
    await act(async () => {
      await expect(
        result.current.mutateAsync({ quoteId: 'q-x', evidenceId: 'ev-1' })
      ).rejects.toThrow('Orçamento não encontrado.');
    });
  });
});

describe('useOverrideQuoteApprovalFreeEmail', () => {
  it('manda a justificativa sem espaços nas pontas', async () => {
    rpc.mockResolvedValue({ data: {}, error: null });
    const { result } = renderHook(() => useOverrideQuoteApprovalFreeEmail(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        quoteId: 'q-1',
        evidenceId: 'ev-2',
        justificativa: '  Cliente MEI sem domínio próprio  ',
      });
    });
    expect(rpc).toHaveBeenCalledWith('override_quote_approval_free_email', {
      p_evidence_id: 'ev-2',
      p_justificativa: 'Cliente MEI sem domínio próprio',
    });
  });

  it('vendedor que tenta liberar recebe "sem permissão"', async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: '[FORBIDDEN] Só o coordenador libera' },
    });
    const { result } = renderHook(() => useOverrideQuoteApprovalFreeEmail(), { wrapper });
    await act(async () => {
      await expect(
        result.current.mutateAsync({
          quoteId: 'q-1',
          evidenceId: 'ev-2',
          justificativa: 'qualquer texto',
        })
      ).rejects.toThrow('Você não tem permissão para esta ação.');
    });
  });
});
