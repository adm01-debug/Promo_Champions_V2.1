import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

export interface OrdenacaoPorPedido {
  orderSortField: string;
  orderSortOrder: 'asc' | 'desc';
  setOrderSortField: Dispatch<SetStateAction<string>>;
  setOrderSortOrder: Dispatch<SetStateAction<'asc' | 'desc'>>;
  toggleSort: (field: string) => void;
}

/**
 * Estado de ordenação da tabela de pedidos (campo + direção), lido da chave de
 * persistência do CS 360. O toggle alterna a direção quando o mesmo campo é
 * clicado de novo e reinicia em ascendente ao trocar de coluna.
 */
export function useOrdenacaoPorPedido(chave: string): OrdenacaoPorPedido {
  const [orderSortField, setOrderSortField] = useState<string>(
    () => localStorage.getItem(`${chave}_sortField`) || 'created_at'
  );
  const [orderSortOrder, setOrderSortOrder] = useState<'asc' | 'desc'>(
    () => (localStorage.getItem(`${chave}_sortOrder`) as 'asc' | 'desc') || 'desc'
  );

  const toggleSort = (field: string) => {
    if (orderSortField === field) {
      setOrderSortOrder(atual => (atual === 'asc' ? 'desc' : 'asc'));
      return;
    }
    setOrderSortField(field);
    setOrderSortOrder('asc');
  };

  return {
    orderSortField,
    orderSortOrder,
    setOrderSortField,
    setOrderSortOrder,
    toggleSort,
  };
}
