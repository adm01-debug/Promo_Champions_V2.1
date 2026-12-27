import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ColaboradorDp } from '@/hooks/admin/useColaboradoresDp';
import { ColaboradoresDpCard } from './ColaboradoresDpCard';

const rpc = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('sonner', () => ({ toast }));

const base: ColaboradorDp = {
  dp_colaborador_id: 'dp-1',
  nome: 'Ana Lima',
  email_corporativo: 'ana@empresa.com.br',
  cargo: 'Vendedora',
  ativo: true,
  situacao: 'aguardando_par',
  login_id: null,
  vendedor_id: null,
  login_nome: null,
  sugestao_login_id: 'u1',
  sugestao_vendedor_id: 'v1',
  sugestao_nome: 'Ana',
  sugestao_forca: 'email',
  confirmado_em: null,
};
let respostas: Record<string, { data: unknown; error: unknown }>;
const abre = (...pessoas: Partial<ColaboradorDp>[]) => {
  respostas.colaborador_dp_listar = {
    data: pessoas.map(p => ({ ...base, ...p })),
    error: null,
  };
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ColaboradoresDpCard />
    </QueryClientProvider>
  );
  return userEvent.setup();
};

describe('pessoas do Departamento Pessoal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    respostas = {
      colaborador_dp_sem_par: {
        data: [
          { login_id: 'u1', vendedor_id: 'v1', nome: 'Ana', email: 'ana@empresa.com.br' },
        ],
        error: null,
      },
      colaborador_dp_confirmar: { data: 'confirmado', error: null },
      colaborador_dp_desfazer: { data: null, error: null },
    };
    rpc.mockImplementation((nome: string) => Promise.resolve(respostas[nome]));
  });

  it('sugere, mas só liga quando o administrador confirma', async () => {
    const pessoa = abre({});
    expect(await screen.findByText(/O e-mail é igual/)).toBeInTheDocument();
    expect(rpc).not.toHaveBeenCalledWith('colaborador_dp_confirmar', expect.anything());
    await pessoa.click(screen.getByRole('button', { name: 'Confirmar o par' }));
    expect(rpc).toHaveBeenCalledWith('colaborador_dp_confirmar', {
      p_dp_colaborador_id: 'dp-1',
      p_vendedor_id: 'v1',
      p_login_id: 'u1',
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Par confirmado.'));
  });

  it('desligado e sem par: o botão diz que o acesso sai', async () => {
    respostas.colaborador_dp_confirmar = { data: 'bloqueado', error: null };
    const pessoa = abre({ ativo: false, situacao: 'desligado_sem_par' });
    await pessoa.click(
      await screen.findByRole('button', { name: 'Confirmar e retirar o acesso' })
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        expect.stringContaining('acesso foi retirado')
      )
    );
  });

  it('sem login parecido, precisa escolher', async () => {
    abre({
      sugestao_forca: null,
      sugestao_login_id: null,
      sugestao_vendedor_id: null,
      sugestao_nome: null,
    });
    expect(await screen.findByText('Nenhum login parecido.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar o par' })).toBeDisabled();
  });

  it('desfazer pede o motivo', async () => {
    const pessoa = abre({
      situacao: 'confirmado',
      login_nome: 'Ana',
      sugestao_forca: null,
    });
    await pessoa.click(await screen.findByRole('button', { name: 'Desfazer o par' }));
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeDisabled();
    await pessoa.type(
      screen.getByLabelText('Por que o par está errado'),
      'era outra Ana'
    );
    await pessoa.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(rpc).toHaveBeenCalledWith('colaborador_dp_desfazer', {
      p_dp_colaborador_id: 'dp-1',
      p_motivo: 'era outra Ana',
    });
  });

  it('desfazer o par de quem foi desligado avisa que o acesso volta', async () => {
    const pessoa = abre({
      ativo: false,
      situacao: 'confirmado',
      login_nome: 'Ana',
      sugestao_forca: null,
    });
    await pessoa.click(await screen.findByRole('button', { name: 'Desfazer o par' }));
    expect(
      screen.getByText(/O acesso que este par retirou volta para Ana/)
    ).toBeInTheDocument();
    expect(screen.getByText(/Logins sem par: 1/)).toBeInTheDocument();
  });

  it('lista vazia e falha têm aviso próprio', async () => {
    abre();
    expect(await screen.findByText(/ainda não mandou ninguém/)).toBeInTheDocument();
    respostas.colaborador_dp_sem_par = { data: null, error: { message: 'x' } };
    abre({});
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
