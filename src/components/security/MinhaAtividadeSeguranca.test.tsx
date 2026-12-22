import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { StatusDispositivo } from '@/hooks/security/useMinhaAtividadeSeguranca';

type Consulta = { data: unknown; isLoading: boolean; error: unknown };
const ok = (data: unknown): Consulta => ({ data, isLoading: false, error: null });

const estado = vi.hoisted(() => ({
  sessoes: { data: [], isLoading: false, error: null } as Consulta,
  acessos: { data: [], isLoading: false, error: null } as Consulta,
  mfa: { data: [], isLoading: false, error: null } as Consulta,
  senha: { data: undefined, isLoading: false, error: null } as Consulta,
  dispositivo: { reconhecido: true, testados: 1 } as StatusDispositivo,
  dispositivos: [] as unknown[],
  listasRecebidas: [] as unknown[][],
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' } }),
}));

vi.mock('@/services/knownDeviceService', () => ({
  knownDeviceService: { listForUser: async () => estado.dispositivos },
}));

vi.mock('@/hooks/security/useMinhaAtividadeSeguranca', () => ({
  useMinhasSessoes: () => estado.sessoes,
  useMeusAcessosADados: () => estado.acessos,
  useMinhasTentativasMfa: () => estado.mfa,
  useMeuHistoricoDeSenha: () => estado.senha,
  useEsteDispositivo: (lista: unknown[] | undefined) => {
    estado.listasRecebidas.push(lista ?? []);
    return estado.dispositivo;
  },
}));

import { MinhaAtividadeSeguranca } from './MinhaAtividadeSeguranca';

function renderizar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MinhaAtividadeSeguranca />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  estado.sessoes = ok([]);
  estado.acessos = ok([]);
  estado.mfa = ok([]);
  estado.senha = ok({ total: 0, ultima: null });
  estado.dispositivo = { reconhecido: true, testados: 1 };
  estado.dispositivos = [];
  estado.listasRecebidas = [];
});

describe('MinhaAtividadeSeguranca', () => {
  it('mostra sessões com resumo do navegador e IP', async () => {
    estado.sessoes = ok([
      {
        id: 's1',
        action: 'login',
        ip_address: '10.0.0.5',
        user_agent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537',
        created_at: '2026-12-01T10:00:00.000Z',
      },
    ]);
    renderizar();
    expect(await screen.findByText('login')).toBeInTheDocument();
    expect(screen.getByText('Chrome em Windows')).toBeInTheDocument();
    expect(screen.getByText('10.0.0.5')).toBeInTheDocument();
  });

  it('avisa quando não há atividade em cada aba', async () => {
    const user = userEvent.setup();
    renderizar();
    expect(
      await screen.findByText('Nenhuma atividade de sessão registrada para a sua conta.')
    ).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Acessos a dados' }));
    expect(
      screen.getByText('Nenhum acesso a dados sensíveis registrado para a sua conta.')
    ).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Verificações de 2º fator' }));
    expect(
      screen.getByText(
        'Nenhuma verificação de segundo fator registrada para a sua conta.'
      )
    ).toBeInTheDocument();
  });

  it('mostra acessos a dados e tentativas de MFA com resultado', async () => {
    const user = userEvent.setup();
    estado.acessos = ok([
      {
        id: 'a1',
        table_name: 'clients',
        action: 'export',
        record_id: null,
        created_at: null,
      },
    ]);
    estado.mfa = ok([
      {
        id: 'm1',
        method: 'totp',
        success: false,
        ip_address: '1.2.3.4',
        created_at: null,
      },
    ]);
    renderizar();
    await user.click(screen.getByRole('tab', { name: 'Acessos a dados' }));
    expect(screen.getByText('clients')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Verificações de 2º fator' }));
    expect(screen.getByText('App autenticador')).toBeInTheDocument();
    expect(screen.getByText('Recusada')).toBeInTheDocument();
  });

  it('mostra erro de leitura e carregando', async () => {
    estado.sessoes = { data: undefined, isLoading: false, error: new Error('x') };
    renderizar();
    expect(
      await screen.findByText(/Falha ao ler a atividade de sessão/)
    ).toBeInTheDocument();
  });

  it('mostra carregando na lista', async () => {
    estado.sessoes = { data: undefined, isLoading: true, error: null };
    renderizar();
    expect((await screen.findAllByLabelText('Carregando')).length).toBeGreaterThan(0);
  });

  it('informa dispositivo reconhecido e histórico de senha sem expor hash', async () => {
    estado.senha = ok({ total: 2, ultima: '2026-11-01T10:00:00.000Z' });
    estado.dispositivos = [
      { device_fingerprint: 'fp-deste' },
      { device_fingerprint: null },
    ];
    renderizar();
    expect(await screen.findByText('Este dispositivo é conhecido')).toBeInTheDocument();
    expect(screen.getByText('2 trocas de senha registradas')).toBeInTheDocument();
    expect(screen.getByText(/A senha em si nunca é exibida/)).toBeInTheDocument();
    expect(
      estado.listasRecebidas.some(
        lista => lista.length === 2 && lista === estado.dispositivos
      )
    ).toBe(true);
  });

  it('informa dispositivo desconhecido e erro nos cartões', async () => {
    estado.dispositivo = { reconhecido: false, testados: 1 };
    estado.senha = { data: undefined, isLoading: false, error: new Error('x') };
    renderizar();
    expect(
      await screen.findByText('Este dispositivo não está na sua lista')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Não foi possível carregar o histórico de trocas de senha.')
    ).toBeInTheDocument();
  });
});
