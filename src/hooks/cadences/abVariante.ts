import { supabase } from '@/integrations/supabase/client';

export type VarianteAb = 'a' | 'b';

export interface RoteamentoAb {
  testId: string;
  testName: string;
  variante: VarianteAb;
  /** Cadência da variante sorteada (pode ser diferente da que o vendedor escolheu). */
  cadenceId: string;
}

/**
 * Se a cadência escolhida participa de um teste A/B em andamento, sorteia a variante com
 * public.assign_cadence_variant (wrapper do private.assign_cadence_variant: respeita o
 * traffic_split e equilibra pelas contagens de cadence_ab_assignments) e devolve a cadência
 * da variante. Falha em qualquer passo = sem A/B (null): a inscrição nunca fica bloqueada
 * por causa do teste.
 */
export async function resolverRoteamentoAb(
  cadenceId: string
): Promise<RoteamentoAb | null> {
  try {
    const { data: testes, error } = await supabase
      .from('cadence_ab_tests')
      .select('id, name, variant_a_id, variant_b_id')
      .eq('status', 'running')
      .or(`variant_a_id.eq.${cadenceId},variant_b_id.eq.${cadenceId}`)
      .limit(1);
    if (error || !testes || testes.length === 0) return null;
    const teste = testes[0];
    if (!teste) return null;

    // assign_cadence_variant ainda não consta em types.ts (gerado); chamada tipada à mão.
    /* eslint-disable no-restricted-syntax */
    const { data, error: rpcError } = await (
      supabase.rpc as unknown as (
        fn: string,
        args: Record<string, unknown>
      ) => Promise<{ data: unknown; error: { message: string } | null }>
    )('assign_cadence_variant', { _ab_test_id: teste.id });
    /* eslint-enable no-restricted-syntax */
    if (rpcError || (data !== 'a' && data !== 'b')) return null;

    return {
      testId: teste.id,
      testName: teste.name,
      variante: data,
      cadenceId: data === 'a' ? teste.variant_a_id : teste.variant_b_id,
    };
  } catch {
    return null;
  }
}

/** Grava qual variante a inscrição recebeu (cadence_ab_assignments). Devolve false se a RLS/rede recusar. */
export async function registrarAtribuicaoAb(
  roteamento: RoteamentoAb,
  prospectCadenceId: string
): Promise<boolean> {
  const { error } = await supabase.from('cadence_ab_assignments').insert({
    ab_test_id: roteamento.testId,
    prospect_cadence_id: prospectCadenceId,
    variant: roteamento.variante,
  });
  return !error;
}
