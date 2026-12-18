import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type AcessoPainelVendedorTipo = 'ok' | 'id-invalido' | 'sem-acesso';

type Props = {
  acesso: AcessoPainelVendedorTipo;
  aguardandoPapel: boolean;
  onVoltar: () => void;
  children: ReactNode;
};

/**
 * Etapa 115 (A-82): portao de acesso do painel do vendedor.
 * Admin/gestor veem qualquer vendedor; os demais, so o proprio. Enquanto os
 * papeis ainda carregam nao decidimos nada: o conteudo monta bloqueado e o
 * hook de dados fica desligado ate o papel resolver.
 */
export const AcessoPainelVendedor = ({
  acesso,
  aguardandoPapel,
  onVoltar,
  children,
}: Props) => {
  // Etapa 1295: o id da URL precisa ser UUID antes de virar filtro de API.
  if (!aguardandoPapel && acesso === 'id-invalido') {
    return (
      <div className="min-h-screen bg-background p-6 lg:p-8 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h2 className="text-section-title mb-2">Identificador de vendedor inválido</h2>
          <p className="text-sm text-muted-foreground mb-4">
            O link usado não contém um identificador válido. Volte para a lista de
            vendedores.
          </p>
          <Link to="/vendedores">
            <Button variant="outline">Voltar para Vendedores</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!aguardandoPapel && acesso === 'sem-acesso') {
    return (
      <div className="min-h-screen bg-background p-6 lg:p-8 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h2 className="text-section-title mb-2">Acesso não autorizado</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Você só pode ver o seu próprio painel. Fale com um gestor se precisar dos
            números de outro vendedor.
          </p>
          <Button variant="outline" onClick={onVoltar}>
            Voltar
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
