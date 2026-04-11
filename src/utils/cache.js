import AsyncStorage from "@react-native-async-storage/async-storage";

// Cache duration in milliseconds for each button type
const CACHE_DURATIONS = {
  cook:      30 * 24 * 60 * 60 * 1000, // 30 days
  groceries: 14 * 24 * 60 * 60 * 1000, // 14 days
  day:        1 * 24 * 60 * 60 * 1000, // 1 day
  trip:      60 * 24 * 60 * 60 * 1000, // 60 days
  hobbies:   60 * 24 * 60 * 60 * 1000, // 60 days
  thankyou:  30 * 24 * 60 * 60 * 1000, // 30 days
  email:     30 * 24 * 60 * 60 * 1000, // 30 days
  letter:     7 * 24 * 60 * 60 * 1000, // 7 days
  reminders:  7 * 24 * 60 * 60 * 1000, // 7 days
  plant:     60 * 24 * 60 * 60 * 1000, // 60 days
  bird:      60 * 24 * 60 * 60 * 1000, // 60 days
  medicine:  0, // NEVER cached
};

// Never cache these buttons — always fresh
const NEVER_CACHE = ["medicine"];

// Max recent history per button
const MAX_HISTORY = 5;

function getCacheKey(buttonId, values) {
  const valStr = JSON.stringify(values || {});
  return `cache:${buttonId}:${valStr}`;
}

function getHistoryKey(buttonId) {
  return `history:${buttonId}`;
}

export function shouldCache(buttonId) {
  return !NEVER_CACHE.includes(buttonId);
}

export async function getCached(buttonId, values) {
  if (!shouldCache(buttonId)) return null;
  try {
    const key = getCacheKey(buttonId, values);
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    const duration = CACHE_DURATIONS[buttonId] || 7 * 24 * 60 * 60 * 1000;
    const age = Date.now() - entry.savedAt;
    if (age > duration) {
      await AsyncStorage.removeItem(key);
      return null;
    }
    return entry;
  } catch {
    return null;
  }
}

export async function saveToCache(buttonId, values, answer) {
  if (!shouldCache(buttonId)) return;
  try {
    const key = getCacheKey(buttonId, values);
    const entry = {
      buttonId,
      values,
      answer,
      savedAt: Date.now(),
    };
    await AsyncStorage.setItem(key, JSON.stringify(entry));
    await addToHistory(buttonId, values, answer);
  } catch {}
}

async function addToHistory(buttonId, values, answer) {
  try {
    const key = getHistoryKey(buttonId);
    const raw = await AsyncStorage.getItem(key);
    const history = raw ? JSON.parse(raw) : [];
    const entry = {
      id: Date.now().toString(),
      values,
      answer,
      savedAt: Date.now(),
      label: buildHistoryLabel(buttonId, values),
    };
    const updated = [entry, ...history].slice(0, MAX_HISTORY);
    await AsyncStorage.setItem(key, JSON.stringify(updated));
  } catch {}
}

export async function getHistory(buttonId) {
  if (!shouldCache(buttonId)) return [];
  try {
    const key = getHistoryKey(buttonId);
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function clearHistory(buttonId) {
  try {
    await AsyncStorage.removeItem(getHistoryKey(buttonId));
  } catch {}
}

export async function clearAllCache() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter(k => k.startsWith("cache:") || k.startsWith("history:"));
    await AsyncStorage.multiRemove(cacheKeys);
  } catch {}
}

function buildHistoryLabel(buttonId, values) {
  switch (buttonId) {
    case "cook":
      return `Meal with: ${truncate(values.ingredients)}`;
    case "groceries":
      return `List for: ${truncate(values.meal)}`;
    case "trip":
      return `Trip to: ${truncate(values.destination)}`;
    case "email":
      return `Email to: ${truncate(values.person)}`;
    case "letter":
      return `Letter: ${truncate(values.question)}`;
    case "hobbies":
      return `Hobbies: ${truncate(values.interests)}`;
    case "thankyou":
      return `Thank you to: ${truncate(values.person)}`;
    case "reminders":
      return `Reminder: ${truncate(values.task)}`;
    case "day":
      return `Day plan: ${truncate(values.tasks)}`;
    case "plant":
      return "Plant photo identification";
    case "bird":
      return "Bird photo identification";
    default:
      return `${buttonId} — ${new Date().toLocaleDateString()}`;
  }
}

function truncate(str, len = 30) {
  if (!str) return "unknown";
  return str.length > len ? str.slice(0, len) + "..." : str;
}
