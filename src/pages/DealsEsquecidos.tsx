import { ForgottenDealsInbox } from '@/components/tasks/ForgottenDealsInbox';
import { PageHeader } from '@/components/shared/PageHeader';

/**
 * F2403 — pagina do inbox de deals esquecidos. So a casca; a lista, os
 * filtros e as acoes em lote ficam no componente (reaproveitavel em outras
 * telas, ex. dashboard do gestor).
 */
export default function DealsEsquecidos() {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <PageHeader
        title="Deals Esquecidos"
        subtitle="Vendas abertas paradas além do limite. Revise, marque como tratada ou gere a tarefa de follow-up direto daqui."
      />
      <ForgottenDealsInbox />
    </div>
  );
}
