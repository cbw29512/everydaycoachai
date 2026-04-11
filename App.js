import React, { useState, useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import HomeScreen from "./src/screens/HomeScreen";
import FlowScreen from "./src/screens/FlowScreen";
import CreateButtonScreen from "./src/screens/CreateButtonScreen";
import FavoritesScreen from "./src/screens/FavoritesScreen";
import SavedScreen from "./src/screens/SavedScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import PINScreen from "./src/screens/PINScreen";
import ManageButtonsScreen from "./src/screens/ManageButtonsScreen";
import BuyCreditsScreen from "./src/screens/BuyCreditsScreen";
import { loadSettings, saveSettings } from "./src/utils/storage";
import { COLORS, FONT_SIZES } from "./src/config/theme";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function HomeStack({ settings }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeMain">{p => <HomeScreen {...p} settings={settings} />}</Stack.Screen>
      <Stack.Screen name="Flow">{p => <FlowScreen {...p} settings={settings} />}</Stack.Screen>
      <Stack.Screen name="CreateButton">{p => <CreateButtonScreen {...p} settings={settings} />}</Stack.Screen>
    </Stack.Navigator>
  );
}

function SettingsStack({ settings, onSettingsChange }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SettingsMain">
        {p => <SettingsScreen {...p} settings={settings} onSettingsChange={onSettingsChange} />}
      </Stack.Screen>
      <Stack.Screen name="PINScreen">
        {p => <PINScreen {...p} settings={settings} />}
      </Stack.Screen>
      <Stack.Screen name="BuyCredits">
        {p => <BuyCreditsScreen {...p} settings={settings} />}
      </Stack.Screen>
      <Stack.Screen name="ManageButtons">
        {p => <ManageButtonsScreen {...p} settings={settings} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

export default function App() {
  const [settings, setSettings] = useState({ fontSize: "large", familyMode: false });

  useEffect(() => {
    loadSettings().then(s => {
      setSettings({
        fontSize: s.fontSize || "large",
        familyMode: s.familyMode === true,
      });
    });
  }, []);

  async function handleSettingsChange(newSettings) {
    const safe = {
      fontSize: newSettings.fontSize || "large",
      familyMode: newSettings.familyMode === true,
    };
    setSettings(safe);
    await saveSettings(safe);
  }

  const fs = FONT_SIZES[settings.fontSize] || FONT_SIZES.large;

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
              backgroundColor: COLORS.surface,
              borderTopColor: COLORS.border,
              borderTopWidth: 1,
              paddingBottom: 8,
              paddingTop: 6,
              height: 70,
            },
            tabBarLabelStyle: { fontSize: fs.xs, fontWeight: "700" },
            tabBarActiveTintColor: COLORS.primary,
            tabBarInactiveTintColor: COLORS.textLight,
          }}
        >
          <Tab.Screen
            name="Home"
            options={{ tabBarLabel: "Home", tabBarIcon: () => <Text style={{ fontSize: 24 }}>🏠</Text> }}
          >
            {p => <HomeStack {...p} settings={settings} />}
          </Tab.Screen>
          <Tab.Screen
            name="Favorites"
            options={{ tabBarLabel: "Favorites", tabBarIcon: () => <Text style={{ fontSize: 24 }}>⭐</Text> }}
          >
            {p => <FavoritesScreen {...p} settings={settings} />}
          </Tab.Screen>
          <Tab.Screen
            name="Saved"
            options={{ tabBarLabel: "Saved", tabBarIcon: () => <Text style={{ fontSize: 24 }}>💾</Text> }}
          >
            {p => <SavedScreen {...p} settings={settings} />}
          </Tab.Screen>
          <Tab.Screen
            name="Settings"
            options={{ tabBarLabel: "Settings", tabBarIcon: () => <Text style={{ fontSize: 24 }}>⚙️</Text> }}
          >
            {p => <SettingsStack {...p} settings={settings} onSettingsChange={handleSettingsChange} />}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
