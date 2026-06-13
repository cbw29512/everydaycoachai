import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, Alert, TextInput, ActivityIndicator } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS, FONT_SIZES, SPACING, RADIUS, SHADOWS } from "../config/theme";
import { saveBYOKKey, getBYOKKey, clearBYOKKey, isBYOKEnabled, validateBYOKKey } from "../utils/api";

const PIN_KEY = "eaic_family_pin";

export default function SettingsScreen({ navigation, settings, onSettingsChange }) {
  const fs = FONT_SIZES[settings?.fontSize || "large"];
  const [byokEnabled, setByokEnabled] = useState(false);
  const [byokProvider, setByokProvider] = useState("anthropic");
  const [byokKey, setByokKey] = useState("");
  const [byokSaved, setByokSaved] = useState(false);
  const [validating, setValidating] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [hasPin, setHasPin] = useState(false);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [enabled, pin] = await Promise.all([isBYOKEnabled(), AsyncStorage.getItem(PIN_KEY)]);
      setByokEnabled(enabled);
      setHasPin(!!pin);
      if (enabled) {
        const { provider, key } = await getBYOKKey();
        setByokProvider(provider || "anthropic");
        setByokKey(key || "");
        setByokSaved(true);
      }
    } catch (e) {
      console.error("Failed to load settings data:", e);
    }
  }

  async function handleSaveBYOK() {
    if (!byokKey.trim()) { Alert.alert("Key needed", "Please paste your API key first.", [{ text: "OK" }]); return; }
    setValidating(true);
    const valid = await validateBYOKKey(byokProvider, byokKey.trim());
    setValidating(false);
    if (!valid) { Alert.alert("Invalid Key", "That API key did not work. Please check it and try again.", [{ text: "OK" }]); return; }
    await saveBYOKKey(byokProvider, byokKey.trim());
    setByokEnabled(true);
    setByokSaved(true);
    Alert.alert("BYOK Activated!", "Your API key is saved. You now have unlimited access with no daily limits.", [{ text: "Great!" }]);
  }

  async function handleClearBYOK() {
    Alert.alert("Remove API Key?", "You will switch back to the credit system.", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: async () => {
        await clearBYOKKey();
        setByokEnabled(false);
        setByokKey("");
        setByokSaved(false);
      }},
    ]);
  }

  function handleFamilySetup() {
    navigation.navigate("PINScreen", { mode: hasPin ? "enter" : "setup" });
  }

  async function handleResetPin() {
    Alert.alert("Reset Family PIN?", "This will remove the current PIN.", [
      { text: "Cancel", style: "cancel" },
      { text: "Reset", style: "destructive", onPress: async () => {
        await AsyncStorage.removeItem(PIN_KEY);
        setHasPin(false);
        Alert.alert("PIN Removed", "The Family Setup PIN has been removed.");
      }},
    ]);
  }

  function confirmClear(key, label) {
    Alert.alert("Clear " + label + "?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: async () => {
        try { await AsyncStorage.removeItem(key); Alert.alert("Done", "Cleared successfully."); } catch {}
      }},
    ]);
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.hdr}>
          <Text style={[s.hTitle, { fontSize: fs.xl }]}>Settings</Text>
          <Text style={[s.hSub, { fontSize: fs.sm }]}>Adjust the app to work best for you</Text>
        </View>

        {/* BUY CREDITS */}
        <View style={[s.sec, SHADOWS.sm, { borderColor: COLORS.primary, borderWidth: 2 }]}>
          <Text style={[s.secTitle, { fontSize: fs.lg }]}>💳 Buy Credits</Text>
          <Text style={[s.secDesc, { fontSize: fs.sm }]}>Credits never expire. Use them at your own pace.</Text>
          <TouchableOpacity style={[s.familyBtn, { backgroundColor: COLORS.primary }]} onPress={() => navigation.navigate("BuyCredits")} accessibilityRole="button" accessibilityLabel="Buy more credits">
            <Text style={[s.familyBtnTxt, { fontSize: fs.md }]}>View Credit Packs</Text>
          </TouchableOpacity>
        </View>

        {/* FAMILY SETUP */}
        <View style={[s.sec, SHADOWS.sm]}>
          <Text style={[s.secTitle, { fontSize: fs.lg }]}>Family Setup Mode</Text>
          <Text style={[s.secDesc, { fontSize: fs.sm }]}>Set up a 4-digit PIN so a family member can manage buttons.</Text>
          <TouchableOpacity style={s.familyBtn} onPress={handleFamilySetup} accessibilityRole="button" accessibilityLabel="Open Family Setup">
            <Text style={[s.familyBtnTxt, { fontSize: fs.md }]}>{hasPin ? "Enter PIN to Manage Buttons" : "Set Up Family PIN"}</Text>
          </TouchableOpacity>
          {hasPin && (
            <TouchableOpacity style={s.resetPinBtn} onPress={handleResetPin}>
              <Text style={[s.resetPinTxt, { fontSize: fs.sm }]}>Reset PIN</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* BYOK */}
        <View style={[s.sec, SHADOWS.sm]}>
          <Text style={[s.secTitle, { fontSize: fs.lg }]}>Bring Your Own AI Key</Text>
          <Text style={[s.secDesc, { fontSize: fs.sm }]}>Already have an Anthropic or OpenAI account? Enter your API key for unlimited access.</Text>
          {byokEnabled && (
            <View style={s.byokActive}>
              <Text style={[s.byokActiveTxt, { fontSize: fs.sm }]}>BYOK Active - Unlimited access enabled</Text>
            </View>
          )}
          <Text style={[s.fieldLabel, { fontSize: fs.md }]}>Choose your AI provider:</Text>
          <View style={s.providerRow}>
            {["anthropic", "openai"].map(p => (
              <TouchableOpacity key={p} style={[s.providerBtn, byokProvider === p && s.providerBtnSelected]} onPress={() => setByokProvider(p)}>
                <Text style={[s.providerBtnTxt, { fontSize: fs.md }, byokProvider === p && { color: "#FFF" }]}>{p === "anthropic" ? "Anthropic Claude" : "OpenAI GPT"}</Text>
                <Text style={[s.providerBtnSub, { fontSize: fs.xs }, byokProvider === p && { color: "rgba(255,255,255,0.8)" }]}>{p === "anthropic" ? "Recommended" : "Also supported"}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[s.fieldLabel, { fontSize: fs.md }]}>Paste your API key:</Text>
          <View style={s.keyInputRow}>
            <TextInput style={[s.keyInput, { fontSize: fs.sm }]} value={showKey ? byokKey : byokKey.replace(/./g, "\u2022")} onChangeText={setByokKey} placeholder={byokProvider === "anthropic" ? "sk-ant-..." : "sk-..."} placeholderTextColor={COLORS.textLight} autoCapitalize="none" autoCorrect={false} maxLength={200} />
            <TouchableOpacity style={s.showHideBtn} onPress={() => setShowKey(!showKey)}>
              <Text style={{ fontSize: fs.sm }}>{showKey ? "Hide" : "Show"}</Text>
            </TouchableOpacity>
          </View>
          <Text style={[s.keyHint, { fontSize: fs.xs }]}>{byokProvider === "anthropic" ? "Get your key at console.anthropic.com" : "Get your key at platform.openai.com"}</Text>
          <TouchableOpacity style={[s.saveKeyBtn, validating && { opacity: 0.7 }]} onPress={handleSaveBYOK} disabled={validating}>
            {validating ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={[s.saveKeyBtnTxt, { fontSize: fs.md }]}>{byokSaved ? "Update My Key" : "Save My Key"}</Text>}
          </TouchableOpacity>
          {byokEnabled && (
            <TouchableOpacity style={s.removeKeyBtn} onPress={handleClearBYOK}>
              <Text style={[s.removeKeyBtnTxt, { fontSize: fs.sm }]}>Remove My Key</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* TEXT SIZE */}
        <View style={[s.sec, SHADOWS.sm]}>
          <Text style={[s.secTitle, { fontSize: fs.lg }]}>Text Size</Text>
          <Text style={[s.secDesc, { fontSize: fs.sm }]}>Choose the text size that is easiest to read</Text>
          {[{ key: "large", label: "Large (Default)", desc: "Good for most people" }, { key: "extraLarge", label: "Extra Large", desc: "Biggest text" }].map(o => (
            <TouchableOpacity key={o.key} style={[s.optRow, settings?.fontSize === o.key && s.optSel]} onPress={() => onSettingsChange({ ...settings, fontSize: o.key })}>
              <Text style={[s.optLabel, { fontSize: fs.md }]}>{settings?.fontSize === o.key ? "● " : "○ "}{o.label}</Text>
              <Text style={[s.optDesc, { fontSize: fs.sm }]}>{o.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* DATA */}
        <View style={[s.sec, SHADOWS.sm]}>
          <Text style={[s.secTitle, { fontSize: fs.lg }]}>Data</Text>
          <Text style={[s.secDesc, { fontSize: fs.sm }]}>All your data stays on this device only.</Text>
          <TouchableOpacity style={s.dangerBtn} onPress={() => confirmClear("eaic_saved_results", "all saved results")}>
            <Text style={[s.dangerTxt, { fontSize: fs.md }]}>Clear All Saved Results</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.dangerBtn, { marginTop: SPACING.sm }]} onPress={() => confirmClear("eaic_custom_buttons", "all custom buttons")}>
            <Text style={[s.dangerTxt, { fontSize: fs.md }]}>Delete All Custom Buttons</Text>
          </TouchableOpacity>
        </View>

        {/* ABOUT */}
        <View style={[s.sec, SHADOWS.sm]}>
          <Text style={[s.secTitle, { fontSize: fs.lg }]}>About</Text>
          <Text style={[s.aboutTxt, { fontSize: fs.md }]}>{"Everyday AI Coach helps older adults and beginners use AI for everyday tasks.\n\nAll answers are generated by AI. No account or login required for credit packs.\n\nThis app is for informational purposes only and does not replace professional medical, legal, or financial advice.\n\nVersion 1.0"}</Text>
          <TouchableOpacity style={[s.dangerBtn, { marginTop: SPACING.md, borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight }]} onPress={() => Alert.alert("Support", "Email us at support@everydayaicoach.app", [{ text: "OK" }])}>
            <Text style={[s.dangerTxt, { fontSize: fs.md, color: COLORS.primary }]}>Contact Support</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  hdr: { marginBottom: SPACING.lg },
  hTitle: { fontWeight: "800", color: COLORS.text },
  hSub: { color: COLORS.textSecondary, marginTop: 4 },
  sec: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.lg },
  secTitle: { fontWeight: "800", color: COLORS.text, marginBottom: 4 },
  secDesc: { color: COLORS.textSecondary, marginBottom: SPACING.md, lineHeight: 22 },
  familyBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: "center", minHeight: 52, justifyContent: "center" },
  familyBtnTxt: { color: "#FFF", fontWeight: "700" },
  resetPinBtn: { padding: SPACING.sm, alignItems: "center", marginTop: SPACING.sm },
  resetPinTxt: { color: COLORS.danger, fontWeight: "600" },
  byokActive: { backgroundColor: COLORS.successLight, borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md, borderLeftWidth: 4, borderLeftColor: COLORS.success },
  byokActiveTxt: { color: COLORS.success, fontWeight: "700" },
  fieldLabel: { fontWeight: "700", color: COLORS.text, marginBottom: SPACING.sm, marginTop: SPACING.sm },
  providerRow: { flexDirection: "row", gap: SPACING.sm, marginBottom: SPACING.md },
  providerBtn: { flex: 1, padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 2, borderColor: COLORS.border, backgroundColor: COLORS.background, alignItems: "center" },
  providerBtnSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  providerBtnTxt: { fontWeight: "700", color: COLORS.text, textAlign: "center" },
  providerBtnSub: { color: COLORS.textSecondary, marginTop: 2, textAlign: "center" },
  keyInputRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, marginBottom: SPACING.sm },
  keyInput: { flex: 1, backgroundColor: COLORS.background, borderWidth: 2, borderColor: COLORS.border, borderRadius: RADIUS.md, padding: SPACING.md, color: COLORS.text, minHeight: 56 },
  showHideBtn: { padding: SPACING.sm },
  keyHint: { color: COLORS.textSecondary, fontStyle: "italic", marginBottom: SPACING.md },
  saveKeyBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: "center", minHeight: 52, justifyContent: "center", marginBottom: SPACING.sm },
  saveKeyBtnTxt: { color: "#FFF", fontWeight: "700" },
  removeKeyBtn: { padding: SPACING.md, alignItems: "center" },
  removeKeyBtnTxt: { color: COLORS.danger, fontWeight: "600" },
  optRow: { padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 2, borderColor: COLORS.border, marginBottom: SPACING.sm, backgroundColor: COLORS.background },
  optSel: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  optLabel: { fontWeight: "700", color: COLORS.text },
  optDesc: { color: COLORS.textSecondary, marginTop: 2, marginLeft: SPACING.md },
  dangerBtn: { backgroundColor: COLORS.dangerLight, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: "center", borderWidth: 2, borderColor: COLORS.danger, minHeight: 52, justifyContent: "center" },
  dangerTxt: { color: COLORS.danger, fontWeight: "700" },
  aboutTxt: { color: COLORS.textSecondary, lineHeight: 26 },
});
