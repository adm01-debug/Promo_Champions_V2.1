import { render } from '@testing-library/react';
import { screen, waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AvaliacaoDesconto } from '@/hooks/comercial/useAlcadaDesconto';

const mutate = vi.fn();
let estado: {
  data?: AvaliacaoDesconto;
  isPending: boolean;
  isError: boolean;
} = { isPending: false, isError: false };

vi.mock('@/hooks/comercial/useAlcadaDesconto', () => ({
  useAvaliarDescontoVendedor: () => ({ mutate, ...estado }),
}));

import { AvaliacaoDaAlcadaDoDesconto } from './AvaliacaoDaAlcadaDoDesconto';

const avaliacao = (extra: Partial<AvaliacaoDesconto>): AvaliacaoDesconto =>
  ({
    quote_id: 'q-1',
    alcada_percentual: 10,
    alcada_origem: 'padrao',
    percentual: 15,
    valor_original: 1000,
    valor_desconto: 150,
    valor_liquido: 850,
    dentro_da_alcada: false,
    precisa_aprovacao: true,
    excede_em: 5,
    custo_disponivel: false,
    ...extra,
  }) as AvaliacaoDesconto;

describe('AvaliacaoDaAlcadaDoDesconto', () => {
  beforeEach(() => {
    mutate.mockClear();
    estado = { isPending: false, isError: false };
  });

  it('pede a avaliacao ao banco quando o dialogo abre com desconto', async () => {
    render(<AvaliacaoDaAlcadaDoDesconto quoteId="q-1" percentual={15} ativo />);
    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1));
    expect(mutate).toHaveBeenCalledWith({ quoteId: 'q-1', percentual: 15 });
  });

  it('nao chama a RPC com o dialogo fechado', () => {
    render(<AvaliacaoDaAlcadaDoDesconto quoteId="q-1" percentual={15} ativo={false} />);
    expect(mutate).not.toHaveBeenCalled();
  });

  it('nao chama a RPC sem desconto nem com percentual invalido', () => {
    const { rerender } = render(
      <AvaliacaoDaAlcadaDoDesconto quoteId="q-1" percentual={0} ativo />
    );
    rerender(<AvaliacaoDaAlcadaDoDesconto quoteId="q-1" percentual={120} ativo />);
    expect(mutate).not.toHaveBeenCalled();
  });

  it('mostra o estado de carregando', () => {
    estado = { isPending: true, isError: false };
    render(<AvaliacaoDaAlcadaDoDesconto quoteId="q-1" percentual={15} ativo />);
    expect(screen.getByText(/Verificando a alçada do vendedor/)).toBeInTheDocument();
  });

  it('ja mostra "Verificando" no primeiro paint, antes de a mutation sair', () => {
    // `useMutation` nasce ociosa: isPending=false e data=undefined ate o efeito
    // disparar. Antes desta guarda o primeiro paint ficava mudo.
    estado = { isPending: false, isError: false };
    render(<AvaliacaoDaAlcadaDoDesconto quoteId="q-1" percentual={15} ativo />);
    expect(screen.getByText(/Verificando a alçada do vendedor/)).toBeInTheDocument();
  });

  it('mostra o estado de erro sem quebrar a tela', () => {
    estado = { isPending: false, isError: true };
    render(<AvaliacaoDaAlcadaDoDesconto quoteId="q-1" percentual={15} ativo />);
    expect(
      screen.getByText(/Não foi possível verificar a alçada deste desconto/)
    ).toBeInTheDocument();
  });

  it('avisa quando o desconto passa da alcada e diz quanto excede', () => {
    estado = { isPending: false, isError: false, data: avaliacao({}) };
    render(<AvaliacaoDaAlcadaDoDesconto quoteId="q-1" percentual={15} ativo />);
    expect(
      screen.getByText(/Acima da alçada do vendedor \(10\.0%\)/)
    ).toBeInTheDocument();
    expect(screen.getByText(/5\.0 pontos/)).toBeInTheDocument();
  });

  it('confirma quando o desconto cabe na alcada', () => {
    estado = {
      isPending: false,
      isError: false,
      data: avaliacao({
        percentual: 8,
        dentro_da_alcada: true,
        precisa_aprovacao: false,
        excede_em: 0,
      }),
    };
    render(<AvaliacaoDaAlcadaDoDesconto quoteId="q-1" percentual={8} ativo />);
    expect(
      screen.getByText(/Dentro da alçada do vendedor \(até 10\.0%\)/)
    ).toBeInTheDocument();
  });
});
