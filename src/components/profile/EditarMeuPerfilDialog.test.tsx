import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
}));

vi.mock('@/hooks/profile/useUpdateOwnProfile', async () => {
  const real = await vi.importActual<
    typeof import('@/hooks/profile/useUpdateOwnProfile')
  >('@/hooks/profile/useUpdateOwnProfile');
  return {
    nomeValido: real.nomeValido,
    urlDeAvatarValida: real.urlDeAvatarValida,
    useUpdateOwnProfile: () => ({ mutate: mocks.mutate, isPending: false }),
  };
});

async function abrir(props?: { nomeAtual?: string; avatarAtual?: string | null }) {
  const { EditarMeuPerfilDialog } = await import('./EditarMeuPerfilDialog');
  render(
    <EditarMeuPerfilDialog
      nomeAtual={props?.nomeAtual ?? 'Ana'}
      avatarAtual={props?.avatarAtual ?? null}
    />
  );
  fireEvent.click(screen.getByRole('button', { name: /Editar meu perfil/i }));
}

describe('EditarMeuPerfilDialog', () => {
  beforeEach(() => mocks.mutate.mockReset());

  it('abre com os valores atuais já preenchidos', async () => {
    await abrir({ nomeAtual: 'Ana Paula', avatarAtual: 'https://ex.com/a.png' });
    expect(screen.getByLabelText('Nome')).toHaveValue('Ana Paula');
    expect(screen.getByLabelText('Link da foto')).toHaveValue('https://ex.com/a.png');
  });

  it('mantém Salvar desligado enquanto nada mudou', async () => {
    await abrir({ nomeAtual: 'Ana' });
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });

  it('recusa nome curto e não deixa salvar', async () => {
    await abrir({ nomeAtual: 'Ana' });
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'A' } });
    expect(screen.getByText(/de 2 a 120 caracteres/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });

  it('recusa link de foto que não é http(s)', async () => {
    await abrir({ nomeAtual: 'Ana' });
    fireEvent.change(screen.getByLabelText('Link da foto'), {
      target: { value: 'javascript:alert(1)' },
    });
    expect(screen.getByText(/comece com http/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });

  it('salva o que mudou', async () => {
    await abrir({ nomeAtual: 'Ana' });
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Ana Paula' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(mocks.mutate).toHaveBeenCalledWith(
      { nome: 'Ana Paula', avatarUrl: '' },
      expect.objectContaining({ onSuccess: expect.any(Function) })
    );
  });
});
