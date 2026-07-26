import * as SecureStore from "expo-secure-store";

const STORAGE_KEY = "custom_server_url";
const TIMEOUT_MS = 8000;

/**
 * Read the user-configured server URL from SecureStore.
 * Returns null if no custom URL has been saved (use build-time default).
 */
export async function getStoredUrl(): Promise<string | null> {
  return SecureStore.getItemAsync(STORAGE_KEY);
}

/**
 * Persist a user-configured server URL.
 * Pass empty string to clear.
 */
export async function storeUrl(url: string): Promise<void> {
  const trimmed = url.trim().replace(/\/+$/, "");
  if (!trimmed) {
    await SecureStore.deleteItemAsync(STORAGE_KEY);
  } else {
    await SecureStore.setItemAsync(STORAGE_KEY, trimmed);
  }
}

/**
 * Remove the stored URL, reverting to the build-time default.
 */
export async function clearStoredUrl(): Promise<void> {
  await SecureStore.deleteItemAsync(STORAGE_KEY);
}

/**
 * Ping the server to check reachability. Resolves true if the server
 * responds with ANY HTTP status (even 401/404 means it's reachable).
 * Resolves false on network error or timeout.
 */
export async function testConnection(baseUrl: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const url = baseUrl.replace(/\/+$/, "") + "/api/auth/me";
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.status > 0;
  } catch {
    return false;
  }
}
