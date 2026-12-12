"use client";

const KEY = "hg_token";

// localStorage can throw (private mode, LINE in-app browser quirks) — never let that break the page.
export function loadToken(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string) {
  try {
    localStorage.setItem(KEY, token);
  } catch {}
}

export function clearToken() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(PIN_KEY);
  } catch {}
}

// The PIN is stored hashed on the server, so the ticket can only show it if this phone remembers it
// (saved when joining or coming back with もどる). Same place as the token, which already grants more.
const PIN_KEY = "hg_pin";

export function loadPin(): string | null {
  try {
    return localStorage.getItem(PIN_KEY);
  } catch {
    return null;
  }
}

export function savePin(pin: string) {
  try {
    localStorage.setItem(PIN_KEY, pin);
  } catch {}
}

/** POST JSON and return { status, data }; status 0 means a network error. */
export async function postJson<T = Record<string, unknown>>(url: string, body: unknown) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as T;
    return { status: res.status, data };
  } catch {
    return { status: 0, data: {} as T };
  }
}
