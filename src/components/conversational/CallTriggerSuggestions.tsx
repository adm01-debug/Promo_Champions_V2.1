import { Copy, ExternalLink, Lightbulb } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCallTriggerSuggestions } from '@/hooks/conversational/useCallTriggerSuggestions';
import { rotuloDaAcao } from './coaching/coachingConfig';

interface Props {
  recordingId: string;
  /** Resumo, tópicos etc. da chamada, para complementar a transcrição. */
  textoExtra?: string;
}

/**
 * Materiais sugeridos pelos gatilhos de palavra-chave (Configuração de
 * Coaching). Some quando nenhum gatilho foi acionado.
 */
export function CallTriggerSuggestions({ recordingId, textoExtra = '' }: Props) {
  const { sugestoes, isError } = useCallTriggerSuggestions(recordingId, textoExtra);

  if (isError) {
    return (
      <p className="text-xs text-destructive">
        Não foi possível verificar os gatilhos de inteligência desta chamada.
      </p>
    );
  }
  if (sugestoes.length === 0) return null;

  const copiar = async (texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      toast.success('Conteúdo copiado');
    } catch {
      toast.error('Não foi possível copiar');
    }
  };

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardHeader className="pb-2">
        <CardTitle className="text-section-title flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-primary" />
          Materiais sugeridos para esta chamada
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {sugestoes.map(s => (
          <div
            key={s.gatilho.id}
            className="rounded-md border border-border/40 p-2 space-y-1"
          >
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium flex-1 truncate">{s.ativo.title}</p>
              <Badge variant="outline" className="text-[10px]">
                {rotuloDaAcao(s.gatilho.action_type)}
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Citou "{s.gatilho.trigger_keyword}" ({s.ocorrencias}x)
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => copiar(s.ativo.description ?? s.ativo.title)}
              >
                <Copy className="h-3 w-3 mr-1" />
                Copiar
              </Button>
              {s.ativo.file_url && (
                <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                  <a href={s.ativo.file_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3 w-3 mr-1" />
                    Abrir
                  </a>
                </Button>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
