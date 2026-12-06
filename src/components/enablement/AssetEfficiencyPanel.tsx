import { type FC } from 'react';
import { BarChart3, DollarSign, TrendingUp } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatBRL } from '@/lib/money';
import { cn } from '@/lib/utils';
import {
  LIMITE_DE_MATERIAIS,
  mensagemDeErro,
  useAssetsEfficiency,
  type EficienciaDeMaterial,
  type MaterialParaEficiencia,
} from '@/hooks/sales/useAssetsEfficiency';

const CORES_DE_POSICAO = [
  'text-rank-gold',
  'text-rank-silver',
  'text-rank-bronze',
] as const;

const Indicador: FC<{
  rotulo: string;
  valor: string;
  icone: typeof TrendingUp;
  tom: 'success' | 'primary';
}> = ({ rotulo, valor, icone: Icone, tom }) => (
  <Card
    className={cn(
      'glass',
      tom === 'success'
        ? 'border-success/20 bg-success/5'
        : 'border-primary/20 bg-primary/5'
    )}
  >
    <CardContent className="p-6 flex items-center gap-4">
      <div
        className={cn(
          'p-4 rounded-2xl',
          tom === 'success' ? 'bg-success/10' : 'bg-primary/10'
        )}
      >
        <Icone
          className={cn('size-6', tom === 'success' ? 'text-success' : 'text-primary')}
        />
      </div>
      <div>
        <p className="text-2xl font-black font-display italic tracking-tighter">
          {valor}
        </p>
        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
          {rotulo}
        </p>
      </div>
    </CardContent>
  </Card>
);

const LinhaDeMaterial: FC<{ material: EficienciaDeMaterial; posicao: number }> = ({
  material,
  posicao,
}) => (
  <div className="p-4 rounded-2xl bg-background/50 border border-border/40 flex items-center justify-between group hover:border-primary/30 transition-all hover:bg-muted/30">
    <div className="flex items-center gap-4">
      <div
        className={cn(
          'text-2xl font-black font-display italic',
          CORES_DE_POSICAO[posicao] ?? 'text-muted-foreground/20'
        )}
      >
        #{posicao + 1}
      </div>
      <div>
        <p className="text-sm font-bold group-hover:text-primary transition-colors">
          {material.titulo}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <Badge
            variant="secondary"
            className="text-[8px] h-4 py-0 uppercase tracking-tighter"
          >
            {material.categoria}
          </Badge>
          <span className="text-[9px] text-muted-foreground">
            {material.visualizacoes} uso(s) registrado(s)
          </span>
        </div>
      </div>
    </div>
    <div className="flex gap-8">
      <div className="text-right">
        <p className="text-[9px] font-black uppercase text-muted-foreground tracking-widest">
          Taxa de ganho
        </p>
        <p className="text-sm font-bold text-success">
          {material.taxaDeGanhoPct.toFixed(1)}%
        </p>
      </div>
      <div className="text-right">
        <p className="text-[9px] font-black uppercase text-muted-foreground tracking-widest">
          Receita influenciada
        </p>
        <p className="text-sm font-bold text-primary">
          {formatBRL(material.receitaInfluenciada)}
        </p>
      </div>
    </div>
  </div>
);

export const AssetEfficiencyPanel: FC<{ assets: MaterialParaEficiencia[] }> = ({
  assets,
}) => {
  const { resumo, isLoading, error, totalDeMateriais, materiaisConsultados } =
    useAssetsEfficiency(assets);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-destructive">{mensagemDeErro(error)}</p>;
  }

  const topCinco = resumo.materiais.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Indicador
          rotulo="Negócios influenciados"
          valor={String(resumo.negociosInfluenciados)}
          icone={TrendingUp}
          tom="success"
        />
        <Indicador
          rotulo="Receita influenciada"
          valor={formatBRL(resumo.receitaInfluenciada)}
          icone={DollarSign}
          tom="primary"
        />
      </div>

      <Card className="glass border-primary/20">
        <CardHeader>
          <CardTitle className="text-section-title flex items-center gap-2">
            <BarChart3 className="size-5 text-primary" />
            Materiais por receita influenciada
          </CardTitle>
          <CardDescription>
            Vendas fechadas em negócios onde o material foi usado, pela RPC
            calculate_asset_efficiency.
            {totalDeMateriais > materiaisConsultados &&
              ` Medindo os ${LIMITE_DE_MATERIAIS} primeiros de ${totalDeMateriais} materiais.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {resumo.materiaisComUso === 0 ? (
            <div className="text-center py-10 border-2 border-dashed rounded-2xl">
              <BarChart3 className="size-12 mx-auto opacity-10 mb-3" />
              <p className="text-muted-foreground font-display font-bold">
                Nenhum uso de material registrado ainda.
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Os números aparecem quando um material for aberto dentro de um negócio.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {topCinco.map((material, i) => (
                <LinhaDeMaterial key={material.assetId} material={material} posicao={i} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
