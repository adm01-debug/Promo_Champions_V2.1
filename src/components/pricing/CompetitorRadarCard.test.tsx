import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CompetitorRadarCard } from './CompetitorRadarCard';

// Sem ameaça cadastrada, este card exibia quatro produtos INVENTADOS com
// preço ("Advanced Analytics Suite" a R$ 12.500 contra R$ 9.800, entre
// outros), com selo "Crítico" — numa tela que o dono usa para decidir preço.
// Estes testes travam a regressão.

const PRODUTOS_INVENTADOS = [
  'Advanced Analytics Suite',
  'CRM Integration Module',
  'Priority Support SLA',
  'Security Hardening Kit',
];

describe('CompetitorRadarCard', () => {
  it('sem ameaça: diz que não há preço de concorrente, sem inventar produto', () => {
    render(<CompetitorRadarCard threats={[]} />);

    expect(
      screen.getByText(/Nenhum preço de concorrente abaixo do nosso/i)
    ).toBeInTheDocument();
    for (const nome of PRODUTOS_INVENTADOS) {
      expect(screen.queryByText(nome)).not.toBeInTheDocument();
    }
    // Nem o selo de crise: não há crise medida.
    expect(screen.queryByText('Crítico')).not.toBeInTheDocument();
    expect(screen.getByText(/Sem ameaça/i)).toBeInTheDocument();
  });

  it('threats undefined também não vira dado inventado', () => {
    render(<CompetitorRadarCard threats={undefined} />);
    for (const nome of PRODUTOS_INVENTADOS) {
      expect(screen.queryByText(nome)).not.toBeInTheDocument();
    }
    expect(screen.queryByText(/R\$\s*12.500/)).not.toBeInTheDocument();
  });

  it('com ameaça real mostra o produto, o delta medido e o concorrente', () => {
    render(
      <CompetitorRadarCard
        threats={[
          {
            product_name: 'Caneca Térmica 500ml',
            our_price: 100,
            competitor_price: 80,
            competitor_name: 'Brindes XYZ',
            threat_level: 'high',
          },
        ]}
      />
    );

    expect(screen.getByText('Caneca Térmica 500ml')).toBeInTheDocument();
    // (1 - 80/100) = 20% mais barato.
    expect(screen.getByText(/-\s*20%/)).toBeInTheDocument();
    expect(screen.getByText(/Brindes XYZ/)).toBeInTheDocument();
    expect(screen.getByText('Crítico')).toBeInTheDocument();
    expect(screen.getByText(/1 produto com preço de concorrente/i)).toBeInTheDocument();
  });

  it('conta as ameaças no plural e aceita concorrente sem nome', () => {
    render(
      <CompetitorRadarCard
        threats={[
          {
            product_name: 'Produto A',
            our_price: 100,
            competitor_price: 95,
            competitor_name: null,
            threat_level: 'medium',
          },
          {
            product_name: 'Produto B',
            our_price: 200,
            competitor_price: 150,
            threat_level: 'high',
          },
        ]}
      />
    );

    expect(screen.getByText(/2 produtos com preço de concorrente/i)).toBeInTheDocument();
    // Os dois itens caem no rótulo genérico: um com competitor_name null, o
    // outro sem o campo.
    expect(screen.getAllByText(/vs Concorrência/i)).toHaveLength(2);
    expect(screen.getByText('Risco Médio')).toBeInTheDocument();
  });
});
