import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { getStoredUrl, storeUrl, clearStoredUrl, testConnection } from "./server-url";

// ─── Build-time default URL ─────────────────────────────────────────────
// Resolution order:
//   1. EXPO_PUBLIC_API_URL env var (set in .env or CI).
//   2. Constants.expoConfig.extra.apiUrl (set in app.json).
//   3. Metro hostUri derivation (dev mode only).
//   4. Platform loopback (10.0.2.2 on Android emulator, localhost elsewhere).
const API_PORT = 8080;

function normalizeApiUrl(url: string): string {
  let base = url.replace(/\/+$/, "");
  if (!base.endsWith("/api")) base += "/api";
  return base;
}

function resolveDefaultApiUrl(): string {
  const explicit = process.env.EXPO_PUBLIC_API_URL;
  if (explicit) return normalizeApiUrl(explicit);

  const extraUrl =
    (Constants.expoConfig?.extra as any)?.apiUrl as string | undefined;
  if (extraUrl) return normalizeApiUrl(extraUrl);

  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants.expoGoConfig as any)?.debuggerHost ||
    (Constants.manifest2 as any)?.extra?.expoGo?.debuggerHost;
  const host = hostUri ? String(hostUri).split(":")[0] : undefined;
  if (host && host !== "localhost" && host !== "127.0.0.1") {
    return "http://" + host + ":" + API_PORT + "/api";
  }

  const isAndroid = Platform.OS === "android";
  if (isAndroid && !hostUri) {
    console.warn(
      "[api] No EXPO_PUBLIC_API_URL or Constants hostUri found. " +
        "Falling back to 10.0.2.2 which only works in the Android emulator. " +
        "On a real device this will cause 'Network request failed'. " +
        "Set EXPO_PUBLIC_API_URL in your .env or extra.apiUrl in app.json.",
    );
  }

  return Platform.select({
    android: "http://10.0.2.2:" + API_PORT + "/api",
    default: "http://localhost:" + API_PORT + "/api",
  }) as string;
}

const DEFAULT_API_URL = resolveDefaultApiUrl();

// ─── Mutable runtime URL ────────────────────────────────────────────────
// Starts as the build-time default. `initApiUrl()` may override it from
// SecureStore on app boot; the settings screen can override it at any time.
// Because `ApiClient` methods reference `API_URL` at call time, they always
// pick up the latest value — no restart needed.
let API_URL = DEFAULT_API_URL;

/**
 * Load a previously-saved server URL from SecureStore (if any) and activate
 * it. Call once at app startup, before the first network request.
 */
export async function initApiUrl(): Promise<void> {
  const stored = await getStoredUrl();
  if (stored) API_URL = normalizeApiUrl(stored);
}

/**
 * Replace the active server URL and persist the choice.
 * The new URL is tested before saving — throws if unreachable.
 */
export async function updateApiUrl(url: string): Promise<void> {
  const normalized = normalizeApiUrl(url);
  const ok = await testConnection(normalized.replace(/\/api$/, ""));
  if (!ok) throw new Error("Cannot reach server at that address");
  await storeUrl(normalized.replace(/\/api$/, ""));
  API_URL = normalized;
}

/**
 * Revert to the build-time default URL.
 */
export async function resetApiUrl(): Promise<void> {
  await clearStoredUrl();
  API_URL = DEFAULT_API_URL;
}

/**
 * Return the currently-active server URL (for display in settings).
 */
export function getCurrentApiUrl(): string {
  return API_URL;
}

// ─── HTTP helpers ───────────────────────────────────────────────────────

const REQUEST_TIMEOUT_MS = 15000;

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export { API_URL };

interface RequestOptions {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
}

function randomKey(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

class ApiClient {
  private async getToken(): Promise<string | null> {
    return SecureStore.getItemAsync("access_token");
  }

  async hasToken(): Promise<boolean> {
    return !!(await SecureStore.getItemAsync("access_token"));
  }

  private async getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync("refresh_token");
  }

  async setTokens(accessToken?: string, refreshToken?: string) {
    if (!accessToken || !refreshToken) {
      throw new Error("Auth response did not include tokens");
    }
    await SecureStore.setItemAsync("access_token", accessToken);
    await SecureStore.setItemAsync("refresh_token", refreshToken);
  }

  async clearTokens() {
    await SecureStore.deleteItemAsync("access_token");
    await SecureStore.deleteItemAsync("refresh_token");
  }

  private async request(endpoint: string, options: RequestOptions = {}) {
    const token = await this.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...options.headers,
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const method = options.method || "GET";
    const unsafe = method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE";
    if (unsafe && !headers["Idempotency-Key"]) {
      headers["Idempotency-Key"] = randomKey();
    }

    let res = await fetchWithTimeout(`${API_URL}${endpoint}`, {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const isAuthEndpoint =
      endpoint.includes("/auth/login") ||
      endpoint.includes("/auth/register") ||
      endpoint.includes("/auth/refresh");

    if (res.status === 401 && !isAuthEndpoint) {
      const refreshToken = await this.getRefreshToken();
      if (refreshToken) {
        const refreshRes = await fetchWithTimeout(`${API_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });

        if (refreshRes.ok) {
          const data = await refreshRes.json();
          await this.setTokens(data.data.tokens.access_token, data.data.tokens.refresh_token);

          headers["Authorization"] = `Bearer ${data.data.tokens.access_token}`;
          res = await fetchWithTimeout(`${API_URL}${endpoint}`, {
            method: options.method || "GET",
            headers,
            body: options.body ? JSON.stringify(options.body) : undefined,
          });
        } else {
          await this.clearTokens();
          throw new Error("Session expired");
        }
      }
    }

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error?.message || "Request failed");
    }
    return json;
  }

  get(endpoint: string) {
    return this.request(endpoint, { method: "GET" });
  }

  post(endpoint: string, body: any) {
    return this.request(endpoint, { method: "POST", body });
  }

  put(endpoint: string, body: any) {
    return this.request(endpoint, { method: "PUT", body });
  }

  delete(endpoint: string) {
    return this.request(endpoint, { method: "DELETE" });
  }
}

export const api = new ApiClient();
