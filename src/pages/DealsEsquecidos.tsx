import { ForgottenDealsInbox } from '@/components/tasks/ForgottenDealsInbox';

/**
 * F2403 — pagina do inbox de deals esquecidos. So a casca; a lista, os
 * filtros e as acoes em lote ficam no componente (reaproveitavel em outras
 * telas, ex. dashboard do gestor).
 */
export default function DealsEsquecidos() {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Deals Esquecidos</h1>
        <p className="text-sm text-muted-foreground">
          Vendas abertas paradas além do limite. Revise, marque como tratada ou gere a
          tarefa de follow-up direto daqui.
        </p>
      </div>
      <ForgottenDealsInbox />
    </div>
  );
}
