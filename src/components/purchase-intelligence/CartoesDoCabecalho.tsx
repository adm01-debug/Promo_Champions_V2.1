import { ShieldCheck, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ResumoDeCompras } from '@/hooks/intelligence/useResumoDeCompras';

interface Props {
  resumo: ResumoDeCompras | undefined;
  carregando: boolean;
}

/**
 * Os dois indicadores do cabecalho do hub de Inteligencia de Compras.
 *
 * Extraido da pagina por dois motivos: os valores agora vem do banco (antes
 * eram "88.4" e "92%" fixos no codigo, com os selos "Alta Precisao" e
 * "+4.2% mes"), e a decisao de "mostra numero ou mostra que nao ha base" e
 * ramificacao que nao cabia no orcamento de complexidade da pagina.
 *
 * "Retencao IA" virou "Recompra": retencao nao existe em tabela nenhuma; o que
 * o dado sustenta e a fatia de clientes com mais de uma compra ganha.
 */
export const CartoesDoCabecalho = ({ resumo, carregando }: Props) => {
  const score = resumo?.score;
  const recompra = resumo?.recompra;

  return (
    <div className="grid grid-cols-2 gap-4 w-full md:w-auto">
      <div className="flex flex-col gap-1 p-4 rounded-xl bg-primary/5 border border-primary/10">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary/70">
          <Target className="h-3 w-3" /> Score Médio
        </div>
        <div className="text-2xl font-bold">{carregando ? '…' : (score ?? '—')}</div>
        <Badge
          variant="outline"
          className="w-fit text-[10px] bg-primary/10 border-primary/20"
        >
          {score == null
            ? 'sem score nas vendas'
            : `${resumo?.vendasComScore} venda(s) com score`}
        </Badge>
      </div>
      <div className="flex flex-col gap-1 p-4 rounded-xl bg-success/5 border border-success/10">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-success/70">
          <ShieldCheck className="h-3 w-3" /> Recompra
        </div>
        <div className="text-2xl font-bold text-success">
          {carregando
            ? '…'
            : recompra?.percentual == null
              ? '—'
              : `${recompra.percentual}%`}
        </div>
        <Badge
          variant="outline"
          className="w-fit text-[10px] bg-success/10 border-success/20 text-success"
        >
          {recompra?.percentual == null
            ? 'sem compra ganha ainda'
            : `${recompra.recorrentes} de ${recompra.compradores} cliente(s)`}
        </Badge>
      </div>
    </div>
  );
};
