import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientesDeTesteCard } from './ClientesDeTesteCard';

const rpc = vi.hoisted(() => vi.fn());
const papel = vi.hoisted(() => ({ isAdmin: true }));
const toast = vi.hoisted(() => ({ success: vi.fn(), warning: vi.fn(), error: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => papel }));
vi.mock('sonner', () => ({ toast }));

const cliente = (n: number, mais = {}) => ({
  client_id: `c${n}`,
  nome: `Empresa ${n}`,
  empresa: null,
  email: `compras@empresa${n}.com.br`,
  cnpj: null,
  criado_em: '2026-07-12T19:45:00Z',
  orcamentos: 0,
  pedidos: 1,
  vendas: 2,
  comissoes: 0,
  valor_comissoes: 0,
  vendas_sem_comissao: 0,
  continuam_de_teste: 0,
  ...mais,
});
const efeito = {
  vendas: 2,
  pedidos: 1,
  orcamentos: 0,
  comissoes: 1,
  comissoes_novas: 0,
  valor_comissoes: 40,
  continuam_de_teste: 0,
  pedidos_sem_envio: 0,
};

const respostas: Record<string, unknown> = {};
const abre = () => {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientesDeTesteCard />
    </QueryClientProvider>
  );
  return userEvent.setup();
};
const abreJanela = async (pessoa: ReturnType<typeof userEvent.setup>) => {
  await pessoa.click(
    await screen.findByRole('button', { name: 'Tirar a marca de teste de Empresa 1' })
  );
  return screen.findByRole('dialog');
};
const corrige = async (pessoa: ReturnType<typeof userEvent.setup>) => {
  const janela = await abreJanela(pessoa);
  const confirmar = within(janela).getByRole('button', { name: 'Tirar a marca' });
  await pessoa.type(within(janela).getByLabelText('Motivo'), 'curto    ');
  expect(confirmar).toBeDisabled();
  await pessoa.type(within(janela).getByLabelText('Motivo'), 'mas agora completo');
  await pessoa.click(confirmar);
  return janela;
};

describe('clientes marcados como teste', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    papel.isAdmin = true;
    respostas.admin_marca_de_teste_clientes = {
      data: [cliente(1, { comissoes: 1, valor_comissoes: 40 }), cliente(2)],
      error: null,
    };
    respostas.admin_marca_de_teste_historico = { data: [], error: null };
    respostas.admin_marca_de_teste_definir = { data: efeito, error: null };
    rpc.mockImplementation((nome: string) => Promise.resolve(respostas[nome]));
  });

  it('quem não é administrador não vê nem consulta', () => {
    papel.isAdmin = false;
    abre();
    expect(screen.queryByText('Clientes marcados como teste')).toBeNull();
    expect(rpc).not.toHaveBeenCalled();
  });

  it('mostra antes o que vai mudar', async () => {
    const janela = await abreJanela(abre());
    expect(
      within(janela).getByText(/1 comissão bloqueada volta para a fila de aprovação/)
    ).toBeInTheDocument();
    expect(rpc).not.toHaveBeenCalledWith(
      'admin_marca_de_teste_definir',
      expect.anything()
    );
  });

  it('exige motivo, grava e fecha', async () => {
    await corrige(abre());
    expect(rpc).toHaveBeenCalledWith('admin_marca_de_teste_definir', {
      p_client_id: 'c1',
      p_de_teste: false,
      p_motivo: 'curto    mas agora completo',
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(toast.success).toHaveBeenCalled();
  });

  it('avisa do pedido que não foi enviado', async () => {
    respostas.admin_marca_de_teste_definir = {
      data: { ...efeito, pedidos_sem_envio: 2 },
      error: null,
    };
    await corrige(abre());
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith(
        expect.stringContaining('2 pedidos dele não foram para o Financeiro'),
        expect.anything()
      )
    );
  });

  it('a recusa do banco chega em frase, e o motivo digitado não se perde', async () => {
    respostas.admin_marca_de_teste_definir = {
      data: null,
      error: { message: '[SEM_MUDANCA] Este cliente já está sem a marca de teste.' },
    };
    const janela = await corrige(abre());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        'Este cliente já está sem a marca de teste.'
      )
    );
    expect(within(janela).getByLabelText('Motivo')).toHaveValue(
      'curto    mas agora completo'
    );
  });

  it('procura por e-mail', async () => {
    const pessoa = abre();
    await pessoa.type(
      await screen.findByLabelText('Procurar por nome, e-mail ou CNPJ'),
      'EMPRESA2.com'
    );
    expect(screen.queryByText('Empresa 1')).toBeNull();
    expect(screen.getByText('Empresa 2')).toBeInTheDocument();
  });

  it('falha ao carregar aparece como falha, não como lista vazia', async () => {
    respostas.admin_marca_de_teste_clientes = { data: null, error: { message: 'x' } };
    abre();
    expect(
      await screen.findByText('Não foi possível carregar os clientes.')
    ).toBeInTheDocument();
    expect(screen.queryByText('Nenhum cliente está marcado como teste.')).toBeNull();
  });

  it('devolve a marca pelo histórico, só quando o banco diz que pode', async () => {
    const correcao = {
      id: 'h1',
      client_id: 'c9',
      nome: 'Empresa 9',
      de_teste: false,
      motivo: 'Cliente real, conferido',
      feito_por: 'Admin',
      feito_em: '2026-12-27T17:00:00Z',
      efeito,
      pode_devolver: true,
    };
    respostas.admin_marca_de_teste_historico = {
      data: [
        correcao,
        { ...correcao, id: 'h0', nome: 'Empresa 8', pode_devolver: false },
      ],
      error: null,
    };
    const pessoa = abre();
    await pessoa.click(
      await screen.findByRole('button', {
        name: 'Devolver a marca de teste de Empresa 9',
      })
    );
    expect(
      screen.queryByRole('button', { name: 'Devolver a marca de teste de Empresa 8' })
    ).toBeNull();
    const janela = await screen.findByRole('dialog');
    await pessoa.type(within(janela).getByLabelText('Motivo'), 'Era de teste mesmo');
    await pessoa.click(within(janela).getByRole('button', { name: 'Devolver a marca' }));
    expect(rpc).toHaveBeenCalledWith('admin_marca_de_teste_definir', {
      p_client_id: 'c9',
      p_de_teste: true,
      p_motivo: 'Era de teste mesmo',
    });
  });
});
