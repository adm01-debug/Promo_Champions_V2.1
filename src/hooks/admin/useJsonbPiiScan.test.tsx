import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: mocks.rpc },
}));

const {
  useJsonbPiiScan,
  mensagemDeErro,
  execucaoDesligada,
  EXECUCAO_DESLIGADA,
  temIdentificador,
  porTabelaOrdenado,
  errosOrdenados,
  normalizarResultado,
} = await import('./useJsonbPiiScan');

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('useJsonbPiiScan', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rpc.mockResolvedValue({
      data: {
        dry_run: true,
        linhas_afetadas: 3,
        por_tabela: { webhook_events: 2, audit_log: 1 },
        erros: {},
        chaves_varridas: ['email', 'phone'],
      },
      error: null,
    });
  });

  it('manda a prévia com p_dry_run true e omite os campos vazios', async () => {
    const { result } = renderHook(() => useJsonbPiiScan(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        email: ' pessoa@exemplo.com ',
        telefone: '',
        ip: '   ',
        subjectId: '',
        dryRun: true,
      });
    });

    expect(mocks.rpc).toHaveBeenCalledWith('anonymize_jsonb_pii', {
      p_subject_email: 'pessoa@exemplo.com',
      p_subject_id: undefined,
      p_phone: undefined,
      p_ip: undefined,
      p_dry_run: true,
    });
  });

  it('manda p_dry_run false quando a aplicação é confirmada', async () => {
    const { result } = renderHook(() => useJsonbPiiScan(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ email: 'a@b.com', dryRun: false });
    });

    expect(mocks.rpc).toHaveBeenCalledWith(
      'anonymize_jsonb_pii',
      expect.objectContaining({ p_dry_run: false })
    );
  });

  it('traduz o forbidden da RPC em recado de permissão', () => {
    expect(
      mensagemDeErro({
        message:
          'forbidden: somente admin/manager ou service_role podem varrer PII em JSONB',
      })
    ).toBe('Só admin ou gestor pode varrer PII em campos livres.');
    expect(
      mensagemDeErro({ message: 'pelo menos um identificador do titular e obrigatorio' })
    ).toBe(
      'Informe pelo menos um identificador do titular (e-mail, telefone, IP ou ID).'
    );
    expect(mensagemDeErro(null)).toBe('Falha na varredura de PII.');
  });

  it('execução desligada no banco vira recado claro, sem prometer análise', () => {
    const negado = { message: 'permission denied for function anonymize_jsonb_pii' };
    expect(execucaoDesligada(negado)).toBe(true);
    expect(execucaoDesligada({ code: '42501', message: 'x' })).toBe(true);
    expect(execucaoDesligada({ message: 'forbidden: somente admin' })).toBe(false);
    expect(execucaoDesligada(null)).toBe(false);
    expect(mensagemDeErro(negado)).toBe(
      'A varredura está desligada. Nenhum dado foi alterado.'
    );
    expect(EXECUCAO_DESLIGADA).not.toMatch(/jur[ií]dic|an[áa]lise/i);
  });

  it('exige pelo menos um identificador, ignorando espaços', () => {
    expect(temIdentificador({})).toBe(false);
    expect(temIdentificador({ email: '   ' })).toBe(false);
    expect(temIdentificador({ ip: '203.0.113.10' })).toBe(true);
    expect(temIdentificador({ subjectId: 'uuid' })).toBe(true);
  });

  it('normaliza o jsonb da RPC sem quebrar com campo faltando', () => {
    expect(normalizarResultado(null)).toEqual({
      dry_run: true,
      linhas_afetadas: 0,
      por_tabela: {},
      erros: {},
      chaves_varridas: [],
    });

    const normalizado = normalizarResultado({
      dry_run: false,
      linhas_afetadas: '5',
      por_tabela: { a: '2', b: 3 },
      erros: { c: 'sem primary key' },
      chaves_varridas: ['email'],
    });
    expect(normalizado.dry_run).toBe(false);
    expect(normalizado.linhas_afetadas).toBe(5);
    expect(normalizado.por_tabela).toEqual({ a: 2, b: 3 });
    expect(normalizado.erros).toEqual({ c: 'sem primary key' });
  });

  it('ordena tabelas da mais afetada para a menos e erros por nome', () => {
    const resultado = normalizarResultado({
      dry_run: true,
      linhas_afetadas: 6,
      por_tabela: { audit_log: 1, webhook_events: 4, outra: 1 },
      erros: { zeta: 'x', alfa: 'y' },
      chaves_varridas: [],
    });

    expect(porTabelaOrdenado(resultado).map(l => l.tabela)).toEqual([
      'webhook_events',
      'audit_log',
      'outra',
    ]);
    expect(errosOrdenados(resultado).map(e => e.tabela)).toEqual(['alfa', 'zeta']);
    expect(porTabelaOrdenado(null)).toEqual([]);
    expect(errosOrdenados(null)).toEqual([]);
  });
});
