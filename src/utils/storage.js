import AsyncStorage from "@react-native-async-storage/async-storage";
const KEYS = { CUSTOM_BUTTONS:"eaic_custom_buttons", SAVED_RESULTS:"eaic_saved_results", FAVORITES:"eaic_favorites", SETTINGS:"eaic_settings" };
export async function loadCustomButtons() { try { const r=await AsyncStorage.getItem(KEYS.CUSTOM_BUTTONS); return r?JSON.parse(r):[]; } catch{return[];} }
export async function saveCustomButtons(b) { try{await AsyncStorage.setItem(KEYS.CUSTOM_BUTTONS,JSON.stringify(b));}catch{} }
export async function addCustomButton(button) { const c=await loadCustomButtons(); const u=[button,...c]; await saveCustomButtons(u); return u; }
export async function deleteCustomButton(id) { const c=await loadCustomButtons(); const u=c.filter(b=>b.id!==id); await saveCustomButtons(u); return u; }
export async function loadSavedResults() { try{const r=await AsyncStorage.getItem(KEYS.SAVED_RESULTS); return r?JSON.parse(r):[];}catch{return[];} }
export async function saveResult(result) { try{ const c=await loadSavedResults(); const u=[result,...c].slice(0,50); await AsyncStorage.setItem(KEYS.SAVED_RESULTS,JSON.stringify(u)); return u; }catch{return[];} }
export async function deleteSavedResult(id) { const c=await loadSavedResults(); const u=c.filter(r=>r.id!==id); try{await AsyncStorage.setItem(KEYS.SAVED_RESULTS,JSON.stringify(u));}catch{} return u; }
export async function loadFavorites() { try{const r=await AsyncStorage.getItem(KEYS.FAVORITES); return r?JSON.parse(r):[];}catch{return[];} }
export async function toggleFavorite(buttonId) { const c=await loadFavorites(); const u=c.includes(buttonId)?c.filter(id=>id!==buttonId):[...c,buttonId]; try{await AsyncStorage.setItem(KEYS.FAVORITES,JSON.stringify(u));}catch{} return u; }
export async function loadSettings() { try{const r=await AsyncStorage.getItem(KEYS.SETTINGS); return r?JSON.parse(r):{fontSize:"large",familyMode:false};}catch{return{fontSize:"large",familyMode:false};} }
export async function saveSettings(s) { try{await AsyncStorage.setItem(KEYS.SETTINGS,JSON.stringify(s));}catch{} }