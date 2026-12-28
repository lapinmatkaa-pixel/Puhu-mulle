import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";

import {
  deleteSession,
  getSessions,
  initDatabase,
  saveSession,
  type PracticeSession,
} from "./src/db/sessionStore";
import { translateText } from "./src/services/translator";

export default function App() {
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [durationSec, setDurationSec] = useState("60");
  const [transcript, setTranscript] = useState("");
  const [feedback, setFeedback] = useState("");
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [translateSource, setTranslateSource] = useState("en");
  const [translateTarget, setTranslateTarget] = useState("tr");
  const [translateInput, setTranslateInput] = useState("");
  const [translateOutput, setTranslateOutput] = useState("");
  const [busy, setBusy] = useState(false);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);

  const refresh = useCallback(() => {
    try {
      setSessions(getSessions());
    } catch (error) {
      Alert.alert("Kayıtlar okunamadı", (error as Error).message);
    }
  }, []);

  useEffect(() => {
    try {
      initDatabase();
    } catch (error) {
      Alert.alert("Veritabanı açılamadı", (error as Error).message);
    }
    refresh();
  }, [refresh]);

  const handleStartRecording = async () => {
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Mikrofon izni yok", "Kayıt için mikrofon izni gerekli.");
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecordingUri(null);
    } catch (error) {
      Alert.alert("Kayıt başlatılamadı", (error as Error).message);
    }
  };

  const handleStopRecording = async () => {
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      setRecordingUri(recorder.uri);
      const measured = Math.max(
        1,
        Math.round(recorderState.durationMillis / 1000)
      );
      setDurationSec(String(measured));
    } catch (error) {
      Alert.alert("Kayıt durdurulamadı", (error as Error).message);
    }
  };

  const handleSave = () => {
    const duration = Number(durationSec);
    if (!Number.isFinite(duration) || duration < 0) {
      Alert.alert("Geçersiz süre", "Süre negatif olmayan bir sayı olmalı.");
      return;
    }
    try {
      saveSession(
        duration,
        transcript.trim() || null,
        feedback.trim() || null,
        recordingUri
      );
      setTranscript("");
      setFeedback("");
      setRecordingUri(null);
      refresh();
    } catch (error) {
      Alert.alert("Kayıt yazılamadı", (error as Error).message);
    }
  };

  const handleDelete = (id: number) => {
    try {
      deleteSession(id);
      refresh();
    } catch (error) {
      Alert.alert("Kayıt silinemedi", (error as Error).message);
    }
  };

  const handleTranslate = async () => {
    if (translateInput.trim().length === 0) {
      Alert.alert("Metin boş", "Çevrilecek bir metin gir.");
      return;
    }
    setBusy(true);
    setTranslateOutput("");
    try {
      const result = await translateText(
        translateInput,
        translateSource.trim() || "auto",
        translateTarget.trim() || "en"
      );
      setTranslateOutput(result.translatedText);
    } catch (error) {
      Alert.alert("Çeviri başarısız", (error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const seconds = Math.floor(recorderState.durationMillis / 1000);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>OpenFluently</Text>

        <Text style={styles.section}>Pratik oturumu</Text>
        <View style={styles.row}>
          <Pressable
            style={[styles.button, styles.flexButton]}
            onPress={handleStartRecording}
            disabled={recorderState.isRecording}
          >
            <Text style={styles.buttonText}>
              {recorderState.isRecording
                ? `Kaydediliyor... ${seconds} sn`
                : "Kaydı başlat"}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.button, styles.secondaryButton, styles.flexButton]}
            onPress={handleStopRecording}
            disabled={!recorderState.isRecording}
          >
            <Text style={styles.secondaryButtonText}>Durdur</Text>
          </Pressable>
        </View>
        {recordingUri ? (
          <Text style={styles.muted}>Kayıt hazır: {recordingUri}</Text>
        ) : null}
        <TextInput
          style={styles.input}
          placeholder="Süre (saniye)"
          keyboardType="number-pad"
          value={durationSec}
          onChangeText={setDurationSec}
        />
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Konuşma metni"
          multiline
          value={transcript}
          onChangeText={setTranscript}
        />
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Geri bildirim"
          multiline
          value={feedback}
          onChangeText={setFeedback}
        />
        <Pressable style={styles.button} onPress={handleSave}>
          <Text style={styles.buttonText}>Oturumu kaydet</Text>
        </Pressable>

        <Text style={styles.section}>Son oturumlar</Text>
        {sessions.length === 0 ? (
          <Text style={styles.muted}>Henüz kayıt yok.</Text>
        ) : (
          sessions.map((session) => (
            <View key={session.id} style={styles.card}>
              <Text style={styles.cardTitle}>
                {new Date(session.createdAt).toLocaleString()} ·{" "}
                {session.durationSec} sn
              </Text>
              {session.transcript ? (
                <Text style={styles.cardText}>{session.transcript}</Text>
              ) : null}
              {session.feedback ? (
                <Text style={styles.cardText}>{session.feedback}</Text>
              ) : null}
              {session.recordingUri ? (
                <Text style={styles.muted}>Ses kaydı: var</Text>
              ) : null}
              <Pressable
                style={styles.deleteButton}
                onPress={() => handleDelete(session.id)}
              >
                <Text style={styles.deleteText}>Sil</Text>
              </Pressable>
            </View>
          ))
        )}

        <Text style={styles.section}>Çeviri</Text>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.langInput]}
            placeholder="Kaynak dil (en)"
            value={translateSource}
            onChangeText={setTranslateSource}
            autoCapitalize="none"
          />
          <TextInput
            style={[styles.input, styles.langInput]}
            placeholder="Hedef dil (tr)"
            value={translateTarget}
            onChangeText={setTranslateTarget}
            autoCapitalize="none"
          />
        </View>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Çevrilecek metin"
          multiline
          value={translateInput}
          onChangeText={setTranslateInput}
        />
        <Pressable
          style={[styles.button, busy && styles.buttonDisabled]}
          onPress={handleTranslate}
          disabled={busy}
        >
          <Text style={styles.buttonText}>
            {busy ? "Çevriliyor..." : "Çevir"}
          </Text>
        </Pressable>
        {translateOutput ? (
          <Text style={styles.output}>{translateOutput}</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#ffffff" },
  content: { padding: 16, gap: 8 },
  title: { fontSize: 24, fontWeight: "700", marginBottom: 8 },
  section: { fontSize: 18, fontWeight: "600", marginTop: 16 },
  input: {
    borderWidth: 1,
    borderColor: "#d0d0d0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  multiline: { minHeight: 72, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: 8 },
  langInput: { flex: 1 },
  flexButton: { flex: 1 },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  secondaryButton: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#2563eb",
  },
  secondaryButtonText: { color: "#2563eb", fontWeight: "600" },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#ffffff", fontWeight: "600" },
  muted: { color: "#666666" },
  card: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    padding: 12,
    gap: 4,
  },
  cardTitle: { fontWeight: "600" },
  cardText: { color: "#333333" },
  deleteButton: { alignSelf: "flex-start", marginTop: 4 },
  deleteText: { color: "#b91c1c" },
  output: {
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    padding: 12,
  },
});
