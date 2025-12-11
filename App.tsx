import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { useWhisperSTT } from './hooks/useWhisperSTT';

export default function App() {
  const { isRecording, transcript, error, isTranscribing, startRecording, stopRecording, clearTranscript } = useWhisperSTT();

  return (
    <View style={styles.container}>
      <StatusBar style="auto" />

      <View style={styles.header}>
        <Text style={styles.title}>Whisper STT Test</Text>
        <Text style={styles.subtitle}>Prueba de Reconocimiento de Voz</Text>
      </View>

      <View style={styles.content}>
        {/* Estado */}
        <View style={styles.statusContainer}>
          <View style={[styles.statusIndicator, isRecording && styles.statusRecording]} />
          <Text style={styles.statusText}>
            {isRecording ? 'Grabando...' : isTranscribing ? 'Transcribiendo...' : 'Listo'}
          </Text>
        </View>

        {/* Botón de Grabar */}
        <TouchableOpacity
          style={[styles.recordButton, isRecording && styles.recordButtonActive]}
          onPress={isRecording ? stopRecording : startRecording}
        >
          <Text style={styles.recordButtonText}>
            {isRecording ? '⏹ Detener' : '🎤 Grabar'}
          </Text>
        </TouchableOpacity>

        {/* Transcripción */}
        <View style={styles.transcriptContainer}>
          <Text style={styles.label}>Transcripción:</Text>
          <ScrollView style={styles.transcriptScroll}>
            <Text style={styles.transcriptText}>
              {transcript || 'Presiona el botón para comenzar a grabar...'}
            </Text>
          </ScrollView>
        </View>

        {/* Error */}
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>❌ {error}</Text>
          </View>
        )}

        {/* Botón Limpiar */}
        {transcript && (
          <TouchableOpacity style={styles.clearButton} onPress={clearTranscript}>
            <Text style={styles.clearButtonText}>Limpiar</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Proyecto de prueba para integración de Whisper
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: '#2563EB',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#E0E7FF',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    marginRight: 8,
  },
  statusRecording: {
    backgroundColor: '#EF4444',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  recordButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 20,
    paddingHorizontal: 40,
    borderRadius: 50,
    alignItems: 'center',
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  recordButtonActive: {
    backgroundColor: '#EF4444',
  },
  recordButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  transcriptContainer: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  transcriptScroll: {
    flex: 1,
  },
  transcriptText: {
    fontSize: 16,
    color: '#111827',
    lineHeight: 24,
  },
  errorContainer: {
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 14,
  },
  clearButton: {
    backgroundColor: '#6B7280',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  clearButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});
