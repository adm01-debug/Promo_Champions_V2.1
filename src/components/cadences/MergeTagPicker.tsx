import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertTriangle, Braces } from 'lucide-react';
import {
  AVAILABLE_MERGE_TAGS,
  applyMergeTags,
  findUnknownMergeTags,
  type MergeTagContext,
} from '@/lib/mergeTags';

interface MergeTagPickerProps {
  onInsert: (tagToken: string) => void;
  preview?: string;
  previewContext?: MergeTagContext;
}

const SAMPLE_CTX: MergeTagContext = {
  sale: {
    client_name: 'João Silva',
    amount: 12500,
    stage: 'qualified',
    category: 'Brindes Premium',
    source: 'Linkedin',
  },
  client: {
    name: 'João Silva',
    company: 'Acme Ltda',
    email: 'joao@acme.com',
    phone: '(11) 9 9999-9999',
  },
  salesperson: { name: 'Maria', email: 'maria@empresa.com' },
};

export function MergeTagPicker({
  onInsert,
  preview,
  previewContext,
}: MergeTagPickerProps) {
  const grouped = AVAILABLE_MERGE_TAGS.reduce<
    Record<string, typeof AVAILABLE_MERGE_TAGS>
  >((acc, tag) => {
    (acc[tag.group] ??= []).push(tag);
    return acc;
  }, {});

  const ctx = previewContext ?? SAMPLE_CTX;
  const rendered = preview ? applyMergeTags(preview, ctx) : null;
  // Tag fora do catálogo sai crua para o cliente: o aviso fica fora do popover
  // porque quem digita `{{cliente.nom}}` nunca chega a abrir a lista.
  const unknownTags = findUnknownMergeTags(preview ?? '');

  return (
    <div className="flex items-center gap-2">
      {unknownTags.length > 0 && (
        <Badge
          variant="destructive"
          className="gap-1 text-[10px] font-normal"
          title={`Variáveis que não existem e sairão cruas na mensagem: ${unknownTags
            .map(t => `{{${t}}}`)
            .join(', ')}`}
        >
          <AlertTriangle className="h-3 w-3" />
          {unknownTags.length === 1
            ? '1 variável desconhecida'
            : `${unknownTags.length} variáveis desconhecidas`}
        </Badge>
      )}
      <Popover>
        <PopoverTrigger asChild>
          <Button type="button" size="sm" variant="outline" className="gap-2 h-8">
            <Braces className="h-3.5 w-3.5" /> Variáveis
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="end">
          <ScrollArea className="h-[320px]">
            <div className="p-3 space-y-3">
              {unknownTags.length > 0 && (
                <div className="rounded-md border border-destructive/50 bg-destructive/10 p-2 space-y-1">
                  <p className="text-[10px] font-semibold text-destructive uppercase tracking-wider">
                    Variáveis desconhecidas
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {unknownTags.map(tag => (
                      <code key={tag} className="text-[11px] text-destructive">
                        {`{{${tag}}}`}
                      </code>
                    ))}
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Não existem no catálogo: saem cruas na mensagem enviada ao cliente.
                    Corrija no texto ou escolha a variável certa abaixo.
                  </p>
                </div>
              )}
              {Object.entries(grouped).map(([group, tags]) => (
                <div key={group} className="space-y-1.5">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {group}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {tags.map(t => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => onInsert(`{{${t.key}}}`)}
                        className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 px-2 py-1 text-[11px] hover:bg-primary/10 hover:border-primary/50 transition-colors"
                        title={`Exemplo: ${t.example}`}
                      >
                        <code className="text-primary">{`{{${t.key}}}`}</code>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {rendered && (
                <div className="pt-2 border-t border-border/40">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    Pré-visualização
                  </p>
                  <div className="text-xs whitespace-pre-wrap rounded-md bg-muted/30 p-2">
                    {rendered}
                  </div>
                  <Badge variant="secondary" className="text-[9px] mt-1">
                    dados de exemplo
                  </Badge>
                </div>
              )}
            </div>
          </ScrollArea>
        </PopoverContent>
      </Popover>
    </div>
  );
}
