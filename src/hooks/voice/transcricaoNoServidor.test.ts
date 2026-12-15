import { describe, expect, it, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({ invoke: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: mocks.invoke } },
}));

describe('base64DeBytes', () => {
  it('codifica os bytes como base64', async () => {
    const { base64DeBytes } = await import('./transcricaoNoServidor');
    expect(base64DeBytes(new Uint8Array([72, 105]))).toBe('SGk=');
    expect(base64DeBytes(new Uint8Array())).toBe('');
  });
});

describe('formatoDeGravacaoSuportado', () => {
  it('devolve o primeiro formato que o navegador aceita', async () => {
    vi.stubGlobal('MediaRecorder', {
      isTypeSupported: (tipo: string) => tipo === 'audio/webm',
    });
    const { formatoDeGravacaoSuportado } = await import('./transcricaoNoServidor');
    expect(formatoDeGravacaoSuportado()).toBe('audio/webm');
  });

  it('devolve undefined sem MediaRecorder no navegador', async () => {
    vi.stubGlobal('MediaRecorder', undefined);
    const { formatoDeGravacaoSuportado } = await import('./transcricaoNoServidor');
    expect(formatoDeGravacaoSuportado()).toBeUndefined();
  });
});

describe('mensagemDeErroStt', () => {
  it('traduz cada recusa da edge function', async () => {
    const { mensagemDeErroStt } = await import('./transcricaoNoServidor');
    expect(mensagemDeErroStt({ message: 'api_key_not_configured' })).toContain(
      'não está configurada'
    );
    expect(mensagemDeErroStt({ message: 'audio_too_large' })).toContain('longa demais');
    expect(mensagemDeErroStt({ message: 'invalid_audio_signature' })).toContain(
      'ler o áudio'
    );
    expect(mensagemDeErroStt({ message: 'unauthorized' })).toContain('sessão expirou');
    expect(mensagemDeErroStt(null)).toBe('Falha ao transcrever o áudio.');
  });
});

describe('transcreverNoServidor', () => {
  beforeEach(() => mocks.invoke.mockReset());

  function blobFalso(bytes: number[]): Pick<Blob, 'arrayBuffer'> {
    return { arrayBuffer: async () => new Uint8Array(bytes).buffer };
  }

  it('manda o áudio em base64 para elevenlabs-stt e devolve o texto', async () => {
    mocks.invoke.mockResolvedValue({
      data: { text: 'ligar para o cliente' },
      error: null,
    });
    const { transcreverNoServidor } = await import('./transcricaoNoServidor');
    const texto = await transcreverNoServidor(blobFalso([72, 105]));
    expect(mocks.invoke).toHaveBeenCalledWith('elevenlabs-stt', {
      body: { audio: 'SGk=' },
    });
    expect(texto).toBe('ligar para o cliente');
  });

  it('propaga erro de transporte', async () => {
    mocks.invoke.mockResolvedValue({ data: null, error: { message: 'audio_too_large' } });
    const { transcreverNoServidor } = await import('./transcricaoNoServidor');
    await expect(transcreverNoServidor(blobFalso([1]))).rejects.toBeTruthy();
  });

  it('lê o motivo real do corpo quando a resposta vem não-2xx', async () => {
    // Formato real do functions-js: FunctionsHttpError com a mensagem fixa em
    // inglês e a Response original em `context`.
    mocks.invoke.mockResolvedValue({
      data: null,
      error: {
        name: 'FunctionsHttpError',
        message: 'Edge Function returned a non-2xx status code',
        context: new Response(JSON.stringify({ error: 'audio_too_large' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }),
      },
    });
    const { transcreverNoServidor, mensagemDeErroStt } = await import(
      './transcricaoNoServidor'
    );
    const erro = await transcreverNoServidor(blobFalso([1])).catch((e: unknown) => e);
    expect(mensagemDeErroStt(erro)).toContain('longa demais');
  });

  it('usa a mensagem de transporte quando o corpo não é JSON', async () => {
    mocks.invoke.mockResolvedValue({
      data: null,
      error: {
        message: 'Edge Function returned a non-2xx status code',
        context: new Response('bad gateway', { status: 502 }),
      },
    });
    const { transcreverNoServidor, mensagemDeErroStt } = await import(
      './transcricaoNoServidor'
    );
    const erro = await transcreverNoServidor(blobFalso([1])).catch((e: unknown) => e);
    expect(mensagemDeErroStt(erro)).toBe(
      'Edge Function returned a non-2xx status code'
    );
  });

  it('propaga erro devolvido no corpo com status 200', async () => {
    mocks.invoke.mockResolvedValue({
      data: { error: 'api_key_not_configured' },
      error: null,
    });
    const { transcreverNoServidor } = await import('./transcricaoNoServidor');
    await expect(transcreverNoServidor(blobFalso([1]))).rejects.toThrow(
      'api_key_not_configured'
    );
  });

  it('devolve string vazia quando a resposta não traz texto', async () => {
    mocks.invoke.mockResolvedValue({ data: {}, error: null });
    const { transcreverNoServidor } = await import('./transcricaoNoServidor');
    expect(await transcreverNoServidor(blobFalso([1]))).toBe('');
  });
});
