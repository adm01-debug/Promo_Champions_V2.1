import { FlaskConical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDemonstracao } from '@/hooks/admin/useDemonstracao';

/** Selo fixo enquanto o administrador está vendo os dados de demonstração. Não é fechável: desliga. */
export function DemonstracaoBanner() {
  const { ligada, definir } = useDemonstracao();
  if (!ligada) return null;

  return (
    <div
      role="status"
      data-testid="demonstracao-ligada"
      className="sticky top-0 z-[90] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-amber-600/40 bg-amber-400 px-4 py-2 text-center text-sm font-medium text-amber-950"
    >
      <FlaskConical aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span>
<<<<<<< HEAD
        <strong>Demonstração ligada, só para olhar.</strong> As telas somam dados de teste
        aos reais, nesta aba. Para gravar, desligue.
=======
        <strong>Demonstração ligada.</strong> As telas somam dados de teste aos reais. Só
        você está vendo assim.
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
      </span>
      <Button
        size="sm"
        variant="outline"
        className="h-7 border-amber-950/40 bg-transparent text-amber-950 hover:bg-amber-500 hover:text-amber-950"
<<<<<<< HEAD
        onClick={() => void definir(false)}
=======
        disabled={definir.isPending}
        onClick={() => definir.mutate(false)}
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
      >
        Mostrar só dados reais
      </Button>
    </div>
  );
}
