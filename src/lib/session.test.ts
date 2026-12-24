import { beforeEach, expect, test, vi } from "vitest";

// Each test loads the module again, which is what happens when a browser tab opens.
const openTab = async () => {
  vi.resetModules();
  return import("./session");
};

const store = new Map<string, string>();
let calls: { path: string; authorization?: string; body?: Record<string, string> }[];
let validRefresh: string;
let validAccess: Set<string>; // Like the real API, a refresh doesn't cancel older access tokens.
let count: number;
let offline: boolean;

const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

/** A small copy of the real API: every refresh token works once. */
async function fakeFetch(url: string, init: RequestInit) {
  const path = url.split("/api/v1")[1];
  const authorization = (init.headers as Record<string, string>).Authorization;
  const body = init.body ? JSON.parse(init.body as string) : undefined;
  calls.push({ path, authorization, body });
  await new Promise((resolve) => setTimeout(resolve, 20));
  if (offline) throw new TypeError("Failed to fetch");
  if (path === "/auth/logout") return new Response(null, { status: 204 });
  if (path === "/auth/login" || path === "/auth/refresh") {
    if (path === "/auth/refresh" && body.refresh_token !== validRefresh) return answer(401, { detail: "Invalid" });
    count++;
    validRefresh = `refresh-${count}`;
    validAccess.add(`access-${count}`);
    return answer(200, { access_token: `access-${count}`, refresh_token: validRefresh, expires_in: 900 });
  }
  return validAccess.has(authorization?.replace("Bearer ", "")) ? answer(200, { ok: true }) : answer(401, {});
}

const refreshes = () => calls.filter((call) => call.path === "/auth/refresh");

beforeEach(() => {
  store.clear();
  store.set("refresh_token", "refresh-0");
  calls = [];
  validRefresh = "refresh-0";
  validAccess = new Set();
  count = 0;
  offline = false;
  let queue: Promise<unknown> = Promise.resolve();
  vi.stubGlobal("fetch", fakeFetch);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
  vi.stubGlobal("navigator", {
    locks: {
      request: (_name: string, work: () => Promise<unknown>) => {
        const result = queue.then(work);
        queue = result.catch(() => {});
        return result;
      },
    },
  });
});

test("requests at the same time share one refresh", async () => {
  const tab = await openTab();
  await Promise.all([tab.authApi("/a"), tab.authApi("/b"), tab.authApi("/c")]);
  expect(refreshes()).toHaveLength(1);
});

test("two tabs never use the same refresh token", async () => {
  const [first, second] = [await openTab(), await openTab()];
  await Promise.all([first.authApi("/a"), second.authApi("/b")]);
  expect(refreshes().map((call) => call.body?.refresh_token)).toEqual(["refresh-0", "refresh-1"]);
  expect(store.get("refresh_token")).toBe("refresh-2");
});

test("a refused access token is replaced once and the request is sent again", async () => {
  const tab = await openTab();
  await tab.authApi("/a");
  validAccess.clear();
  await expect(tab.authApi("/a")).resolves.toEqual({ ok: true });
});

test("the old access token is not sent when refreshing, because the API would refuse it", async () => {
  const tab = await openTab();
  await tab.authApi("/a");
  expect(refreshes()[0].authorization).toBeUndefined();
});

test("a refused refresh token logs the user out", async () => {
  store.set("refresh_token", "old");
  const tab = await openTab();
  await expect(tab.authApi("/a")).rejects.toMatchObject({ status: 401 });
  expect(store.has("refresh_token")).toBe(false);
});

test("a lost connection does not log the user out", async () => {
  offline = true;
  const tab = await openTab();
  await expect(tab.authApi("/a")).rejects.toMatchObject({ status: 0 });
  expect(store.get("refresh_token")).toBe("refresh-0");
});

test("logging out during a refresh keeps the user logged out", async () => {
  const tab = await openTab();
  const request = tab.authApi("/a");
  const failed = expect(request).rejects.toMatchObject({ status: 401 });
  await vi.waitFor(() => expect(refreshes()).toHaveLength(1), { interval: 1 });
  await tab.logout();
  await failed;
  expect(store.has("refresh_token")).toBe(false);
});
