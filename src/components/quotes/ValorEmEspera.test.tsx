import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ValorEmEspera } from './ValorEmEspera';

describe('ValorEmEspera', () => {
  it('diz qual item falta e com quem está', () => {
    render(
      <ValorEmEspera
        espera={{
          desde: '2026-12-27T20:00:00Z',
          itens: [
            { item: 'Caneca', motivo: 'falta_confirmar' },
            { item: 'Boné', motivo: 'custo_subiu' },
            { item: 'Agenda', motivo: 'sem_valor', texto: 'gravação sem preço' },
            { motivo: 'novo_codigo' },
          ],
        }}
      />
    );
    expect(
      screen.getByText(/O pedido espera a confirmação do valor/)
    ).toBeInTheDocument();
    expect(
      screen.getByText('Caneca: aguardando Compras confirmar o valor')
    ).toBeInTheDocument();
    expect(screen.getByText(/Boné: o custo subiu/)).toBeInTheDocument();
    expect(screen.getByText('Agenda: gravação sem preço')).toBeInTheDocument();
    expect(screen.getByText('Item: valor a confirmar')).toBeInTheDocument();
  });
});
