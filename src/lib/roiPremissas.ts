import { formatBRL } from '@/lib/money';

/**
 * Premissas do painel de ROI (etapa 119 / achado A-123).
 *
 * O painel de ROI decide contratacao e comissao, mas o salario base e o fator de
 * LTV estavam fixos no codigo (`useROIDashboard.ts:89` e `:109`). Aqui os dois
 * vem de `public.app_config` (mesmo padrao de `sla.lead_response_hours` e
 * `xp.rewards`), com o valor antigo como padrao declarado — e a tela passa a
 * dizer qual premissa usou.
 */
export interface PremissasROI {
  /** Custo mensal de um vendedor, em reais. */
  salarioBaseMensal: number;
  /** Quantas vezes o ticket medio o cliente repete (multiplicador do LTV). */
  multiplicadorLtv: number;
}

export type OrigemPremissa = 'configurado' | 'padrao';

export interface PremissasROILidas {
  premissas: PremissasROI;
  origemSalario: OrigemPremissa;
  origemLtv: OrigemPremissa;
}

export const PADRAO_PREMISSAS_ROI: Readonly<PremissasROI> = Object.freeze({
  salarioBaseMensal: 3500,
  multiplicadorLtv: 2.5,
});

export const CHAVE_SALARIO_ROI = 'roi.base_salary_monthly';
export const CHAVE_LTV_ROI = 'roi.ltv_multiplier';
export const CHAVES_PREMISSAS_ROI = [CHAVE_SALARIO_ROI, CHAVE_LTV_ROI] as const;

/** Aceita number e string numerica; descarta 0, negativo, NaN e texto. */
function numeroPositivo(valor: unknown): number | null {
  if (typeof valor === 'number') {
    return Number.isFinite(valor) && valor > 0 ? valor : null;
  }
  if (typeof valor === 'string') {
    const numero = Number(valor.trim().replace(',', '.'));
    return Number.isFinite(numero) && numero > 0 ? numero : null;
  }
  return null;
}

export function lerPremissasROI(
  linhas: ReadonlyArray<{ key: string; value: unknown }> | null | undefined
): PremissasROILidas {
  const porChave = new Map<string, unknown>();
  for (const linha of linhas ?? []) porChave.set(linha.key, linha.value);

  const salario = numeroPositivo(porChave.get(CHAVE_SALARIO_ROI));
  const ltv = numeroPositivo(porChave.get(CHAVE_LTV_ROI));

  return {
    premissas: {
      salarioBaseMensal: salario ?? PADRAO_PREMISSAS_ROI.salarioBaseMensal,
      multiplicadorLtv: ltv ?? PADRAO_PREMISSAS_ROI.multiplicadorLtv,
    },
    origemSalario: salario === null ? 'padrao' : 'configurado',
    origemLtv: ltv === null ? 'padrao' : 'configurado',
  };
}

function rotulo(origem: OrigemPremissa): string {
  return origem === 'configurado' ? 'configurado' : 'padrao do sistema';
}

/** Texto que a tela mostra para o gestor saber em que premissa o ROI se apoia. */
export function descreverPremissas(lidas: PremissasROILidas): string {
  const { salarioBaseMensal, multiplicadorLtv } = lidas.premissas;
  const fator = Number.isInteger(multiplicadorLtv)
    ? String(multiplicadorLtv)
    : multiplicadorLtv.toFixed(1).replace('.', ',');
  return (
    `Salario base ${formatBRL(salarioBaseMensal)}/mes (${rotulo(lidas.origemSalario)}) · ` +
    `LTV = ticket medio x ${fator} (${rotulo(lidas.origemLtv)})`
  );
}
