import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';

const data = vi.hoisted(() => ({
  token: {
    id: 'tk-1',
    token: 'abc123token',
    revoked: false,
    view_count: 3,
    expires_at: null,
    created_at: '2026-11-01T00:00:00.000Z',
  },
  revoke: vi.fn(),
  remove: vi.fn(),
  create: vi.fn(),
}));

vi.mock('@/hooks/reporting/useReportEmbedTokens', () => ({
  useReportEmbedTokens: () => ({ data: [data.token], isLoading: false }),
  useCreateReportEmbedToken: () => ({ mutateAsync: data.create, isPending: false }),
  useRevokeReportEmbedToken: () => ({ mutate: data.revoke, isPending: false }),
  useDeleteReportEmbedToken: () => ({ mutate: data.remove, isPending: false }),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const { EmbedTokenManagerDialog } = await import('./EmbedTokenManagerDialog');

function renderDialog() {
  return render(
    <EmbedTokenManagerDialog open onOpenChange={() => {}} reportId="report-1" />
  );
}

// Texto exato do placeholder do campo (EmbedTokenManagerDialog.tsx); evita regex de URL sem ancora.
const PLACEHOLDER_ORIGENS = 'https://site.com, https://outro.com';

describe('EmbedTokenManagerDialog — revogar e excluir token', () => {
  beforeEach(() => {
    data.revoke.mockReset();
    data.remove.mockReset();
  });

  it('pede confirmacao antes de revogar o link publico', async () => {
    renderDialog();

    fireEvent.click(screen.getByRole('button', { name: 'Revogar' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(data.revoke).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Revogar' }));

    expect(data.revoke).toHaveBeenCalledTimes(1);
    expect(data.revoke).toHaveBeenCalledWith(
      { id: 'tk-1', report_id: 'report-1' },
      expect.anything()
    );
  });

  it('pede confirmacao antes de excluir o token e cancelar nao apaga', async () => {
    renderDialog();

    fireEvent.click(screen.getByRole('button', { name: 'Excluir token' }));
    await screen.findByRole('alertdialog');
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(data.remove).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Excluir token' }));
    const dialog = await screen.findByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }));

    expect(data.remove).toHaveBeenCalledTimes(1);
    expect(data.remove).toHaveBeenCalledWith(
      { id: 'tk-1', report_id: 'report-1' },
      expect.anything()
    );
  });
});

describe('EmbedTokenManagerDialog — origem obrigatória (etapa 030)', () => {
  beforeEach(() => {
    data.create.mockReset();
    vi.mocked(toast.error).mockReset();
  });

  it('não gera token sem origem: a edge devolve 403 para qualquer origem', () => {
    renderDialog();

    fireEvent.click(screen.getByRole('button', { name: /Gerar novo token/i }));

    expect(data.create).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(vi.mocked(toast.error).mock.calls[0]?.[0]).toMatch(/pelo menos uma origem/i);
  });

  it('não gera token quando o campo só tem vírgulas e espaços', () => {
    renderDialog();

    fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER_ORIGENS), {
      target: { value: ' , ,' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Gerar novo token/i }));

    expect(data.create).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it('gera token com a origem informada e inclui o domínio do próprio app', async () => {
    data.create.mockResolvedValue({});
    renderDialog();

    fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER_ORIGENS), {
      target: { value: 'https://cliente.com' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Gerar novo token/i }));
    });

    expect(data.create).toHaveBeenCalledTimes(1);
    expect(data.create.mock.calls[0]?.[0]).toMatchObject({
      report_id: 'report-1',
      allowed_origins: ['https://cliente.com', window.location.origin],
    });
  });

  it('não duplica o domínio do app quando o usuário já o informou', async () => {
    data.create.mockResolvedValue({});
    renderDialog();

    fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER_ORIGENS), {
      target: { value: window.location.origin },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Gerar novo token/i }));
    });

    expect(data.create.mock.calls[0]?.[0]).toMatchObject({
      allowed_origins: [window.location.origin],
    });
  });

  it('explica na tela que a origem é obrigatória', () => {
    renderDialog();
    expect(screen.getByText(/Obrigatório\. Sem origem cadastrada/)).toBeInTheDocument();
  });
});
