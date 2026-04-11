import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, Alert, Switch } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BUILT_IN_BUTTONS } from "../config/buttonConfig";
import { loadCustomButtons, deleteCustomButton } from "../utils/storage";
import { COLORS, FONT_SIZES, SPACING, RADIUS, SHADOWS } from "../config/theme";

const HIDDEN_BUTTONS_KEY = "eaic_hidden_buttons";

export default function ManageButtonsScreen({ navigation, settings }) {
  const [customButtons, setCustomButtons] = useState([]);
  const [hiddenButtons, setHiddenButtons] = useState([]);
  const fs = FONT_SIZES[settings?.fontSize || "large"];

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [custom, hidden] = await Promise.all([
      loadCustomButtons(),
      loadHidden(),
    ]);
    setCustomButtons(custom);
    setHiddenButtons(hidden);
  }

  async function loadHidden() {
    try {
      const raw = await AsyncStorage.getItem(HIDDEN_BUTTONS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  async function toggleHidden(buttonId) {
    const updated = hiddenButtons.includes(buttonId)
      ? hiddenButtons.filter(id => id !== buttonId)
      : [...hiddenButtons, buttonId];
    setHiddenButtons(updated);
    try { await AsyncStorage.setItem(HIDDEN_BUTTONS_KEY, JSON.stringify(updated)); } catch {}
  }

  async function handleDeleteCustom(buttonId, title) {
    Alert.alert(
      "Delete this button?",
      `"${title}" will be permanently deleted.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: async () => {
          const updated = await deleteCustomButton(buttonId);
          setCustomButtons(updated);
        }},
      ]
    );
  }

  async function resetAll() {
    Alert.alert(
      "Show All Buttons?",
      "This will make all hidden buttons visible again.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Reset", onPress: async () => {
          setHiddenButtons([]);
          try { await AsyncStorage.removeItem(HIDDEN_BUTTONS_KEY); } catch {}
        }},
      ]
    );
  }

  const renderBuiltIn = ({ item }) => {
    const isHidden = hiddenButtons.includes(item.id);
    return (
      <View style={[styles.row, SHADOWS.sm]}>
        <Text style={{ fontSize: 28, marginRight: SPACING.md }}>{item.emoji}</Text>
        <View style={styles.rowText}>
          <Text style={[styles.rowTitle, { fontSize: fs.md }]}>{item.title}</Text>
          <Text style={[styles.rowDesc, { fontSize: fs.sm }]}>{item.description}</Text>
        </View>
        <Switch
          value={!isHidden}
          onValueChange={() => toggleHidden(item.id)}
          trackColor={{ false: COLORS.border, true: COLORS.primary }}
          thumbColor="#FFF"
          accessibilityRole="switch"
          accessibilityLabel={`${isHidden ? "Show" : "Hide"} ${item.title}`}
          accessibilityState={{ checked: !isHidden }}
        />
      </View>
    );
  };

  const renderCustom = ({ item }) => (
    <View style={[styles.row, SHADOWS.sm]}>
      <Text style={{ fontSize: 28, marginRight: SPACING.md }}>{item.emoji || "⭐"}</Text>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { fontSize: fs.md }]}>{item.title}</Text>
        <Text style={[styles.rowDesc, { fontSize: fs.sm }]}>{item.description}</Text>
      </View>
      <TouchableOpacity
        onPress={() => handleDeleteCustom(item.id, item.title)}
        style={styles.deleteBtn}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${item.title}`}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={{ fontSize: fs.md, color: COLORS.danger, fontWeight: "700" }}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text style={[styles.backTxt, { fontSize: fs.md }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { fontSize: fs.xl }]}>Manage Buttons</Text>
        <Text style={[styles.subtitle, { fontSize: fs.sm }]}>
          Turn buttons on or off. Delete custom buttons you no longer need.
        </Text>
      </View>

      <FlatList
        data={[]}
        renderItem={null}
        ListHeaderComponent={
          <View style={styles.body}>
            {/* Built-in buttons */}
            <Text style={[styles.sectionTitle, { fontSize: fs.lg }]}>Built-in Buttons</Text>
            <Text style={[styles.sectionDesc, { fontSize: fs.sm }]}>
              Toggle a button off to hide it from the home screen.
            </Text>
            {BUILT_IN_BUTTONS.map(item => (
              <View key={item.id}>{renderBuiltIn({ item })}</View>
            ))}

            {hiddenButtons.length > 0 && (
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={resetAll}
                accessibilityRole="button"
                accessibilityLabel="Show all hidden buttons"
              >
                <Text style={[styles.resetBtnTxt, { fontSize: fs.md }]}>
                  🔄 Show All Hidden Buttons
                </Text>
              </TouchableOpacity>
            )}

            {/* Custom buttons */}
            {customButtons.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { fontSize: fs.lg, marginTop: SPACING.xl }]}>
                  My Custom Buttons
                </Text>
                <Text style={[styles.sectionDesc, { fontSize: fs.sm }]}>
                  Delete custom buttons you no longer need.
                </Text>
                {customButtons.map(item => (
                  <View key={item.id}>{renderCustom({ item })}</View>
                ))}
              </>
            )}

            <View style={{ height: SPACING.xxl }} />
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SPACING.lg, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  backTxt: { color: COLORS.primary, fontWeight: "700", marginBottom: SPACING.sm },
  title: { fontWeight: "800", color: COLORS.text, marginBottom: SPACING.xs },
  subtitle: { color: COLORS.textSecondary, lineHeight: 22 },
  body: { padding: SPACING.lg },
  sectionTitle: { fontWeight: "800", color: COLORS.text, marginBottom: SPACING.xs },
  sectionDesc: { color: COLORS.textSecondary, marginBottom: SPACING.md, lineHeight: 22 },
  row: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, flexDirection: "row", alignItems: "center" },
  rowText: { flex: 1 },
  rowTitle: { fontWeight: "700", color: COLORS.text },
  rowDesc: { color: COLORS.textSecondary, marginTop: 2 },
  deleteBtn: { padding: SPACING.sm },
  resetBtn: { backgroundColor: COLORS.warningLight, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: "center", marginTop: SPACING.md, borderWidth: 2, borderColor: COLORS.warning },
  resetBtnTxt: { color: COLORS.warning, fontWeight: "700" },
});
