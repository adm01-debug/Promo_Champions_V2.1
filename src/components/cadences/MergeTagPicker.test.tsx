import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MergeTagPicker } from './MergeTagPicker';

// EXP-05: o picker lia o catálogo mas nunca lia o texto escrito pelo vendedor,
// então `{{cliente.nom}}` passava batido e a mensagem saía com o placeholder cru.
describe('MergeTagPicker — aviso de variável desconhecida', () => {
  it('avisa, sem abrir o popover, quando o template tem tag fora do catálogo', () => {
    render(<MergeTagPicker onInsert={vi.fn()} preview="Olá {{cliente.nom}}" />);

    expect(screen.getByText('1 variável desconhecida')).toBeInTheDocument();
  });

  it('conta no plural e lista as tags erradas na dica', () => {
    render(
      <MergeTagPicker
        onInsert={vi.fn()}
        preview="Olá {{cliente.nom}}, da {{cliente.empresaa}} — {{vendedor.nome}}"
      />
    );

    expect(screen.getByText('2 variáveis desconhecidas')).toHaveAttribute(
      'title',
      'Variáveis que não existem e sairão cruas na mensagem: {{cliente.nom}}, {{cliente.empresaa}}'
    );
  });

  it('não avisa quando todas as variáveis existem', () => {
    render(
      <MergeTagPicker
        onInsert={vi.fn()}
        preview="Olá {{cliente.nome}}, sou {{vendedor.nome}}"
      />
    );

    expect(screen.queryByText(/variáve(l|is) desconhecida/)).not.toBeInTheDocument();
  });

  it('não avisa com template vazio', () => {
    render(<MergeTagPicker onInsert={vi.fn()} preview="" />);

    expect(screen.queryByText(/variáve(l|is) desconhecida/)).not.toBeInTheDocument();
  });

  it('detalha as tags erradas dentro do popover', () => {
    render(<MergeTagPicker onInsert={vi.fn()} preview="Olá {{cliente.nom}}" />);

    fireEvent.click(screen.getByRole('button', { name: /Variáveis/ }));

    expect(screen.getByText('Variáveis desconhecidas')).toBeInTheDocument();
    expect(screen.getByText('{{cliente.nom}}')).toBeInTheDocument();
  });
});
