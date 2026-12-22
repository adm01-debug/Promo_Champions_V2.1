import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FileText, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { WinLossFilterState } from './winLossFiltersHelpers';

interface Props {
  filters: WinLossFilterState;
}

/** Converte o PDF recebido em base64 num download local do navegador. */
function baixarPdf(base64: string, fileName: string) {
  const binario = atob(base64);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function ExportPdfButton({ filters }: Props) {
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('export-winloss-pdf', {
        body: { filters },
      });
      if (error) throw error;
      const result = data as {
        url?: string;
        inlineBase64?: string | null;
        fileName?: string;
        error?: string;
      };
      if (result.error) throw new Error(result.error);
      if (result.url) {
        window.open(result.url, '_blank', 'noopener,noreferrer');
        toast.success('Relatório PDF gerado');
      } else if (result.inlineBase64) {
        // Sem URL assinada (upload ao storage falhou) o PDF vem no payload. Antes
        // este caminho só mostrava "Relatório em fila" e descartava o arquivo —
        // não existe fila nenhuma. Agora baixa o PDF que já chegou.
        baixarPdf(result.inlineBase64, result.fileName ?? 'winloss-report.pdf');
        toast.success('Relatório PDF gerado');
      } else {
        throw new Error('A função não devolveu o relatório');
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Falha ao gerar PDF');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={handle}
      disabled={loading}
      aria-label="Exportar relatório PDF"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
      ) : (
        <FileText className="h-3.5 w-3.5 mr-1.5" />
      )}
      PDF
    </Button>
  );
}
