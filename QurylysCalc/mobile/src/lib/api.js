import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";

const TOKEN_KEY = "qc_token";
let memToken = null;

function resolveBase() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  if (host && !host.endsWith(".exp.direct")) return `http://${host}:8000`;
  return Platform.OS === "android" ? "http://10.0.2.2:8000" : "http://localhost:8000";
}

export const DEFAULT_BASE = resolveBase();
export let BASE = DEFAULT_BASE;
const BASE_KEY = "qc_api";

export async function setBase(url) {
  const clean = (url || "").trim().replace(/\/$/, "");
  BASE = clean || DEFAULT_BASE;
  if (clean) await AsyncStorage.setItem(BASE_KEY, clean);
  else await AsyncStorage.removeItem(BASE_KEY);
  return BASE;
}

export async function loadToken() {
  const saved = await AsyncStorage.getItem(BASE_KEY);
  if (saved) BASE = saved;
  memToken = await AsyncStorage.getItem(TOKEN_KEY);
  return memToken;
}

export async function setToken(token) {
  memToken = token;
  if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
  else await AsyncStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || [];
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

export async function api(path, { method = "GET", body, params } = {}) {
  let url = BASE + path;
  if (params) {
    const qs = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== "")
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");
    if (qs) url += `?${qs}`;
  }
  const headers = { "Content-Type": "application/json" };
  if (memToken) headers.Authorization = `Bearer ${memToken}`;
  let res;
  try {
    res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError("Сервермен байланыс жоқ. Интернетті тексеріп, қайта көріңіз.", 0);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) {
      await setToken(null);
      onUnauthorized();
    }
    throw new ApiError(data.detail || "Бірдеңе дұрыс болмады. Қайта көріңіз.", res.status, data.errors);
  }
  return data;
}
