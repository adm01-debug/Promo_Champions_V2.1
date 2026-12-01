import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BriefingNarrative } from './BriefingNarrative';

/**
 * Regressão de XSS armazenado.
 *
 * O texto renderizado aqui vem de `executive_briefings.narrative`, gravado pela
 * edge function generate-executive-briefing a partir de saída de IA — ou seja,
 * não é conteúdo de confiança.
 *
 * A implementação antiga montava HTML à mão e usava `dangerouslySetInnerHTML`.
 * Seu sanitizador era `md.replace(/<[^>]*>/g, '')`, que exige o `>` de
 * fechamento: uma tag NÃO terminada passava intacta, e o `</p>` que o próprio
 * template acrescentava era justamente o que fechava a tag do atacante.
 *
 * A payload abaixo foi executada de verdade em Chromium contra a função antiga
 * e devolveu `document.cookie`. Precisa de duas coisas: tag não terminada (para
 * escapar do sanitizador) e atributo entre aspas (sem aspas, o `</p` entra no
 * valor e vira erro de sintaxe, e o handler não roda).
 */
const PAYLOAD_QUE_EXECUTOU = '<img src=y onerror="window.__xss=document.cookie"';

describe('BriefingNarrative', () => {
  it('não cria elemento nem handler a partir de HTML no texto do briefing', () => {
    const { container } = render(<BriefingNarrative narrative={PAYLOAD_QUE_EXECUTOU} />);

    // Nenhum elemento criado e nenhum handler ligado: o que era markup virou
    // texto visível, que é exatamente o comportamento seguro.
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.innerHTML).toContain('&lt;img');
    expect(container.textContent).toContain('onerror');
  });

  it('não executa HTML cru nem em heading nem em item de lista', () => {
    const { container } = render(
      <BriefingNarrative
        narrative={[
          '### <svg onload="window.__xss=1"',
          '- <iframe srcdoc="<script>window.__xss=1</script>"',
        ].join('\n')}
      />
    );

    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
  });

  it('continua renderizando o markdown que o briefing realmente usa', () => {
    const { container } = render(
      <BriefingNarrative
        narrative={[
          '## Panorama',
          '',
          'Receita **cresceu** 12% no trimestre.',
          '',
          '### Riscos',
          '',
          '- Concentração em um cliente',
          '- Ciclo de venda alongando',
        ].join('\n')}
      />
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Panorama' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Riscos' })).toBeTruthy();
    expect(container.querySelector('strong')?.textContent).toBe('cresceu');
    expect(container.querySelectorAll('li')).toHaveLength(2);
  });
});
