import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: mocks.rpc },
}));
vi.mock('sonner', () => ({
  toast: { success: mocks.success, error: mocks.error },
}));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('nomeValido', () => {
  it('exige de 2 a 120 caracteres sem contar espaços nas pontas', async () => {
    const { nomeValido } = await import('./useUpdateOwnProfile');
    expect(nomeValido(' a ')).toBe(false);
    expect(nomeValido('Ana')).toBe(true);
    expect(nomeValido('x'.repeat(121))).toBe(false);
  });
});

describe('urlDeAvatarValida', () => {
  it('aceita vazio e http(s), recusa javascript: e texto solto', async () => {
    const { urlDeAvatarValida } = await import('./useUpdateOwnProfile');
    expect(urlDeAvatarValida('')).toBe(true);
    expect(urlDeAvatarValida('https://ex.com/a.png')).toBe(true);
    expect(urlDeAvatarValida('http://ex.com/a.png')).toBe(true);
    expect(urlDeAvatarValida('javascript:alert(1)')).toBe(false);
    expect(urlDeAvatarValida('data:image/png;base64,AAA')).toBe(false);
    expect(urlDeAvatarValida('foto.png')).toBe(false);
  });
});

describe('mensagemDeErro', () => {
  it('explica o bloqueio de RLS em texto de negócio', async () => {
    const { mensagemDeErro } = await import('./useUpdateOwnProfile');
    expect(
      mensagemDeErro({ message: 'permission denied for table salespeople' })
    ).toContain('não está vinculado a um vendedor');
  });

  it('cai no texto genérico sem mensagem', async () => {
    const { mensagemDeErro } = await import('./useUpdateOwnProfile');
    expect(mensagemDeErro(null)).toBe('Falha ao salvar o perfil.');
  });
});

describe('useUpdateOwnProfile', () => {
  beforeEach(() => {
    mocks.rpc.mockReset();
    mocks.success.mockReset();
    mocks.error.mockReset();
  });

  it('chama update_own_profile e não envia campo em branco', async () => {
    mocks.rpc.mockResolvedValue({ error: null });
    const { useUpdateOwnProfile } = await import('./useUpdateOwnProfile');
    const { result } = renderHook(() => useUpdateOwnProfile(), { wrapper });
    result.current.mutate({ nome: '  Ana Paula  ', avatarUrl: '   ' });
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalled());
    expect(mocks.rpc).toHaveBeenCalledWith('update_own_profile', {
      p_name: 'Ana Paula',
      p_avatar_url: undefined,
    });
    await waitFor(() => expect(mocks.success).toHaveBeenCalled());
  });

  it('avisa o usuário quando a RPC recusa', async () => {
    mocks.rpc.mockResolvedValue({
      error: { message: 'permission denied for table salespeople' },
    });
    const { useUpdateOwnProfile } = await import('./useUpdateOwnProfile');
    const { result } = renderHook(() => useUpdateOwnProfile(), { wrapper });
    result.current.mutate({ nome: 'Ana' });
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
    expect(mocks.error.mock.calls[0]?.[0]).toContain('não está vinculado a um vendedor');
  });
});
