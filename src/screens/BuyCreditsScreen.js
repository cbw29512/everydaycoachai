import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as InAppPurchases from "expo-in-app-purchases";
import { COLORS, FONT_SIZES, SPACING, RADIUS, SHADOWS } from "../config/theme";

const PRODUCTS = [
  { id: "com.everydayaicoach.app.starter",  emoji: "🌱", name: "Starter Pack",  credits: 50,   price: "$2.99",  desc: "50 AI requests. Great for trying it out.", badge: null },
  { id: "com.everydayaicoach.app.standard", emoji: "⭐", name: "Standard Pack", credits: 200,  price: "$7.99",  desc: "200 AI requests. Best for regular use.",   badge: "Most Popular" },
  { id: "com.everydayaicoach.app.premium",  emoji: "📷", name: "Premium Pack",  credits: 500,  price: "$14.99", desc: "500 requests + photo features included.",  badge: null },
  { id: "com.everydayaicoach.app.family",   emoji: "👨‍👩‍👧", name: "Family Pack",  credits: 1000, price: "$24.99", desc: "1000 requests. Share with the whole family.", badge: "Best Value" },
  { id: "com.everydayaicoach.app.byok",     emoji: "🔑", name: "Bring Your Own Key", credits: null, price: "$4.99", desc: "One-time purchase. Use your own AI account for unlimited access.", badge: "One-Time" },
];

export default function BuyCreditsScreen({ navigation, settings }) {
  const fs = FONT_SIZES[settings?.fontSize || "large"];
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(null);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    setupIAP();
    return () => { InAppPurchases.disconnectAsync().catch(() => {}); };
  }, []);

  async function setupIAP() {
    try {
      await InAppPurchases.connectAsync();
      const { responseCode, results } = await InAppPurchases.getProductsAsync(PRODUCTS.map(p => p.id));
      if (responseCode === InAppPurchases.IAPResponseCode.OK) {
        setProducts(results);
      }
      InAppPurchases.setPurchaseListener(({ responseCode, results, errorCode }) => {
        setPurchasing(null);
        if (responseCode === InAppPurchases.IAPResponseCode.OK) {
          results.forEach(async purchase => {
            if (!purchase.acknowledged) {
              await InAppPurchases.finishTransactionAsync(purchase, true);
            }
          });
          Alert.alert("Purchase Successful!", "Your credits have been added. Thank you!", [{ text: "Great!" }]);
          navigation.goBack();
        } else if (responseCode === InAppPurchases.IAPResponseCode.USER_CANCELED) {
          // Silent — user cancelled
        } else {
          Alert.alert("Purchase Failed", "Something went wrong. Please try again.", [{ text: "OK" }]);
        }
      });
    } catch (err) {
      Alert.alert("Store Unavailable", "Could not connect to the App Store. Please check your connection and try again.", [{ text: "OK" }]);
    } finally {
      setLoading(false);
    }
  }

  async function handlePurchase(productId) {
    try {
      setPurchasing(productId);
      await InAppPurchases.purchaseItemAsync(productId);
    } catch (err) {
      setPurchasing(null);
      Alert.alert("Purchase Failed", "Something went wrong. Please try again.", [{ text: "OK" }]);
    }
  }

  async function handleRestore() {
    try {
      setLoading(true);
      await InAppPurchases.getPurchaseHistoryAsync();
      Alert.alert("Restored", "Your purchases have been restored.", [{ text: "OK" }]);
    } catch {
      Alert.alert("Restore Failed", "Could not restore purchases. Please try again.", [{ text: "OK" }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        <View style={s.hdr}>
          <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
            <Text style={[s.backTxt, { fontSize: fs.md }]}>← Back</Text>
          </TouchableOpacity>
          <Text style={[s.hTitle, { fontSize: fs.xl }]}>Buy Credits</Text>
          <Text style={[s.hSub, { fontSize: fs.sm }]}>Credits never expire. Use them at your own pace.</Text>
        </View>

        {loading ? (
          <View style={s.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={[s.loadingTxt, { fontSize: fs.md }]}>Loading prices...</Text>
          </View>
        ) : (
          <View>
            {PRODUCTS.map(product => (
              <View key={product.id} style={[s.card, SHADOWS.sm, product.badge === "Most Popular" && s.cardFeatured]}>
                {product.badge && (
                  <View style={[s.badge, product.badge === "Most Popular" && s.badgePrimary, product.badge === "Best Value" && s.badgeGreen, product.badge === "One-Time" && s.badgeGold]}>
                    <Text style={[s.badgeTxt, { fontSize: fs.xs }]}>{product.badge}</Text>
                  </View>
                )}
                <View style={s.cardTop}>
                  <Text style={s.cardEmoji}>{product.emoji}</Text>
                  <View style={s.cardInfo}>
                    <Text style={[s.cardName, { fontSize: fs.lg }]}>{product.name}</Text>
                    {product.credits && (
                      <Text style={[s.cardCredits, { fontSize: fs.md }]}>{product.credits} credits</Text>
                    )}
                    <Text style={[s.cardDesc, { fontSize: fs.sm }]}>{product.desc}</Text>
                  </View>
                  <Text style={[s.cardPrice, { fontSize: fs.lg }]}>{product.price}</Text>
                </View>
                <TouchableOpacity
                  style={[s.buyBtn, { backgroundColor: product.badge === "Most Popular" ? COLORS.primary : COLORS.surface }, purchasing === product.id && { opacity: 0.7 }]}
                  onPress={() => handlePurchase(product.id)}
                  disabled={!!purchasing}
                >
                  {purchasing === product.id ? (
                    <ActivityIndicator color={product.badge === "Most Popular" ? "#FFF" : COLORS.primary} size="small" />
                  ) : (
                    <Text style={[s.buyBtnTxt, { fontSize: fs.md, color: product.badge === "Most Popular" ? "#FFF" : COLORS.primary }]}>
                      Buy for {product.price}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            ))}

            <TouchableOpacity style={s.restoreBtn} onPress={handleRestore}>
              <Text style={[s.restoreTxt, { fontSize: fs.sm }]}>Restore Previous Purchases</Text>
            </TouchableOpacity>

            <Text style={[s.disclaimer, { fontSize: fs.xs }]}>
              Payment will be charged to your Apple ID account. Credits never expire. All purchases are final. For refunds, visit reportaproblem.apple.com.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  hdr: { marginBottom: SPACING.lg },
  backBtn: { marginBottom: SPACING.md },
  backTxt: { color: COLORS.primary, fontWeight: "700" },
  hTitle: { fontWeight: "800", color: COLORS.text },
  hSub: { color: COLORS.textSecondary, marginTop: 4 },
  loadingBox: { alignItems: "center", padding: SPACING.xxl },
  loadingTxt: { color: COLORS.textSecondary, marginTop: SPACING.md },
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md, borderWidth: 2, borderColor: COLORS.border },
  cardFeatured: { borderColor: COLORS.primary, borderWidth: 2 },
  badge: { alignSelf: "flex-start", borderRadius: RADIUS.sm, paddingHorizontal: SPACING.sm, paddingVertical: 2, marginBottom: SPACING.sm },
  badgePrimary: { backgroundColor: COLORS.primary },
  badgeGreen: { backgroundColor: COLORS.success },
  badgeGold: { backgroundColor: "#D97706" },
  badgeTxt: { color: "#FFF", fontWeight: "700" },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: SPACING.md, marginBottom: SPACING.md },
  cardEmoji: { fontSize: 36 },
  cardInfo: { flex: 1 },
  cardName: { fontWeight: "800", color: COLORS.text },
  cardCredits: { color: COLORS.primary, fontWeight: "700", marginTop: 2 },
  cardDesc: { color: COLORS.textSecondary, marginTop: 4, lineHeight: 20 },
  cardPrice: { fontWeight: "800", color: COLORS.text },
  buyBtn: { borderRadius: RADIUS.md, padding: SPACING.md, alignItems: "center", minHeight: 52, justifyContent: "center", borderWidth: 2, borderColor: COLORS.primary },
  buyBtnTxt: { fontWeight: "700" },
  restoreBtn: { padding: SPACING.md, alignItems: "center", marginTop: SPACING.sm },
  restoreTxt: { color: COLORS.primary, fontWeight: "600" },
  disclaimer: { color: COLORS.textLight, textAlign: "center", lineHeight: 18, marginTop: SPACING.md, paddingHorizontal: SPACING.md },
});
