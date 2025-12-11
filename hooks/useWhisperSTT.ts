import { useState, useRef, useEffect } from 'react';
import { Platform } from 'react-native';
import { Audio } from 'expo-av';
// @ts-ignore - whisper.rn doesn't have TypeScript definitions
import { initWhisper } from 'whisper.rn';
import * as FileSystem from 'expo-file-system/legacy';

export interface WhisperSTTResult {
  isRecording: boolean;
  transcript: string;
  error: string | null;
  isTranscribing: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<void>;
  clearTranscript: () => void;
}

export const useWhisperSTT = (): WhisperSTTResult => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);

  // Initialize audio mode on mount
  useEffect(() => {
    const setupAudio = async () => {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
        console.log('[Whisper] Audio mode configured');
      } catch (err) {
        console.error('[Whisper] Error setting up audio:', err);
      }
    };
    setupAudio();
  }, []);

  const startRecording = async () => {
    try {
      setError(null);
      console.log('[Whisper] Requesting permissions...');

      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        setError('Permiso de micrófono denegado');
        return;
      }

      console.log('[Whisper] Creating recording...');
      const recording = new Audio.Recording();

      // Configurar para grabar en formato WAV (compatible con Whisper)
      await recording.prepareToRecordAsync({
        android: {
          extension: '.wav',
          outputFormat: Audio.AndroidOutputFormat.DEFAULT,
          audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        ios: {
          extension: '.wav',
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {},
      });

      await recording.startAsync();

      recordingRef.current = recording;
      setIsRecording(true);
      console.log('[Whisper] Recording started!');

    } catch (err: any) {
      console.error('[Whisper] Error starting recording:', err);
      setError(err.message || 'Error al iniciar grabación');
      setIsRecording(false);
    }
  };

  const stopRecording = async () => {
    try {
      if (!recordingRef.current) {
        setError('No hay grabación activa');
        return;
      }

      console.log('[Whisper] Stopping recording...');
      setIsRecording(false);

      const status = await recordingRef.current.getStatusAsync();
      console.log('[Whisper] Recording status:', JSON.stringify(status, null, 2));

      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

      if (!uri) {
        setError('No se pudo obtener el archivo de audio');
        return;
      }

      console.log('[Whisper] Audio saved at:', uri);

      // Verificar que el archivo existe y tiene contenido
      const audioInfo = await FileSystem.getInfoAsync(uri);
      console.log('[Whisper] Audio file info:', JSON.stringify(audioInfo, null, 2));

      if (!audioInfo.exists) {
        setError('El archivo de audio no existe');
        return;
      }

      // @ts-ignore
      if (audioInfo.size < 1000) {
        setError(`Audio muy pequeño (${audioInfo.size} bytes). ¿Hablaste durante la grabación?`);
        return;
      }

      // @ts-ignore
      console.log('[Whisper] Audio file size:', audioInfo.size, 'bytes');
      console.log('[Whisper] Audio duration:', status.durationMillis, 'ms');
      console.log('[Whisper] Is recording:', status.isRecording);
      console.log('[Whisper] Can record:', status.canRecord);

      // Transcribir con Whisper
      setIsTranscribing(true);
      console.log('[Whisper] Starting transcription...');

      try {
        // Usar modelo small (balance perfecto: 466MB, precisión ~90%)
        // @ts-ignore
        const modelPath = `${FileSystem.cacheDirectory || '/tmp/'}ggml-small.bin`;

        console.log('[Whisper] Model path:', modelPath);

        // Verificar si el modelo existe
        const modelInfo = await FileSystem.getInfoAsync(modelPath);

        if (!modelInfo.exists) {
          setError('Descargando modelo small (~466MB)...');
          console.log('[Whisper] Downloading small model...');

          // Descargar modelo small (balance perfecto para móviles)
          const downloadResumable = FileSystem.createDownloadResumable(
            'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin',
            modelPath,
            {},
            (downloadProgress) => {
              const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
              const percent = (progress * 100).toFixed(0);
              console.log(`[Whisper] Download progress: ${percent}%`);
              setError(`Descargando modelo: ${percent}%`);
            }
          );

          await downloadResumable.downloadAsync();
          console.log('[Whisper] Model downloaded!');
          setError(null);
        } else {
          console.log('[Whisper] Model already exists, size:', modelInfo.size);
        }

        // Inicializar contexto de Whisper
        console.log('[Whisper] Initializing Whisper context...');
        const context = await initWhisper({
          filePath: modelPath,
        });

        console.log('[Whisper] Context initialized, GPU:', context.gpu);
        console.log('[Whisper] Starting transcription of:', uri);

        // Transcribir usando el contexto con prompt optimizado
        const { promise } = context.transcribe(uri, {
          language: 'es',           // Español
          translate: false,         // No traducir
          maxLen: 0,                // Sin límite de longitud
          tokenTimestamps: false,   // No necesitamos timestamps de tokens
          speedUp: false,           // No acelerar (mejor calidad)
          audioCtx: 0,              // Contexto de audio completo
          // Prompt directo: transcribe números exactamente como se dicen
          prompt: 'El usuario dicta comandos de inventario con números en español. Transcribe EXACTAMENTE los números como se dicen: cantidad cinco valor dos mil pesos. No interpretes ni conviertas los números.',
        });

        const response = await promise;

        console.log('[Whisper] Full response:', JSON.stringify(response, null, 2));
        console.log('[Whisper] Result:', response.result);

        setTranscript(response.result || 'Sin resultado');
        setIsTranscribing(false);

        // Liberar contexto
        await context.release();

      } catch (transcribeError: any) {
        console.error('[Whisper] Transcription error:', transcribeError);
        setError(`Error de transcripción: ${transcribeError.message}`);
        setIsTranscribing(false);
      }

    } catch (err: any) {
      console.error('[Whisper] Error stopping recording:', err);
      setError(err.message || 'Error al detener grabación');
      setIsRecording(false);
      setIsTranscribing(false);
    }
  };

  const clearTranscript = () => {
    setTranscript('');
    setError(null);
  };

  return {
    isRecording,
    transcript,
    error,
    isTranscribing,
    startRecording,
    stopRecording,
    clearTranscript,
  };
};

