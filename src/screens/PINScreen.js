import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Alert, Vibration } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS, FONT_SIZES, SPACING, RADIUS, SHADOWS } from "../config/theme";

const PIN_KEY = "eaic_family_pin";
const PIN_LENGTH = 4;

export default function PINScreen({ navigation, route, settings }) {
  const { mode } = route.params || { mode: "enter" };
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [step, setStep] = useState(mode === "setup" ? "create" : "enter");
  const [error, setError] = useState("");
  const fs = FONT_SIZES[settings?.fontSize || "large"];

  const title = {
    create: "Create Your Family PIN",
    confirm: "Confirm Your PIN",
    enter: "Enter Family PIN",
  }[step];

  const subtitle = {
    create: "Choose a 4-digit PIN that your family member will remember",
    confirm: "Enter the same PIN again to confirm",
    enter: "Enter your PIN to access Family Setup",
  }[step];

  async function handleDigit(digit) {
    setError("");
    const current = step === "confirm" ? confirmPin : pin;
    const updated = current + digit;

    if (step === "create") {
      setPin(updated);
      if (updated.length === PIN_LENGTH) {
        setTimeout(() => setStep("confirm"), 300);
      }
    } else if (step === "confirm") {
      setConfirmPin(updated);
      if (updated.length === PIN_LENGTH) {
        if (updated === pin) {
          await AsyncStorage.setItem(PIN_KEY, pin);
          Alert.alert("PIN Set!", "Your Family Setup PIN has been created.", [
            { text: "OK", onPress: () => navigation.replace("ManageButtons") }
          ]);
        } else {
          Vibration.vibrate(400);
          setError("PINs do not match. Try again.");
          setConfirmPin("");
          setPin("");
          setStep("create");
        }
      }
    } else if (step === "enter") {
      const newPin = pin + digit;
      setPin(newPin);
      if (newPin.length === PIN_LENGTH) {
        const saved = await AsyncStorage.getItem(PIN_KEY);
        if (newPin === saved) {
          navigation.replace("ManageButtons");
        } else {
          Vibration.vibrate(400);
          setError("Wrong PIN. Please contact your family member for help.");
          setPin("");
        }
      }
    }
  }

  function handleDelete() {
    setError("");
    if (step === "confirm") {
      setConfirmPin(p => p.slice(0, -1));
    } else {
      setPin(p => p.slice(0, -1));
    }
  }

  const currentPin = step === "confirm" ? confirmPin : pin;
  const dots = Array(PIN_LENGTH).fill(0);

  return (
    <SafeAreaView style={styles.safe}>
      <TouchableOpacity
        style={styles.backBtn}
        onPress={() => navigation.goBack()}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Text style={[styles.backTxt, { fontSize: fs.md }]}>← Back</Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <Text style={[styles.lockIcon, { fontSize: 64 }]}>🔒</Text>
        <Text style={[styles.title, { fontSize: fs.xl }]}>{title}</Text>
        <Text style={[styles.subtitle, { fontSize: fs.md }]}>{subtitle}</Text>

        {/* PIN dots */}
        <View style={styles.dotsRow}>
          {dots.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i < currentPin.length && styles.dotFilled]}
              accessibilityElementsHidden
            />
          ))}
        </View>

        {error ? (
          <Text style={[styles.error, { fontSize: fs.sm }]}>{error}</Text>
        ) : null}

        {/* Number pad */}
        <View style={styles.pad}>
          {[[1,2,3],[4,5,6],[7,8,9],["",0,"⌫"]].map((row, ri) => (
            <View key={ri} style={styles.padRow}>
              {row.map((digit, di) => (
                <TouchableOpacity
                  key={di}
                  style={[styles.padBtn, digit === "" && styles.padBtnEmpty]}
                  onPress={() => {
                    if (digit === "⌫") handleDelete();
                    else if (digit !== "") handleDigit(String(digit));
                  }}
                  disabled={digit === ""}
                  accessibilityRole="button"
                  accessibilityLabel={digit === "⌫" ? "Delete" : String(digit)}
                >
                  <Text style={[styles.padBtnTxt, { fontSize: fs.xl }]}>
                    {digit}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  backBtn: { padding: SPACING.lg },
  backTxt: { color: COLORS.primary, fontWeight: "700" },
  content: { flex: 1, alignItems: "center", paddingTop: SPACING.xl, paddingHorizontal: SPACING.lg },
  lockIcon: { marginBottom: SPACING.md },
  title: { fontWeight: "800", color: COLORS.text, textAlign: "center", marginBottom: SPACING.sm },
  subtitle: { color: COLORS.textSecondary, textAlign: "center", marginBottom: SPACING.xl, lineHeight: 26 },
  dotsRow: { flexDirection: "row", gap: SPACING.lg, marginBottom: SPACING.md },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: COLORS.primary, backgroundColor: "transparent" },
  dotFilled: { backgroundColor: COLORS.primary },
  error: { color: COLORS.danger, fontWeight: "600", textAlign: "center", marginBottom: SPACING.md, lineHeight: 22 },
  pad: { marginTop: SPACING.lg },
  padRow: { flexDirection: "row", gap: SPACING.md, marginBottom: SPACING.md },
  padBtn: { width: 90, height: 90, borderRadius: 45, backgroundColor: COLORS.surface, alignItems: "center", justifyContent: "center", ...{ shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 } },
  padBtnEmpty: { backgroundColor: "transparent", shadowOpacity: 0 },
  padBtnTxt: { fontWeight: "700", color: COLORS.text },
});
