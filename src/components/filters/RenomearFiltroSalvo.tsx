import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { NOME_DO_FILTRO_MAX, novoNomeDoFiltro } from './nomeDoFiltro';

interface RenomearFiltroSalvoProps {
  nomeAtual: string;
  salvando: boolean;
  onRenomear: (novoNome: string, aoConcluir: () => void) => void;
}

export function RenomearFiltroSalvo({
  nomeAtual,
  salvando,
  onRenomear,
}: RenomearFiltroSalvoProps) {
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState(nomeAtual);
  const valido = novoNomeDoFiltro(nome, nomeAtual);

  const confirmar = () => {
    if (!valido) return;
    onRenomear(valido, () => setAberto(false));
  };

  return (
    <Popover
      open={aberto}
      onOpenChange={o => {
        setAberto(o);
        if (o) setNome(nomeAtual);
      }}
    >
      <PopoverTrigger asChild>
        <button
          className="ml-1 hover:text-primary transition-colors"
          onClick={e => e.stopPropagation()}
          aria-label={`Renomear filtro ${nomeAtual}`}
        >
          <Pencil className="h-3 w-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64" align="start" onClick={e => e.stopPropagation()}>
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Renomear filtro</h4>
          <Input
            aria-label="Novo nome do filtro"
            value={nome}
            maxLength={NOME_DO_FILTRO_MAX}
            onChange={e => setNome(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && confirmar()}
            className="h-8"
          />
          <Button
            size="sm"
            className="w-full"
            onClick={confirmar}
            disabled={!valido || salvando}
          >
            {salvando ? 'Salvando...' : 'Renomear'}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
