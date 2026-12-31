import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VendedorBottomRow } from './VendedorBottomRow';

const venda = (status: string) => ({
  id: status,
  client_name: `Cliente ${status}`,
  product_name: 'Brinde',
  amount: 100,
  status,
  created_at: '2026-12-01T00:00:00Z',
});

describe('VendedorBottomRow — rótulo das vendas recentes', () => {
  it.each([
    ['won', 'Fechado'],
    ['closed', 'Fechado'],
    ['lost', 'Perdido'],
    ['cancelled', 'Perdido'],
    ['lead', 'Em andamento'],
    ['proposal', 'Em andamento'],
    ['negotiation', 'Em andamento'],
    ['pending', 'Em andamento'],
    ['archived', 'Arquivado'],
  ])('%s aparece como %s', (status, rotulo) => {
    render(<VendedorBottomRow recentDeals={[venda(status)]} staleTasks={[]} />);
    expect(screen.getByText(rotulo)).toBeInTheDocument();
  });
});
