import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PessoaDoKit } from '@/hooks/orders/usePedidoSetores';
import { NomesETamanhosDoItem } from './NomesETamanhosDoItem';

function Controlado({ inicial }: { inicial: PessoaDoKit[] }) {
  const [pessoas, setPessoas] = useState<PessoaDoKit[]>(inicial);
  const [grade, setGrade] = useState('');
  return (
    <NomesETamanhosDoItem
      item="i1"
      rotulo="10 x Camiseta"
      pessoas={pessoas}
      grade={grade}
      aoMudarPessoas={setPessoas}
      aoMudarGrade={setGrade}
    />
  );
}

describe('NomesETamanhosDoItem', () => {
  it('acrescenta, edita e remove pessoas, e guarda a grade', async () => {
    render(<Controlado inicial={[]} />);
    expect(screen.queryByLabelText('Nome')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Adicionar pessoa' }));
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana');
    await userEvent.type(screen.getByLabelText('Modelo'), 'Camiseta');
    await userEvent.type(screen.getByLabelText('Tamanho'), 'M');
    expect(screen.getByLabelText('Nome')).toHaveValue('Ana');
    expect(screen.getByLabelText('Tamanho')).toHaveValue('M');

    await userEvent.type(screen.getByLabelText('Grade de tamanhos'), 'P, M, G');
    expect(screen.getByLabelText('Grade de tamanhos')).toHaveValue('P, M, G');

    await userEvent.click(screen.getByRole('button', { name: 'Remover Ana' }));
    expect(screen.queryByLabelText('Nome')).toBeNull();
  });
});
