import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

export interface EstadoPedidosCs360 {
  orderModalStatus: string | null;
  setOrderModalStatus: Dispatch<SetStateAction<string | null>>;
  orderSearch: string;
  setOrderSearch: Dispatch<SetStateAction<string>>;
  orderPage: number;
  setOrderPage: Dispatch<SetStateAction<number>>;
}

/**
 * Estado da lista de pedidos aberta por clique num card de status: qual bucket
 * está aberto, o termo de busca e a página. Persistido em localStorage porque a
 * tela era reaberta no mesmo ponto ao voltar.
 */
export function useEstadoPedidosCs360(chave: string): EstadoPedidosCs360 {
  const [orderModalStatus, setOrderModalStatus] = useState<string | null>(
    () => localStorage.getItem(`${chave}_modalStatus`) || null
  );
  const [orderSearch, setOrderSearch] = useState(
    () => localStorage.getItem(`${chave}_orderSearch`) || ''
  );
  const [orderPage, setOrderPage] = useState(
    () => Number(localStorage.getItem(`${chave}_orderPage`)) || 1
  );

  return {
    orderModalStatus,
    setOrderModalStatus,
    orderSearch,
    setOrderSearch,
    orderPage,
    setOrderPage,
  };
}
