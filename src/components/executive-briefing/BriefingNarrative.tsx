import ReactMarkdown from 'react-markdown';
import { Card } from '@/components/ui/card';

interface Props {
  narrative: string;
}

/**
 * O texto vem de `executive_briefings.narrative`, gravado pela edge function
 * generate-executive-briefing a partir de saída de IA. Antes isto passava por
 * um conversor markdown->HTML próprio e caía em `dangerouslySetInnerHTML`: o
 * sanitizador só removia tag fechada (`/<[^>]*>/g`), então uma tag NÃO
 * terminada sobrevivia e o `</p>` do próprio template a fechava — XSS
 * armazenado, confirmado executando com `document.cookie` em Chromium.
 *
 * `react-markdown` não renderiza HTML cru (o repo não usa `rehype-raw`), então
 * não há sanitizador a manter. As classes abaixo reproduzem a aparência que o
 * conversor antigo gerava.
 */
export function BriefingNarrative({ narrative }: Props) {
  return (
    <Card className="p-6">
      <h3 className="text-section-title text-foreground mb-3 font-sora">
        Análise Estratégica
      </h3>
      <div className="prose prose-sm dark:prose-invert max-w-none">
        <ReactMarkdown
          components={{
            h2: ({ children }) => (
              <h2 className="text-lg font-semibold text-foreground mt-5 mb-2">
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="text-base font-semibold text-foreground mt-4 mb-2">
                {children}
              </h3>
            ),
            p: ({ children }) => (
              <p className="text-sm text-muted-foreground leading-relaxed my-2">
                {children}
              </p>
            ),
            ul: ({ children }) => (
              <ul className="list-disc pl-5 space-y-1 my-2">{children}</ul>
            ),
            strong: ({ children }) => (
              <strong className="text-foreground font-semibold">{children}</strong>
            ),
          }}
        >
          {narrative}
        </ReactMarkdown>
      </div>
    </Card>
  );
}
