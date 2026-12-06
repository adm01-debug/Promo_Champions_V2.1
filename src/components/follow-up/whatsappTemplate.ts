import type { ColdLead } from '@/components/follow-up/types';

export const DEFAULT_WHATSAPP_TEMPLATE =
  'Olá {{client_name}}! Sou o seu consultor na PROMO CHAMPIONS. Notei que nossa negociação sobre o {{product_name}} está na etapa de {{status}} e faz uns dias que não nos falamos. Como posso te ajudar a avançar hoje?';

const VAR_RE = /\{\{(.*?)\}\}/g;

export function templateVariables(template: string): string[] {
  return (template.match(VAR_RE) || []).map(v => v.replace(/\{\{|\}\}/g, ''));
}

export function missingTemplateVariables(template: string, lead: ColdLead): string[] {
  return templateVariables(template).filter(v => !lead[v as keyof ColdLead]);
}

/** Texto com as variáveis do lead aplicadas; ausentes viram `[nome?]`. */
export function renderTemplate(template: string, lead: ColdLead): string {
  const leadRecord = Object.fromEntries(
    Object.entries(lead).map(([k, v]) => [k, v == null ? undefined : String(v)])
  );
  let msg = template;
  templateVariables(template).forEach(v => {
    msg = msg.replace(`{{${v}}}`, leadRecord[v] || `[${v}?]`);
  });
  return msg;
}
