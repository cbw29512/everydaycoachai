import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, Image,
  KeyboardAvoidingView, Platform, findNodeHandle
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Speech from "expo-speech";
import * as ImagePicker from "expo-image-picker";
import { askAI } from "../utils/api";
import { saveResult } from "../utils/storage";
import { getCached, saveToCache, getHistory, shouldCache } from "../utils/cache";
import { COLORS, FONT_SIZES, SPACING, RADIUS, SHADOWS } from "../config/theme";

export default function FlowScreen({ route, navigation, settings }) {
  const { button } = route.params;
  const [values, setValues] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [inputMode, setInputMode] = useState("type");
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const fs = FONT_SIZES[settings?.fontSize || "large"];

  const isMedicine = button.id === "medicine";
  const canCache = shouldCache(button.id);

  const scrollRef = useRef(null);
  const inputRefs = useRef({});

  useEffect(() => {
    if (canCache) getHistory(button.id).then(h => setHistory(h));
  }, []);

  function setValue(key, val) { setValues(p => ({ ...p, [key]: val })); }

  function handleInputFocus(key) {
    setTimeout(() => {
      const inputRef = inputRefs.current[key];
      if (inputRef && scrollRef.current) {
        inputRef.measureLayout(
          findNodeHandle(scrollRef.current),
          (x, y, width, height) => {
            scrollRef.current.scrollTo({ y: y - 120, animated: true });
          },
          () => {}
        );
      }
    }, 300);
  }

  async function handleTakePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Camera Access Needed", "Please allow camera access in your phone settings.", [{ text: "OK" }]);
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.7, base64: true });
    if (!result.canceled && result.assets[0]) setPhoto(result.assets[0]);
  }

  async function handlePickPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Photo Access Needed", "Please allow photo library access in your phone settings.", [{ text: "OK" }]);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7, base64: true });
    if (!result.canceled && result.assets[0]) setPhoto(result.assets[0]);
  }

  function useHistoryItem(item) {
    setResult({ asked: "Help with: " + button.title, answer: item.answer, credits: null, fromCache: true });
    setFromCache(true);
    setShowHistory(false);
  }

  async function handleGenerate() {
    const hasText = button.fields.some(f => (values[f.key] || "").trim());
    if (!photo && !hasText) {
      Alert.alert("A little more info needed", "Please take a photo or type something to get started.", [{ text: "OK" }]);
      return;
    }
    if (canCache && !photo) {
      const cached = await getCached(button.id, values);
      if (cached) {
        setResult({ asked: "Help with: " + button.title, answer: cached.answer, credits: null, fromCache: true });
        setFromCache(true);
        return;
      }
    }
    setLoading(true);
    setFromCache(false);
    try {
      const data = await askAI(button, values, photo);
      setResult({ asked: "Help with: " + button.title, answer: data.answer, credits: data.credits, fromCache: false });
      setSaved(false);
      if (canCache && !photo) {
        await saveToCache(button.id, values, data.answer);
        const updated = await getHistory(button.id);
        setHistory(updated);
      }
    } catch (err) {
      if (err.type === "limit" || err.type === "no_credits") {
        Alert.alert("No Credits Left", err.message, [
          { text: "OK" },
          { text: "Buy More Credits", onPress: () => navigation.navigate("Settings", { screen: "BuyCredits" }) }
        ]);
      } else if (err.type === "premium_required") {
        Alert.alert("Premium Feature", "Photos require Premium credits. Buy a Premium credit pack to use photos, identify plants and birds, and read medicine labels.", [{ text: "OK" }]);
      } else {
        Alert.alert("Something went wrong", err.message || "Please check your internet and try again.", [{ text: "OK" }]);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!result) return;
    await saveResult({
      id: Date.now().toString(),
      buttonTitle: button.title,
      buttonEmoji: button.emoji || "star",
      asked: result.asked,
      answer: result.answer,
      next: result.credits != null ? result.credits + " credits remaining." : "Saved from history.",
      savedAt: new Date().toLocaleDateString()
    });
    setSaved(true);
    Alert.alert("Saved!", "This result is in your Saved tab.", [{ text: "Great" }]);
  }

  function handleSpeak() {
    if (result) Speech.speak(result.answer, { language: "en-US", pitch: 1.0, rate: 0.8 });
  }

  const bg = button.color || COLORS.buttonColors.custom;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <View style={[styles.hdr, { backgroundColor: bg }]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={[styles.backTxt, { fontSize: fs.md }]}>Back</Text>
          </TouchableOpacity>
          <Text style={{ fontSize: fs.xxl }}>{button.emoji || "star"}</Text>
          <Text style={[styles.hTitle, { fontSize: fs.xl }]}>{button.title}</Text>
          <Text style={[styles.hDesc, { fontSize: fs.sm }]}>{button.description}</Text>
        </View>

        {isMedicine && (
          <View style={styles.medicineWarning}>
            <Text style={[styles.medicineWarningText, { fontSize: fs.sm }]}>
              For information only. Always follow your doctor's instructions.
            </Text>
          </View>
        )}

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
        >
          {!result ? (
            <View style={styles.body}>
              {canCache && history.length > 0 && (
                <View style={styles.historySection}>
                  <TouchableOpacity style={styles.historyToggle} onPress={() => setShowHistory(!showHistory)}>
                    <Text style={[styles.historyToggleTxt, { fontSize: fs.sm }]}>{showHistory ? "Hide" : "Show"} Recent Answers ({history.length})</Text>
                  </TouchableOpacity>
                  {showHistory && (
                    <View style={styles.historyList}>
                      <Text style={[styles.historyNote, { fontSize: fs.xs }]}>Tap any recent answer to use it again — no credits used!</Text>
                      {history.map(item => (
                        <TouchableOpacity key={item.id} style={styles.historyItem} onPress={() => useHistoryItem(item)}>
                          <Text style={[styles.historyLabel, { fontSize: fs.sm }]}>{item.label}</Text>
                          <Text style={[styles.historyDate, { fontSize: fs.xs }]}>{new Date(item.savedAt).toLocaleDateString()}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              )}

              <Text style={[styles.sLabel, { fontSize: fs.md }]}>How would you like to share information?</Text>
              <View style={styles.modeRow}>
                <TouchableOpacity style={[styles.modeBtn, inputMode === "photo" && { backgroundColor: bg }]} onPress={() => setInputMode("photo")}>
                  <Text style={styles.modeBtnEmoji}>📷</Text>
                  <Text style={[styles.modeBtnTxt, { fontSize: fs.sm }, inputMode === "photo" && { color: "#FFF" }]}>Photo</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modeBtn, inputMode === "type" && { backgroundColor: bg }]} onPress={() => setInputMode("type")}>
                  <Text style={styles.modeBtnEmoji}>⌨️</Text>
                  <Text style={[styles.modeBtnTxt, { fontSize: fs.sm }, inputMode === "type" && { color: "#FFF" }]}>Type</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modeBtn, inputMode === "voice" && { backgroundColor: bg }]} onPress={() => setInputMode("voice")}>
                  <Text style={styles.modeBtnEmoji}>🎤</Text>
                  <Text style={[styles.modeBtnTxt, { fontSize: fs.sm }, inputMode === "voice" && { color: "#FFF" }]}>Voice</Text>
                </TouchableOpacity>
              </View>

              {inputMode === "photo" && (
                <View style={styles.photoSection}>
                  {photo ? (
                    <View style={styles.photoPreview}>
                      <Image source={{ uri: photo.uri }} style={styles.photoImg} />
                      <TouchableOpacity style={styles.removePhoto} onPress={() => setPhoto(null)}>
                        <Text style={[{ color: COLORS.danger, fontWeight: "700" }, { fontSize: fs.sm }]}>Remove Photo</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.photoButtons}>
                      <TouchableOpacity style={[styles.photoBtn, { backgroundColor: bg }]} onPress={handleTakePhoto}>
                        <Text style={styles.photoBtnEmoji}>📷</Text>
                        <Text style={[styles.photoBtnTxt, { fontSize: fs.md }]}>Take a Photo</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.photoBtn, { backgroundColor: COLORS.surface, borderWidth: 2, borderColor: bg }]} onPress={handlePickPhoto}>
                        <Text style={styles.photoBtnEmoji}>🖼️</Text>
                        <Text style={[styles.photoBtnTxt, { fontSize: fs.md, color: COLORS.text }]}>Choose from Photos</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  <Text style={[styles.photoTip, { fontSize: fs.sm }]}>
                    Tip: Take a clear photo in good lighting. Photos use 2 credits and require Premium.
                  </Text>
                </View>
              )}

              {inputMode === "type" && (
                <View>
                  {button.fields.map(field => (
                    <View key={field.key} style={styles.fBlock}>
                      <Text style={[styles.fLabel, { fontSize: fs.md }]}>{field.label}{field.optional ? " (optional)" : ""}</Text>
                      <TextInput
                        ref={ref => { inputRefs.current[field.key] = ref; }}
                        style={[styles.input, field.multiline && styles.inputMulti, { fontSize: fs.md }]}
                        value={values[field.key] || ""}
                        onChangeText={val => setValue(field.key, val)}
                        onFocus={() => handleInputFocus(field.key)}
                        placeholder={field.placeholder}
                        placeholderTextColor={COLORS.textLight}
                        multiline={field.multiline}
                        numberOfLines={field.multiline ? 4 : 1}
                        returnKeyType={field.multiline ? "default" : "done"}
                        blurOnSubmit={!field.multiline}
                        accessibilityLabel={field.label}
                        maxLength={1000}
                      />
                    </View>
                  ))}
                </View>
              )}

              {inputMode === "voice" && (
                <View style={styles.voiceSection}>
                  <Text style={[styles.voiceTitle, { fontSize: fs.lg }]}>How to use your voice:</Text>
                  <Text style={[styles.voiceStep, { fontSize: fs.md }]}>1. Tap the text box below</Text>
                  <Text style={[styles.voiceStep, { fontSize: fs.md }]}>2. Look for the microphone on your keyboard</Text>
                  <Text style={[styles.voiceStep, { fontSize: fs.md }]}>3. Tap it and speak clearly</Text>
                  <Text style={[styles.voiceStep, { fontSize: fs.md }]}>4. Tap Get My Answer when done</Text>
                  {button.fields.map(field => (
                    <View key={field.key} style={styles.fBlock}>
                      <Text style={[styles.fLabel, { fontSize: fs.md }]}>{field.label}</Text>
                      <TextInput
                        ref={ref => { inputRefs.current[field.key + "_voice"] = ref; }}
                        style={[styles.input, styles.inputMulti, { fontSize: fs.md }]}
                        value={values[field.key] || ""}
                        onChangeText={val => setValue(field.key, val)}
                        onFocus={() => handleInputFocus(field.key + "_voice")}
                        placeholder="Tap here then use the microphone key on your keyboard..."
                        placeholderTextColor={COLORS.textLight}
                        multiline
                        numberOfLines={4}
                        accessibilityLabel={field.label}
                        maxLength={1000}
                      />
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity
                style={[styles.genBtn, { backgroundColor: bg }, loading && { opacity: 0.7 }]}
                onPress={handleGenerate}
                disabled={loading}
              >
                {loading ? (
                  <View style={{ alignItems: "center" }}>
                    <ActivityIndicator color="#FFF" size="small" />
                    <Text style={[styles.genBtnTxt, { fontSize: fs.sm, marginTop: 4 }]}>Getting your answer...</Text>
                  </View>
                ) : (
                  <Text style={[styles.genBtnTxt, { fontSize: fs.lg }]}>Get My Answer</Text>
                )}
              </TouchableOpacity>
              <View style={{ height: 60 }} />
            </View>
          ) : (
            <View style={styles.body}>
              {fromCache && (
                <View style={styles.cacheNote}>
                  <Text style={[styles.cacheNoteTxt, { fontSize: fs.sm }]}>Instant answer from your history — no credits used!</Text>
                </View>
              )}
              {isMedicine && (
                <View style={styles.medicineWarning}>
                  <Text style={[styles.medicineWarningText, { fontSize: fs.sm }]}>This is general information only. Always follow your doctor's exact instructions.</Text>
                </View>
              )}
              <View style={[styles.rBlock, styles.rAnswer]}>
                <Text style={[styles.rTitle, { fontSize: fs.sm }]}>Here is your answer:</Text>
                <Text style={[styles.rTxt, { fontSize: fs.md }]} selectable>{result.answer}</Text>
              </View>
              {result.credits != null && result.credits <= 10 && (
                <View style={[styles.rBlock, { backgroundColor: COLORS.dangerLight, borderLeftColor: COLORS.danger, borderLeftWidth: 4 }]}>
                  <Text style={[styles.rTxt, { fontSize: fs.sm, color: COLORS.danger }]}>You have {result.credits} credits left. Buy more to keep using the app.</Text>
                </View>
              )}
              <View style={styles.actionRow}>
                <TouchableOpacity style={[styles.aBtn, { backgroundColor: COLORS.primary }]} onPress={handleSpeak}>
                  <Text style={[styles.aBtnTxt, { fontSize: fs.sm }]}>Read Aloud</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.aBtn, { backgroundColor: saved ? COLORS.success : COLORS.warning }]} onPress={handleSave} disabled={saved}>
                  <Text style={[styles.aBtnTxt, { fontSize: fs.sm }]}>{saved ? "Saved" : "Save This"}</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.tryBtn} onPress={() => { setResult(null); setValues({}); setSaved(false); setPhoto(null); setFromCache(false); }}>
                <Text style={[styles.tryTxt, { fontSize: fs.md }]}>Try Again</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.backHome} onPress={() => navigation.goBack()}>
                <Text style={[styles.backHomeTxt, { fontSize: fs.md }]}>Back to Home</Text>
              </TouchableOpacity>
              <View style={{ height: 40 }} />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  hdr: { padding: SPACING.xl, paddingTop: SPACING.lg, alignItems: "center" },
  backBtn: { alignSelf: "flex-start", marginBottom: SPACING.md, padding: SPACING.xs },
  backTxt: { color: "#FFF", fontWeight: "700" },
  hTitle: { color: "#FFF", fontWeight: "800", textAlign: "center", marginTop: 4 },
  hDesc: { color: "rgba(255,255,255,0.85)", textAlign: "center", marginTop: 4 },
  medicineWarning: { backgroundColor: "#FEF3C7", borderLeftWidth: 4, borderLeftColor: "#D97706", padding: SPACING.md, margin: SPACING.md, borderRadius: RADIUS.md },
  medicineWarningText: { color: "#92400E", fontWeight: "600", lineHeight: 22 },
  scroll: { flexGrow: 1 },
  body: { padding: SPACING.lg },
  historySection: { marginBottom: SPACING.lg },
  historyToggle: { backgroundColor: COLORS.primaryLight, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: "center" },
  historyToggleTxt: { color: COLORS.primary, fontWeight: "700" },
  historyList: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, marginTop: SPACING.sm, overflow: "hidden", borderWidth: 1, borderColor: COLORS.border },
  historyNote: { color: COLORS.textSecondary, padding: SPACING.md, fontStyle: "italic", borderBottomWidth: 1, borderBottomColor: COLORS.border },
  historyItem: { padding: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  historyLabel: { color: COLORS.text, fontWeight: "600" },
  historyDate: { color: COLORS.textLight, marginTop: 2 },
  sLabel: { color: COLORS.text, marginBottom: SPACING.md, fontWeight: "700" },
  modeRow: { flexDirection: "row", gap: SPACING.sm, marginBottom: SPACING.lg },
  modeBtn: { flex: 1, alignItems: "center", padding: SPACING.md, borderRadius: RADIUS.lg, backgroundColor: COLORS.surface, borderWidth: 2, borderColor: COLORS.border },
  modeBtnEmoji: { fontSize: 28, marginBottom: 4 },
  modeBtnTxt: { fontWeight: "700", color: COLORS.text, textAlign: "center" },
  photoSection: { marginBottom: SPACING.lg },
  photoButtons: { gap: SPACING.md, marginBottom: SPACING.md },
  photoBtn: { borderRadius: RADIUS.lg, padding: SPACING.lg, alignItems: "center", flexDirection: "row", gap: SPACING.md, justifyContent: "center" },
  photoBtnEmoji: { fontSize: 28 },
  photoBtnTxt: { color: "#FFF", fontWeight: "700" },
  photoPreview: { alignItems: "center", marginBottom: SPACING.md },
  photoImg: { width: "100%", height: 200, borderRadius: RADIUS.lg, marginBottom: SPACING.sm },
  removePhoto: { padding: SPACING.sm },
  photoTip: { color: COLORS.textSecondary, fontStyle: "italic", lineHeight: 22, backgroundColor: COLORS.primaryLight, padding: SPACING.md, borderRadius: RADIUS.md },
  voiceSection: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md },
  voiceTitle: { fontWeight: "800", color: COLORS.text, marginBottom: SPACING.md },
  voiceStep: { color: COLORS.text, marginBottom: SPACING.sm, lineHeight: 24 },
  fBlock: { marginBottom: SPACING.lg },
  fLabel: { color: COLORS.text, fontWeight: "700", marginBottom: SPACING.sm },
  input: { backgroundColor: COLORS.surface, borderWidth: 2, borderColor: COLORS.border, borderRadius: RADIUS.md, padding: SPACING.md, color: COLORS.text, minHeight: 56 },
  inputMulti: { minHeight: 110, textAlignVertical: "top" },
  genBtn: { borderRadius: RADIUS.lg, padding: SPACING.lg, alignItems: "center", minHeight: 64, justifyContent: "center" },
  genBtnTxt: { color: "#FFF", fontWeight: "800" },
  cacheNote: { backgroundColor: COLORS.successLight, borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md, borderLeftWidth: 4, borderLeftColor: COLORS.success },
  cacheNoteTxt: { color: COLORS.success, fontWeight: "700" },
  rBlock: { borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md },
  rAnswer: { backgroundColor: COLORS.successLight, borderLeftWidth: 4, borderLeftColor: COLORS.success },
  rTitle: { color: COLORS.textSecondary, fontWeight: "700", marginBottom: SPACING.sm, textTransform: "uppercase", letterSpacing: 0.5 },
  rTxt: { color: COLORS.text, lineHeight: 28 },
  actionRow: { flexDirection: "row", gap: SPACING.md, marginBottom: SPACING.md },
  aBtn: { flex: 1, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: "center", minHeight: 52, justifyContent: "center" },
  aBtnTxt: { color: "#FFF", fontWeight: "700" },
  tryBtn: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: "center", borderWidth: 2, borderColor: COLORS.border, marginBottom: SPACING.md, minHeight: 52, justifyContent: "center" },
  tryTxt: { color: COLORS.text, fontWeight: "600" },
  backHome: { padding: SPACING.md, alignItems: "center", marginBottom: SPACING.xl },
  backHomeTxt: { color: COLORS.primary, fontWeight: "700" },
});
