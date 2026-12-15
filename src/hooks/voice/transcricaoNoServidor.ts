import { supabase } from '@/integrations/supabase/client';

/** Formatos que o MediaRecorder costuma oferecer e que a edge function aceita. */
const FORMATOS_PREFERIDOS = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];

export function formatoDeGravacaoSuportado(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return FORMATOS_PREFERIDOS.find(tipo => MediaRecorder.isTypeSupported(tipo));
}

/** O navegador grava binário; a edge function recebe base64 no corpo JSON. */
export function base64DeBytes(bytes: Uint8Array): string {
  let bruto = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bruto += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(bruto);
}

export function mensagemDeErroStt(error: unknown): string {
  const bruto = (error as { message?: unknown } | null)?.message;
  const msg = typeof bruto === 'string' ? bruto : '';
  if (msg.includes('api_key_not_configured'))
    return 'A transcrição por voz não está configurada. Fale com o administrador.';
  if (msg.includes('audio_too_large'))
    return 'A gravação ficou longa demais. Grave um trecho mais curto.';
  if (msg.includes('invalid_audio_signature'))
    return 'Não foi possível ler o áudio gravado neste navegador.';
  if (msg.includes('rate') || msg.includes('429'))
    return 'Muitas transcrições em pouco tempo. Tente de novo em um minuto.';
  if (msg.includes('unauthorized') || msg.includes('401'))
    return 'Sua sessão expirou. Entre de novo para usar o ditado.';
  return msg || 'Falha ao transcrever o áudio.';
}

/**
 * Lê o motivo real de uma resposta não-2xx.
 *
 * O `functions-js` devolve `FunctionsHttpError` com a mensagem fixa em inglês
 * ("Edge Function returned a non-2xx status code"); o motivo que a function
 * mandou no corpo (`{ error: 'audio_too_large' }`) fica em `error.context`, a
 * `Response`. Sem ler esse corpo, as mensagens em português nunca apareciam.
 */
async function motivoDaResposta(error: unknown): Promise<string | null> {
  const contexto = (error as { context?: unknown } | null)?.context;
  if (!contexto || typeof (contexto as Response).json !== 'function') return null;
  try {
    const corpo = (await (contexto as Response).json()) as {
      error?: unknown;
      message?: unknown;
    };
    if (typeof corpo?.error === 'string') return corpo.error;
    if (typeof corpo?.message === 'string') return corpo.message;
  } catch {
    return null;
  }
  return null;
}

/**
 * Transcreve no servidor, pela edge function `elevenlabs-stt`
 * (supabase/functions/elevenlabs-stt/index.ts — exige JWT, limita a 30/min e
 * confere a assinatura binária do áudio). É o caminho para navegador sem
 * SpeechRecognition, como Firefox e Safari.
 */
export async function transcreverNoServidor(
  audio: Pick<Blob, 'arrayBuffer'>
): Promise<string> {
  const bytes = new Uint8Array(await audio.arrayBuffer());
  const { data, error } = await supabase.functions.invoke('elevenlabs-stt', {
    body: { audio: base64DeBytes(bytes) },
  });
  if (error) {
    const motivo = await motivoDaResposta(error);
    if (motivo) throw new Error(motivo);
    throw error;
  }
  const resposta = data as { text?: unknown; error?: unknown } | null;
  if (resposta && typeof resposta.error === 'string') {
    throw new Error(resposta.error);
  }
  return typeof resposta?.text === 'string' ? resposta.text : '';
}
