import { useSyncExternalStore } from "react";
import { api, ApiError } from "./api";

type Tokens = { access_token: string; expires_in: number; refresh_token: string };

export type Role = "USER" | "ADMIN";

const KEY = "refresh_token";

// The access token lives only in memory, so it is gone after a reload. The refresh token is
// kept in localStorage, so that a reload doesn't log the user out.
let access: { token: string; expiresAt: number } | null = null;
let refreshing: Promise<string> | null = null;
let logins = 1; // Goes up when someone logs in, here or in another tab.
const listeners = new Set<() => void>();

function save(tokens: Tokens) {
  // Counts as expired 30 seconds early, so that it doesn't run out on the way to the server.
  access = { token: tokens.access_token, expiresAt: Date.now() + (tokens.expires_in - 30) * 1000 };
  localStorage.setItem(KEY, tokens.refresh_token);
  listeners.forEach((listener) => listener());
}

function clear() {
  access = null;
  localStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}

export async function login(email: string, password: string) {
  const tokens = await api<Tokens>("/auth/login", { method: "POST", body: { email, password } });
  logins++;
  save(tokens);
}

export async function logout() {
  const refresh_token = localStorage.getItem(KEY);
  clear();
  // The user is logged out here even if the server can't be told.
  if (refresh_token) await api("/auth/logout", { method: "POST", body: { refresh_token } }).catch(() => {});
}

/**
 * Swaps the refresh token for new tokens. Each one works only once, and the API ends the
 * login if it sees one twice. So requests in this tab share one refresh, and the lock makes
 * other tabs wait and then use the new token.
 */
function refresh(): Promise<string> {
  refreshing ??= swapRefreshToken().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function swapRefreshToken(): Promise<string> {
  return navigator.locks.request("refresh-token", async () => {
    const refresh_token = localStorage.getItem(KEY);
    if (!refresh_token) throw new ApiError(401, "Please log in.");
    try {
      const tokens = await api<Tokens>("/auth/refresh", { method: "POST", body: { refresh_token } });
      // If the user logged out while this was on its way, don't log them in again.
      if (localStorage.getItem(KEY) !== refresh_token) throw new ApiError(401, "Please log in.");
      save(tokens);
      return tokens.access_token;
    } catch (error) {
      // Only the API can end a login. A lost connection must not.
      if (error instanceof ApiError && error.status === 401 && localStorage.getItem(KEY) === refresh_token) clear();
      throw error;
    }
  });
}

async function accessToken(): Promise<string> {
  return access && access.expiresAt > Date.now() ? access.token : refresh();
}

/**
 * Reads the role from the access token, to choose what to show. It protects nothing: the
 * API checks the token's signature and the role itself on every request.
 */
export async function getRole(): Promise<Role> {
  const payload = (await accessToken()).split(".")[1];
  return JSON.parse(atob(payload.replaceAll("-", "+").replaceAll("_", "/"))).role;
}

/** Like api, but as the logged-in user. Gets a new access token first when it is needed. */
export async function authApi<T>(path: string, options: Parameters<typeof api>[1] = {}): Promise<T> {
  const send = (token: string) =>
    api<T>(path, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` } });

  const token = await accessToken();
  try {
    return await send(token);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    return send(await refresh());
  }
}

function subscribe(listener: () => void) {
  // The browser sends this event when another tab logs in or out.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return;
    access = null;
    if (event.oldValue === null) logins++;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** A different number for each login, or 0 when logged out. Null while that isn't known yet. */
export function useLoginId(): number | null {
  return useSyncExternalStore<number | null>(
    subscribe,
    () => (localStorage.getItem(KEY) === null ? 0 : logins),
    () => null,
  );
}

export function useLoggedIn(): boolean | null {
  const id = useLoginId();
  return id === null ? null : id > 0;
}
