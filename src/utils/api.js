import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import * as Application from "expo-application";
import * as SecureStore from "expo-secure-store";

const API_URL = "https://everyday-ai-coach-api.onrender.com";
const API_SECRET = "f9e5e5d26896b0c84a9c6c000e5809f85fba97dd2d26836c1899986e88291e3a";

// BYOK key storage
export async function saveBYOKKey(provider, key) {
  try {
    await SecureStore.setItemAsync("byok_provider", provider);
    await SecureStore.setItemAsync("byok_key", key);
    await AsyncStorage.setItem("user_tier", "byok");
  } catch {}
}

export async function getBYOKKey() {
  try {
    const provider = await SecureStore.getItemAsync("byok_provider");
    const key = await SecureStore.getItemAsync("byok_key");
    return { provider, key };
  } catch {
    return { provider: null, key: null };
  }
}

export async function clearBYOKKey() {
  try {
    await SecureStore.deleteItemAsync("byok_provider");
    await SecureStore.deleteItemAsync("byok_key");
    await AsyncStorage.setItem("user_tier", "basic");
  } catch {}
}

export async function isBYOKEnabled() {
  try {
    const tier = await AsyncStorage.getItem("user_tier");
    if (tier !== "byok") return false;
    const { key } = await getBYOKKey();
    return !!key;
  } catch {
    return false;
  }
}

// Validate a key by making a tiny test call
export async function validateBYOKKey(provider, key) {
  try {
    if (provider === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5",
          max_tokens: 10,
          messages: [{ role: "user", content: "Hi" }],
        }),
      });
      return res.status !== 401;
    } else if (provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + key,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          max_tokens: 10,
          messages: [{ role: "user", content: "Hi" }],
        }),
      });
      return res.status !== 401;
    }
    return false;
  } catch {
    return false;
  }
}

async function getDeviceId() {
  try {
    let deviceId = await AsyncStorage.getItem("device_id");
    if (!deviceId) {
      deviceId = Platform.OS === "ios"
        ? Application.iosIdForVendor || "device-" + Date.now()
        : Application.androidId || "device-" + Date.now();
      await AsyncStorage.setItem("device_id", deviceId);
    }
    return deviceId;
  } catch {
    return "device-" + Date.now();
  }
}

async function getTier() {
  try {
    const tier = await AsyncStorage.getItem("user_tier");
    return tier || "basic";
  } catch {
    return "basic";
  }
}

// Call AI directly using BYOK key
async function askAI_BYOK(button, values, photo, provider, key) {
  const prompt = buildClientPrompt(button, values, !!photo);

  if (provider === "anthropic") {
    const content = photo ? [
      { type: "image", source: { type: "base64", media_type: photo.mimeType || "image/jpeg", data: photo.base64 } },
      { type: "text", text: prompt }
    ] : prompt;

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5",
        max_tokens: 1500,
        messages: [{ role: "user", content }],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw { type: "error", message: data.error?.message || "API error" };
    return { answer: data.content[0]?.text || "No response", remaining: null, byok: true };

  } else if (provider === "openai") {
    const messages = photo ? [
      { role: "user", content: [
        { type: "image_url", image_url: { url: "data:" + (photo.mimeType || "image/jpeg") + ";base64," + photo.base64 } },
        { type: "text", text: prompt }
      ]}
    ] : [{ role: "user", content: prompt }];

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + key,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        max_tokens: 1500,
        messages,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw { type: "error", message: data.error?.message || "API error" };
    return { answer: data.choices[0]?.message?.content || "No response", remaining: null, byok: true };
  }

  throw { type: "error", message: "Unknown provider" };
}

// Simple client-side prompt builder for BYOK
function buildClientPrompt(button, values, hasImage) {
  const fieldSummary = (button.fields || [])
    .map(f => f.label + ": " + ((values[f.key] || "").trim() || "not provided"))
    .join("\n");

  return "You are a warm, patient AI coach helping older adults with everyday tasks. " +
    "Use plain simple English. Short sentences. No jargon. Be specific and practical. " +
    "Use real numbers, real steps, real examples. Never be vague. " +
    (hasImage ? "The user has provided a photo. Analyze it carefully. " : "") +
    "Help with: " + button.title + "\n" + fieldSummary + "\n\n" +
    "Give a specific, practical, step-by-step response formatted clearly with sections. " +
    "End with a SAFETY TIP for adults 50+ from AARP, CDC, NIH, or Mayo Clinic.";
}

// Main askAI function — routes to BYOK or backend
export async function askAI(button, values, photo) {
  const byok = await isBYOKEnabled();

  if (byok) {
    const { provider, key } = await getBYOKKey();
    if (provider && key) {
      return await askAI_BYOK(button, values, photo, provider, key);
    }
  }

  // Fall through to backend (credit system)
  const deviceId = await getDeviceId();
  const tier = await getTier();

  const body = {
    buttonId: button.id,
    buttonTitle: button.title,
    fields: button.fields,
    values,
  };

  if (photo && photo.base64) {
    body.imageBase64 = photo.base64;
    body.imageType = photo.mimeType || "image/jpeg";
  }

  const response = await fetch(API_URL + "/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-device-id": deviceId,
      "x-tier": tier,
      "x-api-secret": API_SECRET,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok) {
    if (data.error === "daily_limit_reached") throw { type: "limit", message: data.message };
    if (data.error === "premium_required") throw { type: "premium_required", message: data.message };
    throw { type: "error", message: data.message || "Something went wrong." };
  }

  return data;
}

export async function checkUsage() {
  try {
    const byok = await isBYOKEnabled();
    if (byok) return { usage: 0, limit: 999999, remaining: 999999, tier: "byok" };

    const deviceId = await getDeviceId();
    const tier = await getTier();
    const response = await fetch(API_URL + "/usage", {
      headers: {
        "x-device-id": deviceId,
        "x-tier": tier,
        "x-api-secret": API_SECRET,
      },
    });
    return await response.json();
  } catch {
    return { usage: 0, limit: 50, remaining: 50, tier: "basic" };
  }
}
