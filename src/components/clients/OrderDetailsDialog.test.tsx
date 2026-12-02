import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SelectedOrder } from './Client360ViewHelpers';

const exportToPDF = vi.fn();
vi.mock('@/lib/pdfExporter', () => ({
  exportToPDF: (...args: unknown[]) => exportToPDF(...args),
}));

const useDealStageVelocity = vi.fn();
vi.mock('@/hooks/deal-intelligence/useStageVelocity', () => ({
  useDealStageVelocity: (saleId: string | undefined) => useDealStageVelocity(saleId),
}));

import { OrderDetailsDialog } from './OrderDetailsDialog';

const pedido: SelectedOrder = {
  id: 'venda-1',
  status: 'completed',
  product_name: 'Caneca Personalizada',
  sku: 'CNC-001',
  amount: 2500,
  source: 'Indicação',
  is_first_sale: true,
  sdr: { name: 'Ana' },
  closer: { name: 'Bruno' },
  created_at: '2026-11-20T13:45:00.000Z',
};

function semHistorico() {
  useDealStageVelocity.mockReturnValue({
    data: null,
    isLoading: false,
    error: null,
  });
}

describe('OrderDetailsDialog — exportar detalhes', () => {
  beforeEach(() => {
    exportToPDF.mockClear();
    useDealStageVelocity.mockReset();
    semHistorico();
  });

  it('exporta os campos que existem de verdade no pedido', async () => {
    render(<OrderDetailsDialog order={pedido} onClose={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: /exportar detalhes/i }));

    expect(exportToPDF).toHaveBeenCalledTimes(1);
    const linhas = exportToPDF.mock.calls[0]?.[0] as Array<{
      Campo: string;
      Valor: string;
    }>;
    const porCampo = Object.fromEntries(linhas.map(l => [l.Campo, l.Valor]));

    expect(porCampo['ID do pedido']).toBe('venda-1');
    expect(porCampo['Produto']).toBe('Caneca Personalizada');
    expect(porCampo['SKU']).toBe('CNC-001');
    expect(porCampo['Origem/Canal']).toBe('Indicação');
    expect(porCampo['Primeira compra do cliente']).toBe('Sim');
    expect(porCampo['SDR']).toBe('Ana');
    expect(porCampo['Closer']).toBe('Bruno');
    // O valor sai formatado em BRL, não cru.
    expect(porCampo['Valor']).toMatch(/2\.500/);

    expect(exportToPDF.mock.calls[0]?.[1]).toBe('pedido-venda-1');
    expect(exportToPDF.mock.calls[0]?.[2]).toBe('Detalhes do Pedido');
  });

  it('nao promete comprovante: o rotulo diz o que o botao entrega', () => {
    render(<OrderDetailsDialog order={pedido} onClose={() => {}} />);

    expect(screen.queryByText(/gerar comprovante/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /exportar detalhes/i })
    ).toBeInTheDocument();
  });
});

describe('OrderDetailsDialog — historico de etapas', () => {
  beforeEach(() => {
    exportToPDF.mockClear();
    useDealStageVelocity.mockReset();
  });

  it('so consulta o historico depois que o usuario abre', async () => {
    semHistorico();
    render(<OrderDetailsDialog order={pedido} onClose={() => {}} />);

    // Fechado: o hook é chamado com undefined, então a query fica desligada.
    expect(useDealStageVelocity).toHaveBeenCalledWith(undefined);

    await userEvent.click(screen.getByRole('button', { name: /histórico de etapas/i }));

    expect(useDealStageVelocity).toHaveBeenLastCalledWith('venda-1');
  });

  it('lista as transicoes de etapa com entrada, saida e duracao', async () => {
    useDealStageVelocity.mockReturnValue({
      data: {
        alert: null,
        transitions: [
          {
            id: 't1',
            sale_id: 'venda-1',
            from_stage: null,
            to_stage: 'prospeccao',
            entered_at: '2026-11-01T10:00:00.000Z',
            exited_at: '2026-11-03T10:00:00.000Z',
            duration_hours: 48,
          },
          {
            id: 't2',
            sale_id: 'venda-1',
            from_stage: 'prospeccao',
            to_stage: 'proposta',
            entered_at: '2026-11-03T10:00:00.000Z',
            exited_at: null,
            duration_hours: null,
          },
        ],
      },
      isLoading: false,
      error: null,
    });
    render(<OrderDetailsDialog order={pedido} onClose={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: /histórico de etapas/i }));

    expect(screen.getByText('prospeccao')).toBeInTheDocument();
    expect(screen.getByText('prospeccao → proposta')).toBeInTheDocument();
    expect(screen.getByText('2 d')).toBeInTheDocument();
    // Etapa ainda aberta: duração "em aberto" e saída com travessão.
    expect(screen.getByText('em aberto')).toBeInTheDocument();
    expect(screen.getByText(/saiu —/)).toBeInTheDocument();
  });

  it('diz que nao ha registro em vez de mostrar lista vazia', async () => {
    useDealStageVelocity.mockReturnValue({
      data: { alert: null, transitions: [] },
      isLoading: false,
      error: null,
    });
    render(<OrderDetailsDialog order={pedido} onClose={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: /histórico de etapas/i }));

    expect(screen.getByText(/nenhuma mudança de etapa registrada/i)).toBeInTheDocument();
  });

  it('mostra o erro em vez de fingir que nao ha historico', async () => {
    useDealStageVelocity.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('permissao negada'),
    });
    render(<OrderDetailsDialog order={pedido} onClose={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: /histórico de etapas/i }));

    expect(screen.getByText(/permissao negada/)).toBeInTheDocument();
  });
});

describe('OrderDetailsDialog — nada de dado fabricado', () => {
  beforeEach(() => {
    exportToPDF.mockClear();
    useDealStageVelocity.mockReset();
    semHistorico();
  });

  it('nao afirma garantia, desconto, imposto nem quantidade que o banco nao tem', () => {
    render(<OrderDetailsDialog order={pedido} onClose={() => {}} />);

    // sales nao tem coluna de garantia, desconto, imposto ou quantidade.
    expect(screen.queryByText(/garantia vitalícia/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/desconto de campanha/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/- R\$ 0,00/)).not.toBeInTheDocument();
    expect(screen.queryByText(/iva inc/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/unid: 1\.0/)).not.toBeInTheDocument();
    expect(screen.queryByText(/subtotal bruto/i)).not.toBeInTheDocument();

    // O valor continua visível, uma vez só, com o rótulo honesto.
    expect(screen.getByText(/valor do pedido/i)).toBeInTheDocument();
  });

  it('nao finge etapa de pagamento, faturamento nem entrega', () => {
    render(<OrderDetailsDialog order={pedido} onClose={() => {}} />);

    // Pagamento e Faturamento exibiam a DATA DE CRIAÇÃO; Entrega ficava
    // eternamente pendente. Nenhuma das tres tem tabela no sistema.
    expect(screen.queryByText('Pagamento')).not.toBeInTheDocument();
    expect(screen.queryByText('Faturamento')).not.toBeInTheDocument();
    expect(screen.queryByText('Entrega')).not.toBeInTheDocument();
    expect(screen.queryByText(/fluxo logístico/i)).not.toBeInTheDocument();

    expect(screen.getByText('Criação')).toBeInTheDocument();
    expect(screen.getByText('Fechamento')).toBeInTheDocument();
    expect(screen.getByText('Marcos do Pedido')).toBeInTheDocument();
  });

  it('o marco de fechamento usa closed_at, nao a data de criacao', () => {
    render(
      <OrderDetailsDialog
        order={{
          ...pedido,
          created_at: '2026-11-20T13:45:00.000Z',
          closed_at: '2026-11-28T09:00:00.000Z',
        }}
        onClose={() => {}}
      />
    );

    // 20/nov é a criação; 28/nov é o fechamento. Antes as duas datas eram
    // iguais porque o fluxo copiava created_at.
    expect(screen.getByText('20 de nov.')).toBeInTheDocument();
    expect(screen.getByText('28 de nov.')).toBeInTheDocument();
  });

  it('sem closed_at o fechamento aparece pendente, sem data inventada', () => {
    render(
      <OrderDetailsDialog order={{ ...pedido, closed_at: null }} onClose={() => {}} />
    );

    expect(screen.getByText('Fechamento')).toBeInTheDocument();
    // Só a data de criação aparece.
    expect(screen.getAllByText('20 de nov.')).toHaveLength(1);
  });

  it('o selo de versao so aparece quando a venda tem versao', () => {
    const { unmount } = render(
      <OrderDetailsDialog order={{ ...pedido, version: 3 }} onClose={() => {}} />
    );
    expect(screen.getByText('v.3')).toBeInTheDocument();
    unmount();

    render(
      <OrderDetailsDialog order={{ ...pedido, version: null }} onClose={() => {}} />
    );
    // Antes um pedido sem versao passava a ter "v.1.0".
    expect(screen.queryByText(/^v\./)).not.toBeInTheDocument();
  });
});
