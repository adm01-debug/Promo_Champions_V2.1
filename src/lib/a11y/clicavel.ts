import type { KeyboardEvent } from 'react';

interface PropsClicavel {
  role: 'button';
  tabIndex: 0;
  onClick: () => void;
  onKeyDown: (evento: KeyboardEvent) => void;
}

/**
 * Props de acessibilidade para elemento que NÃO é `<button>` mas se comporta
 * como um (linha de lista, cartão, célula clicável).
 *
 * `onClick` num `<div>` só responde a mouse. Quem navega por teclado nunca
 * alcança o elemento (sem `tabIndex`), não sabe que ele é acionável (sem
 * `role`) e não consegue ativá-lo (sem handler de tecla). Medido em
 * 01/12/2026: 28 elementos nessa situação — selecionar lead, abrir
 * notificação, escolher negócio na tabela de cobertura.
 *
 * Enter e Espaço ativam, que é o contrato de `role="button"` na especificação
 * WAI-ARIA. O `preventDefault` no Espaço evita a rolagem da página.
 *
 * Quando o elemento puder ser um `<button>` de verdade, prefira o `<button>`:
 * isto é para os casos em que a marcação já é outra coisa.
 */
export function propsClicavel(aoAtivar: () => void): PropsClicavel {
  return {
    role: 'button',
    tabIndex: 0,
    onClick: aoAtivar,
    onKeyDown: (evento: KeyboardEvent) => {
      if (evento.key !== 'Enter' && evento.key !== ' ') return;
      evento.preventDefault();
      aoAtivar();
    },
  };
}
