import { waitFor, cleanup, act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelmetProvider } from 'react-helmet-async';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROTULO_DESFECHO } from '@/hooks/orders/useDevolucao';
import Devolucoes from './Devolucoes';
import { allowConsoleError } from '@/test/consoleGuard';

// Radix Select mexe no DOM fora do act do Testing Library; estes dois helpers fecham o act.
const escolhe = async (
  pessoa: ReturnType<typeof userEvent.setup>,
  campo: string,
  opcao: string
) => {
  await pessoa.click(screen.getByRole('combobox', { name: campo }));
  await pessoa.click(await screen.findByRole('option', { name: opcao }));
  await act(async () => {});
};

if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const abrir = vi.hoisted(() => vi.fn());
const mudar = vi.hoisted(() => vi.fn());
type Estado = 'ok' | 'carregando' | 'erro' | 'vazio';
const estado = vi.hoisted(() => ({
  casos: 'ok' as Estado,
  pedidos: 'ok' as Estado,
  itens: 'ok' as Estado,
  detalhe: 'ok' as Estado,
  refetchCasos: vi.fn(),
  refetchPedidos: vi.fn(),
  refetchItens: vi.fn(),
  refetchDetalhe: vi.fn(),
}));
const dados = vi.hoisted(() => ({
  casos: [] as unknown[],
  pedidos: [
    {
      id: 'p1',
      order_number: '1042',
      status: 'aprovado',
      created_at: '2026-12-01T10:00:00Z',
      total: 100,
    },
  ],
  itens: [
    { id: 'i1', product_name: 'Caneca', quantity: 5 },
    { id: 'i2', product_name: 'Camiseta', quantity: 3 },
  ],
  detalhe: null as unknown,
}));
const mista = vi.hoisted(() => ({ pendendo: false }));

const q = (e: Estado, refetch: () => void, data: unknown) => {
  if (e === 'carregando')
    return { data: undefined, isLoading: true, isError: false, refetch };
  if (e === 'erro') return { data: undefined, isLoading: false, isError: true, refetch };
  return { data, isLoading: false, isError: false, refetch };
};

vi.mock('@/hooks/orders/useDevolucao', async original => {
  const real = await original<typeof import('@/hooks/orders/useDevolucao')>();
  return {
    ...real,
    useCasosDevolucao: () =>
      q(estado.casos, estado.refetchCasos, estado.casos === 'vazio' ? [] : dados.casos),
    useCasoDevolucao: (id: string | undefined) =>
      q(estado.detalhe, estado.refetchDetalhe, id ? dados.detalhe : null),
    usePedidosParaDevolucao: () =>
      q(
        estado.pedidos,
        estado.refetchPedidos,
        estado.pedidos === 'ok' ? dados.pedidos : []
      ),
    useItensDoPedido: (id: string | undefined) =>
      q(estado.itens, estado.refetchItens, id ? dados.itens : []),
    useAbrirDevolucao: () => ({ mutate: abrir, isPending: mista.pendendo }),
    useMudarSituacaoDaFrente: () => ({ mutate: mudar, isPending: mista.pendendo }),
  };
});
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const abre = () => {
  const montada = render(
    <HelmetProvider>
      <Devolucoes />
    </HelmetProvider>
  );
  return { ...userEvent.setup(), unmount: montada.unmount };
};

type FrenteFake = {
  frente: string;
  situacao: string;
  observacao: string | null;
  versao: number;
};
const frentesPadrao = (): FrenteFake[] => [
  { frente: 'logistica', situacao: 'pendente', observacao: null, versao: 1 },
  { frente: 'nota', situacao: 'pendente', observacao: null, versao: 1 },
  { frente: 'reposicao', situacao: 'pendente', observacao: null, versao: 1 },
];
const caso = (extra: Record<string, unknown> = {}) => ({
  id: 'c1',
  caso_id: 'c1',
  order_id: 'p1',
  numero: '1042',
  cliente: 'Cliente Ficticio',
  vendedor: 'Vendedor A',
  tipo: 'devolucao',
  situacao: 'aberta',
  desfecho: null,
  aberto_em: '2026-12-02T12:00:00Z',
  encerrado_em: null,
  motivo: 'Cliente pediu devolução',
  itens: [{ item_id: 'i1', produto: 'Caneca', quantidade: 2 }],
  frentes: frentesPadrao(),
  historico: [],
  posso_mudar: true,
  ...extra,
});

describe('Devolucoes e trocas (E491) - tela', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    estado.casos = 'ok';
    estado.pedidos = 'ok';
    estado.itens = 'ok';
    estado.detalhe = 'ok';
    mista.pendendo = false;
    dados.casos = [];
    dados.detalhe = null;
  });

  it('abre o caso pela tela com pedido, item, quantidade, motivo e chave nova', async () => {
    // o Radix Select fecha o popup depois do clique, fora do act do Testing Library
    allowConsoleError(/not wrapped in act/);
    abrir.mockImplementation((_v: unknown, opts: { onSuccess: (c: unknown) => void }) =>
      opts.onSuccess({ caso_id: 'c1', numero: '1042' })
    );
    const pessoa = abre();
    await escolhe(pessoa, 'Pedido', 'Pedido 1042');
    expect(await screen.findByText('Caneca')).toBeInTheDocument();

    const campo = screen.getByLabelText('Quantidade de Caneca');
    await pessoa.type(campo, '2');
    await pessoa.selectOptions(screen.getByLabelText('Tipo do motivo'), 'erro_gravacao');
    await pessoa.type(screen.getByLabelText('Motivo'), 'Cliente pediu troca');
    await pessoa.click(screen.getByRole('button', { name: 'Registrar caso' }));

    expect(abrir).toHaveBeenCalledTimes(1);
    const [dadosEnvio, opts] = abrir.mock.calls[0]!;
    expect(dadosEnvio).toMatchObject({
      orderId: 'p1',
      tipo: 'devolucao',
      itens: [{ item_id: 'i1', quantidade: 2 }],
      motivo: 'Cliente pediu troca',
      motivoCodigo: 'erro_gravacao',
      coletar: false,
    });
    expect(String(dadosEnvio.chaveEnvio)).toMatch(/^dev-/);

    // ao concluir, o caso é aberto no detalhe e o form é limpo
    expect(screen.getByLabelText('Motivo')).toHaveValue('');
    expect(dados.detalhe).toBeNull();
    opts.onSuccess({ caso_id: 'c1', numero: '1042' });
  });

  it('nao deixa registrar sem pedido, sem item, com motivo curto ou com quantidade maior que a do pedido', async () => {
    const pessoa = abre();
    await pessoa.click(screen.getByRole('button', { name: 'Registrar caso' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha o pedido.');
    expect(abrir).not.toHaveBeenCalled();

    await escolhe(pessoa, 'Pedido', 'Pedido 1042');
    await screen.findByText('Camiseta');
    await pessoa.selectOptions(screen.getByLabelText('Tipo do motivo'), 'erro_gravacao');
    await pessoa.type(screen.getByLabelText('Motivo'), 'Cliente pediu troca');
    await pessoa.click(screen.getByRole('button', { name: 'Registrar caso' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Informe a quantidade de pelo menos um item.'
    );

    await pessoa.type(screen.getByLabelText('Quantidade de Camiseta'), '2');
    await pessoa.clear(screen.getByLabelText('Motivo'));
    await pessoa.type(screen.getByLabelText('Motivo'), 'abc');
    await pessoa.click(screen.getByRole('button', { name: 'Registrar caso' }));
    expect(screen.getByRole('alert')).toHaveTextContent('mínimo 5 letras');

    await pessoa.clear(screen.getByLabelText('Motivo'));
    await pessoa.type(screen.getByLabelText('Motivo'), 'Cliente pediu troca');
    await pessoa.clear(screen.getByLabelText('Quantidade de Camiseta'));
    await pessoa.type(screen.getByLabelText('Quantidade de Camiseta'), '9');
    await pessoa.click(screen.getByRole('button', { name: 'Registrar caso' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Quantidade maior que a do pedido.'
    );
    expect(abrir).not.toHaveBeenCalled();
  });

  it('mostra a recusa do banco em linguagem de gente, sem vazar o codigo', async () => {
    abrir.mockImplementation((_v: unknown, opts: { onError: (e: unknown) => void }) =>
      opts.onError({ message: '[CASO_ABERTO] já? existe caso aberto' })
    );
    const pessoa = abre();
    await escolhe(pessoa, 'Pedido', 'Pedido 1042');
    await screen.findByText('Caneca');
    await pessoa.type(screen.getByLabelText('Quantidade de Caneca'), '1');
    await pessoa.selectOptions(screen.getByLabelText('Tipo do motivo'), 'erro_gravacao');
    await pessoa.type(screen.getByLabelText('Motivo'), 'Cliente pediu troca');
    await pessoa.click(screen.getByRole('button', { name: 'Registrar caso' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Este pedido já');
    expect(screen.getByRole('alert').textContent).not.toContain('CASO_ABERTO');
  });

  it('mostra carregando, erro com Tentar de novo e vazio nos casos', async () => {
    estado.casos = 'carregando';
    abre();
    expect(screen.queryByRole('button', { name: /Abrir caso do pedido/ })).toBeNull();
    expect(screen.queryByText(/Nenhuma/)).toBeNull();

    estado.casos = 'erro';
    estado.refetchCasos.mockClear();
    estado.casos = 'erro';
    // re-render via nova montagem
    render(
      <HelmetProvider>
        <Devolucoes />
      </HelmetProvider>
    );
    const botoes = screen.getAllByRole('button', { name: 'Tentar de novo' });
    await userEvent.setup().click(botoes[botoes.length - 1]!);
    expect(estado.refetchCasos).toHaveBeenCalled();
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);

    estado.casos = 'vazio';
    render(
      <HelmetProvider>
        <Devolucoes />
      </HelmetProvider>
    );
    expect(screen.getAllByText(/Nenhuma devolu/).length).toBeGreaterThan(0);
  });

  it('lista o caso, abre o detalhe com as tres frentes e historico', async () => {
    dados.casos = [caso({ historico: undefined })];
    dados.detalhe = caso({
      historico: [
        {
          frente: null,
          de: null,
          para: 'aberta',
          quando: '2026-12-02T12:00:00Z',
          observacao: 'Caso aberto',
        },
        {
          frente: 'logistica',
          de: 'pendente',
          para: 'em_andamento',
          quando: '2026-12-02T13:00:00Z',
          observacao: 'Coleta agendada',
        },
      ],
    });
    const pessoa = abre();
    expect(screen.getByText(/Pedido 1042/)).toBeInTheDocument();
    await pessoa.click(screen.getByRole('button', { name: 'Abrir caso do pedido 1042' }));

    expect(await screen.findByText('Hist\u00f3rico')).toBeInTheDocument();
    expect(screen.getByText('Log\u00edstica')).toBeInTheDocument();
    expect(screen.getByText('Nota fiscal')).toBeInTheDocument();
    expect(screen.getByText('Reposi\u00e7\u00e3o')).toBeInTheDocument();
    expect(screen.getByText(/Em acompanhamento/)).toBeInTheDocument();
    expect(screen.getByText(/Coleta agendada/)).toBeInTheDocument();
    // abre -> iniciar em cada frente; os botoes refletem a situacao
    expect(screen.getAllByRole('button', { name: 'Iniciar' })).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: 'Cancelar frente' })).toHaveLength(3);
  });

  it('apos concluir, o detalhe vira selo e nao oferece mais acao na frente', async () => {
    dados.casos = [caso()];
    dados.detalhe = caso({
      frentes: [
        { frente: 'logistica', situacao: 'concluida', observacao: 'Entregue', versao: 4 },
        { frente: 'nota', situacao: 'pendente', observacao: null, versao: 1 },
        { frente: 'reposicao', situacao: 'pendente', observacao: null, versao: 1 },
      ],
    });
    const pessoa = abre();
    await pessoa.click(screen.getByRole('button', { name: 'Abrir caso do pedido 1042' }));
    await screen.findByText('Itens');
    expect(screen.getAllByText('Log\u00edstica').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: 'Cancelar frente' })).toHaveLength(2);
    expect(screen.queryByLabelText('Observa\u00e7\u00e3o de Log\u00edstica')).toBeNull();
    expect(
      screen.getByLabelText('Observa\u00e7\u00e3o de Nota fiscal')
    ).toBeInTheDocument();
  });

  it('cancelar frente manda cancelada e usa a versao da frente', async () => {
    dados.casos = [caso()];
    dados.detalhe = caso({
      frentes: [
        { frente: 'logistica', situacao: 'em_andamento', observacao: null, versao: 7 },
        { frente: 'nota', situacao: 'pendente', observacao: null, versao: 1 },
        { frente: 'reposicao', situacao: 'pendente', observacao: null, versao: 1 },
      ],
    });
    const pessoa = abre();
    await pessoa.click(screen.getByRole('button', { name: 'Abrir caso do pedido 1042' }));
    await screen.findByText(/Em acompanhamento/);
    const bloco = document.querySelector('[data-frente="logistica"]') as HTMLElement;
    await pessoa.click(within(bloco).getByRole('button', { name: 'Cancelar frente' }));
    expect(mudar).toHaveBeenCalledWith({
      casoId: 'c1',
      frente: 'logistica',
      para: 'cancelada',
      versao: 7,
      observacao: null,
    });
  });

  it('caso encerrado mostra o desfecho e nao oferece acao', async () => {
    dados.casos = [
      caso({
        situacao: 'concluida',
        desfecho: 'resolvida',
        encerrado_em: '2026-12-03T10:00:00Z',
        posso_mudar: false,
      }),
    ];
    dados.detalhe = caso({
      situacao: 'concluida',
      desfecho: 'resolvida',
      encerrado_em: '2026-12-03T10:00:00Z',
      posso_mudar: false,
      frentes: [
        { frente: 'logistica', situacao: 'concluida', observacao: null, versao: 2 },
        { frente: 'nota', situacao: 'concluida', observacao: null, versao: 2 },
        { frente: 'reposicao', situacao: 'concluida', observacao: null, versao: 2 },
      ],
    });
    const pessoa = abre();
    await pessoa.click(screen.getByRole('button', { name: 'Abrir caso do pedido 1042' }));
    await screen.findByText(/Desfecho: Resolvida/);
    expect(screen.queryByRole('button', { name: 'Iniciar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Concluir' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cancelar frente' })).toBeNull();
  });

  it('caso sem dados mostra "nao encontrado"', async () => {
    dados.casos = [caso()];
    dados.detalhe = null;
    const pessoa = abre();
    await pessoa.click(screen.getByRole('button', { name: 'Abrir caso do pedido 1042' }));
    expect(await screen.findByText(/Caso n/)).toBeInTheDocument();
  });

  it('percorre o caso inteiro: cada situacao das tres frentes ate o desfecho', async () => {
    const frentes = (l: string, n: string, r: string) => [
      { frente: 'logistica', situacao: l, observacao: null, versao: 1 },
      { frente: 'nota', situacao: n, observacao: null, versao: 1 },
      { frente: 'reposicao', situacao: r, observacao: null, versao: 1 },
    ];
    dados.casos = [caso()];
    dados.detalhe = caso({ frentes: frentes('pendente', 'pendente', 'pendente') });
    // cada passo remonta a tela, como quem volta depois para acompanhar
    const abrirCaso = async () => {
      cleanup();
      const pessoa = abre();
      await pessoa.click(
        screen.getByRole('button', { name: 'Abrir caso do pedido 1042' })
      );
      await waitFor(() =>
        expect(document.querySelector('[data-frente="logistica"]')).not.toBeNull()
      );
    };
    await abrirCaso();
    const bloco = (f: string) =>
      document.querySelector(`[data-frente="${f}"]`) as HTMLElement;
    const passo = async (l: string, n: string, r: string, extra = {}) => {
      dados.detalhe = caso({ frentes: frentes(l, n, r), ...extra });
      await abrirCaso();
    };

    expect(within(bloco('logistica')).getByText('Pendente')).toBeInTheDocument();
    await passo('em_andamento', 'pendente', 'cancelada', { situacao: 'em_andamento' });
    expect(within(bloco('logistica')).getByText('Em andamento')).toBeInTheDocument();
    expect(within(bloco('reposicao')).getByText('Cancelada')).toBeInTheDocument();
    expect(within(bloco('nota')).getByRole('button', { name: 'Cancelar frente' }));
    await passo('concluida', 'concluida', 'cancelada', {
      historico: [
        {
          frente: 'logistica',
          de: 'em_andamento',
          para: 'concluida',
          quando: '2026-12-03T12:00:00Z',
          observacao: null,
        },
      ],
      situacao: 'concluida',
      desfecho: 'resolvida',
      posso_mudar: false,
    });
    expect(within(bloco('logistica')).getByText('Concluída')).toBeInTheDocument();
    expect(within(bloco('logistica')).queryByRole('button')).not.toBeInTheDocument();
    expect(document.body).toHaveTextContent(ROTULO_DESFECHO.resolvida!);
    expect(document.body).toHaveTextContent('Logística: Em andamento -> Concluída');
  });
});
