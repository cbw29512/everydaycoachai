import { authenticatedFetch } from "./identity";
import {
  askWithBYOK,
  clearBYOKKey,
  getBYOKKey,
  getBYOKMetadata,
  isBYOKEnabled,
  saveBYOKKey,
  validateBYOKKey,
} from "./byok";

const API_URL = "https://everyday-ai-coach-api.onrender.com";
const SUPPORTED_IMAGES = new Set(["image/jpeg", "image/png", "image/webp"]);

export {
  clearBYOKKey,
  getBYOKKey,
  getBYOKMetadata,
  isBYOKEnabled,
  saveBYOKKey,
  validateBYOKKey,
};

function normalizePhoto(photo) {
  if (!photo?.base64) return null;
  if (photo.base64.length > 5_000_000) {
    throw new Error("That photo is too large. Please choose a smaller image.");
  }
  const imageType = SUPPORTED_IMAGES.has(photo.mimeType)
    ? photo.mimeType
    : "image/jpeg";
  return { imageBase64: photo.base64, imageType };
}

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;

  if (data.error === "no_credits") {
    const error = new Error("No credits remain.");
    error.type = "limit";
    throw error;
  }
  if (data.error === "invalid_session") {
    throw new Error("The secure app session expired. Please try again.");
  }
  throw new Error("The service is temporarily unavailable.");
}

export async function askAI(button, values, photo) {
  if (await isBYOKEnabled()) {
    const { provider, key } = await getBYOKKey();
    if (provider && key) {
      return askWithBYOK(button, values, photo, provider, key);
    }
  }

  const normalizedPhoto = normalizePhoto(photo);
  const body = {
    buttonId: String(button?.id || ""),
    buttonTitle: String(button?.title || "Everyday help"),
    fields: Array.isArray(button?.fields) ? button.fields.slice(0, 20) : [],
    values: values && typeof values === "object" ? values : {},
    ...(normalizedPhoto || {}),
  };

  const response = await authenticatedFetch(API_URL, "/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parseResponse(response);
}

export async function checkUsage() {
  try {
    if (await isBYOKEnabled()) {
      return {
        usage: 0,
        limit: 999_999,
        remaining: 999_999,
        credits: 999_999,
        tier: "byok",
      };
    }
    const response = await authenticatedFetch(API_URL, "/usage");
    const data = await parseResponse(response);
    const credits = Number.isSafeInteger(data.credits) ? data.credits : 0;
    return {
      usage: 0,
      limit: credits,
      remaining: credits,
      credits,
      tier: data.tier || "basic",
    };
  } catch {
    return {
      usage: 0,
      limit: 0,
      remaining: 0,
      credits: 0,
      tier: "offline",
    };
  }
}
