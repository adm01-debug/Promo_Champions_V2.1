import { useState, useCallback, useRef, useEffect } from 'react';
import {
  formatoDeGravacaoSuportado,
  mensagemDeErroStt,
  transcreverNoServidor,
} from '@/hooks/voice/transcricaoNoServidor';
import { supabase } from '@/integrations/supabase/client';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/integrations/supabase/env';

// Available ElevenLabs voices
export const VOICE_OPTIONS = [
  {
    id: 'JBFqnCBsd6RMkjVDRZzb',
    name: 'George',
    description: 'Voz masculina profunda e profissional',
    gender: 'male',
  },
  {
    id: 'pNInz6obpgDQGcFmaJgB',
    name: 'Adam',
    description: 'Voz masculina clara e amigável',
    gender: 'male',
  },
  {
    id: 'ThT5KcBeYPX3keUQqHPh',
    name: 'Dorothy',
    description: 'Voz feminina suave e acolhedora',
    gender: 'female',
  },
  {
    id: 'jsCqWAovK2LkecY7zXl4',
    name: 'Freya',
    description: 'Voz feminina energética',
    gender: 'female',
  },
  {
    id: 'TX3LPaxmHKxFdv7VOQHJ',
    name: 'Liam',
    description: 'Voz masculina jovem e dinâmica',
    gender: 'male',
  },
  {
    id: 'XB0fDUnXU5powFXDhCwa',
    name: 'Charlotte',
    description: 'Voz feminina profissional',
    gender: 'female',
  },
] as const;

export type VoiceId = (typeof VOICE_OPTIONS)[number]['id'];

interface UseElevenLabsVoiceOptions {
  defaultVoiceId?: string;
  onSpeakStart?: () => void;
  onSpeakEnd?: () => void;
  onError?: (error: string) => void;
}

export function useElevenLabsVoice(options: UseElevenLabsVoiceOptions = {}) {
  const {
    defaultVoiceId = VOICE_OPTIONS[0].id,
    onSpeakStart,
    onSpeakEnd,
    onError,
  } = options;

  const [voiceId, setVoiceId] = useState<string>(defaultVoiceId);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingTTS, setIsLoadingTTS] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isProcessingSTT, setIsProcessingSTT] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [useBrowserFallback, setUseBrowserFallback] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Gravador usado quando o navegador nao tem SpeechRecognition (Firefox,
  // Safari): o audio vai para a edge function `elevenlabs-stt`.
  const gravadorRef = useRef<MediaRecorder | null>(null);

  // `isApiConfigured` saiu daqui: era `const isApiConfigured = true` sob o
  // comentario "we'll assume it is for now". A chave da ElevenLabs vive na
  // edge function `elevenlabs-voice` (ver o fetch abaixo), logo o navegador
  // nao tem como saber se esta configurada — e o unico consumidor da prop,
  // VoiceControls, a ignorava (`isApiConfigured: _isApiConfigured`).

  // Browser fallback TTS
  const speakWithBrowserTTS = useCallback(
    (text: string) => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'pt-BR';
        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        utterance.onstart = () => {
          setIsSpeaking(true);
          onSpeakStart?.();
        };

        utterance.onend = () => {
          setIsSpeaking(false);
          onSpeakEnd?.();
        };

        utterance.onerror = () => {
          setIsSpeaking(false);
          onError?.('Erro ao sintetizar voz');
        };

        window.speechSynthesis.speak(utterance);
      } else {
        onError?.('Síntese de voz não suportada neste navegador');
      }
    },
    [onSpeakStart, onSpeakEnd, onError]
  );

  // Main speak function
  const speak = useCallback(
    async (text: string) => {
      if (!text.trim()) return;

      // Use browser fallback if enabled
      if (useBrowserFallback) {
        speakWithBrowserTTS(text);
        return;
      }

      setIsLoadingTTS(true);

      try {
        // Use ElevenLabs via edge function
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const response = await fetch(`${SUPABASE_URL}/functions/v1/elevenlabs-voice`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session?.access_token}`,
            apikey: SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({ text, voiceId }),
        });

        if (!response.ok) {
          // Fallback to browser TTS
          speakWithBrowserTTS(text);
          return;
        }

        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);

        if (audioRef.current) {
          audioRef.current.pause();
          URL.revokeObjectURL(audioRef.current.src);
        }

        audioRef.current = new Audio(audioUrl);

        audioRef.current.onplay = () => {
          setIsSpeaking(true);
          onSpeakStart?.();
        };

        audioRef.current.onended = () => {
          setIsSpeaking(false);
          onSpeakEnd?.();
          URL.revokeObjectURL(audioUrl);
        };

        audioRef.current.onerror = () => {
          setIsSpeaking(false);
          onError?.('Erro ao reproduzir áudio');
          // Fallback to browser TTS
          speakWithBrowserTTS(text);
        };

        await audioRef.current.play();
      } catch (error) {
        if (import.meta.env.DEV) {
          console.error('TTS error:', error);
        }
        // Fallback to browser TTS
        speakWithBrowserTTS(text);
      } finally {
        setIsLoadingTTS(false);
      }
    },
    [voiceId, useBrowserFallback, speakWithBrowserTTS, onSpeakStart, onSpeakEnd, onError]
  );

  // Stop speaking
  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      if (audioRef.current.src) URL.revokeObjectURL(audioRef.current.src);
    }
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
    onSpeakEnd?.();
  }, [onSpeakEnd]);

  // Sem SpeechRecognition no navegador: grava e transcreve no servidor.
  const iniciarGravacaoNoServidor = useCallback(async () => {
    const formato = formatoDeGravacaoSuportado();
    if (!formato || !navigator.mediaDevices?.getUserMedia) {
      onError?.('Este navegador não consegue gravar áudio para o ditado');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const gravador = new MediaRecorder(stream, { mimeType: formato });
      const pedacos: Blob[] = [];
      gravador.ondataavailable = evento => {
        if (evento.data.size > 0) pedacos.push(evento.data);
      };
      gravador.onstop = () => {
        stream.getTracks().forEach(faixa => faixa.stop());
        setIsListening(false);
        setIsProcessingSTT(true);
        transcreverNoServidor(new Blob(pedacos, { type: formato }))
          .then(texto => setTranscript(texto))
          .catch(erro => onError?.(mensagemDeErroStt(erro)))
          .finally(() => setIsProcessingSTT(false));
      };
      gravadorRef.current = gravador;
      setTranscript('');
      setIsProcessingSTT(false);
      setIsListening(true);
      gravador.start();
    } catch {
      onError?.('Não foi possível acessar o microfone');
      setIsListening(false);
    }
  }, [onError]);

  // Browser Speech Recognition
  const startListening = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      void iniciarGravacaoNoServidor();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setIsProcessingSTT(false);
      setTranscript('');
    };

    // `isProcessingSTT` existia e NUNCA era ligado: o spinner e o `disabled`
    // que VoiceControls:59-62 controla por ele jamais apareciam. A janela real
    // e esta — o navegador avisa que a fala acabou (`onspeechend`) e so depois
    // entrega o texto (`onresult`).
    // `addEventListener` em vez de `recognition.onspeechend =`: o
    // lib.dom.d.ts desta versao do TypeScript nao declara esse handler na
    // interface, e o evento existe no navegador.
    recognition.addEventListener('speechend', () => {
      setIsProcessingSTT(true);
    });

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const result = event.results[0][0].transcript;
      setTranscript(result);
      setIsProcessingSTT(false);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (import.meta.env.DEV) {
        console.error('Speech recognition error:', event.error);
      }
      setIsListening(false);
      setIsProcessingSTT(false);
      if (event.error !== 'no-speech') {
        onError?.('Erro no reconhecimento de voz');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      setIsProcessingSTT(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [onError, iniciarGravacaoNoServidor]);

  // Stop listening
  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    const gravador = gravadorRef.current;
    if (gravador && gravador.state !== 'inactive') {
      // `onstop` desliga isListening e cuida da transcrição.
      gravador.stop();
      gravadorRef.current = null;
      return;
    }
    setIsListening(false);
    setIsProcessingSTT(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
      stopListening();
    };
  }, [stopSpeaking, stopListening]);

  return {
    // TTS
    speak,
    stopSpeaking,
    isSpeaking,
    isLoadingTTS,
    voiceId,
    setVoiceId,

    // STT
    startListening,
    stopListening,
    isListening,
    isProcessingSTT,
    transcript,

    // Config
    useBrowserFallback,
    setUseBrowserFallback,

    // Voice options
    VOICE_OPTIONS,
  };
}

// Re-export for backwards compatibility
export default useElevenLabsVoice;

// Type declarations for browser APIs (Web Speech API constructor aliases are not fully standardized)
declare global {
  interface SpeechRecognition extends EventTarget {
    lang: string;
    continuous: boolean;
    interimResults: boolean;
    maxAlternatives: number;
    onstart: ((this: SpeechRecognition, ev: Event) => void) | null;
    onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => void) | null;
    onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null;
    onend: ((this: SpeechRecognition, ev: Event) => void) | null;
    start(): void;
    stop(): void;
    abort(): void;
  }

  interface SpeechRecognitionConstructor {
    new (): SpeechRecognition;
  }

  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}
