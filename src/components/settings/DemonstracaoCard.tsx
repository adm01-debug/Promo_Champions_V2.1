import { FlaskConical } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useDemonstracao } from '@/hooks/admin/useDemonstracao';

export function DemonstracaoCard() {
  const { podeLigar, ligada, definir } = useDemonstracao();
  if (!podeLigar) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FlaskConical className="h-5 w-5" aria-hidden="true" />
          Dados de demonstração
        </CardTitle>
        <CardDescription>
          As telas mostram só dados reais. Ligue para ver também as vendas, os pedidos e
          as comissões de teste.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-3">
          <Switch
            id="mostrar-demonstracao"
            checked={ligada}
            onCheckedChange={ligar => void definir(ligar)}
          />
          <Label htmlFor="mostrar-demonstracao">Mostrar demonstração</Label>
        </div>
        <p className="text-sm text-muted-foreground">
          Vale só para você, nesta aba, até desligar ou sair. É só para olhar: com ela
          ligada as telas não gravam. Metas, comissões, prêmios e avisos a outros setores
          nunca usam esses dados.
        </p>
      </CardContent>
    </Card>
  );
}
