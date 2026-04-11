import React, { useState, useEffect, useCallback } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet, StatusBar, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BUILT_IN_BUTTONS } from "../config/buttonConfig";
import { COLORS, FONT_SIZES, SPACING, RADIUS, SHADOWS } from "../config/theme";
import { loadCustomButtons, loadFavorites, toggleFavorite, loadSettings } from "../utils/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";

const BUTTON_HEIGHT = 150;
const HIDDEN_BUTTONS_KEY = "eaic_hidden_buttons";

export default function HomeScreen({ navigation, settings }) {
  const [customButtons, setCustomButtons] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [hiddenButtons, setHiddenButtons] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const fs = FONT_SIZES[settings?.fontSize || "large"];

  useEffect(() => {
    const u = navigation.addListener("focus", loadData);
    loadData();
    return u;
  }, [navigation]);

  async function loadData() {
    const [custom, favs, hidden] = await Promise.all([
      loadCustomButtons(),
      loadFavorites(),
      loadHiddenButtons(),
    ]);
    setCustomButtons(custom);
    setFavorites(favs);
    setHiddenButtons(hidden);
  }

  async function loadHiddenButtons() {
    try {
      const raw = await AsyncStorage.getItem(HIDDEN_BUTTONS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  async function hideButton(buttonId) {
    const updated = [...hiddenButtons, buttonId];
    setHiddenButtons(updated);
    try { await AsyncStorage.setItem(HIDDEN_BUTTONS_KEY, JSON.stringify(updated)); } catch {}
  }

  async function resetAllButtons() {
    Alert.alert(
      "Show All Buttons Again?",
      "This will bring back all the original buttons you have hidden.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Reset", onPress: async () => {
          setHiddenButtons([]);
          try { await AsyncStorage.removeItem(HIDDEN_BUTTONS_KEY); } catch {}
        }},
      ]
    );
  }

  async function handleFavorite(id) {
    setFavorites(await toggleFavorite(id));
  }

  const allButtons = [
    ...BUILT_IN_BUTTONS.filter(b => !hiddenButtons.includes(b.id)),
    ...customButtons,
  ];

  const renderButton = useCallback(({ item }) => {
    const isFav = favorites.includes(item.id);
    const bg = item.color || COLORS.buttonColors.custom;
    const isBuiltIn = BUILT_IN_BUTTONS.some(b => b.id === item.id);

    return (
      <View style={styles.bWrap}>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: bg }, SHADOWS.md]}
          onPress={() => {
            if (editMode) return;
            navigation.navigate("Flow", { button: item });
          }}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}. ${item.description}`}
          activeOpacity={0.85}
        >
          {/* Top row: emoji + star/hide */}
          <View style={styles.topRow}>
            <Text style={styles.btnEmoji}>{item.emoji || "⭐"}</Text>
            {editMode ? (
              <TouchableOpacity
                onPress={() => {
                  Alert.alert(
                    "Hide this button?",
                    `"${item.title}" will be hidden. You can bring it back anytime from Settings.`,
                    [
                      { text: "Cancel", style: "cancel" },
                      { text: "Hide", onPress: () => hideButton(item.id) },
                    ]
                  );
                }}
                style={styles.hideBtn}
                accessibilityRole="button"
                accessibilityLabel={`Hide ${item.title}`}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={{ fontSize: 20 }}>✕</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() => handleFavorite(item.id)}
                style={styles.starBtn}
                accessibilityRole="button"
                accessibilityLabel={isFav ? `Remove ${item.title} from favorites` : `Add ${item.title} to favorites`}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={{ fontSize: 20, color: "#FFF" }}>{isFav ? "⭐" : "☆"}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Bottom: title + description */}
          <View>
            <Text style={[styles.bTitle, { fontSize: fs.buttonLabel }]} numberOfLines={2}>{item.title}</Text>
            <Text style={[styles.bDesc, { fontSize: fs.buttonDesc }]} numberOfLines={2}>{item.description}</Text>
          </View>
        </TouchableOpacity>
      </View>
    );
  }, [favorites, fs, navigation, editMode, hiddenButtons]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.hTitle, { fontSize: fs.xl }]}>Everyday AI Coach</Text>
          <Text style={[styles.hSub, { fontSize: fs.sm }]}>
            {editMode ? "Tap X to hide a button" : "Tap a button to get started"}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.editBtn, editMode && { backgroundColor: COLORS.primary }]}
          onPress={() => setEditMode(!editMode)}
          accessibilityRole="button"
          accessibilityLabel={editMode ? "Done editing" : "Edit buttons"}
        >
          <Text style={[styles.editBtnTxt, { fontSize: fs.sm }, editMode && { color: "#FFF" }]}>
            {editMode ? "Done" : "Edit"}
          </Text>
        </TouchableOpacity>
      </View>

      {settings?.familyMode === true && (
        <View style={styles.famBanner}>
          <Text style={[{ color: COLORS.primaryDark, fontWeight: "600" }, { fontSize: fs.sm }]}>
            👨‍👩‍👧 Family Setup Mode is ON
          </Text>
        </View>
      )}

      {editMode && hiddenButtons.length > 0 && (
        <TouchableOpacity
          style={styles.resetBtn}
          onPress={resetAllButtons}
          accessibilityRole="button"
          accessibilityLabel="Show all hidden buttons again"
        >
          <Text style={[styles.resetBtnTxt, { fontSize: fs.sm }]}>
            🔄 Show All Hidden Buttons ({hiddenButtons.length} hidden)
          </Text>
        </TouchableOpacity>
      )}

      <FlatList
        data={allButtons}
        renderItem={renderButton}
        keyExtractor={i => i.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={
          <TouchableOpacity
            style={[styles.addBtn, SHADOWS.sm]}
            onPress={() => navigation.navigate("CreateButton")}
            accessibilityRole="button"
            accessibilityLabel="Create my own button"
          >
            <Text style={[styles.addBtnText, { fontSize: fs.md }]}>➕  Create My Own Button</Text>
          </TouchableOpacity>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.sm, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  hTitle: { fontWeight: "800", color: COLORS.text, letterSpacing: -0.5 },
  hSub: { color: COLORS.textSecondary, marginTop: 2 },
  editBtn: { backgroundColor: COLORS.surface, borderRadius: RADIUS.full, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderWidth: 2, borderColor: COLORS.border },
  editBtnTxt: { fontWeight: "700", color: COLORS.text },
  famBanner: { backgroundColor: COLORS.primaryLight, marginHorizontal: SPACING.lg, marginBottom: SPACING.sm, padding: SPACING.sm, borderRadius: RADIUS.md, borderLeftWidth: 4, borderLeftColor: COLORS.primary },
  resetBtn: { backgroundColor: COLORS.warningLight, marginHorizontal: SPACING.lg, marginBottom: SPACING.sm, padding: SPACING.sm, borderRadius: RADIUS.md, borderLeftWidth: 4, borderLeftColor: COLORS.warning, alignItems: "center" },
  resetBtnTxt: { color: COLORS.warning, fontWeight: "700" },
  grid: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.xxl },
  row: { justifyContent: "space-between", marginBottom: SPACING.md },
  bWrap: { width: "48%" },
  btn: { height: BUTTON_HEIGHT, borderRadius: RADIUS.lg, padding: SPACING.md, justifyContent: "space-between", overflow: "hidden" },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  btnEmoji: { fontSize: 32 },
  starBtn: { padding: 4 },
  hideBtn: { backgroundColor: "rgba(255,255,255,0.3)", borderRadius: RADIUS.full, width: 28, height: 28, alignItems: "center", justifyContent: "center" },
  bTitle: { color: "#FFF", fontWeight: "800", lineHeight: 22 },
  bDesc: { color: "rgba(255,255,255,0.85)", marginTop: 2, lineHeight: 18 },
  addBtn: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg, marginTop: SPACING.sm, marginHorizontal: 2, alignItems: "center", borderWidth: 2, borderColor: COLORS.border, borderStyle: "dashed" },
  addBtnText: { color: COLORS.text, fontWeight: "700" },
});
