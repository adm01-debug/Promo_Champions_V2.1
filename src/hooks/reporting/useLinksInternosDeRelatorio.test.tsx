import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  rpc: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: (nome: string, args: unknown) => estado.rpc(nome, args),
  },
}));

import { contextoDeEmbed, useRelatorioPorToken } from './useLinksInternosDeRelatorio';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

/** Finge a página aberta dentro de um iframe de outro site. */
function embutidoEm(opcoes: { ancestral?: string; referrer?: string }) {
  Object.defineProperty(window, 'top', { value: {}, configurable: true });
  Object.defineProperty(window.location, 'ancestorOrigins', {
    value: opcoes.ancestral ? [opcoes.ancestral] : [],
    configurable: true,
  });
  Object.defineProperty(document, 'referrer', {
    value: opcoes.referrer ?? '',
    configurable: true,
  });
}

describe('contextoDeEmbed — a página mede o que o servidor não enxerga', () => {
  afterEach(() => {
    Object.defineProperty(window, 'top', { value: window, configurable: true });
    estado.rpc.mockReset();
  });

  it('fora de iframe não reporta origem', () => {
    expect(contextoDeEmbed()).toEqual({ origem: null, emIframe: false });
  });

  it('dentro de iframe reporta o primeiro ancestral', () => {
    embutidoEm({ ancestral: 'https://app.empresa.com', referrer: 'https://outro.com/p' });
    expect(contextoDeEmbed()).toEqual({
      origem: 'https://app.empresa.com',
      emIframe: true,
    });
  });

  it('sem ancestorOrigins (Firefox) cai no referrer de quem embute', () => {
    embutidoEm({ referrer: 'https://intranet.empresa.com/painel' });
    expect(contextoDeEmbed()).toEqual({
      origem: 'https://intranet.empresa.com/painel',
      emIframe: true,
    });
  });
});

describe('useRelatorioPorToken', () => {
  afterEach(() => {
    Object.defineProperty(window, 'top', { value: window, configurable: true });
    estado.rpc.mockReset();
  });

  it('manda a origem e o iframe para a RPC aplicar allowed_domains', async () => {
    embutidoEm({ ancestral: 'https://app.empresa.com' });
    estado.rpc.mockResolvedValue({
      data: [
        {
          report_id: 'r1',
          report_name: 'Pipeline',
          report_entity: 'sales',
          report_config: {},
          is_valid: true,
          reason: null,
        },
      ],
      error: null,
    });

    const { result } = renderHook(() => useRelatorioPorToken('tok-1'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(estado.rpc).toHaveBeenCalledWith('get_embedded_report_by_token', {
      _token: 'tok-1',
      _origem: 'https://app.empresa.com',
      _em_iframe: true,
    });
  });

  it('aberto direto (sem iframe) não manda origem', async () => {
    estado.rpc.mockResolvedValue({
      data: [
        {
          report_id: 'r1',
          report_name: 'Pipeline',
          report_entity: 'sales',
          report_config: {},
          is_valid: true,
          reason: null,
        },
      ],
      error: null,
    });

    const { result } = renderHook(() => useRelatorioPorToken('tok-2'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(estado.rpc).toHaveBeenCalledWith('get_embedded_report_by_token', {
      _token: 'tok-2',
      _origem: undefined,
      _em_iframe: false,
    });
  });

  it('recusa por domínio do banco chega como link inválido com motivo', async () => {
    embutidoEm({ ancestral: 'https://site-de-fora.com' });
    estado.rpc.mockResolvedValue({
      data: [
        {
          report_id: null,
          report_name: null,
          report_entity: null,
          report_config: null,
          is_valid: false,
          reason: 'Domínio de origem não autorizado',
        },
      ],
      error: null,
    });

    const { result } = renderHook(() => useRelatorioPorToken('tok-3'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.is_valid).toBe(false);
    expect(result.current.data?.reason).toBe('Domínio de origem não autorizado');
  });
});
