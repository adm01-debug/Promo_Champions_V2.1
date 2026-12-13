import { render } from '@testing-library/react';
import { screen, fireEvent, waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { QuoteApprovalEvidence } from '@/hooks/useQuoteApprovalEvidence';

const permissoes = { isAdmin: false, isManager: false };
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => permissoes }));

let provas: Partial<QuoteApprovalEvidence>[] = [];
const registrar = vi.fn();
const liberar = vi.fn();
const anexar = vi.fn();
vi.mock('@/hooks/useQuoteApprovalEvidence', () => ({
  useQuoteApprovalEvidences: (quoteId: string | null) => ({
    data: quoteId ? provas : undefined,
    isLoading: false,
    isError: false,
  }),
  useRegisterQuoteClientApproval: () => ({ mutate: registrar, isPending: false }),
  useOverrideQuoteApprovalFreeEmail: () => ({ mutate: liberar, isPending: false }),
  useUploadQuoteApprovalEvidence: () => ({ mutate: anexar, isPending: false }),
}));

import { RegistrarAprovacaoDialog } from './RegistrarAprovacaoDialog';

const corporativa: Partial<QuoteApprovalEvidence> = {
  id: 'ev-1',
  quote_id: 'q-1',
  sender_email: 'compras@acme.com.br',
  is_free_email: false,
  override_by: null,
  suggested_classification: 'aprovacao',
  subject: 'RE: Sua proposta COT-1 [ORC-COT-1]',
  received_at: '2026-12-11T17:30:00.000Z',
  file_name: 'resposta.eml',
};
const gratuita: Partial<QuoteApprovalEvidence> = {
  ...corporativa,
  id: 'ev-2',
  sender_email: 'fulano@gmail.com',
  is_free_email: true,
};

function abrir() {
  render(<RegistrarAprovacaoDialog quoteId="q-1" titulo="Brindes de fim de ano" />);
  fireEvent.click(
    screen.getByRole('button', { name: /registrar aprovação \(e-mail do cliente\)/i })
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  provas = [];
  permissoes.isAdmin = false;
  permissoes.isManager = false;
});

describe('RegistrarAprovacaoDialog', () => {
  it('sem prova mostra o estado vazio e não oferece confirmação', () => {
    abrir();
    expect(screen.getByText(/nenhum e-mail anexado ainda/i)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /este e-mail é a aprovação/i })
    ).toBeNull();
  });

  it('com prova corporativa o vendedor confirma a aprovação', () => {
    provas = [corporativa];
    abrir();
    expect(screen.getByText('Parece aprovação')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /este e-mail é a aprovação/i }));
    expect(registrar).toHaveBeenCalledWith({ quoteId: 'q-1', evidenceId: 'ev-1' });
  });

  it('e-mail gratuito fica bloqueado e o vendedor não vê a liberação', () => {
    provas = [gratuita];
    abrir();
    expect(screen.getByText(/e-mail gratuito não formaliza/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /este e-mail é a aprovação/i })
    ).toBeDisabled();
    expect(screen.queryByRole('button', { name: /liberar e-mail gratuito/i })).toBeNull();
  });

  it('coordenador libera e-mail gratuito só com justificativa', () => {
    permissoes.isManager = true;
    provas = [gratuita];
    abrir();
    const botao = screen.getByRole('button', { name: /liberar e-mail gratuito/i });
    expect(botao).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/justificativa da liberação/i), {
      target: { value: 'Cliente MEI sem domínio próprio' },
    });
    fireEvent.click(botao);
    expect(liberar).toHaveBeenCalledWith({
      quoteId: 'q-1',
      evidenceId: 'ev-2',
      justificativa: 'Cliente MEI sem domínio próprio',
    });
  });

  it('e-mail gratuito já liberado pode ser confirmado', () => {
    provas = [
      { ...gratuita, override_by: 'coord-1', override_reason: 'Cliente MEI sem domínio' },
    ];
    abrir();
    expect(screen.getByText(/liberado pelo coordenador/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /este e-mail é a aprovação/i })
    ).toBeEnabled();
  });

  it('anexar .eml preenche o remetente e envia a prova manual', async () => {
    abrir();
    const eml = [
      'From: Compras <compras@acme.com.br>',
      'Subject: RE: Sua proposta COT-1 [ORC-COT-1]',
      'Date: Fri, 11 Dec 2026 14:30:00 -0300',
      'Message-ID: <abc@acme.com.br>',
      '',
      'Aprovado, pode seguir.',
    ].join('\r\n');
    const f = new File([eml], 'resposta.eml');
    Object.defineProperty(f, 'text', { value: async () => eml });
    fireEvent.change(screen.getByLabelText(/arquivo \(\.eml/i), {
      target: { files: [f] },
    });

    await waitFor(() =>
      expect(screen.getByLabelText(/e-mail de quem aprovou/i)).toHaveValue(
        'compras@acme.com.br'
      )
    );
    expect(
      screen.getByText(/sugestão do sistema: parece aprovação/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /anexar prova/i }));
    expect(anexar).toHaveBeenCalledWith(
      expect.objectContaining({
        quoteId: 'q-1',
        arquivo: f,
        remetenteEmail: 'compras@acme.com.br',
        messageId: '<abc@acme.com.br>',
        classificacao: 'aprovacao',
      }),
      expect.anything()
    );
  });

  it('arquivo de outro tipo é recusado antes de enviar', () => {
    abrir();
    const f = new File(['x'], 'print.png');
    fireEvent.change(screen.getByLabelText(/arquivo \(\.eml/i), {
      target: { files: [f] },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/\.eml, \.msg ou PDF/);
    expect(screen.getByRole('button', { name: /anexar prova/i })).toBeDisabled();
  });
});
