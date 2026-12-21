import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { OrderTrackingBoard } from './OrderTrackingBoard';

describe('OrderTrackingBoard — próximo marco a registrar', () => {
  it('resolve pela chave o rótulo e a descrição do marco em current', () => {
    // 'shipped' registra expedição e logística final; 'entregue' é o próximo
    // marco monitorado da trilha operacional.
    render(
      <OrderTrackingBoard
        status="shipped"
        events={[{ status: 'shipped', created_at: '2026-08-22T14:30:00.000Z' }]}
        nps={null}
      />
    );

    expect(screen.getByText('Próximo marco de cada trilha')).toBeInTheDocument();
    // A descrição só existe no catálogo de estágios: chegar nela a partir da
    // chave é o que `getStage` faz.
    expect(screen.getByText('Recebido pelo cliente')).toBeInTheDocument();
  });

  it('avisa quando nenhum marco aguarda registro, em vez de deixar a área vazia', () => {
    // Pedido cancelado: todo marco pendente vira 'blocked', nenhum fica 'current'.
    render(
      <OrderTrackingBoard
        status="cancelled"
        events={[{ status: 'cancelled', created_at: '2026-08-23T10:00:00.000Z' }]}
        nps={null}
      />
    );

    expect(
      screen.getByText('Nenhum marco aguardando registro agora.')
    ).toBeInTheDocument();
    expect(screen.queryByText('Recebido pelo cliente')).not.toBeInTheDocument();
  });
});
