/**
 * Etapa 134 (A-98): havia duas implementacoes do funil de prospeccao com o
 * mesmo `queryKey: ['prospecting-funnel']` e recortes diferentes — esta (sem
 * recorte de data, sem tratamento de erro) e a de `@/hooks/useSDRMetrics`
 * (ultimos 90 dias, com `captureException`). Como o React Query e global, o
 * numero exibido dependia de qual das duas montasse primeiro.
 *
 * Fonte unica: `useSDRMetrics` (recorte de 90 dias, coerente com o restante do
 * dashboard SDR). Este modulo apenas reexporta para nao quebrar imports.
 */
export { useProspectingFunnel } from '@/hooks/useSDRMetrics';
