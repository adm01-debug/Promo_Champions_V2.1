import { Helmet } from 'react-helmet-async';
import { TerritoriesBoard } from '@/components/territories/TerritoriesBoard';
import { MapPin } from 'lucide-react';
import { PageTransition } from '@/components/transitions/PageTransition';
import { PageHeader } from '@/components/shared/PageHeader';

export default function Territorios() {
  return (
    <>
      <Helmet>
        <title>Territórios | Promo Champions</title>
        <meta name="description" content="Gestão de territórios de vendas" />
      </Helmet>
      <PageTransition>
        <div className="space-y-6">
          <PageHeader
            icon={
              <div className="p-3 rounded-xl gradient-primary">
                <MapPin className="h-6 w-6 text-primary-foreground" />
              </div>
            }
            title="Territórios de Vendas"
            titleClassName="gradient-text"
            subtitle="Gerencie e acompanhe os territórios da equipe"
          />

          <TerritoriesBoard />
        </div>
      </PageTransition>
    </>
  );
}
