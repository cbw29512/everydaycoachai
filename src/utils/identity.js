import * as SecureStore from "expo-secure-store";

const DEVICE_ID_KEY = "eaic_device_id_v2";
const CLIENT_NONCE_KEY = "eaic_client_nonce_v2";
const SESSION_REFRESH_MARGIN_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;

let cachedSession = null;

function randomHex(byteCount) {
  const values = new Uint8Array(byteCount);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(values);
  } else {
    for (let index = 0; index < values.length; index += 1) {
      values[index] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(values, (value) => value.toString(16).padStart(2, "0")).join("");
}

async function getOrCreateSecureValue(key, factory) {
  const existing = await SecureStore.getItemAsync(key);
  if (existing) return existing;
  const created = factory();
  await SecureStore.setItemAsync(key, created, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return created;
}

export async function getInstallIdentity() {
  const [deviceId, clientNonce] = await Promise.all([
    getOrCreateSecureValue(DEVICE_ID_KEY, () => `device-${randomHex(16)}`),
    getOrCreateSecureValue(CLIENT_NONCE_KEY, () => randomHex(32)),
  ]);
  return { deviceId, clientNonce };
}

async function fetchWithTimeout(url, options) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

export async function getSession(API_URL, forceRefresh = false) {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedSession?.token &&
    cachedSession.expiresAt - SESSION_REFRESH_MARGIN_MS > now
  ) {
    return cachedSession;
  }

  const identity = await getInstallIdentity();
  const response = await fetchWithTimeout(`${API_URL}/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(identity),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || typeof data.token !== "string") {
    throw new Error("Could not establish a secure app session.");
  }

  const expiresIn = Number.isFinite(data.expiresIn) ? data.expiresIn : 900;
  cachedSession = {
    token: data.token,
    deviceId: identity.deviceId,
    expiresAt: now + expiresIn * 1000,
  };
  return cachedSession;
}

export async function authenticatedFetch(API_URL, path, options = {}) {
  let session = await getSession(API_URL);
  const makeRequest = () => fetchWithTimeout(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${session.token}`,
      "x-device-id": session.deviceId,
    },
  });

  let response = await makeRequest();
  if (response.status === 401) {
    session = await getSession(API_URL, true);
    response = await makeRequest();
  }
  return response;
}
