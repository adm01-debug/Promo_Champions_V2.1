import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useDateRangeValidation } from '@/components/customer-success/cs360HubUtils';

export interface FiltroPeriodoCs360 {
  period: string;
  setPeriod: Dispatch<SetStateAction<string>>;
  startDate: string;
  endDate: string;
  handleDateChange: (type: 'start' | 'end', value: string) => void;
  handleResetFiltros: () => void;
}

/**
 * Estado do filtro de período do CS 360 (atalhos 30/60/90 e intervalo manual),
 * lido da chave de persistência do Hub. A regra de intervalo válido fica em
 * useDateRangeValidation, compartilhada com quem montar outro filtro igual.
 */
export function useFiltroPeriodoCs360(chave: string): FiltroPeriodoCs360 {
  const { toast } = useToast();
  const [period, setPeriod] = useState(
    () => localStorage.getItem(`${chave}_period`) || '30'
  );
  const [startDate, setStartDate] = useState(
    () => localStorage.getItem(`${chave}_startDate`) || ''
  );
  const [endDate, setEndDate] = useState(
    () => localStorage.getItem(`${chave}_endDate`) || ''
  );

  const { handleDateChange } = useDateRangeValidation({
    startDate,
    endDate,
    setStartDate,
    setEndDate,
    toast,
  });

  const handleResetFiltros = () => {
    setPeriod('30');
    setStartDate('');
    setEndDate('');
  };

  return { period, setPeriod, startDate, endDate, handleDateChange, handleResetFiltros };
}
